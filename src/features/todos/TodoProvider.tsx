import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/authContext'
import {
  createSupabaseTodo,
  deleteSupabaseTodo,
  importLocalTodo,
  listSupabaseTodos,
  setSupabaseChecklistItemCompleted,
  setSupabaseTodoCompleted,
  setSupabaseTodoRepository,
  updateSupabaseTodo,
} from './supabaseTodoRepository'
import { TodoContext } from './todoContext'
import { nextCompletionMark } from './todoData'
import type { NewTodoInput, Repository, Todo, TodoChanges } from './todoData'
import { todoReducer } from './todoReducer'
import {
  TODO_STORAGE_KEY,
  backupInvalidTodos,
  clearTodos,
  loadTodos,
  parseStoredTodos,
  saveTodos,
} from './todoStorage'
import type { TodoStorageWarning } from './todoStorage'

type SyncStatus = 'ready' | 'loading' | 'migrating' | 'error'

type SyncTask = {
  key: string
  promise: Promise<{ todos: Todo[]; migratedCount: number }>
}

function storageWarningReducer(
  _currentWarning: TodoStorageWarning | null,
  nextWarning: TodoStorageWarning,
) {
  return nextWarning
}

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message
  return 'Todo 데이터를 처리하지 못했어요. 다시 시도해 주세요.'
}

function replaceTodo(todos: Todo[], nextTodo: Todo) {
  return todos.map((todo) => todo.id === nextTodo.id ? nextTodo : todo)
}

function mergeTodoLists(remoteTodos: Todo[], localTodos: Todo[]) {
  const merged = new Map(remoteTodos.map((todo) => [todo.id, todo]))
  localTodos.forEach((todo) => {
    if (!merged.has(todo.id)) merged.set(todo.id, todo)
  })
  return [...merged.values()]
}

async function syncAuthenticatedTodos(localTodos: Todo[]) {
  if (localTodos.length === 0) {
    return { todos: await listSupabaseTodos(), migratedCount: 0 }
  }

  const existingTodos = await listSupabaseTodos()
  const existingTodoIds = new Set(existingTodos.map((todo) => todo.id))
  let migratedCount = 0

  for (const todo of localTodos) {
    if (existingTodoIds.has(todo.id)) continue
    if (await importLocalTodo(todo)) migratedCount += 1
  }

  if (!clearTodos()) {
    throw new Error('브라우저 Todo를 계정에 저장했지만 로컬 사본을 정리하지 못했어요. 다시 시도해 주세요.')
  }

  return { todos: await listSupabaseTodos(), migratedCount }
}

export function TodoProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth()
  const userId = user?.id ?? null
  const [initialStorage] = useState(() => loadTodos([]))
  const [localTodos, dispatchLocal] = useReducer(todoReducer, initialStorage.todos)
  const localTodosRef = useRef(localTodos)

  useEffect(() => {
    localTodosRef.current = localTodos
  }, [localTodos])

  const [remoteTodos, setRemoteTodos] = useState<Todo[]>([])
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('ready')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [retryVersion, setRetryVersion] = useState(0)
  const syncTaskRef = useRef<SyncTask | null>(null)
  const [storageWarning, reportStorageWarning] = useReducer(storageWarningReducer, initialStorage.warning)

  useEffect(() => {
    if (isAuthLoading || userId) return
    if (!initialStorage.persistOnLoad && localTodos === initialStorage.todos) return
    if (!saveTodos(localTodos)) reportStorageWarning('unavailable')
  }, [initialStorage, isAuthLoading, localTodos, userId])

  useEffect(() => {
    if (userId) return

    function syncGuestTodos(event: StorageEvent) {
      if (event.key !== TODO_STORAGE_KEY || event.newValue === null) return

      const parsedStorage = parseStoredTodos(event.newValue)
      if (!parsedStorage) {
        reportStorageWarning(backupInvalidTodos(event.newValue) ? 'recovered' : 'unavailable')
        return
      }

      dispatchLocal({ type: 'todos/replaced', todos: parsedStorage.todos })
    }

    window.addEventListener('storage', syncGuestTodos)
    return () => window.removeEventListener('storage', syncGuestTodos)
  }, [userId])

  useEffect(() => {
    if (isAuthLoading) return

    let cancelled = false

    if (!userId) {
      syncTaskRef.current = null
      queueMicrotask(() => {
        if (cancelled) return
        setRemoteTodos([])
        setSyncedUserId(null)
        setSyncStatus('ready')
        setSyncError(null)
      })
      return () => {
        cancelled = true
      }
    }

    const localSnapshot = localTodosRef.current
    const taskKey = `${userId}:${retryVersion}`
    let task = syncTaskRef.current

    if (!task || task.key !== taskKey) {
      task = {
        key: taskKey,
        promise: syncAuthenticatedTodos(localSnapshot),
      }
      syncTaskRef.current = task
    }

    queueMicrotask(() => {
      if (cancelled) return
      setSyncStatus(localSnapshot.length > 0 ? 'migrating' : 'loading')
      setSyncError(null)
    })

    task.promise
      .then(({ todos, migratedCount }) => {
        if (cancelled) return
        setRemoteTodos(todos)
        setSyncedUserId(userId)
        setSyncStatus('ready')
        setSyncError(null)
        if (localSnapshot.length > 0 || migratedCount > 0) {
          dispatchLocal({ type: 'todos/replaced', todos: [] })
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setSyncedUserId(null)
        setSyncStatus('error')
        setSyncError(errorMessage(error))
      })

    return () => {
      cancelled = true
    }
  }, [isAuthLoading, retryVersion, userId])

  const todos = useMemo(() => {
    if (!userId) return localTodos
    if (syncedUserId === userId && syncStatus === 'ready') return remoteTodos
    return mergeTodoLists(remoteTodos, localTodos)
  }, [localTodos, remoteTodos, syncStatus, syncedUserId, userId])

  const displayedSyncStatus: SyncStatus = isAuthLoading
    ? 'loading'
    : userId && syncedUserId !== userId && syncStatus === 'ready'
      ? localTodos.length > 0 ? 'migrating' : 'loading'
      : syncStatus

  function assertReady() {
    if (isAuthLoading) throw new Error('로그인 상태를 확인하고 있어요. 잠시 후 다시 시도해 주세요.')
    if (userId && (syncedUserId !== userId || syncStatus !== 'ready')) {
      throw new Error('계정 Todo를 동기화한 뒤 다시 시도해 주세요.')
    }
  }

  function reportOperationError(error: unknown) {
    const message = errorMessage(error)
    setSyncError(message)
    return error instanceof Error ? error : new Error(message)
  }

  function retrySync() {
    setSyncError(null)
    setRetryVersion((current) => current + 1)
  }

  async function addTodo(input: NewTodoInput) {
    assertReady()
    const title = input.title.trim()
    if (!title) throw new Error('Todo title is required.')

    if (userId) {
      try {
        const todo = await createSupabaseTodo({ ...input, title })
        setRemoteTodos((current) => [...current, todo])
        setSyncError(null)
        return todo.id
      } catch (error) {
        throw reportOperationError(error)
      }
    }

    const id = crypto.randomUUID()
    const timestamp = new Date().toISOString()
    const checklist = input.checklistTitles.filter((checklistTitle) => checklistTitle.trim()).map((checklistTitle) => ({
      id: crypto.randomUUID(),
      title: checklistTitle.trim(),
      completed: false,
    }))
    dispatchLocal({ type: 'todo/added', todo: {
      id,
      title,
      isCompleted: false,
      dueDate: input.dueDate,
      createdAt: timestamp,
      updatedAt: timestamp,
      checklist,
      repository: input.repository,
    } })
    return id
  }

  async function updateTodo(todoId: string, changes: TodoChanges) {
    assertReady()
    const title = changes.title.trim()
    const checklist = changes.checklist.map((item) => ({ ...item, title: item.title.trim() }))
    if (!title || checklist.some((item) => !item.title)) {
      throw new Error('Todo and checklist titles are required.')
    }

    if (userId) {
      try {
        const todo = await updateSupabaseTodo(todoId, { ...changes, title, checklist })
        setRemoteTodos((current) => replaceTodo(current, todo))
        setSyncError(null)
        return
      } catch (error) {
        throw reportOperationError(error)
      }
    }

    dispatchLocal({
      type: 'todo/updated',
      todoId,
      changes: { title, dueDate: changes.dueDate, checklist },
      updatedAt: new Date().toISOString(),
    })
  }

  async function deleteTodo(todoId: string) {
    assertReady()
    if (userId) {
      try {
        await deleteSupabaseTodo(todoId)
        setRemoteTodos((current) => current.filter((todo) => todo.id !== todoId))
        setSyncError(null)
        return
      } catch (error) {
        throw reportOperationError(error)
      }
    }
    dispatchLocal({ type: 'todo/deleted', todoId })
  }

  async function toggleTodoCompleted(todoId: string) {
    assertReady()
    const todo = todos.find((item) => item.id === todoId)
    if (!todo) throw new Error('Todo not found.')

    if (userId) {
      try {
        const updatedTodo = await setSupabaseTodoCompleted(todoId, nextCompletionMark(todo.mark ?? (todo.isCompleted ? 'check' : 'none')))
        setRemoteTodos((current) => replaceTodo(current, updatedTodo))
        setSyncError(null)
        return
      } catch (error) {
        throw reportOperationError(error)
      }
    }
    dispatchLocal({ type: 'todo/completionToggled', todoId, updatedAt: new Date().toISOString() })
  }

  async function toggleChecklistItem(todoId: string, itemId: string) {
    assertReady()
    const todo = todos.find((item) => item.id === todoId)
    const checklistItem = todo?.checklist.find((item) => item.id === itemId)
    if (!todo || !checklistItem) throw new Error('Checklist item not found.')

    if (userId) {
      try {
        const updatedTodo = await setSupabaseChecklistItemCompleted(todoId, itemId, nextCompletionMark(checklistItem.mark ?? (checklistItem.completed ? 'check' : 'none')))
        setRemoteTodos((current) => replaceTodo(current, updatedTodo))
        setSyncError(null)
        return
      } catch (error) {
        throw reportOperationError(error)
      }
    }
    dispatchLocal({ type: 'checklist/itemToggled', todoId, itemId, updatedAt: new Date().toISOString() })
  }

  async function setRepository(todoId: string, repository: Repository | null) {
    assertReady()
    if (userId) {
      try {
        const todo = await setSupabaseTodoRepository(todoId, repository)
        setRemoteTodos((current) => replaceTodo(current, todo))
        setSyncError(null)
        return
      } catch (error) {
        throw reportOperationError(error)
      }
    }
    dispatchLocal({ type: 'repository/set', todoId, repository, updatedAt: new Date().toISOString() })
  }

  return (
    <TodoContext.Provider value={{
      todos,
      storageWarning,
      syncStatus: displayedSyncStatus,
      syncError,
      retrySync,
      addTodo,
      updateTodo,
      deleteTodo,
      toggleTodoCompleted,
      toggleChecklistItem,
      setRepository,
    }}>
      {children}
    </TodoContext.Provider>
  )
}

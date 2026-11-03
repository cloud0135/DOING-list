import { createContext, useContext } from 'react'
import type { NewTodoInput, Repository, Todo, TodoChanges } from './todoData'
import type { TodoStorageWarning } from './todoStorage'

export type TodoContextValue = {
  todos: Todo[]
  storageWarning: TodoStorageWarning | null
  syncStatus: 'ready' | 'loading' | 'migrating' | 'error'
  syncError: string | null
  retrySync: () => void
  addTodo: (input: NewTodoInput) => Promise<string>
  updateTodo: (todoId: string, changes: TodoChanges) => Promise<void>
  deleteTodo: (todoId: string) => Promise<void>
  toggleTodoCompleted: (todoId: string) => Promise<void>
  toggleChecklistItem: (todoId: string, itemId: string) => Promise<void>
  setRepository: (todoId: string, repository: Repository | null) => Promise<void>
}

export const TodoContext = createContext<TodoContextValue | null>(null)

export function useTodos() {
  const context = useContext(TodoContext)
  if (context === null) throw new Error('TodoProvider가 필요합니다.')
  return context
}

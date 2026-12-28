import type { PostgrestError } from '@supabase/supabase-js'
import { getSupabaseClient } from '../../lib/supabase'
import type { Json } from '../../lib/database.types'
import type { CompletionMark, NewTodoInput, Repository, Todo, TodoChanges } from './todoData'

const TODO_SELECT = `
  id,
  user_id,
  title,
  is_completed,
  completion_mark,
  deadline,
  github_repository_id,
  github_repository_name,
  github_repository_owner,
  github_repository_url,
  github_default_branch,
  created_at,
  updated_at,
  todo_checklist_items (
    id,
    todo_id,
    title,
    is_completed,
    completion_mark,
    position,
    created_at,
    updated_at
  )
` as const

type TodoOperation =
  | 'list'
  | 'get'
  | 'create'
  | 'import'
  | 'update'
  | 'delete'
  | 'complete'
  | 'checklist'
  | 'repository'

type ChecklistRow = {
  id: string
  is_completed: boolean
  completion_mark: CompletionMark
  position: number
  title: string
}

type TodoRow = {
  created_at: string
  deadline: string | null
  github_default_branch: string | null
  github_repository_id: number | null
  github_repository_name: string | null
  github_repository_owner: string | null
  github_repository_url: string | null
  id: string
  is_completed: boolean
  completion_mark: CompletionMark
  title: string
  todo_checklist_items: ChecklistRow[] | null
  updated_at: string
}

export class TodoRepositoryError extends Error {
  readonly code: string | null
  readonly operation: TodoOperation

  constructor(operation: TodoOperation, message: string, code: string | null = null) {
    super(message)
    this.name = 'TodoRepositoryError'
    this.operation = operation
    this.code = code
  }
}

function repositoryError(operation: TodoOperation, error: PostgrestError) {
  return new TodoRepositoryError(operation, error.message, error.code)
}

function notFoundError(operation: TodoOperation) {
  return new TodoRepositoryError(operation, 'Todo not found.', 'PGRST116')
}

function validateTitle(title: string, operation: 'create' | 'import' | 'update') {
  const trimmedTitle = title.trim()
  if (!trimmedTitle) throw new TodoRepositoryError(operation, 'Todo title is required.')
  return trimmedTitle
}

function checklistJson(checklist: TodoChanges['checklist']): Json {
  return checklist.map((item) => ({
    id: item.id,
    is_completed: item.completed,
    completion_mark: item.mark ?? (item.completed ? 'check' : 'none'),
    title: item.title.trim(),
  }))
}

function storedChecklistJson(todo: Todo): Json {
  return todo.checklist.map((item) => ({
    id: item.id,
    is_completed: item.completed,
    completion_mark: item.mark ?? (item.completed ? 'check' : 'none'),
    title: item.title.trim(),
  }))
}

function newChecklistJson(titles: string[]): Json {
  return titles
    .map((title) => title.trim())
    .filter(Boolean)
    .map((title) => ({
      id: crypto.randomUUID(),
      is_completed: false,
      title,
    }))
}

function repositoryArgs(repository: Repository | null) {
  if (!repository) {
    return {
      p_github_default_branch: null,
      p_github_repository_id: null,
      p_github_repository_name: null,
      p_github_repository_owner: null,
      p_github_repository_url: null,
    }
  }

  if (!repository.url) {
    throw new TodoRepositoryError('repository', 'A GitHub repository URL is required.')
  }

  return {
    p_github_default_branch: repository.defaultBranch,
    p_github_repository_id: repository.id,
    p_github_repository_name: repository.name,
    p_github_repository_owner: repository.owner,
    p_github_repository_url: repository.url,
  }
}

function rowToTodo(row: TodoRow): Todo {
  const repository = row.github_repository_id === null ? null : {
    id: row.github_repository_id,
    name: row.github_repository_name ?? '',
    owner: row.github_repository_owner ?? '',
    description: '',
    language: '',
    url: row.github_repository_url,
    defaultBranch: row.github_default_branch ?? '',
  }

  return {
    id: row.id,
    title: row.title,
    isCompleted: row.is_completed,
    mark: row.completion_mark,
    dueDate: row.deadline,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    checklist: [...(row.todo_checklist_items ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((item) => ({
        id: item.id,
        title: item.title,
        completed: item.is_completed,
        mark: item.completion_mark,
      })),
    repository,
  }
}

function isRetryable(error: unknown) {
  return error instanceof TodoRepositoryError
    && ['PGRST000', 'PGRST001', 'PGRST002', 'PGRST003'].includes(error.code ?? '')
}

async function withReadRetry<T>(task: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await task()
    } catch (error) {
      lastError = error
      if (!isRetryable(error) || attempt === attempts) throw error
      await new Promise((resolve) => window.setTimeout(resolve, attempt * 250))
    }
  }

  throw lastError
}

export async function listSupabaseTodos(): Promise<Todo[]> {
  return withReadRetry(async () => {
    const { data, error } = await getSupabaseClient()
      .from('todos')
      .select(TODO_SELECT)
      .order('deadline', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true })
      .order('position', { ascending: true, referencedTable: 'todo_checklist_items' })

    if (error) throw repositoryError('list', error)
    return (data as TodoRow[]).map(rowToTodo)
  })
}

export async function getSupabaseTodo(todoId: string): Promise<Todo> {
  return withReadRetry(async () => {
    const { data, error } = await getSupabaseClient()
      .from('todos')
      .select(TODO_SELECT)
      .eq('id', todoId)
      .order('position', { ascending: true, referencedTable: 'todo_checklist_items' })
      .maybeSingle()

    if (error) throw repositoryError('get', error)
    if (!data) throw notFoundError('get')
    return rowToTodo(data as TodoRow)
  })
}

export async function createSupabaseTodo(input: NewTodoInput): Promise<Todo> {
  const title = validateTitle(input.title, 'create')
  const { data, error } = await getSupabaseClient().rpc('create_todo_with_checklist', {
    p_title: title,
    p_deadline: input.dueDate,
    p_checklist: newChecklistJson(input.checklistTitles),
    ...repositoryArgs(input.repository),
  })

  if (error) throw repositoryError('create', error)
  return getSupabaseTodo(data)
}

export async function importLocalTodo(todo: Todo): Promise<boolean> {
  const title = validateTitle(todo.title, 'import')
  if (todo.checklist.some((item) => !item.title.trim())) {
    throw new TodoRepositoryError('import', 'Checklist titles are required.')
  }

  const repository = todo.repository?.url ? todo.repository : null
  const { data, error } = await getSupabaseClient().rpc('import_local_todo_with_checklist', {
    p_id: todo.id,
    p_title: title,
    p_is_completed: todo.isCompleted,
    p_deadline: todo.dueDate,
    p_created_at: todo.createdAt,
    p_updated_at: todo.updatedAt,
    p_checklist: storedChecklistJson(todo),
    ...repositoryArgs(repository),
  })

  if (error) throw repositoryError('import', error)
  if (data && todo.mark === 'cross') {
    const { error: markError } = await getSupabaseClient().from('todos')
      .update({ completion_mark: 'cross', is_completed: false }).eq('id', todo.id)
    if (markError) throw repositoryError('import', markError)
  }
  if (data) {
    for (const item of todo.checklist.filter((entry) => entry.mark === 'cross')) {
      const { error: markError } = await getSupabaseClient().from('todo_checklist_items')
        .update({ completion_mark: 'cross', is_completed: false }).eq('id', item.id).eq('todo_id', todo.id)
      if (markError) throw repositoryError('import', markError)
    }
  }
  return data
}

export async function updateSupabaseTodo(todoId: string, changes: TodoChanges): Promise<Todo> {
  const title = validateTitle(changes.title, 'update')
  if (changes.checklist.some((item) => !item.title.trim())) {
    throw new TodoRepositoryError('update', 'Checklist titles are required.')
  }

  const { error } = await getSupabaseClient().rpc('update_todo_with_checklist', {
    p_todo_id: todoId,
    p_title: title,
    p_deadline: changes.dueDate,
    p_checklist: checklistJson(changes.checklist),
  })

  if (error) throw repositoryError('update', error)
  return getSupabaseTodo(todoId)
}

export async function deleteSupabaseTodo(todoId: string): Promise<void> {
  const { data, error } = await getSupabaseClient()
    .from('todos')
    .delete()
    .eq('id', todoId)
    .select('id')
    .maybeSingle()

  if (error) throw repositoryError('delete', error)
  if (!data) throw notFoundError('delete')
}

export async function setSupabaseTodoCompleted(todoId: string, mark: CompletionMark): Promise<Todo> {
  const { data, error } = await getSupabaseClient()
    .from('todos')
    .update({ is_completed: mark === 'check', completion_mark: mark })
    .eq('id', todoId)
    .select('id')
    .maybeSingle()

  if (error) throw repositoryError('complete', error)
  if (!data) throw notFoundError('complete')
  return getSupabaseTodo(todoId)
}

export async function setSupabaseChecklistItemCompleted(
  todoId: string,
  itemId: string,
  mark: CompletionMark,
): Promise<Todo> {
  const { data, error } = await getSupabaseClient()
    .from('todo_checklist_items')
    .update({ is_completed: mark === 'check', completion_mark: mark })
    .eq('id', itemId)
    .eq('todo_id', todoId)
    .select('id')
    .maybeSingle()

  if (error) throw repositoryError('checklist', error)
  if (!data) throw notFoundError('checklist')
  return getSupabaseTodo(todoId)
}

export async function setSupabaseTodoRepository(
  todoId: string,
  repository: Repository | null,
): Promise<Todo> {
  const args = repositoryArgs(repository)
  const { data, error } = await getSupabaseClient()
    .from('todos')
    .update({
      github_default_branch: args.p_github_default_branch,
      github_repository_id: args.p_github_repository_id,
      github_repository_name: args.p_github_repository_name,
      github_repository_owner: args.p_github_repository_owner,
      github_repository_url: args.p_github_repository_url,
    })
    .eq('id', todoId)
    .select('id')
    .maybeSingle()

  if (error) throw repositoryError('repository', error)
  if (!data) throw notFoundError('repository')
  return getSupabaseTodo(todoId)
}

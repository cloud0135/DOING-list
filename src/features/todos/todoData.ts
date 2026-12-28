export type CompletionMark = 'none' | 'check' | 'cross'

export function nextCompletionMark(mark: CompletionMark): CompletionMark {
  return mark === 'none' ? 'check' : mark === 'check' ? 'cross' : 'none'
}

export type ChecklistItem = {
  id: string
  title: string
  completed: boolean
  mark?: CompletionMark
}

export type Repository = {
  id: number
  name: string
  owner: string
  description: string
  language: string
  url: string | null
  defaultBranch: string
}

export type Todo = {
  id: string
  title: string
  isCompleted: boolean
  mark?: CompletionMark
  dueDate: string | null
  createdAt: string
  updatedAt: string
  checklist: ChecklistItem[]
  repository: Repository | null
}

export type NewTodoInput = {
  title: string
  dueDate: string | null
  checklistTitles: string[]
  repository: Repository | null
}

export type TodoChanges = Pick<Todo, 'title' | 'dueDate' | 'checklist'>

export function getProgress(todo: Todo) {
  const total = todo.checklist.length
  if (todo.isCompleted) return { total, completed: total, percent: 100 }
  const completed = todo.checklist.filter((item) => item.completed).length
  return { total, completed, percent: total === 0 ? 0 : Math.round((completed / total) * 100) }
}

export function isTodoComplete(todo: Todo) {
  return todo.isCompleted
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isDeadlineOverdue(todo: Todo, today = localDateKey()) {
  return todo.dueDate !== null && todo.dueDate < today
}

function compareCreatedAt(a: Todo, b: Todo) {
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
}

export function compareDeadlines(a: Todo, b: Todo, today = localDateKey()) {
  const aIsOverdue = isDeadlineOverdue(a, today)
  const bIsOverdue = isDeadlineOverdue(b, today)

  if (aIsOverdue !== bIsOverdue) return aIsOverdue ? 1 : -1

  if (a.dueDate === null) return b.dueDate === null ? compareCreatedAt(a, b) : 1
  if (b.dueDate === null) return -1
  const order = a.dueDate.localeCompare(b.dueDate)
  return (aIsOverdue ? -order : order) || compareCreatedAt(a, b)
}

export function compareTitles(a: Todo, b: Todo) {
  return a.title.localeCompare(b.title, 'ko') || compareCreatedAt(a, b)
}

export function dDayLabel(dateString: string) {
  const [year, month, day] = dateString.split('-').map(Number)
  const today = new Date()
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const dueUtc = Date.UTC(year, month - 1, day)
  const remaining = Math.round((dueUtc - todayUtc) / 86_400_000)

  if (remaining === 0) return 'D-Day'
  return remaining > 0 ? `D-${remaining}` : `D+${Math.abs(remaining)}`
}

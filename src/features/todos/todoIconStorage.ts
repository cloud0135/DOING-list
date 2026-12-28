export const TODO_ICON_SLOTS_KEY = 'doing-list:todo-icon-slots:v1'

export function loadTodoIconSlots(): Record<string, number> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(TODO_ICON_SLOTS_KEY) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([, slot]) => Number.isInteger(slot) && Number(slot) >= 1 && Number(slot) <= 11))
  } catch {
    return {}
  }
}

export function saveTodoIconSlots(slots: Record<string, number>) {
  try {
    localStorage.setItem(TODO_ICON_SLOTS_KEY, JSON.stringify(slots))
    return true
  } catch {
    return false
  }
}

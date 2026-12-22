const STORAGE_PREFIX = 'doing-list:daily-memo:v1'
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function memoKey(ownerId: string, dateKey: string) {
  return `${STORAGE_PREFIX}:${ownerId}:${dateKey}`
}

export function loadDailyMemo(ownerId: string, dateKey: string) {
  try {
    return window.localStorage.getItem(memoKey(ownerId, dateKey)) ?? ''
  } catch {
    return ''
  }
}

export function loadMemoHistory(ownerId: string) {
  const history = new Map<string, string>()
  const prefix = `${STORAGE_PREFIX}:${ownerId}:`

  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (!key?.startsWith(prefix)) continue
      const dateKey = key.slice(prefix.length)
      if (!DATE_KEY_PATTERN.test(dateKey)) continue
      const content = window.localStorage.getItem(key)
      if (content?.trim()) history.set(dateKey, content)
    }
  } catch {
    return history
  }

  return history
}

export function saveDailyMemo(ownerId: string, dateKey: string, content: string) {
  const key = memoKey(ownerId, dateKey)
  if (content.trim()) {
    window.localStorage.setItem(key, content)
  } else {
    window.localStorage.removeItem(key)
  }
}

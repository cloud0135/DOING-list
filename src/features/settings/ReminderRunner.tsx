import { useEffect } from 'react'
import { useAuth } from '../auth/authContext'
import { useTodos } from '../todos/todoContext'
import { localDateKey } from '../todos/todoData'
import { daysUntil, isReminderDate, isReminderTime } from './reminderSchedule'
import { useSettings } from './settingsContext'

const inFlight = new Set<string>()
const deliveredThisSession = new Set<string>()

async function showReminder(title: string, body: string, todoId: string) {
  const options = {
    body,
    data: { url: `/todos/${todoId}` },
    icon: '/pwa-192x192.png',
    requireInteraction: true,
    renotify: true,
    tag: `doing-deadlines-${localDateKey()}`,
  }
  const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
  if (registration) {
    await registration.showNotification(title, options)
  } else {
    const notification = new Notification(title, options)
    notification.onclick = () => {
      window.focus()
      window.location.assign(options.data.url)
      notification.close()
    }
  }
}

export function ReminderRunner() {
  const { user } = useAuth()
  const { todos, syncStatus } = useTodos()
  const { reminder } = useSettings()
  const ownerId = user?.id ?? 'guest'

  useEffect(() => {
    if (!reminder.enabled || syncStatus !== 'ready') return

    async function checkReminders() {
      if (!('Notification' in window) || Notification.permission !== 'granted') return
      const now = new Date()
      if (!isReminderTime(now, reminder.time)) return

      const todayKey = localDateKey(now)
      const storageKey = `doing-list:reminder-delivered:v1:${ownerId}`
      let delivered: Record<string, { lastDate: string }> = {}
      try { delivered = JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {} } catch { /* Use this session only. */ }

      const eligible = todos.filter((todo) => {
        if (todo.isCompleted || !todo.dueDate) return false
        if (!isReminderDate(todo.dueDate, now, reminder.advanceDays, reminder.repeatEveryDays)) return false
        const key = `${todo.id}:${todo.dueDate}`
        const marker = `${ownerId}:${key}:${todayKey}`
        return !inFlight.has(marker) && !deliveredThisSession.has(marker)
          && delivered[key]?.lastDate !== todayKey
      })
      if (eligible.length === 0) return

      const markers = eligible.map((todo) => `${ownerId}:${todo.id}:${todo.dueDate}:${todayKey}`)
      markers.forEach((marker) => inFlight.add(marker))
      try {
        const lines = eligible.slice(0, 3).map((todo) => {
          const days = daysUntil(todo.dueDate!, now)
          return `${days === 0 ? 'D-Day' : `D-${days}`} · ${todo.title}`
        })
        const extra = eligible.length > 3 ? ` 외 ${eligible.length - 3}개` : ''
        await showReminder(eligible.length === 1 ? '마감 일정 알림' : `마감 일정 ${eligible.length}개`, `${lines.join('\n')}${extra}`, eligible[0].id)
        eligible.forEach((todo, index) => {
          const key = `${todo.id}:${todo.dueDate}`
          delivered[key] = { lastDate: todayKey }
          deliveredThisSession.add(markers[index])
        })
        try { localStorage.setItem(storageKey, JSON.stringify(delivered)) } catch { /* Session marker prevents repeats until reload. */ }
      } catch {
        // The browser can refuse notifications even after permission was granted.
      } finally {
        markers.forEach((marker) => inFlight.delete(marker))
      }
    }

    let timer: number
    function scheduleNextMinute() {
      void checkReminders()
      timer = window.setTimeout(scheduleNextMinute, 60_050 - (Date.now() % 60_000))
    }
    scheduleNextMinute()
    document.addEventListener('visibilitychange', checkReminders)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', checkReminders)
    }
  }, [ownerId, reminder, syncStatus, todos])

  return null
}

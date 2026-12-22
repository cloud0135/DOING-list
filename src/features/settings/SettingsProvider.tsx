import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/authContext'
import { SettingsContext } from './settingsContext'
import type { ReminderSettings, ThemePreference } from './settingsContext'
import { loadReminder, loadTheme, saveReminder, saveTheme } from './settingsStorage'
import { ReminderRunner } from './ReminderRunner'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const ownerId = user?.id ?? 'guest'
  const [theme, setTheme] = useState<ThemePreference>(loadTheme)
  const [reminderState, setReminderState] = useState(() => ({ ownerId, value: loadReminder(ownerId) }))
  const reminder = reminderState.ownerId === ownerId ? reminderState.value : loadReminder(ownerId)

  useEffect(() => {
    saveTheme(theme)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const effective = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = effective
      document.documentElement.style.colorScheme = effective
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', effective === 'dark' ? '#171b1f' : '#4c535a')
    }
    applyTheme()
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [theme])

  function setReminder(value: ReminderSettings) {
    setReminderState({ ownerId, value })
    saveReminder(ownerId, value)
  }

  return (
    <SettingsContext.Provider value={{ theme, setTheme, reminder, setReminder }}>
      <ReminderRunner />
      {children}
    </SettingsContext.Provider>
  )
}

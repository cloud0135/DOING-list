import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/authContext'
import { SettingsContext } from './settingsContext'
import type { PalettePreference, ReminderSettings, ThemePreference } from './settingsContext'
import { loadPalette, loadReminder, loadTheme, savePalette, saveReminder, saveTheme } from './settingsStorage'
import { ReminderRunner } from './ReminderRunner'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const ownerId = user?.id ?? 'guest'
  const [theme, setTheme] = useState<ThemePreference>(loadTheme)
  const [palette, setPalette] = useState<PalettePreference>(loadPalette)
  const [reminderState, setReminderState] = useState(() => ({ ownerId, value: loadReminder(ownerId) }))
  const reminder = reminderState.ownerId === ownerId ? reminderState.value : loadReminder(ownerId)

  useEffect(() => {
    saveTheme(theme)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const effective = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = effective
      document.documentElement.style.colorScheme = effective
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', effective === 'dark' ? '#211a1b' : '#9f5c67')
    }
    applyTheme()
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [theme])

  useEffect(() => {
    savePalette(palette)
    document.documentElement.dataset.palette = palette
  }, [palette])

  function setReminder(value: ReminderSettings) {
    setReminderState({ ownerId, value })
    saveReminder(ownerId, value)
  }

  return (
    <SettingsContext.Provider value={{ theme, setTheme, palette, setPalette, reminder, setReminder }}>
      <ReminderRunner />
      {children}
    </SettingsContext.Provider>
  )
}

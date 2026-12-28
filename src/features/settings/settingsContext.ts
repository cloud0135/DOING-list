import { createContext, useContext } from 'react'

export type ThemePreference = 'light' | 'dark' | 'system'
export type PalettePreference = 'original' | 'rose' | 'lemon' | 'mint' | 'sky' | 'lilac'

export type ReminderSettings = {
  enabled: boolean
  advanceDays: number
  repeatEveryDays: number
  time: string
}

export type SettingsContextValue = {
  theme: ThemePreference
  setTheme: (theme: ThemePreference) => void
  palette: PalettePreference
  setPalette: (palette: PalettePreference) => void
  reminder: ReminderSettings
  setReminder: (reminder: ReminderSettings) => void
}

export const SettingsContext = createContext<SettingsContextValue | null>(null)

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('SettingsProvider가 필요합니다.')
  return context
}

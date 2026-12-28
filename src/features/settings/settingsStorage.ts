import type { PalettePreference, ReminderSettings, ThemePreference } from './settingsContext'

const THEME_KEY = 'doing-list:theme:v1'
const PALETTE_KEY = 'doing-list:palette:v1'
const REMINDER_PREFIX = 'doing-list:reminder:v1:'

export const defaultReminder: ReminderSettings = {
  enabled: false,
  advanceDays: 1,
  repeatEveryDays: 1,
  time: '09:00',
}

const isValidTime = (value: unknown): value is string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)

function read(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function write(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Storage may be unavailable. */ }
}

export function loadTheme(): ThemePreference {
  const value = read(THEME_KEY)
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
}

export function saveTheme(theme: ThemePreference) {
  write(THEME_KEY, theme)
}

export function loadPalette(): PalettePreference {
  const value = read(PALETTE_KEY)
  return value === 'rose' || value === 'lemon' || value === 'mint' || value === 'sky' || value === 'lilac' ? value : 'original'
}

export function savePalette(palette: PalettePreference) {
  write(PALETTE_KEY, palette)
}

export function reminderStorageKey(ownerId: string) {
  return `${REMINDER_PREFIX}${ownerId}`
}

export function loadReminder(ownerId: string): ReminderSettings {
  try {
    const value = JSON.parse(read(reminderStorageKey(ownerId)) ?? 'null')
    if (!value || typeof value !== 'object') return defaultReminder
    const advanceDays = Number.isInteger(value.advanceDays) && value.advanceDays >= 0 && value.advanceDays <= 3650
      ? value.advanceDays : 1
    return {
      enabled: value.enabled === true,
      advanceDays,
      repeatEveryDays: Number.isInteger(value.repeatEveryDays) && value.repeatEveryDays >= 1 && value.repeatEveryDays <= 3651
        ? value.repeatEveryDays : value.repeat === 'once' ? advanceDays + 1 : 1,
      time: isValidTime(value.time)
        ? value.time
        : Number.isInteger(value.hour) && value.hour >= 0 && value.hour <= 23
          ? `${String(value.hour).padStart(2, '0')}:00`
          : '09:00',
    }
  } catch {
    return defaultReminder
  }
}

export function saveReminder(ownerId: string, reminder: ReminderSettings) {
  write(reminderStorageKey(ownerId), JSON.stringify(reminder))
}

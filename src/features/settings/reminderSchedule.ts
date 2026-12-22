export function daysUntil(dateKey: string, now: Date) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const due = Date.UTC(year, month - 1, day)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((due - today) / 86_400_000)
}

export function isReminderDate(dateKey: string, now: Date, advanceDays: number, repeatEveryDays: number) {
  const remaining = daysUntil(dateKey, now)
  return remaining >= 0 && remaining <= advanceDays
    && (advanceDays - remaining) % repeatEveryDays === 0
}

export function isReminderTime(now: Date, time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return now.getHours() * 60 + now.getMinutes() >= hour * 60 + minute
}

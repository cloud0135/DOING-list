import { useEffect, useState } from 'react'
import { useSettings } from '../features/settings/settingsContext'
import type { PalettePreference, ThemePreference } from '../features/settings/settingsContext'

const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
  { value: 'system', label: '시스템' },
]

const paletteOptions: { value: PalettePreference; label: string; color: string }[] = [
  { value: 'original', label: '기본', color: '#7f878f' },
  { value: 'rose', label: '로즈', color: '#b65d69' },
  { value: 'lemon', label: '레몬', color: '#d5b762' },
  { value: 'mint', label: '민트', color: '#76b795' },
  { value: 'sky', label: '스카이', color: '#78b8d2' },
  { value: 'lilac', label: '라일락', color: '#ab8bd1' },
]

function notificationPermission(): NotificationPermission | 'unsupported' {
  return 'Notification' in window && window.isSecureContext ? Notification.permission : 'unsupported'
}

function DayCountInput({ id, value, min, max, suffix, onChange }: {
  id: string
  value: number
  min: number
  max: number
  suffix: string
  onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState(String(value))

  function update(raw: string) {
    setDraft(raw)
    const number = Number(raw)
    if (raw !== '' && Number.isInteger(number) && number >= min && number <= max) onChange(number)
  }

  function finish() {
    const number = Number(draft)
    if (draft === '' || !Number.isFinite(number)) {
      setDraft(String(value))
      return
    }
    const next = Math.max(min, Math.min(max, Math.trunc(number)))
    setDraft(String(next))
    onChange(next)
  }

  return (
    <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 focus-within:border-accent">
      <input
        className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink outline-none"
        id={id}
        inputMode="numeric"
        max={max}
        min={min}
        onBlur={finish}
        onChange={(event) => update(event.target.value)}
        step={1}
        type="number"
        value={draft}
      />
      <span aria-hidden="true" className="shrink-0 text-sm text-muted">{suffix}</span>
    </div>
  )
}

export function SettingsPage() {
  const { theme, setTheme, palette, setPalette, reminder, setReminder } = useSettings()
  const [permission, setPermission] = useState(notificationPermission)
  const [permissionMessage, setPermissionMessage] = useState('')

  useEffect(() => {
    const update = () => setPermission(notificationPermission())
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  async function toggleReminder() {
    setPermissionMessage('')
    if (reminder.enabled && permission === 'granted') {
      setReminder({ ...reminder, enabled: false })
      return
    }
    if (permission === 'unsupported') {
      setPermissionMessage('이 브라우저 또는 연결 방식에서는 알림을 사용할 수 없어요.')
      return
    }
    const result = permission === 'granted' ? permission : await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      setReminder({ ...reminder, enabled: true })
    } else {
      setReminder({ ...reminder, enabled: false })
      setPermissionMessage('브라우저에서 알림이 차단됐어요. 브라우저 사이트 설정에서 알림을 허용해 주세요.')
    }
  }

  const active = reminder.enabled && permission === 'granted'

  return (
    <div className="mx-auto max-w-2xl pb-16 pt-8 sm:pt-12">
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-muted">DOING 환경 설정</p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">설정</h1>
        <p className="mt-2 text-sm leading-6 text-muted">화면과 마감 일정 알림을 원하는 방식으로 조정하세요.</p>
      </div>

      <section aria-labelledby="theme-heading" className="border-t border-line py-7">
        <div className="mb-5">
          <h2 className="text-base font-bold text-ink" id="theme-heading">테마</h2>
          <p className="mt-1 text-sm text-muted">시스템을 선택하면 기기의 화면 설정을 따릅니다.</p>
        </div>
        <div aria-label="테마 선택" className="grid grid-cols-3 gap-2" role="group">
          {themeOptions.map((option) => (
            <button
              aria-pressed={theme === option.value}
              className={`rounded-md border px-3 py-3 text-sm font-semibold transition-colors ${theme === option.value ? 'border-ink bg-ink text-on-solid' : 'border-line bg-surface text-ink hover:border-accent hover:bg-accent-soft'}`}
              key={option.value}
              onClick={() => setTheme(option.value)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="palette-heading" className="border-t border-line py-7">
        <div className="mb-5">
          <h2 className="text-base font-bold text-ink" id="palette-heading">색상 팔레트</h2>
          <p className="mt-1 text-sm leading-6 text-muted">마우스를 올렸을 때의 색과 그림자, Todo 동그라미, 완료 형광펜에 적용돼요. 기본은 기존 색을 유지합니다.</p>
        </div>
        <div aria-label="색상 팔레트 선택" className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group">
          {paletteOptions.map((option) => (
            <button
              aria-pressed={palette === option.value}
              className={`palette-hover flex items-center gap-2 rounded-md border px-3 py-3 text-sm font-semibold text-ink ${palette === option.value ? 'border-ink bg-accent-soft' : 'border-line bg-surface hover:border-accent hover:bg-accent-soft'}`}
              key={option.value}
              onClick={() => setPalette(option.value)}
              type="button"
            >
              <span aria-hidden="true" className="size-5 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: option.color }} />
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="reminder-heading" className="border-t border-line py-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-ink" id="reminder-heading">디데이 알림</h2>
            <p className="mt-1 text-sm leading-6 text-muted">완료하지 않은 Todo의 마감일을 알려드려요.</p>
          </div>
          <button
            aria-label={`디데이 알림 ${active ? '끄기' : '켜기'}`}
            aria-pressed={active}
            className={`relative mt-0.5 h-8 w-14 shrink-0 rounded-full border transition-colors ${active ? 'border-ink bg-ink' : 'border-line bg-surface-muted'}`}
            onClick={() => void toggleReminder()}
            type="button"
          >
            <span className={`absolute top-1 size-6 rounded-full shadow-sm transition-transform ${active ? 'left-7 bg-paper' : 'left-1 bg-surface'}`} />
          </button>
        </div>

        <p className="mt-3 text-xs font-semibold text-muted" role="status">
          {active ? '켜짐 · 브라우저 알림 허용됨' : permission === 'denied' ? '꺼짐 · 브라우저 알림 차단됨' : '꺼짐'}
        </p>
        {permissionMessage && <p className="mt-3 rounded-md border border-line bg-surface-muted px-3 py-2 text-sm text-ink" role="alert">{permissionMessage}</p>}

        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-ink" htmlFor="reminder-advance-days">알림 시작</label>
            <DayCountInput
              id="reminder-advance-days"
              max={3650}
              min={0}
              onChange={(advanceDays) => setReminder({ ...reminder, advanceDays })}
              suffix="일 전부터"
              value={reminder.advanceDays}
            />
            <p className="mt-2 text-xs leading-5 text-muted">마감일을 기준으로 입력하세요. 0일은 마감 당일입니다.</p>
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-ink" htmlFor="reminder-repeat-days">반복 주기</label>
            <DayCountInput
              id="reminder-repeat-days"
              max={3651}
              min={1}
              onChange={(repeatEveryDays) => setReminder({ ...reminder, repeatEveryDays })}
              suffix="일마다"
              value={reminder.repeatEveryDays}
            />
            <p className="mt-2 text-xs leading-5 text-muted">1일마다 매일, 2일마다 이틀에 한 번 알립니다.</p>
          </div>
          <label className="block sm:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-ink">알림 시간</span>
            <input
              className="w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink"
              onChange={(event) => {
                if (event.target.value) setReminder({ ...reminder, time: event.target.value })
              }}
              step={60}
              type="time"
              value={reminder.time}
            />
          </label>
        </div>

        <p className="mt-5 border-l-2 border-line pl-3 text-xs leading-5 text-muted">
          시작일을 포함해 입력한 간격으로 마감일까지 알립니다. Android 브라우저가 지원하면 알림을 확인할 때까지 알림창에 유지합니다. iOS는 시스템 정책에 따라 일반 알림으로 표시될 수 있으며, 앱을 완전히 닫은 상태의 서버 Push는 아직 지원하지 않습니다.
        </p>
      </section>
    </div>
  )
}

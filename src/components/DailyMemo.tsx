import { useCallback, useEffect, useRef, useState } from 'react'
import { MemoCalendarDialog } from './MemoCalendarDialog'
import { loadDailyMemo, loadMemoHistory, saveDailyMemo } from '../features/memos/memoStorage'

type MemoSaveStatus = 'idle' | 'saved' | 'error'

type DailyMemoProps = {
  accountCreatedAt?: string
  ownerId: string
  todayKey: string
}

export function DailyMemo({ accountCreatedAt, ownerId, todayKey }: DailyMemoProps) {
  const [memo, setMemo] = useState(() => loadDailyMemo(ownerId, todayKey))
  const [savedMemo, setSavedMemo] = useState(memo)
  const savedMemoRef = useRef(memo)
  const [saveStatus, setSaveStatus] = useState<MemoSaveStatus>('idle')
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const [history, setHistory] = useState(() => loadMemoHistory(ownerId))
  const openButtonRef = useRef<HTMLButtonElement>(null)
  const isDirty = memo !== savedMemo
  const accountStartDate = accountCreatedAt ? new Date(accountCreatedAt) : null
  const accountStartMonth = accountStartDate && !Number.isNaN(accountStartDate.getTime())
    ? `${accountStartDate.getFullYear()}-${String(accountStartDate.getMonth() + 1).padStart(2, '0')}`
    : null
  const earliestMonth = accountStartMonth ?? [...history.keys()].sort()[0]?.slice(0, 7) ?? todayKey.slice(0, 7)

  const saveMemo = useCallback((value: string) => {
    if (value === savedMemoRef.current) return
    try {
      saveDailyMemo(ownerId, todayKey, value)
      savedMemoRef.current = value
      setSavedMemo(value)
      setHistory(loadMemoHistory(ownerId))
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
    }
  }, [ownerId, todayKey])

  useEffect(() => {
    if (!isDirty) return
    const timer = window.setTimeout(() => saveMemo(memo), 700)
    return () => window.clearTimeout(timer)
  }, [isDirty, memo, saveMemo])

  function openCalendar() {
    setHistory(loadMemoHistory(ownerId))
    setIsCalendarOpen(true)
  }

  return (
    <section aria-label="오늘 메모" className="relative border-b border-line bg-surface px-3 py-3 sm:px-4">
      <label className="sr-only" htmlFor="daily-memo">오늘 메모</label>
      <textarea
        className="block h-20 w-full resize-y border-0 bg-transparent py-0 pr-12 text-sm leading-6 text-ink outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent sm:h-24"
        id="daily-memo"
        onBlur={() => saveMemo(memo)}
        onChange={(event) => {
          setMemo(event.target.value)
          setSaveStatus('idle')
        }}
        placeholder="오늘 메모"
        value={memo}
      />
      <button
        aria-label="메모 기록 달력 열기"
        className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-xl bg-surface text-ink hover:bg-button-hover sm:right-4"
        onClick={openCalendar}
        ref={openButtonRef}
        title="메모 기록 보기"
        type="button"
      >
        <svg aria-hidden="true" className="size-7" viewBox="0 0 32 32">
          <rect x="4" y="6" width="24" height="23" rx="6" fill="#f8e9ad" />
          <path d="M4 12a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v3H4Z" fill="#f2a1bd" />
          <rect x="10" y="3" width="3" height="7" rx="1.5" fill="#d2ccf8" />
          <rect x="19" y="3" width="3" height="7" rx="1.5" fill="#d2ccf8" />
          <circle cx="11" cy="21" r="2" fill="#b7dcf7" />
          <circle cx="20" cy="21" r="2" fill="#b7dcf7" />
        </svg>
      </button>
      <p aria-live="polite" className={`mt-1 text-xs ${saveStatus === 'error' ? 'text-ink' : 'text-muted'}`}>
        {saveStatus === 'error' ? '저장하지 못했어요. 다시 입력하거나 다른 곳을 눌러 재시도해 주세요.' : isDirty ? '자동 저장 중…' : saveStatus === 'saved' ? '자동 저장됨' : '입력하면 자동 저장돼요.'}
      </p>
      {isCalendarOpen && (
        <MemoCalendarDialog
          earliestMonth={earliestMonth}
          history={history}
          onClose={() => {
            setIsCalendarOpen(false)
            openButtonRef.current?.focus()
          }}
          todayKey={todayKey}
        />
      )}
    </section>
  )
}

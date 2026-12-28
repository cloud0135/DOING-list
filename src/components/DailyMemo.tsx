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
    <section aria-label="오늘 메모" className="border-b border-line bg-surface px-3 py-4 sm:px-4">
      <div className="flex items-start gap-3 sm:gap-4">
        <button
          aria-label="메모 기록 달력 열기"
          className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors hover:border-accent hover:bg-accent-soft"
          onClick={openCalendar}
          ref={openButtonRef}
          title="메모 기록 보기"
          type="button"
        >
          <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24">
            <path d="M7 3.5h8l3 3V20.5H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
            <path d="M14.5 3.5v4h3.5M8.5 11h6M8.5 14h6M8.5 17h4" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor="daily-memo">오늘 메모</label>
          <textarea
            className="h-32 w-full resize-y rounded-md border border-line bg-surface px-3 py-3 text-sm leading-6 text-ink outline-none transition-colors placeholder:text-muted focus:border-accent sm:h-36"
            id="daily-memo"
            onBlur={() => saveMemo(memo)}
            onChange={(event) => {
              setMemo(event.target.value)
              setSaveStatus('idle')
            }}
            placeholder="오늘 메모"
            value={memo}
          />
          <p aria-live="polite" className={`mt-2 text-xs ${saveStatus === 'error' ? 'text-ink' : 'text-muted'}`}>
            {saveStatus === 'error' ? '저장하지 못했어요. 다시 입력하거나 다른 곳을 눌러 재시도해 주세요.' : isDirty ? '자동 저장 중…' : saveStatus === 'saved' ? '자동 저장됨' : '입력하면 자동 저장돼요.'}
          </p>
        </div>
      </div>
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

import { useEffect, useRef, useState } from 'react'
import { TodoCategoryIcon } from './TodoCategoryIcon'

type MemoCalendarDialogProps = {
  history: Map<string, string>
  earliestMonth: string
  onClose: () => void
  todayKey: string
}

const weekdayLabels = ['월', '화', '수', '목', '금', '토', '일']

function monthOf(dateKey: string) {
  return dateKey.slice(0, 7)
}

function shiftMonth(monthKey: string, delta: number) {
  const [year, month] = monthKey.split('-').map(Number)
  const date = new Date(year, month - 1 + delta, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function dateOf(monthKey: string, day: number) {
  return `${monthKey}-${String(day).padStart(2, '0')}`
}

export function MemoCalendarDialog({ history, earliestMonth, onClose, todayKey }: MemoCalendarDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const memoRef = useRef<HTMLDivElement>(null)
  const [visibleMonth, setVisibleMonth] = useState(() => monthOf(todayKey))
  const [selectedDate, setSelectedDate] = useState<string | null>(todayKey)
  const [isMemoInView, setIsMemoInView] = useState(false)
  const [year, month] = visibleMonth.split('-').map(Number)
  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const dayCount = new Date(year, month, 0).getDate()
  const days = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: dayCount }, (_, index) => index + 1),
  ]
  const minimumMonth = earliestMonth > monthOf(todayKey) ? monthOf(todayKey) : earliestMonth

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
  }, [])

  function changeMonth(delta: number) {
    setVisibleMonth(shiftMonth(visibleMonth, delta))
    setSelectedDate(null)
    setIsMemoInView(false)
    window.requestAnimationFrame(() => dialogRef.current?.scrollTo({ top: 0, behavior: 'auto' }))
  }

  function selectDate(dateKey: string) {
    setSelectedDate(dateKey)
    setIsMemoInView(true)
    window.requestAnimationFrame(() => {
      const dialog = dialogRef.current
      const memo = memoRef.current
      if (!dialog || !memo) return

      const memoTop = memo.getBoundingClientRect().top - dialog.getBoundingClientRect().top
      const visibleMemoHeight = Math.min(memo.getBoundingClientRect().height, 160)
      const centeredTop = dialog.scrollTop + memoTop - (dialog.clientHeight - visibleMemoHeight) / 2
      dialog.scrollTo({
        top: centeredTop,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
    })
  }

  return (
    <dialog
      aria-labelledby="memo-calendar-title"
      className="memo-calendar-dialog w-[min(34rem,calc(100vw-1.5rem))] max-h-[90dvh] overflow-y-auto rounded-[24px] border border-line bg-paper p-0 text-ink shadow-[0_24px_70px_rgb(39_44_49_/_0.16)]"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}
      onClose={onClose}
      ref={dialogRef}
    >
      <div className={`p-4 sm:p-6 ${isMemoInView ? 'pb-[45dvh] sm:pb-[45dvh]' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <TodoCategoryIcon className="mt-0.5 size-6 shrink-0" slot={10} />
            <div>
              <h2 className="text-lg font-bold" id="memo-calendar-title">메모 기록</h2>
              <p className="mt-1 text-xs text-muted">날짜를 누르면 그날의 메모를 볼 수 있어요.</p>
            </div>
          </div>
          <button
            aria-label="메모 달력 닫기"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-xl leading-none hover:bg-button-hover"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            ×
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between gap-2 rounded-2xl bg-accent-soft/40 px-2 py-2">
          <button
            aria-label="이전 달"
            className="flex size-8 items-center justify-center rounded-full bg-paper text-lg hover:shadow-sm disabled:cursor-default disabled:opacity-35"
            disabled={visibleMonth <= minimumMonth}
            onClick={() => changeMonth(-1)}
            type="button"
          >
            ‹
          </button>
          <p aria-live="polite" className="font-bold tracking-tight">{year}년 {month}월</p>
          <button
            aria-label="다음 달"
            className="flex size-8 items-center justify-center rounded-full bg-paper text-lg hover:shadow-sm disabled:cursor-default disabled:opacity-35"
            disabled={visibleMonth >= monthOf(todayKey)}
            onClick={() => changeMonth(1)}
            type="button"
          >
            ›
          </button>
        </div>

        <div aria-label={`${year}년 ${month}월 메모 달력`} className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
          {weekdayLabels.map((label) => (
            <span className="py-1 text-center text-xs font-medium text-muted" key={label}>{label}</span>
          ))}
          {days.map((day, index) => {
            if (day === null) return <span aria-hidden="true" key={`empty-${index}`} />
            const dateKey = dateOf(visibleMonth, day)
            const hasMemo = history.has(dateKey)
            const isSelected = selectedDate === dateKey
            const isToday = dateKey === todayKey
            return (
              <button
                aria-label={`${year}년 ${month}월 ${day}일${isToday ? ', 오늘' : ''}${hasMemo ? ', 메모 있음' : ''}`}
                aria-pressed={isSelected}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border text-sm transition-[background-color,box-shadow] sm:min-h-14 ${isSelected ? 'border-accent/35 bg-accent-soft text-ink shadow-sm' : isToday ? 'border-line bg-paper text-ink' : 'border-transparent bg-line/15 text-ink hover:bg-button-hover/55'}`}
                key={dateKey}
                onClick={() => selectDate(dateKey)}
                type="button"
              >
                <span className={isToday ? 'font-bold' : ''}>{day}</span>
                <span aria-hidden="true" className={`size-1.5 rounded-full ${hasMemo ? 'bg-[#f2a1bd]' : 'bg-transparent'}`} />
              </button>
            )
          })}
        </div>

        <div aria-live="polite" className="mt-5 min-h-24 rounded-2xl bg-accent-soft/35 p-4" ref={memoRef}>
          {selectedDate ? (
            <>
              <h3 className="text-sm font-semibold">{Number(selectedDate.slice(5, 7))}월 {Number(selectedDate.slice(8, 10))}일 메모</h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                {history.get(selectedDate) ?? '이 날에 저장된 메모가 없어요.'}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">날짜를 선택하면 메모가 여기에 표시돼요.</p>
          )}
        </div>
      </div>
    </dialog>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { DailyMemo } from '../components/DailyMemo'
import { GitHubContributionCalendar } from '../components/GitHubContributionCalendar'
import { PlannerCheckbox } from '../components/PlannerCheckbox'
import { TodoIconPicker } from '../components/TodoIconPicker'
import { useAuth } from '../features/auth/authContext'
import { useTodos } from '../features/todos/todoContext'
import { compareDeadlines, compareTitles, dDayLabel, getProgress, isDeadlineOverdue, isTodoComplete, localDateKey } from '../features/todos/todoData'
import { markerToneForTodo } from '../features/todos/markerTone'
import { loadTodoIconSlots, saveTodoIconSlots } from '../features/todos/todoIconStorage'

type SortBy = 'deadline' | 'name'

export function HomePage() {
  const { user } = useAuth()
  const { todos, toggleChecklistItem, toggleTodoCompleted } = useTodos()
  const [sortBy, setSortBy] = useState<SortBy>('deadline')
  const [slideIndex, setSlideIndex] = useState(0)
  const [expandedTodoIds, setExpandedTodoIds] = useState<string[]>([])
  const [iconSlots, setIconSlots] = useState(loadTodoIconSlots)
  const [iconPickerTodoId, setIconPickerTodoId] = useState<string | null>(null)
  const [iconSaveError, setIconSaveError] = useState('')
  const pointerStartX = useRef<number | null>(null)
  const [todayKey, setTodayKey] = useState(() => localDateKey())

  useEffect(() => {
    const updateToday = () => setTodayKey(localDateKey())
    const timer = window.setInterval(updateToday, 60_000)
    document.addEventListener('visibilitychange', updateToday)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', updateToday)
    }
  }, [])

  const todayDate = new Date(`${todayKey}T12:00:00`)
  const todayLabel = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full' }).format(todayDate)
  const weekdayLabel = new Intl.DateTimeFormat('ko-KR', { weekday: 'long' }).format(todayDate)
  const memoOwnerId = user?.id ?? 'guest'

  const deadlineItems = todos
    .filter((todo) => !isTodoComplete(todo) && todo.dueDate !== null && !isDeadlineOverdue(todo, todayKey))
    .sort((a, b) => compareDeadlines(a, b, todayKey))
  const activeSlide = Math.min(slideIndex, Math.max(0, deadlineItems.length - 1))
  const visibleTodos = [...todos].sort((a, b) => {
    if (sortBy === 'deadline') return compareDeadlines(a, b, todayKey)
    const aIsOverdue = isDeadlineOverdue(a, todayKey)
    const bIsOverdue = isDeadlineOverdue(b, todayKey)
    if (aIsOverdue !== bIsOverdue) return aIsOverdue ? 1 : -1
    return compareTitles(a, b)
  })
  const remainingCount = todos.filter((todo) => !isTodoComplete(todo)).length
  const iconPickerTodo = todos.find((todo) => todo.id === iconPickerTodoId)

  function selectIconSlot(todoId: string, slot: number) {
    const next = { ...iconSlots, [todoId]: slot }
    if (!saveTodoIconSlots(next)) {
      setIconSaveError('아이콘 선택을 이 브라우저에 저장하지 못했어요.')
      return
    }
    setIconSlots(next)
    setIconSaveError('')
  }

  function handleSwipeEnd(clientX: number) {
    if (pointerStartX.current === null) return
    const distance = pointerStartX.current - clientX
    pointerStartX.current = null

    if (Math.abs(distance) < 40) return
    setSlideIndex((current) => Math.max(0, Math.min(current + (distance > 0 ? 1 : -1), deadlineItems.length - 1)))
  }

  function toggleExpanded(todoId: string) {
    setExpandedTodoIds((current) => (
      current.includes(todoId) ? current.filter((id) => id !== todoId) : [...current, todoId]
    ))
  }

  return (
    <div className="pb-6 lg:pb-8">
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-4 bg-paper py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:gap-5 sm:py-5">
        <section aria-label="오늘 날짜" className="relative flex min-w-0 items-end border-y border-line px-3 py-3 sm:px-4">
          <p className="absolute -top-[0.6em] left-3 bg-paper px-1 text-[9px] font-bold uppercase tracking-[0.16em] text-muted sm:left-4 sm:text-[10px]">Year / Month / Day</p>
          <time aria-label={todayLabel} className="flex items-baseline gap-x-1 text-ink sm:gap-x-2" dateTime={todayKey}>
            <span aria-hidden="true" className="whitespace-nowrap font-sans text-[clamp(1.6rem,4vw,2.8rem)] font-black leading-none tracking-[-0.085em] tabular-nums">
              {todayKey.replaceAll('-', '')}
            </span>
            <span aria-hidden="true" className="shrink-0 whitespace-nowrap text-xs font-bold sm:text-sm">{weekdayLabel}</span>
          </time>
        </section>

        <section aria-labelledby="deadline-summary-heading" className="relative flex min-w-0 flex-col justify-end border-y border-line px-3 py-3 sm:px-4">
          <p className="absolute -top-[0.6em] left-3 bg-paper px-1 text-[9px] font-bold uppercase tracking-[0.16em] text-muted sm:left-4 sm:text-[10px]">D-DAY</p>
          <div className="flex items-center justify-between gap-2">
            <h1 aria-live="polite" className="truncate text-xs font-semibold text-ink sm:text-sm" id="deadline-summary-heading" title={deadlineItems[activeSlide]?.title}>
              {deadlineItems[activeSlide]?.title ?? '마감 일정 없음'}
            </h1>
            {deadlineItems.length > 1 && (
              <div className="flex shrink-0 items-center gap-1">
                <button aria-label="이전 마감 일정" className="rounded-sm px-1 text-lg leading-none text-ink hover:bg-accent-soft disabled:opacity-30" disabled={activeSlide === 0} onClick={() => setSlideIndex(activeSlide - 1)} type="button">‹</button>
                <span aria-live="polite" className="text-[10px] tabular-nums text-muted">{activeSlide + 1}/{deadlineItems.length}</span>
                <button aria-label="다음 마감 일정" className="rounded-sm px-1 text-lg leading-none text-ink hover:bg-accent-soft disabled:opacity-30" disabled={activeSlide === deadlineItems.length - 1} onClick={() => setSlideIndex(activeSlide + 1)} type="button">›</button>
              </div>
            )}
          </div>
          {deadlineItems.length > 0 ? (
            <div
              aria-label="마감 일정 슬라이드"
              className="cursor-grab overflow-hidden select-none touch-pan-y active:cursor-grabbing"
              onPointerCancel={() => { pointerStartX.current = null }}
              onPointerDown={(event) => {
                pointerStartX.current = event.clientX
                event.currentTarget.setPointerCapture(event.pointerId)
              }}
              onPointerUp={(event) => handleSwipeEnd(event.clientX)}
            >
              <div className="flex transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${activeSlide * 100}%)` }}>
                {deadlineItems.map((todo, index) => (
                  <div aria-hidden={index !== activeSlide} className="w-full shrink-0" key={todo.id}>
                    <div className="flex items-baseline">
                      <span className="text-2xl font-black leading-none tracking-tight text-ink sm:text-3xl">{dDayLabel(todo.dueDate!)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs leading-5 text-muted sm:text-sm">예정된 마감 일정이 없어요.</p>
          )}
        </section>
      </div>

      <DailyMemo accountCreatedAt={user?.created_at} key={`${memoOwnerId}:${todayKey}`} ownerId={memoOwnerId} todayKey={todayKey} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-0">
        <section aria-labelledby="todo-list-heading" className="lg:pr-12">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-line pb-3">
            <h2 className="shrink-0 text-lg font-semibold tracking-[-0.04em] text-ink sm:text-xl" id="todo-list-heading">Todo 목록</h2>
            <label className="flex items-center gap-1 justify-self-center text-xs font-medium text-ink sm:gap-2 sm:text-sm" htmlFor="todo-sort">
              정렬
              <select
                className="rounded-md border border-line bg-surface px-2 py-1.5 text-xs text-ink sm:px-3 sm:py-2 sm:text-sm"
                id="todo-sort"
                onChange={(event) => setSortBy(event.target.value as SortBy)}
                value={sortBy}
              >
                <option value="deadline">마감일순</option>
                <option value="name">이름순</option>
              </select>
            </label>
            <Link
              aria-label="Todo 추가"
              className="palette-hover flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-2xl leading-none text-ink hover:border-accent hover:bg-accent-soft active:translate-y-px"
              to="/todos/new"
            >
              +
            </Link>
          </div>

          <ul className="divide-y divide-line border-b border-line">
            {visibleTodos.map((todo) => {
              const progress = getProgress(todo)
              const isExpanded = expandedTodoIds.includes(todo.id)
              const isOverdue = isDeadlineOverdue(todo, todayKey)
              const markerTone = markerToneForTodo(todo.id)

              return (
                <li className={`palette-hover overflow-hidden hover:bg-accent-soft/45 ${todo.isCompleted || isOverdue ? 'bg-surface-muted/65' : 'bg-surface'}`} key={todo.id}>
                  <div className="relative">
                    <Link
                      aria-label={`${todo.title} 상세 페이지 보기`}
                      className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
                      to={`/todos/${todo.id}`}
                    />
                    <div className="px-2 py-2 sm:px-4">
                      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-x-2 gap-y-1 sm:gap-x-3">
                        <button
                          aria-label={`${todo.title} 아이콘 선택`}
                          className="palette-hover relative z-20 row-span-3 flex size-10 self-start items-center justify-center rounded-md border-2 border-dashed border-button-outline bg-paper text-sm font-bold text-accent hover:bg-accent-soft"
                          onClick={() => setIconPickerTodoId(todo.id)}
                          title="아이콘 선택"
                          type="button"
                        >
                          {iconSlots[todo.id] ? String(iconSlots[todo.id]).padStart(2, '0') : '+'}
                        </button>
                        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                          <p className="min-w-0 font-medium text-ink">
                            <span className={todo.isCompleted ? `checklist-highlight ${markerTone}` : ''}>{todo.title}</span>
                          </p>
                          {todo.dueDate ? (
                            <time className="shrink-0 text-base font-bold text-ink" dateTime={todo.dueDate}>{dDayLabel(todo.dueDate)}</time>
                          ) : (
                            <span className="shrink-0 text-xs text-muted">마감일 없음</span>
                          )}
                        </div>
                        <div className="relative z-20 justify-self-center">
                          <PlannerCheckbox
                            checked={todo.isCompleted}
                            id={`todo-complete-${todo.id}`}
                            label={`${todo.title} ${todo.isCompleted ? '완료 취소' : '완료'}`}
                            onChange={() => { void toggleTodoCompleted(todo.id).catch(() => undefined) }}
                            isTodoToggle
                            size="small"
                            todoId={todo.id}
                          />
                        </div>
                        <div
                          aria-label={`${todo.title} 진행률`}
                          aria-valuemax={100}
                          aria-valuemin={0}
                          aria-valuenow={progress.percent}
                          className="h-2.5 w-full overflow-hidden rounded-full bg-line"
                          role="progressbar"
                        >
                          <div className="h-full rounded-full bg-accent" style={{ width: `${progress.percent}%` }} />
                        </div>
                        <p className="justify-self-center whitespace-nowrap text-[11px] font-medium tabular-nums text-muted">{progress.completed}/{progress.total}</p>
                        <Link
                          className="palette-hover relative z-20 inline-flex max-w-full justify-self-start rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink hover:border-accent hover:bg-accent-soft sm:text-sm"
                          to={`/repositories/${todo.id}`}
                        >
                          <span className="truncate">{todo.repository?.name ?? '레포 연결 전'}</span>
                        </Link>
                        <button
                          aria-controls={isExpanded ? `todo-checklist-${todo.id}` : undefined}
                          aria-expanded={isExpanded}
                          aria-label={`${todo.title} 하위 체크리스트 ${isExpanded ? '접기' : '펼치기'}`}
                          className="palette-hover relative z-20 flex size-8 items-center justify-center justify-self-center rounded-md border border-line bg-surface text-ink hover:border-accent hover:bg-accent-soft"
                          onClick={() => toggleExpanded(todo.id)}
                          type="button"
                        >
                          <svg aria-hidden="true" className={`size-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 18 18">
                            <path d="m3.5 6.5 5.5 5 5.5-5" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="border-t border-line bg-surface-muted/55 px-4 py-2" id={`todo-checklist-${todo.id}`}>
                      {todo.checklist.length > 0 ? (
                        <ol className="divide-y divide-line">
                          {todo.checklist.map((item) => (
                            <li className="flex items-center gap-2.5 py-1 text-[15px] text-ink" key={item.id}>
                              <label
                                className="min-w-0 flex-1 cursor-pointer !text-ink"
                                htmlFor={`home-check-${todo.id}-${item.id}`}
                              >
                                <span className={todo.isCompleted || item.completed ? `checklist-highlight ${markerTone}` : ''}>{item.title}</span>
                              </label>
                              <PlannerCheckbox
                                checked={item.completed}
                                id={`home-check-${todo.id}-${item.id}`}
                                label={`${item.title} 완료`}
                                onChange={() => { void toggleChecklistItem(todo.id, item.id).catch(() => undefined) }}
                                size="small"
                                todoId={todo.id}
                              />
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-sm text-muted">하위 체크리스트가 없어요.</p>
                      )}
                      <Link className="mt-4 inline-block text-xs font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-accent" to={`/todos/${todo.id}`}>
                        상세 화면 보기
                      </Link>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        <aside className="self-start border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <p className="text-sm font-semibold text-ink">작업 현황</p>
          <dl className="mt-5 grid grid-cols-2 divide-x divide-line border-y border-line">
            <div className="bg-surface-muted/45 p-4">
              <dt className="text-xs text-muted">전체</dt>
              <dd className="mt-1 text-2xl font-semibold text-ink">{todos.length}</dd>
            </div>
            <div className="bg-accent-soft/70 p-4">
              <dt className="text-xs text-ink">진행 중</dt>
              <dd className="mt-1 text-2xl font-semibold text-ink">{remainingCount}</dd>
            </div>
          </dl>

          <GitHubContributionCalendar />
        </aside>
      </div>
      {iconSaveError && <p className="mt-3 text-sm text-accent" role="alert">{iconSaveError}</p>}
      {iconPickerTodo && (
        <TodoIconPicker
          onClose={() => setIconPickerTodoId(null)}
          onSelect={(slot) => selectIconSlot(iconPickerTodo.id, slot)}
          selectedSlot={iconSlots[iconPickerTodo.id] ?? null}
          todoTitle={iconPickerTodo.title}
        />
      )}
    </div>
  )
}

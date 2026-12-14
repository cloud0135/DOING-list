import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { GitHubContributionCalendar } from '../components/GitHubContributionCalendar'
import { SewingButtonCheckbox } from '../components/SewingButtonCheckbox'
import { useAuth } from '../features/auth/authContext'
import { useTodos } from '../features/todos/todoContext'
import { compareDeadlines, compareTitles, dDayLabel, getProgress, isDeadlineOverdue, isTodoComplete, localDateKey } from '../features/todos/todoData'

type SortBy = 'deadline' | 'name'
type MemoSaveStatus = 'idle' | 'saved' | 'error'

const DAILY_MEMO_STORAGE_PREFIX = 'doing-list:daily-memo:v1'

function loadDailyMemo(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey) ?? ''
  } catch {
    return ''
  }
}

function DailyMemo({ storageKey }: { storageKey: string }) {
  const [memo, setMemo] = useState(() => loadDailyMemo(storageKey))
  const [savedMemo, setSavedMemo] = useState(memo)
  const [saveStatus, setSaveStatus] = useState<MemoSaveStatus>('idle')
  const isDirty = memo !== savedMemo

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      window.localStorage.setItem(storageKey, memo)
      setSavedMemo(memo)
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
    }
  }

  return (
    <section aria-label="오늘 메모" className="border-b border-line bg-white px-3 py-4 sm:px-4">
      <form onSubmit={handleSave}>
        <label className="sr-only" htmlFor="daily-memo">오늘 메모</label>
        <textarea
          className="h-32 w-full resize-y rounded-md border border-line bg-white px-3 py-3 text-sm leading-6 text-ink outline-none transition-colors placeholder:text-muted focus:border-accent sm:h-36"
          id="daily-memo"
          onChange={(event) => {
            setMemo(event.target.value)
            setSaveStatus('idle')
          }}
          placeholder="오늘 메모"
          value={memo}
        />
        <div className="mt-3 flex items-center justify-between gap-4">
          <p aria-live="polite" className={`text-xs ${saveStatus === 'error' ? 'text-ink' : 'text-muted'}`}>
            {saveStatus === 'saved' && !isDirty ? '저장됨' : saveStatus === 'error' ? '저장하지 못했어요.' : isDirty ? '저장 전' : ''}
          </p>
          <button
            className="shrink-0 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent active:translate-y-px disabled:cursor-default disabled:bg-line disabled:text-muted"
            disabled={!isDirty}
            type="submit"
          >
            저장
          </button>
        </div>
      </form>
    </section>
  )
}

export function HomePage() {
  const { user } = useAuth()
  const { todos, toggleChecklistItem, toggleTodoCompleted } = useTodos()
  const [sortBy, setSortBy] = useState<SortBy>('deadline')
  const [slideIndex, setSlideIndex] = useState(0)
  const [expandedTodoIds, setExpandedTodoIds] = useState<string[]>([])
  const pointerStartX = useRef<number | null>(null)
  const todayKey = localDateKey()
  const todayLabel = new Intl.DateTimeFormat('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(new Date())
  const memoStorageKey = `${DAILY_MEMO_STORAGE_PREFIX}:${user?.id ?? 'guest'}:${todayKey}`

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
      <section aria-labelledby="deadline-summary-heading" className="border-b border-line bg-white px-3 py-3 sm:px-4">
        <time className="mb-2 block text-xs font-medium text-muted" dateTime={todayKey}>오늘 {todayLabel}</time>
        <div className="flex items-center gap-3 sm:gap-5">
          <h1 className="shrink-0 text-sm font-semibold text-ink" id="deadline-summary-heading">마감 일정({deadlineItems.length})</h1>
          <div className="h-7 w-px shrink-0 bg-line" aria-hidden="true" />

          {deadlineItems.length > 0 ? (
            <>
              <button
                aria-label="이전 마감 일정"
                className="shrink-0 rounded-sm px-1.5 py-1 text-xl leading-none text-ink hover:bg-accent-soft disabled:cursor-default disabled:opacity-30"
                disabled={activeSlide === 0}
                onClick={() => setSlideIndex(activeSlide - 1)}
                type="button"
              >
                ‹
              </button>
              <div
                aria-label="마감 일정 슬라이드"
                className="min-w-0 flex-1 cursor-grab overflow-hidden select-none touch-pan-y active:cursor-grabbing"
                onPointerCancel={() => { pointerStartX.current = null }}
                onPointerDown={(event) => {
                  pointerStartX.current = event.clientX
                  event.currentTarget.setPointerCapture(event.pointerId)
                }}
                onPointerUp={(event) => handleSwipeEnd(event.clientX)}
              >
                <div
                  className="flex transition-transform duration-300 ease-out motion-reduce:transition-none"
                  style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                >
                  {deadlineItems.map((todo, index) => (
                    <div
                      aria-hidden={index !== activeSlide}
                      className="flex w-full shrink-0 items-center justify-between gap-3"
                      key={todo.id}
                    >
                      <span className="truncate text-sm font-medium text-ink">{todo.title}</span>
                      <span className="shrink-0 text-base font-bold text-accent">
                        {dDayLabel(todo.dueDate!)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                aria-label="다음 마감 일정"
                className="shrink-0 rounded-sm px-1.5 py-1 text-xl leading-none text-ink hover:bg-accent-soft disabled:cursor-default disabled:opacity-30"
                disabled={activeSlide === deadlineItems.length - 1}
                onClick={() => setSlideIndex(activeSlide + 1)}
                type="button"
              >
                ›
              </button>
              <span aria-live="polite" className="hidden shrink-0 text-xs text-muted sm:inline">
                {activeSlide + 1}/{deadlineItems.length}
              </span>
            </>
          ) : (
            <p className="min-w-0 flex-1 text-sm text-muted">예정된 마감 일정이 없어요.</p>
          )}
        </div>
      </section>

      <DailyMemo key={memoStorageKey} storageKey={memoStorageKey} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-0">
        <section aria-labelledby="todo-list-heading" className="lg:pr-12">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-line pb-3">
            <h2 className="shrink-0 text-lg font-semibold tracking-[-0.04em] text-ink sm:text-xl" id="todo-list-heading">Todo 목록</h2>
            <label className="flex items-center gap-1 justify-self-center text-xs font-medium text-ink sm:gap-2 sm:text-sm" htmlFor="todo-sort">
              정렬
              <select
                className="rounded-md border border-line bg-white px-2 py-1.5 text-xs text-ink sm:px-3 sm:py-2 sm:text-sm"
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
              className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-white text-2xl leading-none text-ink transition hover:border-accent hover:bg-accent-soft active:translate-y-px"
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

              return (
                <li className={`overflow-hidden transition-colors hover:bg-accent-soft/45 ${todo.isCompleted || isOverdue ? 'bg-surface-muted/65' : 'bg-white'}`} key={todo.id}>
                  <div className="relative">
                    <Link
                      aria-label={`${todo.title} 상세 페이지 보기`}
                      className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
                      to={`/todos/${todo.id}`}
                    />
                    <div className="px-2 py-5 sm:px-4">
                      <div className="flex items-start gap-3">
                        <div className="relative z-20 shrink-0">
                          <SewingButtonCheckbox
                            checked={todo.isCompleted}
                            id={`todo-complete-${todo.id}`}
                            itemIndex={0}
                            label={`${todo.title} ${todo.isCompleted ? '완료 취소' : '완료'}`}
                            onChange={() => { void toggleTodoCompleted(todo.id).catch(() => undefined) }}
                            isTodoToggle
                            size="small"
                            todoId={todo.id}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <p className={`min-w-0 font-medium ${todo.isCompleted ? 'text-muted line-through' : 'text-ink'}`}>{todo.title}</p>
                            {todo.dueDate ? (
                              <time className={`shrink-0 text-base font-bold ${isOverdue ? 'text-muted' : 'text-accent'}`} dateTime={todo.dueDate}>
                                {dDayLabel(todo.dueDate)}
                              </time>
                            ) : (
                              <span className="shrink-0 text-xs text-muted">마감일 없음</span>
                            )}
                          </div>
                          <Link
                            className="relative z-20 mt-2 inline-flex max-w-full rounded-md border border-line px-3.5 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft"
                            to={`/repositories/${todo.id}`}
                          >
                            <span className="truncate">{todo.repository?.name ?? '레포 연결 전'}</span>
                          </Link>
                        </div>
                      </div>

                      <div className="mt-4 w-full">
                        <p className="mb-2 text-right text-xs font-medium text-muted">
                          {progress.completed}/{progress.total}
                        </p>
                        <div
                          aria-label={`${todo.title} 진행률`}
                          aria-valuemax={100}
                          aria-valuemin={0}
                          aria-valuenow={progress.percent}
                          className="h-3.5 w-full overflow-hidden rounded-full bg-line"
                          role="progressbar"
                        >
                          <div className="h-full rounded-full bg-accent" style={{ width: `${progress.percent}%` }} />
                        </div>
                      </div>

                      <div className="mt-4 flex items-end">
                        <button
                          aria-controls={isExpanded ? `todo-checklist-${todo.id}` : undefined}
                          aria-expanded={isExpanded}
                          aria-label={`${todo.title} 하위 체크리스트 ${isExpanded ? '접기' : '펼치기'}`}
                          className="relative z-20 flex size-8 items-center justify-center rounded-sm text-2xl leading-none text-ink hover:bg-accent-soft"
                          onClick={() => toggleExpanded(todo.id)}
                          type="button"
                        >
                          <span aria-hidden="true" className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>⌄</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="border-t border-line bg-surface-muted/55 px-4 py-4" id={`todo-checklist-${todo.id}`}>
                      {todo.checklist.length > 0 ? (
                        <ol className="divide-y divide-line">
                          {todo.checklist.map((item, index) => (
                            <li className="flex items-center gap-2.5 py-1 text-[15px] text-ink" key={item.id}>
                              <SewingButtonCheckbox
                                checked={item.completed}
                                id={`home-check-${todo.id}-${item.id}`}
                                itemIndex={index}
                                label={`${item.title} 완료`}
                                onChange={() => { void toggleChecklistItem(todo.id, item.id).catch(() => undefined) }}
                                size="small"
                                todoId={todo.id}
                              />
                              <label
                                className="min-w-0 cursor-pointer !text-[#111111]"
                                htmlFor={`home-check-${todo.id}-${item.id}`}
                              >
                                <span className={todo.isCompleted || item.completed ? 'checklist-highlight' : ''}>{item.title}</span>
                              </label>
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
    </div>
  )
}

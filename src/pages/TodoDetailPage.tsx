import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PlannerCheckbox } from '../components/PlannerCheckbox'
import { TodoCategoryIcon } from '../components/TodoCategoryIcon'
import { TodoIconPicker } from '../components/TodoIconPicker'
import { TrashIcon } from '../components/TrashIcon'
import { GitHubRepositoryPicker } from '../features/github/GitHubRepositoryPicker'
import { useTodos } from '../features/todos/todoContext'
import { dDayLabel, getProgress, nextCompletionMark } from '../features/todos/todoData'
import { markerToneForTodo, progressToneForTodo } from '../features/todos/markerTone'
import { loadTodoIconSlots, saveTodoIconSlots } from '../features/todos/todoIconStorage'
import type { ChecklistItem, Repository, TodoChanges } from '../features/todos/todoData'
import { NotFoundPage } from './NotFoundPage'

type EditDraft = TodoChanges & { todoId: string }
const moveButtonClass = 'flex size-8 items-center justify-center rounded-lg text-sm font-semibold text-muted hover:bg-button-hover hover:text-ink disabled:pointer-events-none disabled:opacity-30'

export function TodoDetailPage() {
  const { todoId } = useParams()
  const navigate = useNavigate()
  const { todos, syncStatus, updateTodo, deleteTodo, toggleTodoCompleted, toggleChecklistItem, setRepository } = useTodos()
  const [draft, setDraft] = useState<EditDraft | null>(null)
  const [newItemTitle, setNewItemTitle] = useState('')
  const [editError, setEditError] = useState('')
  const [isRepositoryPickerOpen, setIsRepositoryPickerOpen] = useState(false)
  const [isRepositoryUpdating, setIsRepositoryUpdating] = useState(false)
  const [isChecklistExpanded, setIsChecklistExpanded] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [iconSlots, setIconSlots] = useState(loadTodoIconSlots)
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false)
  const foundTodo = todos.find((item) => item.id === todoId)

  if (!foundTodo && (syncStatus === 'loading' || syncStatus === 'migrating')) {
    return <p className="py-16 text-center text-sm text-muted" role="status">Todo를 불러오고 있어요.</p>
  }
  if (!foundTodo) return <NotFoundPage />

  const todo = foundTodo
  const markerTone = markerToneForTodo(todo.id)
  const activeDraft = draft?.todoId === todo.id ? draft : null
  const visibleTodo = activeDraft ? { ...todo, ...activeDraft } : todo
  const progress = getProgress(visibleTodo)

  function updateDraft(changes: Partial<TodoChanges>) {
    setDraft((current) => current?.todoId === todo.id ? { ...current, ...changes } : current)
    setEditError('')
  }

  function updateDraftItem(itemId: string, changes: Partial<ChecklistItem>) {
    setDraft((current) => current?.todoId === todo.id ? {
      ...current,
      checklist: current.checklist.map((item) => item.id === itemId ? { ...item, ...changes } : item),
    } : current)
    setEditError('')
  }

  function moveDraftItem(itemId: string, direction: -1 | 1) {
    setDraft((current) => {
      if (current?.todoId !== todo.id) return current

      const index = current.checklist.findIndex((item) => item.id === itemId)
      const nextIndex = index + direction
      if (index < 0 || nextIndex < 0 || nextIndex >= current.checklist.length) return current

      const checklist = [...current.checklist]
      const item = checklist[index]
      checklist[index] = checklist[nextIndex]
      checklist[nextIndex] = item
      return { ...current, checklist }
    })
    setEditError('')
  }

  function handleAddChecklistItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newItemTitle.trim() || !activeDraft) return
    updateDraft({ checklist: [...activeDraft.checklist, { id: crypto.randomUUID(), title: newItemTitle.trim(), completed: false }] })
    setNewItemTitle('')
  }

  async function handleEditButton() {
    if (!activeDraft) {
      setIsChecklistExpanded(true)
      setDraft({
        todoId: todo.id,
        title: todo.title,
        dueDate: todo.dueDate,
        checklist: todo.checklist.map((item) => ({ ...item })),
      })
      setEditError('')
      return
    }

    if (!activeDraft.title.trim() || activeDraft.checklist.some((item) => !item.title.trim())) {
      setEditError('제목과 하위 항목을 모두 입력해 주세요.')
      return
    }

    setIsSaving(true)
    try {
      await updateTodo(todo.id, {
        title: activeDraft.title,
        dueDate: activeDraft.dueDate,
        checklist: newItemTitle.trim()
          ? [...activeDraft.checklist, { id: crypto.randomUUID(), title: newItemTitle.trim(), completed: false }]
          : activeDraft.checklist,
      })
      setNewItemTitle('')
      setDraft(null)
      setEditError('')
    } catch {
      setEditError('Todo 수정을 저장하지 못했어요. 다시 시도해 주세요.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(`“${todo.title}” Todo를 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)
    if (!confirmed) return

    setIsSaving(true)
    setEditError('')
    try {
      await deleteTodo(todo.id)
      navigate('/')
    } catch {
      setEditError('Todo를 삭제하지 못했어요. 다시 시도해 주세요.')
    } finally {
      setIsSaving(false)
    }
  }

  function runTodoAction(action: () => Promise<void>) {
    setEditError('')
    void action().catch(() => {
      setEditError('변경 내용을 저장하지 못했어요. 다시 시도해 주세요.')
    })
  }

  function handleBack() {
    const historyState = window.history.state as { idx?: number } | null

    if (typeof historyState?.idx === 'number' && historyState.idx > 0) {
      navigate(-1)
      return
    }

    navigate('/')
  }

  async function connectRepository(repository: Repository) {
    setIsRepositoryUpdating(true)
    setEditError('')
    try {
      await setRepository(todo.id, repository)
      setIsRepositoryPickerOpen(false)
    } catch {
      setEditError('리포지터리 연결 정보를 저장하지 못했어요. 다시 시도해 주세요.')
    } finally {
      setIsRepositoryUpdating(false)
    }
  }

  return (
    <div className="w-full pb-2 lg:pb-4">
      <header className="border-b border-line px-2 py-5 sm:px-4">
        <button
          aria-label="이전 화면으로 돌아가기"
          className="mb-4 inline-flex items-center gap-1 rounded-sm px-1 py-1 text-sm font-medium text-muted hover:bg-button-hover hover:text-ink active:translate-y-px"
          onClick={handleBack}
          type="button"
        >
          <span aria-hidden="true" className="text-lg leading-none">‹</span>
          <span>Todo 목록</span>
        </button>

        <div className="flex items-start gap-3">
          <button
            aria-label={`${todo.title} 아이콘 선택`}
            className={`flex size-10 shrink-0 items-center justify-center rounded-md text-sm font-bold text-accent ${iconSlots[todo.id] ? 'border-0 bg-transparent' : 'todo-icon-placeholder border border-dashed border-line bg-paper hover:bg-button-hover'}`}
            onClick={() => setIsIconPickerOpen(true)}
            type="button"
          >
            <TodoCategoryIcon className="size-9" slot={iconSlots[todo.id] ?? null} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {activeDraft ? (
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Todo 제목</span>
                  <input
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-base font-semibold text-ink outline-accent"
                    onChange={(event) => updateDraft({ title: event.target.value })}
                    type="text"
                    value={activeDraft.title}
                  />
                </label>
              ) : (
                <h1 className="min-w-0 text-base font-semibold text-ink">
                  <span className={todo.isCompleted ? `checklist-highlight ${markerTone}` : ''}>{todo.title}</span>
                </h1>
              )}

              {activeDraft ? (
                <label className="shrink-0">
                  <span className="sr-only">마감일</span>
                  <input
                    className="rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-ink outline-accent"
                    onChange={(event) => updateDraft({ dueDate: event.target.value || null })}
                    type="date"
                    value={activeDraft.dueDate ?? ''}
                  />
                </label>
              ) : todo.dueDate ? (
                <time className="shrink-0 text-base font-bold text-ink" dateTime={todo.dueDate}>{dDayLabel(todo.dueDate)}</time>
              ) : (
                <span className="shrink-0 text-xs text-muted">마감일 없음</span>
              )}
            </div>

            <div className="mt-2">
              {todo.repository ? (
                <Link
                  className="inline-flex max-w-full rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-button-hover"
                  to={`/repositories/${todo.id}`}
                >
                  <span className="truncate">{todo.repository.name}</span>
                </Link>
              ) : (
                <button
                  aria-expanded={isRepositoryPickerOpen}
                  className="rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-button-hover"
                  onClick={() => setIsRepositoryPickerOpen((current) => !current)}
                  type="button"
                >
                  레포 연결 전
                </button>
              )}
            </div>
          </div>
          <PlannerCheckbox
            checked={todo.isCompleted}
            mark={todo.mark}
            id={`todo-detail-complete-${todo.id}`}
            label={`${todo.title} 표시 변경`}
            onChange={() => runTodoAction(() => toggleTodoCompleted(todo.id))}
            size="small"
          />
        </div>

        <div className="mt-4">
          <p className="mb-2 text-right text-xs font-medium text-muted">{progress.completed}/{progress.total}</p>
          <div
            aria-label={`${visibleTodo.title} 진행률`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progress.percent}
            className="h-3.5 w-full overflow-hidden border-b border-line"
            role="progressbar"
          >
            <div className={`progress-marker h-full transition-[width] motion-reduce:transition-none ${progressToneForTodo(todo.id)}`} style={{ width: `${progress.percent}%` }} />
          </div>
        </div>

        <button
          aria-controls="todo-detail-checklist"
          aria-expanded={isChecklistExpanded}
          aria-label={`체크리스트 ${isChecklistExpanded ? '접기' : '펼치기'}`}
          className="mt-4 flex size-8 items-center justify-center rounded-md bg-surface text-ink hover:bg-button-hover"
          onClick={() => setIsChecklistExpanded((current) => !current)}
          type="button"
        >
          <svg aria-hidden="true" className={`size-4 transition-transform duration-200 ${isChecklistExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 18 18">
            <path d="m3.5 6.5 5.5 5 5.5-5" />
          </svg>
        </button>
      </header>

      {!todo.repository && isRepositoryPickerOpen && (
        <GitHubRepositoryPicker
          isUpdating={isRepositoryUpdating}
          linkedRepository={todo.repository}
          onSelect={(repository) => { void connectRepository(repository) }}
        />
      )}

      {isChecklistExpanded && (
        <section
          aria-label="체크리스트"
          className={`mt-6 rounded-md border border-line p-5 sm:p-6 ${activeDraft ? 'bg-surface-muted/55' : 'bg-surface'}`}
          id="todo-detail-checklist"
        >
        <ol className="divide-y divide-line">
          {visibleTodo.checklist.map((item, index) => (
            <li className="flex items-center gap-2.5 py-2" key={item.id}>
              {activeDraft ? (
                <>
                  <label className="sr-only" htmlFor={`edit-item-${item.id}`}>하위 항목 {index + 1}</label>
                  <input
                    className="min-w-0 flex-1 rounded-lg bg-surface px-3 py-2 text-[15px] text-ink outline-accent"
                    id={`edit-item-${item.id}`}
                    onChange={(event) => updateDraftItem(item.id, { title: event.target.value })}
                    type="text"
                    value={item.title}
                  />
                  <div className="flex shrink-0">
                    <button
                      aria-label={`${item.title || `하위 항목 ${index + 1}`} 위로 이동`}
                      className={moveButtonClass}
                      disabled={isSaving || index === 0}
                      onClick={() => moveDraftItem(item.id, -1)}
                      type="button"
                    >
                      <span aria-hidden="true">↑</span>
                    </button>
                    <button
                      aria-label={`${item.title || `하위 항목 ${index + 1}`} 아래로 이동`}
                      className={moveButtonClass}
                      disabled={isSaving || index === visibleTodo.checklist.length - 1}
                      onClick={() => moveDraftItem(item.id, 1)}
                      type="button"
                    >
                      <span aria-hidden="true">↓</span>
                    </button>
                  </div>
                  <button
                    aria-label={`${item.title || `하위 항목 ${index + 1}`} 삭제`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-button-hover hover:text-ink"
                    onClick={() => updateDraft({ checklist: activeDraft.checklist.filter((entry) => entry.id !== item.id) })}
                    type="button"
                  >
                    <TrashIcon />
                  </button>
                </>
              ) : (
                <label className="min-w-0 flex-1 cursor-pointer text-[15px] !text-ink" htmlFor={`check-item-${item.id}`}>
                  <span className={todo.isCompleted || item.completed ? `checklist-highlight ${markerTone}` : ''}>{item.title}</span>
                </label>
              )}
              <PlannerCheckbox
                checked={item.completed}
                mark={item.mark}
                id={`check-item-${item.id}`}
                label={`${item.title || `하위 항목 ${index + 1}`} 표시 변경`}
                onChange={() => activeDraft
                  ? (() => {
                    const mark = nextCompletionMark(item.mark ?? (item.completed ? 'check' : 'none'))
                    updateDraftItem(item.id, { mark, completed: mark === 'check' })
                  })()
                  : runTodoAction(() => toggleChecklistItem(todo.id, item.id))}
                size="small"
              />
            </li>
          ))}
        </ol>
        {visibleTodo.checklist.length === 0 && (
          <p className="py-4 text-sm text-muted">하위 체크리스트가 없어요.</p>
        )}

        {activeDraft && (
          <form className="flex flex-wrap gap-2 pt-4" onSubmit={handleAddChecklistItem}>
            <label className="sr-only" htmlFor="new-checklist-item">하위 체크리스트 항목</label>
            <input
              className="min-w-0 flex-1 rounded-lg bg-surface px-3 py-2 text-sm text-ink outline-accent"
              id="new-checklist-item"
              onChange={(event) => setNewItemTitle(event.target.value)}
              placeholder="하위 항목 추가"
              required
              type="text"
              value={newItemTitle}
            />
            <button className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-button-hover" type="submit">추가</button>
          </form>
        )}
        </section>
      )}

      <div className="mt-5 flex items-center justify-end gap-2">
        <div className="flex items-center gap-2">
          {activeDraft && (
            <button
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-button-hover hover:text-ink"
              onClick={() => {
                setDraft(null)
                setNewItemTitle('')
                setEditError('')
              }}
              type="button"
            >
              취소
            </button>
          )}
          <button
            className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-button-hover"
            disabled={isSaving}
            onClick={() => { void handleEditButton() }}
            type="button"
          >
            {isSaving ? '저장 중…' : activeDraft ? '수정 완료' : '수정'}
          </button>
        </div>
      </div>
      {editError && <p className="mt-3 text-sm font-medium text-accent" role="alert">{editError}</p>}
      {!activeDraft && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <button
            className="rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-button-hover"
            disabled={isSaving}
            onClick={() => { void handleDelete() }}
            type="button"
          >
            Todo 삭제
          </button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              aria-pressed={(todo.mark ?? (todo.isCompleted ? 'check' : 'none')) !== 'none'}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${todo.isCompleted ? 'border border-line bg-surface text-ink hover:bg-button-hover' : 'bg-ink text-on-solid hover:bg-accent'}`}
              disabled={isSaving}
              onClick={() => runTodoAction(() => toggleTodoCompleted(todo.id))}
              type="button"
            >
              {(todo.mark ?? (todo.isCompleted ? 'check' : 'none')) === 'check' ? 'X 표시' : todo.mark === 'cross' ? '표시 지우기' : 'Todo 완료'}
            </button>
          </div>
        </div>
      )}
      {isIconPickerOpen && (
        <TodoIconPicker
          onClose={() => setIsIconPickerOpen(false)}
          onSelect={(slot) => {
            const next = { ...iconSlots, [todo.id]: slot }
            if (!saveTodoIconSlots(next)) {
              setEditError('아이콘 선택을 이 브라우저에 저장하지 못했어요.')
              return
            }
            setIconSlots(next)
            setEditError('')
          }}
          selectedSlot={iconSlots[todo.id] ?? null}
        />
      )}
    </div>
  )
}

import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SewingButtonCheckbox } from '../components/SewingButtonCheckbox'
import { TrashIcon } from '../components/TrashIcon'
import { GitHubRepositoryPicker } from '../features/github/GitHubRepositoryPicker'
import { checkRepositoryProgress } from '../features/github/repositoryAnalysisApi'
import { useRepositoryAnalysis } from '../features/github/repositoryAnalysisContext'
import { useTodos } from '../features/todos/todoContext'
import { dDayLabel, getProgress } from '../features/todos/todoData'
import { markerToneForTodo } from '../features/todos/markerTone'
import type { ChecklistItem, Repository, TodoChanges } from '../features/todos/todoData'
import { NotFoundPage } from './NotFoundPage'

type EditDraft = TodoChanges & { todoId: string }
const moveButtonClass = 'flex size-8 items-center justify-center rounded-lg text-sm font-semibold text-muted hover:bg-accent-soft hover:text-ink disabled:pointer-events-none disabled:opacity-30'

export function TodoDetailPage() {
  const { todoId } = useParams()
  const navigate = useNavigate()
  const { todos, syncStatus, updateTodo, deleteTodo, toggleTodoCompleted, toggleChecklistItem, setRepository } = useTodos()
  const { startRepositoryAnalysis } = useRepositoryAnalysis()
  const [draft, setDraft] = useState<EditDraft | null>(null)
  const [newItemTitle, setNewItemTitle] = useState('')
  const [editError, setEditError] = useState('')
  const [isRepositoryPickerOpen, setIsRepositoryPickerOpen] = useState(false)
  const [isRepositoryUpdating, setIsRepositoryUpdating] = useState(false)
  const [isChecklistExpanded, setIsChecklistExpanded] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isRepositoryRefreshing, setIsRepositoryRefreshing] = useState(false)
  const [repositoryRefreshMessage, setRepositoryRefreshMessage] = useState('')
  const [repositoryRefreshError, setRepositoryRefreshError] = useState('')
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
  const repositoryRefreshPanelTitle = isRepositoryRefreshing
    ? `${todo.repository?.name ?? '레포'} 갱신 중`
    : repositoryRefreshError
      ? `${todo.repository?.name ?? '레포'} 갱신 오류`
      : `${todo.repository?.name ?? '레포'} 갱신 종료`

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

  async function handleRepositoryRefresh() {
    if (!todo.repository || todo.checklist.length === 0 || isRepositoryRefreshing) return

    setIsRepositoryRefreshing(true)
    setRepositoryRefreshMessage('레포 파일을 확인하고 있어요.')
    setRepositoryRefreshError('')
    try {
      const result = await checkRepositoryProgress(
        todo.repository,
        todo.checklist.map(({ id, title }) => ({ id, title })),
        new AbortController().signal,
      )
      const completedIds = new Set(result.completedItemIds)
      const newlyCompleted = todo.checklist.filter((item) => !item.completed && completedIds.has(item.id)).length

      if (newlyCompleted > 0) {
        await updateTodo(todo.id, {
          title: todo.title,
          dueDate: todo.dueDate,
          checklist: todo.checklist.map((item) => completedIds.has(item.id) ? { ...item, completed: true } : item),
        })
      }

      if (result.matched === 0) {
        setRepositoryRefreshMessage('체크리스트와 연결할 파일을 찾지 못했어요.')
      } else if (newlyCompleted === 0) {
        setRepositoryRefreshMessage(`${result.matched}단계의 연결 파일을 확인했지만 새로 완료된 단계는 없어요.`)
      } else {
        const unmatchedMessage = result.unmatched > 0 ? ` ${result.unmatched}단계는 연결 파일을 찾지 못했어요.` : ''
        setRepositoryRefreshMessage(`${newlyCompleted}단계를 자동 완료했어요.${unmatchedMessage}`)
      }
    } catch (error) {
      setRepositoryRefreshMessage('')
      setRepositoryRefreshError(error instanceof Error ? error.message : '레포 진행 상태를 확인하지 못했어요.')
    } finally {
      setIsRepositoryRefreshing(false)
    }
  }

  async function connectRepository(repository: Repository) {
    setIsRepositoryUpdating(true)
    setEditError('')
    try {
      await setRepository(todo.id, repository)
      setIsRepositoryPickerOpen(false)
      startRepositoryAnalysis(todo.id, repository)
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
          className="mb-4 inline-flex items-center gap-1 rounded-sm px-1 py-1 text-sm font-medium text-muted hover:bg-accent-soft hover:text-ink active:translate-y-px"
          onClick={handleBack}
          type="button"
        >
          <span aria-hidden="true" className="text-lg leading-none">‹</span>
          <span>Todo 목록</span>
        </button>

        <div className="flex items-start gap-3">
          <SewingButtonCheckbox
            checked={todo.isCompleted}
            id={`todo-detail-complete-${todo.id}`}
            itemIndex={0}
            label={`${todo.title} ${todo.isCompleted ? '완료 취소' : '완료'}`}
            onChange={() => runTodoAction(() => toggleTodoCompleted(todo.id))}
            isTodoToggle
            size="small"
            todoId={todo.id}
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {activeDraft ? (
                <label className="min-w-[12rem] flex-1">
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
                <time className="shrink-0 text-base font-bold text-accent" dateTime={todo.dueDate}>{dDayLabel(todo.dueDate)}</time>
              ) : (
                <span className="shrink-0 text-xs text-muted">마감일 없음</span>
              )}
            </div>

            <div className="mt-2">
              {todo.repository ? (
                <Link
                  className="inline-flex max-w-full rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft"
                  to={`/repositories/${todo.id}`}
                >
                  <span className="truncate">{todo.repository.name}</span>
                </Link>
              ) : (
                <button
                  aria-expanded={isRepositoryPickerOpen}
                  className="rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft"
                  onClick={() => setIsRepositoryPickerOpen((current) => !current)}
                  type="button"
                >
                  레포 연결 전
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-right text-xs font-medium text-muted">{progress.completed}/{progress.total}</p>
          <div
            aria-label={`${visibleTodo.title} 진행률`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progress.percent}
            className="h-3.5 w-full overflow-hidden rounded-full bg-line"
            role="progressbar"
          >
            <div className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none" style={{ width: `${progress.percent}%` }} />
          </div>
        </div>

        <button
          aria-controls="todo-detail-checklist"
          aria-expanded={isChecklistExpanded}
          aria-label={`체크리스트 ${isChecklistExpanded ? '접기' : '펼치기'}`}
          className="mt-4 flex size-8 items-center justify-center rounded-sm text-2xl leading-none text-ink hover:bg-accent-soft"
          onClick={() => setIsChecklistExpanded((current) => !current)}
          type="button"
        >
          <span aria-hidden="true" className={`transition-transform duration-200 ${isChecklistExpanded ? 'rotate-180' : ''}`}>⌄</span>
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
              <SewingButtonCheckbox
                checked={item.completed}
                id={`check-item-${item.id}`}
                itemIndex={index}
                label={`${item.title || `하위 항목 ${index + 1}`} 완료`}
                onChange={() => activeDraft
                  ? updateDraftItem(item.id, { completed: !item.completed })
                  : runTodoAction(() => toggleChecklistItem(todo.id, item.id))}
                size="small"
                todoId={todo.id}
              />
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
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-accent-soft hover:text-ink"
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
            <button className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft" type="submit">추가</button>
          </form>
        )}
        </section>
      )}

      <div className="mt-5 flex items-center justify-end gap-2">
        <div className="flex items-center gap-2">
          {activeDraft && (
            <button
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-accent-soft hover:text-ink"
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
            className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft"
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
            className="rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-accent-soft"
            disabled={isSaving}
            onClick={() => { void handleDelete() }}
            type="button"
          >
            Todo 삭제
          </button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              aria-describedby={repositoryRefreshError ? 'repository-refresh-error' : repositoryRefreshMessage ? 'repository-refresh-status' : undefined}
              className="rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent hover:bg-accent-soft active:translate-y-px disabled:cursor-default disabled:opacity-50"
              disabled={isSaving || isRepositoryRefreshing || todo.isCompleted || !todo.repository || todo.checklist.length === 0}
              onClick={() => { void handleRepositoryRefresh() }}
              title={!todo.repository ? '레포를 먼저 연결해 주세요.' : todo.checklist.length === 0 ? '확인할 하위 목록이 없어요.' : undefined}
              type="button"
            >
              {isRepositoryRefreshing ? '확인 중…' : '레포 새로고침'}
            </button>
            <button
              aria-pressed={todo.isCompleted}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${todo.isCompleted ? 'border border-line bg-surface text-ink hover:bg-accent-soft' : 'bg-ink text-on-solid hover:bg-accent'}`}
              disabled={isSaving || isRepositoryRefreshing}
              onClick={() => runTodoAction(() => toggleTodoCompleted(todo.id))}
              type="button"
            >
              {todo.isCompleted ? '완료 취소' : 'Todo 완료'}
            </button>
          </div>
        </div>
      )}
      {(repositoryRefreshMessage || repositoryRefreshError) && (
        <aside
          aria-label="레포 갱신 상태"
          className="fixed bottom-4 right-4 z-50 w-[min(360px,calc(100vw-2rem))] rounded-md border border-line bg-paper p-4"
        >
          <p className="text-sm font-semibold text-ink">{repositoryRefreshPanelTitle}</p>
          <p
            className={`mt-1 text-sm ${repositoryRefreshError ? 'font-medium text-accent' : 'text-muted'}`}
            id={repositoryRefreshError ? 'repository-refresh-error' : 'repository-refresh-status'}
            role={repositoryRefreshError ? 'alert' : 'status'}
          >
            {repositoryRefreshError || repositoryRefreshMessage}
          </p>
          {!isRepositoryRefreshing && (
            <div className="mt-3 flex justify-end">
              <button
                className="rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft"
                onClick={() => {
                  setRepositoryRefreshMessage('')
                  setRepositoryRefreshError('')
                }}
                type="button"
              >
                닫기
              </button>
            </div>
          )}
        </aside>
      )}
    </div>
  )
}

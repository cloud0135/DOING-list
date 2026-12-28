import { Link, Navigate } from 'react-router-dom'
import { PlannerCheckbox } from '../components/PlannerCheckbox'
import { useTodos } from '../features/todos/todoContext'
import { getProgress, isTodoComplete } from '../features/todos/todoData'
import { markerToneForTodo, progressToneForTodo } from '../features/todos/markerTone'

export function MiniTodoPage() {
  const { todos, toggleChecklistItem, toggleTodoCompleted } = useTodos()
  if (window.matchMedia('(max-width: 639px)').matches) return <Navigate replace to="/" />

  const activeTodos = todos.filter((todo) => !isTodoComplete(todo))

  return (
    <div className="min-h-[100dvh] bg-paper px-4 py-4 text-ink">
      <header className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-muted">DOING</p>
          <h1 className="mt-1 text-lg font-bold tracking-[-0.04em]">오늘 할 일</h1>
        </div>
        <Link className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:bg-button-hover" to="/">
          전체 화면
        </Link>
      </header>

      <p className="mt-3 text-xs text-muted" role="status">진행 중 {activeTodos.length}개</p>

      {todos.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {todos.map((todo) => {
            const progress = getProgress(todo)
            const markerTone = markerToneForTodo(todo.id)
            return (
              <li className={`todo-pastel-hover ${markerTone} rounded-md border border-line bg-surface p-3`} key={todo.id}>
                <div className="flex items-start gap-2.5">
                  <PlannerCheckbox
                    checked={todo.isCompleted}
                    mark={todo.mark}
                    id={`mini-todo-${todo.id}`}
                    label={`${todo.title} 표시 변경`}
                    onChange={() => { void toggleTodoCompleted(todo.id).catch(() => undefined) }}
                    size="tiny"
                  />
                  <div className="min-w-0 flex-1">
                    <Link className="block wrap-break-word text-sm font-semibold text-ink hover:text-accent" to={`/todos/${todo.id}`}>
                      {todo.title}
                    </Link>
                    <div className="mt-2 h-2 overflow-hidden border-b border-line" aria-label={`${todo.title} 진행률`} role="progressbar" aria-valuemax={100} aria-valuemin={0} aria-valuenow={progress.percent}>
                      <div className={`progress-marker h-full ${progressToneForTodo(todo.id)}`} style={{ width: `${progress.percent}%` }} />
                    </div>
                    {todo.checklist.length > 0 && (
                      <ul className="mt-2 space-y-1.5 border-t border-line pt-2">
                        {todo.checklist.slice(0, 4).map((item) => (
                          <li className="flex min-w-0 items-start gap-2 text-xs" key={item.id}>
                            <PlannerCheckbox
                              checked={item.completed}
                              mark={item.mark}
                              id={`mini-check-${item.id}`}
                              label={`${item.title} 표시 변경`}
                              onChange={() => { void toggleChecklistItem(todo.id, item.id).catch(() => undefined) }}
                              size="tiny"
                            />
                            <span className={`min-w-0 wrap-break-word ${item.completed ? `checklist-highlight ${markerTone} text-muted` : 'text-ink'}`}>{item.title}</span>
                          </li>
                        ))}
                        {todo.checklist.length > 4 && <li className="text-xs text-muted">외 {todo.checklist.length - 4}개</li>}
                      </ul>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="mt-8 border-t border-line pt-6 text-center">
          <p className="text-sm font-semibold text-ink">진행 중인 Todo가 없어요.</p>
          <Link className="mt-3 inline-flex rounded-md bg-ink px-3 py-2 text-xs font-semibold text-on-solid hover:bg-accent" to="/todos/new">새 Todo 만들기</Link>
        </div>
      )}
    </div>
  )
}

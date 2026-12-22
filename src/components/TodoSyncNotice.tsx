import { useLocation } from 'react-router-dom'
import { useTodos } from '../features/todos/todoContext'

export function TodoSyncNotice() {
  const { pathname } = useLocation()
  const { syncStatus, syncError, retrySync } = useTodos()

  if (pathname === '/login') return null
  if (syncStatus === 'ready' && !syncError) return null

  if (syncStatus === 'loading') {
    return (
      <div className="mb-4 rounded-md border border-line bg-surface px-4 py-3 text-sm text-muted" role="status">
        계정의 Todo를 불러오고 있어요.
      </div>
    )
  }

  if (syncStatus === 'migrating') {
    return (
      <div className="mb-4 rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink" role="status">
        브라우저에 저장된 Todo를 계정으로 안전하게 옮기고 있어요. 완료될 때까지 화면을 닫지 마세요.
      </div>
    )
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-accent bg-accent-soft px-4 py-3 text-sm text-ink" role="alert">
      <span>{syncError ?? 'Todo 데이터를 동기화하지 못했어요.'}</span>
      <button
        className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
        onClick={retrySync}
        type="button"
      >
        다시 시도
      </button>
    </div>
  )
}

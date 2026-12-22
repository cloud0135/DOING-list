import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { GitHubRepositoryPicker } from '../features/github/GitHubRepositoryPicker'
import { useRepositoryAnalysis } from '../features/github/repositoryAnalysisContext'
import { useTodos } from '../features/todos/todoContext'
import type { Repository } from '../features/todos/todoData'
import { NotFoundPage } from './NotFoundPage'

export function RepositoryDetailPage() {
  const { todoId } = useParams()
  const { todos, syncStatus, setRepository } = useTodos()
  const { startRepositoryAnalysis } = useRepositoryAnalysis()
  const [actionError, setActionError] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const todo = todos.find((item) => item.id === todoId)

  if (!todo && (syncStatus === 'loading' || syncStatus === 'migrating')) {
    return <p className="py-16 text-center text-sm text-muted" role="status">Todo를 불러오고 있어요.</p>
  }
  if (!todo) return <NotFoundPage />
  const activeTodo = todo

  async function changeRepository(repository: Repository | null) {
    setIsUpdating(true)
    setActionError('')
    try {
      await setRepository(activeTodo.id, repository)
      if (repository) startRepositoryAnalysis(activeTodo.id, repository)
    } catch {
      setActionError('리포지터리 연결 정보를 저장하지 못했어요. 다시 시도해 주세요.')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl py-8 lg:py-12">
      <Link className="text-sm font-medium text-muted hover:text-ink" to="/repositories">‹ 리포지터리 관리</Link>
      <h1 className="mt-8 text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-3xl">
        {todo.title}
      </h1>
      <p className="mt-2 text-sm text-muted">이 업무에 연결할 GitHub 리포지터리를 관리합니다.</p>

      <section aria-labelledby="linked-repository-heading" className="mt-8 rounded-md border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink" id="linked-repository-heading">현재 연결</h2>
        {todo.repository ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium text-ink">{todo.repository.owner}/{todo.repository.name}</p>
              <p className="mt-1 text-sm text-muted">
                {todo.repository.description || `기본 브랜치: ${todo.repository.defaultBranch}`}
              </p>
              {todo.repository.url && (
                <a
                  className="mt-2 inline-block text-sm font-medium text-ink underline decoration-accent underline-offset-4"
                  href={todo.repository.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  GitHub에서 열기
                </a>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft"
                disabled={isUpdating}
                onClick={() => { if (todo.repository) startRepositoryAnalysis(todo.id, todo.repository) }}
                type="button"
              >
                Markdown 분석
              </button>
              <button
                className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft"
                disabled={isUpdating}
                onClick={() => { void changeRepository(null) }}
                type="button"
              >
                연결 해제
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">아직 연결된 리포지터리가 없어요.</p>
        )}
      </section>

      <GitHubRepositoryPicker
        isUpdating={isUpdating}
        linkedRepository={todo.repository}
        onSelect={(repository) => { void changeRepository(repository) }}
      />
      {actionError && <p className="mt-4 text-sm font-medium text-accent" role="alert">{actionError}</p>}
    </div>
  )
}

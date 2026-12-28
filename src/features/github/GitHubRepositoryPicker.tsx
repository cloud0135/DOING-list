import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext'
import type { Repository } from '../todos/todoData'
import {
  fetchPublicRepositories,
  GitHubRepositoryError,
} from './githubRepositoryApi'

type GitHubRepositoryPickerProps = {
  linkedRepository: Repository | null
  isUpdating: boolean
  onSelect: (repository: Repository) => void
}

const noRepositories: Repository[] = []

function repositoryErrorMessage(error: GitHubRepositoryError) {
  if (error.code === 'unauthorized') {
    return 'GitHub 인증이 만료됐어요. 계정을 다시 연결해 주세요.'
  }
  if (error.code === 'rate-limited') {
    const retryTime = error.retryAt?.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    })
    return retryTime
      ? `GitHub API 호출 한도에 도달했어요. ${retryTime} 이후 다시 시도해 주세요.`
      : 'GitHub API 호출 한도에 도달했어요. 잠시 후 다시 시도해 주세요.'
  }
  if (error.code === 'forbidden') {
    return 'GitHub가 저장소 접근을 허용하지 않았어요. 계정 권한을 확인해 주세요.'
  }
  return 'GitHub 저장소를 불러오지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.'
}

export function GitHubRepositoryPicker({
  linkedRepository,
  isUpdating,
  onSelect,
}: GitHubRepositoryPickerProps) {
  const { session, user, isLoading: isAuthLoading, signInWithGitHub } = useAuth()
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [reconnectError, setReconnectError] = useState<GitHubRepositoryError | null>(null)
  const accessToken = session?.provider_token ?? null
  const [result, setResult] = useState<{
    accessToken: string | null
    reloadKey: number
    repositories: Repository[]
    error: GitHubRepositoryError | null
  }>({ accessToken: null, reloadKey: -1, repositories: [], error: null })

  useEffect(() => {
    if (!accessToken) return

    const controller = new AbortController()

    fetchPublicRepositories({ accessToken, signal: controller.signal })
      .then((nextRepositories) => {
        setResult({ accessToken, reloadKey, repositories: nextRepositories, error: null })
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setResult({
          accessToken,
          reloadKey,
          repositories: [],
          error: requestError instanceof GitHubRepositoryError
            ? requestError
            : new GitHubRepositoryError('request-failed', 'Unexpected GitHub request failure.'),
        })
      })

    return () => controller.abort()
  }, [accessToken, reloadKey])

  const hasCurrentResult = result.accessToken === accessToken && result.reloadKey === reloadKey
  const repositories = accessToken && hasCurrentResult ? result.repositories : noRepositories
  const error = reconnectError ?? (accessToken && hasCurrentResult ? result.error : null)
  const isLoading = Boolean(accessToken && !hasCurrentResult)

  const filteredRepositories = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return repositories
    return repositories.filter((repository) => (
      repository.name.toLocaleLowerCase().includes(query)
      || repository.owner.toLocaleLowerCase().includes(query)
    ))
  }, [repositories, search])

  async function reconnectGitHub() {
    setIsReconnecting(true)
    setReconnectError(null)
    try {
      await signInWithGitHub()
    } catch {
      setReconnectError(new GitHubRepositoryError(
        'request-failed',
        'GitHub authentication could not be restarted.',
      ))
      setIsReconnecting(false)
    }
  }

  return (
    <section aria-labelledby="repository-list-heading" className="mt-6 rounded-md border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink" id="repository-list-heading">내 공개 리포지터리</h2>
          <p className="mt-1 text-sm text-muted">최근 업데이트된 GitHub 리포지터리부터 표시합니다.</p>
        </div>
        {user && accessToken && !isLoading && !error && (
          <span className="rounded-lg bg-accent-soft px-2 py-1 text-xs text-ink">
            {repositories.length}개
          </span>
        )}
      </div>

      {isAuthLoading ? (
        <p className="mt-6 text-sm text-muted" role="status">로그인 상태를 확인하고 있어요.</p>
      ) : !user ? (
        <div className="mt-6 rounded-xl bg-surface-muted p-5">
          <p className="text-sm text-ink">공개 리포지터리를 불러오려면 GitHub 로그인이 필요해요.</p>
          <Link className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-solid" to="/login">
            GitHub로 로그인
          </Link>
        </div>
      ) : !accessToken ? (
        <div className="mt-6 rounded-xl bg-surface-muted p-5">
          <p className="text-sm text-ink">GitHub 접근 정보를 확인할 수 없어요. 계정을 다시 연결해 주세요.</p>
          <button
            className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-solid disabled:cursor-wait disabled:opacity-70"
            disabled={isReconnecting}
            onClick={() => { void reconnectGitHub() }}
            type="button"
          >
            {isReconnecting ? 'GitHub로 이동 중…' : 'GitHub 다시 연결'}
          </button>
        </div>
      ) : (
        <>
          <label className="mt-5 block text-sm font-medium text-ink" htmlFor="repository-search">이름으로 검색</label>
          <input
            className="mt-2 w-full rounded-md border border-line bg-surface-muted/55 px-4 py-3 text-sm text-ink placeholder:text-muted"
            disabled={isLoading}
            id="repository-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="리포지터리 또는 소유자 이름"
            type="search"
            value={search}
          />

          {isLoading ? (
            <div className="mt-6 space-y-3" aria-label="GitHub 저장소를 불러오는 중" role="status">
              <div className="h-16 animate-pulse rounded-xl bg-surface-muted motion-reduce:animate-none" />
              <div className="h-16 animate-pulse rounded-xl bg-surface-muted motion-reduce:animate-none" />
              <div className="h-16 animate-pulse rounded-xl bg-surface-muted motion-reduce:animate-none" />
            </div>
          ) : error ? (
            <div className="mt-6 rounded-xl bg-surface-muted p-5" role="alert">
              <p className="text-sm text-ink">{repositoryErrorMessage(error)}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-button-hover"
                  onClick={() => {
                    setReconnectError(null)
                    setReloadKey((current) => current + 1)
                  }}
                  type="button"
                >
                  다시 시도
                </button>
                {(error.code === 'unauthorized' || error.code === 'forbidden') && (
                  <button
                    className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-solid disabled:cursor-wait disabled:opacity-70"
                    disabled={isReconnecting}
                    onClick={() => { void reconnectGitHub() }}
                    type="button"
                  >
                    {isReconnecting ? 'GitHub로 이동 중…' : 'GitHub 다시 연결'}
                  </button>
                )}
              </div>
            </div>
          ) : filteredRepositories.length > 0 ? (
            <ul className="mt-5">
              {filteredRepositories.map((repository) => {
                const isLinked = linkedRepository?.id === repository.id

                return (
                  <li className="flex flex-wrap items-center justify-between gap-4 py-4" key={repository.id}>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{repository.owner}/{repository.name}</p>
                      <p className="mt-1 text-sm text-muted">
                        {repository.description || '설명이 없는 리포지터리예요.'}
                      </p>
                      <span className="mt-2 inline-block rounded-lg bg-accent-soft px-2 py-1 text-xs text-ink">
                        {repository.language}
                      </span>
                    </div>
                    <button
                      className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-button-hover disabled:cursor-default disabled:bg-surface-muted"
                      disabled={isLinked || isUpdating}
                      onClick={() => onSelect(repository)}
                      type="button"
                    >
                      {isLinked ? '연결됨' : '연결'}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : repositories.length === 0 ? (
            <p className="mt-6 text-sm text-muted">연결할 수 있는 공개 리포지터리가 없어요.</p>
          ) : (
            <p className="mt-6 text-sm text-muted">검색 결과가 없어요.</p>
          )}
        </>
      )}
    </section>
  )
}

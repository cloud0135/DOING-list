import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'

type AuthAction = 'login' | 'signup'

export function LoginPage() {
  const { user, isLoading, error: sessionError, clearError, signInWithGitHub } = useAuth()
  const [pendingAction, setPendingAction] = useState<AuthAction | null>(null)
  const [authError, setAuthError] = useState(() => {
    const searchParams = new URLSearchParams(window.location.search)
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    return searchParams.get('error_description')
      ?? hashParams.get('error_description')
      ?? (searchParams.has('error') || hashParams.has('error') ? 'GitHub 로그인이 취소되었거나 실패했어요.' : '')
  })

  useEffect(() => {
    const url = new URL(window.location.href)
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''))
    const hasOAuthError = url.searchParams.has('error') || hashParams.has('error')
    if (!hasOAuthError) return

    url.searchParams.delete('error')
    url.searchParams.delete('error_code')
    url.searchParams.delete('error_description')
    hashParams.delete('error')
    hashParams.delete('error_code')
    hashParams.delete('error_description')
    url.hash = hashParams.toString() ? `#${hashParams.toString()}` : ''
    window.history.replaceState({}, '', url)
  }, [])

  async function startGitHubAuth(action: AuthAction) {
    setPendingAction(action)
    setAuthError('')
    clearError()

    try {
      await signInWithGitHub()
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'GitHub 인증을 시작하지 못했어요.')
      setPendingAction(null)
    }
  }

  if (!isLoading && user) return <Navigate replace to="/" />

  return (
    <div className="grid min-h-[calc(100dvh-4rem)] place-items-center py-10 sm:py-14">
      <section className="w-full max-w-[420px] rounded-md border border-line bg-surface px-6 py-7 sm:p-8" aria-labelledby="login-heading">
        <h1 className="text-center text-2xl font-semibold tracking-[-0.04em] text-ink" id="login-heading">GitHub 계정으로 시작하기</h1>
        <p className="mt-3 text-center text-sm leading-6 text-muted">
          Todo와 리포지터리를 연결하려면 GitHub 인증이 필요합니다.
        </p>
        <button
          className="mt-7 w-full rounded-md bg-accent px-4 py-3 text-sm font-semibold text-on-solid active:translate-y-px disabled:cursor-wait disabled:opacity-70"
          disabled={isLoading || pendingAction !== null}
          onClick={() => void startGitHubAuth('login')}
          type="button"
        >
          {pendingAction === 'login' ? 'GitHub로 이동 중…' : 'GitHub로 로그인'}
        </button>
        <button
          className="mt-3 w-full rounded-md border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink hover:border-accent hover:bg-button-hover active:translate-y-px disabled:cursor-wait disabled:opacity-70"
          disabled={isLoading || pendingAction !== null}
          onClick={() => void startGitHubAuth('signup')}
          type="button"
        >
          {pendingAction === 'signup' ? 'GitHub로 이동 중…' : 'GitHub로 회원가입'}
        </button>
        {(authError || sessionError) && (
          <p className="mt-4 text-center text-sm font-medium text-accent" role="alert">
            {authError || sessionError}
          </p>
        )}
      </section>
    </div>
  )
}

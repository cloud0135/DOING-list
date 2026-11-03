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
    <div className="grid min-h-[620px] items-center py-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-20 lg:py-20">
      <section className="max-w-xl">
        <p className="text-sm font-semibold text-ink">GitHub 연결</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.06em] text-ink sm:text-5xl">
          개발 작업을
          <span className="block text-ink">레포와 함께 관리하세요.</span>
        </h1>
        <p className="mt-5 max-w-lg text-base leading-7 text-muted">
          GitHub 로그인 후 내 공개 레포를 Todo에 연결할 수 있어요.
        </p>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-[0_16px_40px_rgba(55,53,58,0.05)]" aria-labelledby="login-heading">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Account</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em]" id="login-heading">GitHub 계정으로 시작하기</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          이미 이용 중이라면 로그인하고, 처음이라면 회원가입을 선택하세요. 두 과정 모두 GitHub 인증을 사용합니다.
        </p>
        <button
          className="mt-7 w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70"
          disabled={isLoading || pendingAction !== null}
          onClick={() => void startGitHubAuth('login')}
          type="button"
        >
          {pendingAction === 'login' ? 'GitHub로 이동 중…' : 'GitHub로 로그인'}
        </button>
        <button
          className="mt-3 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink hover:border-accent hover:bg-accent-soft disabled:cursor-wait disabled:opacity-70"
          disabled={isLoading || pendingAction !== null}
          onClick={() => void startGitHubAuth('signup')}
          type="button"
        >
          {pendingAction === 'signup' ? 'GitHub로 이동 중…' : 'GitHub로 회원가입'}
        </button>
        {(authError || sessionError) && (
          <p className="mt-4 text-sm font-medium text-accent" role="alert">
            {authError || sessionError}
          </p>
        )}
      </section>
    </div>
  )
}

import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'
import { PwaInstallCard } from './PwaInstallCard'

type AppShellProps = {
  children: ReactNode
}

const navClassName = ({ isActive }: { isActive: boolean }) =>
  `nav-ink-ring relative inline-flex min-h-11 items-center justify-center whitespace-nowrap px-2.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:px-3 sm:text-sm ${
    isActive
      ? 'text-ink'
      : 'text-muted hover:text-ink'
  }`

export function AppShell({ children }: AppShellProps) {
  const { pathname } = useLocation()
  const { user, isLoading, signOut } = useAuth()
  const [signOutError, setSignOutError] = useState('')
  const [isSigningOut, setIsSigningOut] = useState(false)
  const isLoginPage = pathname === '/login'
  const isMiniMode = pathname === '/mini'

  const displayName = user
    ? String(user.user_metadata.user_name ?? user.user_metadata.preferred_username ?? user.email ?? '사용자')
    : ''

  async function handleSignOut() {
    setIsSigningOut(true)
    setSignOutError('')
    try {
      await signOut()
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : '로그아웃하지 못했어요.')
    } finally {
      setIsSigningOut(false)
    }
  }

  function openMiniMode() {
    const miniWindow = window.open('/mini', 'doing-list-mini', 'popup=yes,width=380,height=620,resizable=yes')
    if (!miniWindow) window.location.assign('/mini')
  }

  if (isMiniMode) return <main className="min-h-[100dvh] bg-paper text-ink">{children}</main>

  return (
    <main className="min-h-[100dvh] bg-canvas text-ink">
      <div className="mx-auto flex min-h-[100dvh] max-w-[1320px] flex-col bg-paper px-4 sm:px-6 lg:border-x lg:border-line lg:px-10">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 border-b border-line py-2">
          <Link className="inline-flex shrink-0 items-center gap-2 text-lg font-semibold tracking-[-0.04em]" to="/">
            <img
              alt=""
              className="size-8 shrink-0 sm:size-9"
              height={36}
              src={`${import.meta.env.BASE_URL}pwa-icon.svg`}
              width={36}
            />
            <span>DOING<span className="text-accent">.</span></span>
          </Link>

          {!isLoginPage && (
            <nav aria-label="주요 메뉴" className="order-3 flex w-full gap-1 sm:order-2 sm:w-auto">
              <NavLink className={navClassName} end to="/">
                <span>Todo</span>
              </NavLink>
              <NavLink className={navClassName} to="/repositories">
                <span>GitHub 리포지터리 관리</span>
              </NavLink>
              <NavLink className={navClassName} to="/settings">
                <span>설정</span>
              </NavLink>
            </nav>
          )}

          {isLoginPage ? (
            <Link
              className="order-2 rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition hover:border-accent hover:bg-accent-soft active:translate-y-px sm:order-3"
              to="/"
            >
              홈 화면
            </Link>
          ) : user ? (
            <div className="order-2 flex items-center gap-2 sm:order-3">
              <span className="hidden max-w-32 truncate text-sm text-muted sm:inline" title={displayName}>{displayName}</span>
              <button
                className="hidden rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition hover:border-accent hover:bg-accent-soft active:translate-y-px sm:inline-flex"
                onClick={openMiniMode}
                title="작은 Todo 창 열기"
                type="button"
              >
                미니 모드
              </button>
              <button
                className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition hover:border-accent hover:bg-accent-soft active:translate-y-px disabled:cursor-wait disabled:opacity-60"
                disabled={isSigningOut}
                onClick={() => void handleSignOut()}
                type="button"
              >
                {isSigningOut ? '로그아웃 중…' : '로그아웃'}
              </button>
            </div>
          ) : isLoading ? (
            <span className="order-2 px-3 py-2 text-sm text-muted sm:order-3">로그인 확인 중…</span>
          ) : (
            <Link
              className="order-2 rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition hover:border-accent hover:bg-accent-soft active:translate-y-px sm:order-3"
              to="/login"
            >
              GitHub 로그인
            </Link>
          )}
        </header>

        {signOutError && (
          <p className="mb-4 border border-accent bg-accent-soft px-4 py-3 text-sm text-ink" role="alert">
            {signOutError}
          </p>
        )}

        <div className="flex-1">{children}</div>

        <PwaInstallCard />

      </div>
    </main>
  )
}

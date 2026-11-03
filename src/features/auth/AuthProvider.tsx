import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { AuthContext } from './authContext'

const configurationError = 'Supabase 환경변수가 설정되지 않아 GitHub 인증을 시작할 수 없어요.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return

    let active = true

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return
        if (sessionError) {
          setError('로그인 상태를 확인하지 못했어요. 다시 시도해 주세요.')
          setSession(null)
        } else {
          setSession(data.session)
        }
        setIsLoading(false)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setIsLoading(false)
      setError(null)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const signInWithGitHub = useCallback(async () => {
    setError(null)
    if (!supabase) {
      setError(configurationError)
      throw new Error(configurationError)
    }

    const redirectTo = new URL('/login', window.location.origin).toString()
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo,
        scopes: 'read:user user:email',
      },
    })

    if (signInError) {
      const message = 'GitHub 인증을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.'
      setError(message)
      throw new Error(message, { cause: signInError })
    }
  }, [])

  const signOut = useCallback(async () => {
    setError(null)
    if (!supabase) {
      setSession(null)
      return
    }

    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) {
      const message = '로그아웃하지 못했어요. 다시 시도해 주세요.'
      setError(message)
      throw new Error(message, { cause: signOutError })
    }
  }, [])

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    isLoading,
    error,
    clearError,
    signInWithGitHub,
    signOut,
  }), [clearError, error, isLoading, session, signInWithGitHub, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

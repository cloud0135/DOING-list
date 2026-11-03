import { useCallback, useEffect, useState } from 'react'
import { listSupabaseTodos } from './supabaseTodoRepository'
import type { Todo } from './todoData'

export type SupabaseTodosState = {
  todos: Todo[]
  isLoading: boolean
  error: Error | null
}

type SettledSupabaseTodosState = {
  todos: Todo[]
  error: Error | null
  requestId: number
}

const initialState: SettledSupabaseTodosState = {
  todos: [],
  error: null,
  requestId: -1,
}

export function useSupabaseTodos(enabled: boolean) {
  const [state, setState] = useState<SettledSupabaseTodosState>(initialState)
  const [requestId, setRequestId] = useState(0)

  const retry = useCallback(() => setRequestId((current) => current + 1), [])

  useEffect(() => {
    if (!enabled) return

    let cancelled = false

    listSupabaseTodos()
      .then((todos) => {
        if (!cancelled) setState({ todos, error: null, requestId })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setState((current) => ({
          ...current,
          error: error instanceof Error ? error : new Error('Failed to load Todos.'),
          requestId,
        }))
      })

    return () => {
      cancelled = true
    }
  }, [enabled, requestId])

  if (!enabled) return { todos: [], isLoading: false, error: null, retry }

  return {
    todos: state.todos,
    isLoading: state.requestId !== requestId,
    error: state.requestId === requestId ? state.error : null,
    retry,
  }
}

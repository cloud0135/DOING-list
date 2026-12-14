import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { RepositoryAnalysisModal } from '../../components/RepositoryAnalysisModal'
import { useTodos } from '../todos/todoContext'
import type { Repository } from '../todos/todoData'
import { RepositoryAnalysisContext } from './repositoryAnalysisContext'
import type { ChecklistApplyMode } from './repositoryAnalysisContext'

type RepositoryAnalysisRequest = {
  todoId: string
  repository: Repository
}

export function RepositoryAnalysisProvider({ children }: { children: ReactNode }) {
  const { todos, updateTodo } = useTodos()
  const [request, setRequest] = useState<RepositoryAnalysisRequest | null>(null)

  const startRepositoryAnalysis = useCallback((todoId: string, repository: Repository) => {
    setRequest((current) => current?.todoId === todoId && current.repository.id === repository.id
      ? current
      : { todoId, repository })
  }, [])

  const closeRepositoryAnalysis = useCallback((target: RepositoryAnalysisRequest) => {
    setRequest((current) => current === target ? null : current)
  }, [])

  const activeTodo = request ? todos.find(({ id }) => id === request.todoId) : null

  const applyRepositoryChecklist = useCallback(async (mode: ChecklistApplyMode, checklistTitles: string[]) => {
    if (!request) return
    const todo = todos.find((item) => item.id === request.todoId)
    if (todo?.repository?.id !== request.repository.id) {
      throw new Error('분석을 시작했을 때의 Todo와 저장소 연결을 찾지 못했어요.')
    }

    const proposedTitles = [...new Set(checklistTitles.map((title) => title.trim()).filter(Boolean))]
    if (proposedTitles.length === 0) return

    const existingByTitle = new Map(todo.checklist.map((item) => [item.title.trim(), item]))
    const titlesToApply = mode === 'append'
      ? proposedTitles.filter((title) => !existingByTitle.has(title))
      : proposedTitles
    if (titlesToApply.length === 0) return

    const proposedItems = titlesToApply.map((title) => (
      existingByTitle.get(title) ?? { id: crypto.randomUUID(), title, completed: false }
    ))
    await updateTodo(todo.id, {
      title: todo.title,
      dueDate: todo.dueDate,
      checklist: mode === 'append' ? [...todo.checklist, ...proposedItems] : proposedItems,
    })
  }, [request, todos, updateTodo])

  const contextValue = useMemo(() => ({ startRepositoryAnalysis }), [startRepositoryAnalysis])

  return (
    <RepositoryAnalysisContext.Provider value={contextValue}>
      {children}
      {request && activeTodo?.repository?.id === request.repository.id && (
        <RepositoryAnalysisModal
          key={`${request.todoId}:${request.repository.id}`}
          onApply={applyRepositoryChecklist}
          onClose={() => closeRepositoryAnalysis(request)}
          repository={request.repository}
        />
      )}
    </RepositoryAnalysisContext.Provider>
  )
}

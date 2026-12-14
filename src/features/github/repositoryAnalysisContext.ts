import { createContext, useContext } from 'react'

import type { Repository } from '../todos/todoData'

export type ChecklistApplyMode = 'append' | 'replace'

export type RepositoryAnalysisContextValue = {
  startRepositoryAnalysis: (todoId: string, repository: Repository) => void
}

export const RepositoryAnalysisContext = createContext<RepositoryAnalysisContextValue | null>(null)

export function useRepositoryAnalysis() {
  const context = useContext(RepositoryAnalysisContext)
  if (!context) throw new Error('RepositoryAnalysisProvider가 필요합니다.')
  return context
}

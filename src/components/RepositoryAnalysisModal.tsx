import { useEffect, useRef, useState } from 'react'
import type { Repository } from '../features/todos/todoData'
import { analyzeRepository } from '../features/github/repositoryAnalysisApi'
import type { RepositoryAnalysis } from '../features/github/repositoryAnalysisApi'
import type { ChecklistApplyMode } from '../features/github/repositoryAnalysisContext'

type RepositoryAnalysisModalProps = {
  repository: Repository
  onClose: () => void
  onApply: (mode: ChecklistApplyMode, checklistTitles: string[]) => Promise<void>
}

const initialProgress = '저장소 최상위의 Markdown을 읽고 있어요.'
const secondaryButton = 'rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-button-hover disabled:opacity-60'
const primaryButton = 'rounded-md bg-ink px-4 py-2 text-sm font-semibold text-on-solid hover:bg-accent disabled:opacity-60'

export function RepositoryAnalysisModal({ repository, onClose, onApply }: RepositoryAnalysisModalProps) {
  const [attempt, setAttempt] = useState(0)
  const [analysis, setAnalysis] = useState<RepositoryAnalysis | null>(null)
  const [analysisError, setAnalysisError] = useState('')
  const [isMinimized, setIsMinimized] = useState(false)
  const [progress, setProgress] = useState(initialProgress)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [actionError, setActionError] = useState('')
  const [isChoosingApplyMode, setIsChoosingApplyMode] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const applyModePromptRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    queueMicrotask(() => {
      if (controller.signal.aborted) return
      setAnalysis(null)
      setAnalysisError('')
      void analyzeRepository(repository, controller.signal, setProgress)
        .then((result) => {
          if (controller.signal.aborted) return
          setAnalysis(result)
          setSelectedIds(new Set(result.checklist.map((item) => item.id)))
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) setAnalysisError(error instanceof Error ? error.message : '분석을 완료하지 못했어요.')
        })
    })
    return () => controller.abort()
  }, [attempt, repository])

  useEffect(() => {
    if (isMinimized) return
    dialogRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [isMinimized])

  useEffect(() => {
    if (!isMinimized && isChoosingApplyMode) applyModePromptRef.current?.focus()
  }, [isChoosingApplyMode, isMinimized])

  const analyzing = !analysis && !analysisError
  const selectedItems = analysis?.checklist.filter((item) => selectedIds.has(item.id)) ?? []
  const minimizedTitle = analyzing ? `${repository.name} 분석 중` : analysisError ? `${repository.name} 분석 오류` : `${repository.name} 분석 완료`
  const status = analyzing ? progress : analysisError ? '저장소 분석을 완료하지 못했어요.' : `${selectedItems.length}/${analysis?.checklist.length ?? 0}개 항목 선택됨`

  function toggleItem(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleApply(mode: ChecklistApplyMode) {
    if (selectedItems.length === 0) {
      setActionError('체크리스트에 넣을 항목을 하나 이상 선택해 주세요.')
      return
    }
    setIsApplying(true)
    setActionError('')
    try {
      await onApply(mode, selectedItems.map((item) => item.title))
      onClose()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : '체크리스트를 저장하지 못했어요.')
    } finally {
      setIsApplying(false)
    }
  }

  if (isMinimized) {
    return (
      <aside aria-label="저장소 분석" className="fixed bottom-4 right-4 z-50 w-[min(360px,calc(100vw-2rem))] rounded-md border border-line bg-paper p-4">
        <p className="text-sm font-semibold text-ink">{minimizedTitle}</p>
        <p className="mt-1 text-sm text-muted" role="status">{status}</p>
        <div className="mt-3 flex justify-end gap-2">
          <button className={secondaryButton} onClick={onClose} type="button">닫기</button>
          <button className={primaryButton} onClick={() => setIsMinimized(false)} type="button">보고서 열기</button>
        </div>
      </aside>
    )
  }

  return (
    <div aria-labelledby="repository-analysis-title" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4" onKeyDown={(event) => { if (event.key === 'Escape' && !isApplying) setIsMinimized(true) }} ref={dialogRef} role="dialog" tabIndex={-1}>
      <div className="max-h-[min(760px,calc(100dvh-2rem))] w-full max-w-xl overflow-y-auto rounded-md border border-line bg-paper">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5 sm:px-7">
          <div className="min-w-0"><h2 className="text-lg font-semibold text-ink" id="repository-analysis-title">저장소 진행 보고서</h2><p className="mt-1 break-all text-sm text-muted">{repository.owner}/{repository.name}</p></div>
          <button className={secondaryButton} disabled={isApplying} onClick={() => setIsMinimized(true)} type="button">최소화</button>
        </header>
        <div className="space-y-5 p-5 sm:px-7">
          {analyzing && <p className="text-sm text-muted" role="status">{status}</p>}
          {analysisError && <p className="text-sm font-medium text-accent" role="alert">{analysisError}</p>}
          {analysis && <>
            <section className="rounded-md border border-line bg-surface-muted/55 p-4" aria-labelledby="analysis-summary-heading">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted" id="analysis-summary-heading">요약</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{analysis.summary || '요약할 내용이 없어요.'}</p>
              <p className="mt-3 text-xs font-semibold text-muted">현재 상태</p><p className="mt-1 text-sm leading-6 text-ink">{analysis.currentState || '현재 상태를 판단할 정보가 부족해요.'}</p>
            </section>
            {analysis.checklist.length > 0 ? <section aria-labelledby="analysis-checklist-heading">
              <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold text-ink" id="analysis-checklist-heading">체크리스트 후보</h3><span className="text-xs text-muted">{selectedItems.length}/{analysis.checklist.length} 선택</span></div>
              <ul className="mt-3 space-y-2">{analysis.checklist.map((item) => <li className="rounded-md border border-line bg-surface p-3" key={item.id}><label className="flex cursor-pointer gap-3"><input checked={selectedIds.has(item.id)} className="mt-1 accent-accent" onChange={() => toggleItem(item.id)} type="checkbox" /><span className="min-w-0"><span className="block wrap-break-word text-sm font-medium text-ink">{item.title}</span><span className="mt-1 block text-xs text-muted">{item.priority === 'now' ? '지금' : item.priority === 'later' ? '나중에' : '다음'} · {item.sourcePath}</span></span></label></li>)}</ul>
            </section> : <p className="text-sm text-muted">현재 추가할 체크리스트 후보가 없어요.</p>}
            {analysis.openQuestions.length > 0 && <section aria-labelledby="analysis-question-heading"><h3 className="text-sm font-semibold text-ink" id="analysis-question-heading">확인이 필요한 내용</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{analysis.openQuestions.map((question) => <li key={question}>{question}</li>)}</ul></section>}
            {analysis.sourceFiles.length > 0 && <details className="text-xs text-muted"><summary className="cursor-pointer">확인한 Markdown {analysis.sourceFiles.length}개</summary><ul className="mt-2 space-y-1">{analysis.sourceFiles.map((path) => <li className="break-all" key={path}>{path}</li>)}</ul></details>}
          </>}
          {actionError && !isChoosingApplyMode && <p className="text-sm font-medium text-accent" role="alert">{actionError}</p>}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t border-line p-5 sm:px-7">
          {isChoosingApplyMode ? <>
            <p className="w-full text-sm text-muted" ref={applyModePromptRef} tabIndex={-1}>선택한 {selectedItems.length}개 항목을 기존 체크리스트에 어떻게 반영할까요?</p>
            {actionError && <p className="w-full text-sm font-medium text-accent" role="alert">{actionError}</p>}{isApplying && <p className="w-full text-sm text-muted" role="status">체크리스트 저장 중…</p>}
            <button className={secondaryButton} disabled={isApplying} onClick={() => setIsChoosingApplyMode(false)} type="button">취소</button><button className={secondaryButton} disabled={isApplying} onClick={() => { void handleApply('replace') }} type="button">선택 항목으로 교체</button><button className={primaryButton} disabled={isApplying} onClick={() => { void handleApply('append') }} type="button">선택 항목 추가</button>
          </> : <><button className={secondaryButton} onClick={onClose} type="button">닫기</button>{analysisError && <button className={primaryButton} onClick={() => { setAnalysisError(''); setProgress(initialProgress); setAttempt((value) => value + 1) }} type="button">다시 시도</button>}{selectedItems.length > 0 && <button className={primaryButton} onClick={() => setIsChoosingApplyMode(true)} type="button">선택 항목 적용</button>}</>}
        </footer>
      </div>
    </div>
  )
}

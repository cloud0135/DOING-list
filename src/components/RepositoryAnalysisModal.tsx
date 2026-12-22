import { useEffect, useRef, useState } from 'react'
import type { Repository } from '../features/todos/todoData'
import { analyzeRepository, verifyRepositoryAssignments } from '../features/github/repositoryAnalysisApi'
import type { RepositoryAnalysis, TeamMember, VerifiedAssignments } from '../features/github/repositoryAnalysisApi'
import type { ChecklistApplyMode } from '../features/github/repositoryAnalysisContext'

type RepositoryAnalysisModalProps = {
  repository: Repository
  onClose: () => void
  onApply: (mode: ChecklistApplyMode, checklistTitles: string[]) => Promise<void>
}

const initialProgress = '저장소 최상위의 Markdown을 읽고 있어요.'
const secondaryButton = 'rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft disabled:opacity-60'
const primaryButton = 'rounded-md bg-ink px-4 py-2 text-sm font-semibold text-on-solid hover:bg-accent disabled:opacity-60'

export function RepositoryAnalysisModal({ repository, onClose, onApply }: RepositoryAnalysisModalProps) {
  const [attempt, setAttempt] = useState(0)
  const [analysis, setAnalysis] = useState<RepositoryAnalysis | null>(null)
  const [analysisError, setAnalysisError] = useState('')
  const [isMinimized, setIsMinimized] = useState(true)
  const [progress, setProgress] = useState(initialProgress)
  const [checkingMember, setCheckingMember] = useState<string | null>(null)
  const [verified, setVerified] = useState<(VerifiedAssignments & { member: string }) | null>(null)
  const [actionError, setActionError] = useState('')
  const [isChoosingApplyMode, setIsChoosingApplyMode] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const verificationController = useRef<AbortController | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const applyModePromptRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    // Defer starting the request until React's development effect replay has finished.
    queueMicrotask(() => {
      if (controller.signal.aborted) return
      void analyzeRepository(repository, controller.signal, setProgress)
        .then((result) => {
          if (!controller.signal.aborted) setAnalysis(result)
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) setAnalysisError(error instanceof Error ? error.message : '분석을 완료하지 못했어요.')
        })
    })
    return () => controller.abort()
  }, [attempt, repository])

  useEffect(() => () => verificationController.current?.abort(), [])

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

  async function selectMember(member: TeamMember) {
    if (verificationController.current) return
    const controller = new AbortController()
    verificationController.current = controller
    setCheckingMember(member.name)
    setActionError('')
    try {
      const result = await verifyRepositoryAssignments(repository, member, controller.signal)
      if (!controller.signal.aborted) setVerified({ ...result, member: member.name })
    } catch (error) {
      if (!controller.signal.aborted) setActionError(error instanceof Error ? error.message : 'GitHub 파일명을 확인하지 못했어요.')
    } finally {
      verificationController.current = null
      if (!controller.signal.aborted) setCheckingMember(null)
    }
  }

  const stageTitles = analysis?.kind === 'stages'
    ? analysis.stages.flatMap((stage) => stage.items.map((item) => `${stage.title} · ${item}`))
    : []
  const checklistTitles = verified?.titles ?? stageTitles
  const analyzing = !analysis && !analysisError
  const minimizedTitle = analyzing || checkingMember
    ? `${repository.name} 분석 중`
    : analysisError ? `${repository.name} 분석 오류` : `${repository.name} 분석 종료`
  const status = checkingMember
    ? `${checkingMember} 님의 담당 파일명을 확인하고 있어요.`
    : analyzing ? progress
      : analysisError ? '저장소 분석을 완료하지 못했어요.'
        : analysis?.kind === 'members' && !verified ? '팀원을 선택해 주세요.'
          : verified || analysis?.kind === 'stages' ? '체크리스트 제안을 확인해 주세요.'
            : 'Markdown 분석이 끝났어요.'

  async function handleApply(mode: ChecklistApplyMode) {
    setIsApplying(true)
    setActionError('')
    try {
      await onApply(mode, checklistTitles)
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
          <button className={primaryButton} onClick={() => setIsMinimized(false)} type="button">분석 열기</button>
        </div>
      </aside>
    )
  }

  return (
    <div
      aria-labelledby="repository-analysis-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !isApplying) setIsMinimized(true)
      }}
      ref={dialogRef}
      role="dialog"
      tabIndex={-1}
    >
      <div className="max-h-[min(760px,calc(100dvh-2rem))] w-full max-w-xl overflow-y-auto rounded-md border border-line bg-paper">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5 sm:px-7">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-ink" id="repository-analysis-title">저장소 분석</h2>
            <p className="mt-1 break-all text-sm text-muted">{repository.owner}/{repository.name}</p>
          </div>
          <button className={secondaryButton} disabled={isApplying} onClick={() => setIsMinimized(true)} type="button">최소화</button>
        </header>

        <div className="space-y-4 p-5 sm:px-7">
          {(analyzing || checkingMember) && <p className="text-sm text-muted" role="status">{status}</p>}
          {analysisError && <p className="text-sm font-medium text-accent" role="alert">{analysisError}</p>}

          {analysis?.kind === 'none' && (
            <p className="text-sm text-muted">저장소 최상위에서 읽을 수 있는 Markdown을 찾지 못했어요.</p>
          )}

          {analysis?.kind === 'members' && !verified && !checkingMember && (
            <section aria-labelledby="analysis-member-heading">
              <h3 className="text-sm font-semibold text-ink" id="analysis-member-heading">어느 팀원에 해당하나요?</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {analysis.members.map((member) => (
                  <li key={member.name}>
                    <button className={secondaryButton} onClick={() => { void selectMember(member) }} type="button">{member.name}</button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {verified && (
            <section aria-labelledby="analysis-assignment-heading">
              <h3 className="text-sm font-semibold text-ink" id="analysis-assignment-heading">{verified.member} 님의 담당 체크리스트</h3>
              {verified.titles.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
                  {verified.titles.map((title) => <li className="wrap-break-word" key={title}>{title}</li>)}
                </ul>
              ) : <p className="mt-2 text-sm text-muted">저장소에서 일치하는 파일을 찾지 못했어요.</p>}
              {verified.unmatched > 0 && (
                <p className="mt-2 text-sm text-muted">경로가 없거나 파일명이 겹치는 배정 {verified.unmatched}개를 제외했어요.</p>
              )}
            </section>
          )}

          {analysis?.kind === 'stages' && (
            <ol className="space-y-3" aria-label="단계별 체크리스트 제안">
              {analysis.stages.map((stage) => (
                <li className="rounded-md border border-line bg-surface-muted/55 p-4" key={stage.title}>
                  <h3 className="text-sm font-semibold text-ink">{stage.title}</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
                    {stage.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          )}

          {actionError && !isChoosingApplyMode && <p className="text-sm font-medium text-accent" role="alert">{actionError}</p>}

          {analysis && analysis.markdownFiles.length > 0 && (
            <details className="text-xs text-muted">
              <summary className="cursor-pointer">확인한 Markdown {analysis.markdownFiles.length}개</summary>
              <ul className="mt-2 space-y-1">
                {analysis.markdownFiles.map((path) => <li className="break-all" key={path}>{path}</li>)}
              </ul>
            </details>
          )}
        </div>

        <footer className="flex flex-wrap justify-end gap-2 border-t border-line p-5 sm:px-7">
          {isChoosingApplyMode ? (
            <>
              <p className="w-full text-sm text-muted" ref={applyModePromptRef} tabIndex={-1}>
                덮어쓰기는 제안 목록으로 교체하고, 추가하기는 기존 목록 뒤에 새 항목을 붙여요.
              </p>
              {actionError && <p className="w-full text-sm font-medium text-accent" role="alert">{actionError}</p>}
              {isApplying && <p className="w-full text-sm text-muted" role="status">체크리스트 저장 중…</p>}
              <button className={secondaryButton} disabled={isApplying} onClick={() => {
                setActionError('')
                setIsChoosingApplyMode(false)
              }} type="button">취소</button>
              <button className={secondaryButton} disabled={isApplying} onClick={() => { void handleApply('replace') }} type="button">덮어쓰기</button>
              <button className={primaryButton} disabled={isApplying} onClick={() => { void handleApply('append') }} type="button">추가하기</button>
            </>
          ) : (
            <>
              <button className={secondaryButton} onClick={onClose} type="button">닫기</button>
              {verified && (
                <button className={secondaryButton} onClick={() => {
                  setVerified(null)
                  setActionError('')
                }} type="button">다른 팀원 선택</button>
              )}
              {analysisError && (
                <button className={primaryButton} onClick={() => {
                  setAnalysisError('')
                  setProgress(initialProgress)
                  setAttempt((value) => value + 1)
                }} type="button">다시 시도</button>
              )}
              {checklistTitles.length > 0 && (
                <button className={primaryButton} onClick={() => setIsChoosingApplyMode(true)} type="button">체크리스트 추가</button>
              )}
            </>
          )}
        </footer>
      </div>
    </div>
  )
}

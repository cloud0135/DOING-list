import type { Repository } from '../todos/todoData'

type FileAssignment = { path: string; task: string }
export type TeamMember = { name: string; files: FileAssignment[] }
export type ChecklistStage = { title: string; items: string[] }

export type RepositoryAnalysis = { markdownFiles: string[] } & (
  | { kind: 'members'; members: TeamMember[] }
  | { kind: 'stages'; stages: ChecklistStage[] }
  | { kind: 'none' }
)

export type VerifiedAssignments = { titles: string[]; unmatched: number }
export type RepositoryProgressCheck = {
  completedItemIds: string[]
  matched: number
  unmatched: number
}

type ProgressChecklistItem = { id: string; title: string }
type AnalysisRequest =
  | { action: 'analyze' }
  | { action: 'verify'; assignments: FileAssignment[] }
  | { action: 'refresh-progress'; checklist: ProgressChecklistItem[] }

type AnalysisEvent =
  | { type: 'progress' | 'error'; message: string }
  | { type: 'result'; analysis: RepositoryAnalysis }

async function requestAnalysis<T>(
  repository: Repository,
  request: AnalysisRequest,
  signal: AbortSignal,
  readResponse: (response: Response) => Promise<T>,
): Promise<T> {
  const endpoint = import.meta.env.VITE_REPOSITORY_ANALYSIS_ENDPOINT?.trim()
  if (!endpoint) throw new Error('저장소 분석 서버 주소가 설정되지 않았어요.')

  const timeout = AbortSignal.timeout(75_000)
  const { owner, name, defaultBranch } = repository
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repository: { owner, name, defaultBranch }, ...request }),
      signal: AbortSignal.any([signal, timeout]),
    })
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { message?: string } | null
      if (request.action === 'refresh-progress'
        && (response.status === 404 || payload?.message === '분석 요청 종류를 확인해 주세요.')) {
        throw new Error('레포 갱신 서버가 이전 버전이에요. 분석 서버를 다시 시작해 주세요.')
      }
      throw new Error(payload?.message || `분석 서버 요청이 실패했어요. (${response.status})`)
    }
    return await readResponse(response)
  } catch (error) {
    if (signal.aborted) throw error
    if (timeout.aborted) throw new Error('분석 서버 응답이 늦어지고 있어요. 다시 시도해 주세요.', { cause: error })
    if (error instanceof TypeError) {
      const message = request.action === 'refresh-progress'
        ? '레포 갱신 서버가 실행 중이지 않아요. 분석 서버를 다시 시작해 주세요.'
        : '분석 서버에 연결하지 못했어요.'
      throw new Error(message, { cause: error })
    }
    throw error
  }
}

async function readAnalysis(response: Response, onProgress: (message: string) => void) {
  if (!response.body || !response.headers.get('Content-Type')?.includes('application/x-ndjson')) {
    throw new Error('분석 서버 응답을 읽지 못했어요.')
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      buffer += done ? '\n' : value
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.trim()) continue
        const event = JSON.parse(line) as AnalysisEvent
        if (event.type === 'progress') onProgress(event.message)
        if (event.type === 'error') throw new Error(event.message)
        if (event.type === 'result') return event.analysis
      }
      if (done) break
    }
    throw new Error('분석 서버가 결과를 보내지 않았어요.')
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

export function analyzeRepository(repository: Repository, signal: AbortSignal, onProgress: (message: string) => void) {
  return requestAnalysis(repository, { action: 'analyze' }, signal, (response) => readAnalysis(response, onProgress))
}

export function verifyRepositoryAssignments(repository: Repository, member: TeamMember, signal: AbortSignal) {
  return requestAnalysis<VerifiedAssignments>(repository, { action: 'verify', assignments: member.files }, signal, (response) => response.json())
}

export function checkRepositoryProgress(
  repository: Repository,
  checklist: ProgressChecklistItem[],
  signal: AbortSignal,
) {
  return requestAnalysis<RepositoryProgressCheck>(
    repository,
    { action: 'refresh-progress', checklist },
    signal,
    async (response) => {
      const result = await response.json() as RepositoryProgressCheck
      if (!Array.isArray(result.completedItemIds)
        || typeof result.matched !== 'number'
        || typeof result.unmatched !== 'number') {
        throw new Error('레포 진행 상태 응답을 읽지 못했어요.')
      }
      return result
    },
  )
}

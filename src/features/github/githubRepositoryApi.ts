import type { Repository } from '../todos/todoData'

const githubApiBaseUrl = 'https://api.github.com'
const repositoriesPerPage = 100
const maximumPageCount = 100

type GitHubRepositoryResponse = {
  id: number
  name: string
  description: string | null
  language: string | null
  html_url: string
  default_branch: string
  owner: {
    login: string
  }
}

export type GitHubRepositoryErrorCode =
  | 'unauthorized'
  | 'rate-limited'
  | 'forbidden'
  | 'request-failed'

export class GitHubRepositoryError extends Error {
  readonly code: GitHubRepositoryErrorCode
  readonly retryAt: Date | null

  constructor(code: GitHubRepositoryErrorCode, message: string, retryAt: Date | null = null) {
    super(message)
    this.name = 'GitHubRepositoryError'
    this.code = code
    this.retryAt = retryAt
  }
}

type FetchPublicRepositoriesOptions = {
  accessToken: string
  signal?: AbortSignal
}

function hasNextPage(linkHeader: string | null) {
  return linkHeader?.split(',').some((link) => /rel="next"/.test(link)) ?? false
}

function getRateLimitReset(response: Response) {
  const resetAt = Number(response.headers.get('x-ratelimit-reset'))
  return Number.isFinite(resetAt) && resetAt > 0 ? new Date(resetAt * 1000) : null
}

async function createResponseError(response: Response) {
  if (response.status === 401) {
    return new GitHubRepositoryError(
      'unauthorized',
      'GitHub authentication has expired.',
    )
  }

  if (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0') {
    return new GitHubRepositoryError(
      'rate-limited',
      'GitHub API rate limit has been reached.',
      getRateLimitReset(response),
    )
  }

  if (response.status === 403) {
    return new GitHubRepositoryError(
      'forbidden',
      'GitHub did not allow access to the repositories.',
    )
  }

  return new GitHubRepositoryError(
    'request-failed',
    `GitHub repository request failed with status ${response.status}.`,
  )
}

function toRepository(repository: GitHubRepositoryResponse): Repository {
  return {
    id: repository.id,
    name: repository.name,
    owner: repository.owner.login,
    description: repository.description ?? '',
    language: repository.language ?? 'Unknown',
    url: repository.html_url,
    defaultBranch: repository.default_branch,
  }
}

async function fetchRepositoryPage(accessToken: string, page: number, signal?: AbortSignal) {
  const url = new URL('/user/repos', githubApiBaseUrl)
  url.searchParams.set('visibility', 'public')
  url.searchParams.set('affiliation', 'owner')
  url.searchParams.set('sort', 'updated')
  url.searchParams.set('direction', 'desc')
  url.searchParams.set('per_page', String(repositoriesPerPage))
  url.searchParams.set('page', String(page))

  let response: Response
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
      },
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new GitHubRepositoryError(
      'request-failed',
      'GitHub repository request could not be completed.',
    )
  }

  if (!response.ok) throw await createResponseError(response)

  const repositories = await response.json() as GitHubRepositoryResponse[]
  if (!Array.isArray(repositories)) {
    throw new GitHubRepositoryError(
      'request-failed',
      'GitHub returned an unexpected repository response.',
    )
  }

  return {
    repositories: repositories.map(toRepository),
    hasNextPage: hasNextPage(response.headers.get('link')),
  }
}

export async function fetchPublicRepositories({
  accessToken,
  signal,
}: FetchPublicRepositoriesOptions): Promise<Repository[]> {
  const repositories: Repository[] = []

  for (let page = 1; page <= maximumPageCount; page += 1) {
    const result = await fetchRepositoryPage(accessToken, page, signal)
    repositories.push(...result.repositories)
    if (!result.hasNextPage) return repositories
  }

  throw new GitHubRepositoryError(
    'request-failed',
    'GitHub repository pagination exceeded the supported limit.',
  )
}

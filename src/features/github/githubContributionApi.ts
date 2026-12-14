const githubGraphqlUrl = 'https://api.github.com/graphql'

const contributionCalendarQuery = `
  query ContributionCalendar {
    viewer {
      login
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            firstDay
            contributionDays {
              color
              contributionCount
              contributionLevel
              date
              weekday
            }
          }
        }
      }
    }
  }
`

export type GitHubContributionDay = {
  color: string
  contributionCount: number
  contributionLevel: string
  date: string
  weekday: number
}

export type GitHubContributionWeek = {
  firstDay: string
  contributionDays: GitHubContributionDay[]
}

export type GitHubContributionCalendar = {
  login: string
  totalContributions: number
  weeks: GitHubContributionWeek[]
}

type GitHubContributionResponse = {
  data?: {
    viewer?: {
      login?: string
      contributionsCollection?: {
        contributionCalendar?: {
          totalContributions?: number
          weeks?: GitHubContributionWeek[]
        }
      }
    }
  }
  errors?: Array<{ message?: string }>
}

type FetchGitHubContributionCalendarOptions = {
  accessToken: string
  signal?: AbortSignal
}

export async function fetchGitHubContributionCalendar({
  accessToken,
  signal,
}: FetchGitHubContributionCalendarOptions): Promise<GitHubContributionCalendar> {
  let response: Response

  try {
    response = await fetch(githubGraphqlUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: contributionCalendarQuery }),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new Error('GitHub 기여도 요청을 완료하지 못했어요.', { cause: error })
  }

  if (!response.ok) {
    if (response.status === 401) throw new Error('GitHub 로그인이 만료되었어요.')
    if (response.status === 403) throw new Error('GitHub 기여도 접근 권한이 없어요.')
    throw new Error('GitHub 기여도를 불러오지 못했어요.')
  }

  const result = await response.json() as GitHubContributionResponse
  if (result.errors?.length) {
    throw new Error('GitHub 기여도를 불러오지 못했어요.')
  }

  const viewer = result.data?.viewer
  const calendar = viewer?.contributionsCollection?.contributionCalendar

  if (
    typeof viewer?.login !== 'string'
    || typeof calendar?.totalContributions !== 'number'
    || !Array.isArray(calendar.weeks)
  ) {
    throw new Error('GitHub 기여도 응답 형식이 올바르지 않아요.')
  }

  return {
    login: viewer.login,
    totalContributions: calendar.totalContributions,
    weeks: calendar.weeks,
  }
}

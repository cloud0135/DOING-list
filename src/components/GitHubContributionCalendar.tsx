import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'
import { fetchGitHubContributionCalendar } from '../features/github/githubContributionApi'
import type {
  GitHubContributionCalendar as ContributionCalendar,
  GitHubContributionDay,
  GitHubContributionWeek,
} from '../features/github/githubContributionApi'

const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

const monthFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'short',
  timeZone: 'UTC',
})

const weekdayLabels = ['', '월', '', '수', '', '금', '']
const legendColors = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']

type ContributionRequestState = {
  accessToken: string
  calendar: ContributionCalendar | null
  error: string
  status: 'loading' | 'success' | 'error'
}

function toUtcDate(date: string) {
  return new Date(`${date}T00:00:00Z`)
}

function getMonthLabel(week: GitHubContributionWeek, weekIndex: number) {
  const monthStart = week.contributionDays.find((day) => toUtcDate(day.date).getUTCDate() === 1)
  const labelDay = monthStart ?? (weekIndex === 0 ? week.contributionDays[0] : undefined)
  return labelDay ? monthFormatter.format(toUtcDate(labelDay.date)) : ''
}

function getDayLabel(day: GitHubContributionDay) {
  return `${dateFormatter.format(toUtcDate(day.date))}: 기여 ${day.contributionCount}회`
}

function LoadingCalendar() {
  return (
    <div className="mt-4" role="status">
      <span className="sr-only">GitHub 기여도를 불러오는 중이에요.</span>
      <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]" aria-hidden="true">
        {Array.from({ length: 126 }, (_, index) => (
          <span className="size-2.5 rounded-[2px] bg-surface-muted" key={index} />
        ))}
      </div>
    </div>
  )
}

export function GitHubContributionCalendar() {
  const { session } = useAuth()
  const accessToken = session?.provider_token ?? null
  const [requestState, setRequestState] = useState<ContributionRequestState | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const activeRequest = requestState?.accessToken === accessToken ? requestState : null
  const calendar = activeRequest?.calendar ?? null
  const error = activeRequest?.error ?? ''
  const isLoading = accessToken !== null && activeRequest?.status !== 'success' && activeRequest?.status !== 'error'

  useEffect(() => {
    if (!accessToken) return

    const controller = new AbortController()
    let active = true

    fetchGitHubContributionCalendar({
      accessToken,
      signal: controller.signal,
    })
      .then((nextCalendar) => {
        if (active) {
          setRequestState({
            accessToken,
            calendar: nextCalendar,
            error: '',
            status: 'success',
          })
        }
      })
      .catch((requestError: unknown) => {
        if (!active || (requestError instanceof DOMException && requestError.name === 'AbortError')) return
        setRequestState({
          accessToken,
          calendar: null,
          error: requestError instanceof Error ? requestError.message : 'GitHub 기여도를 불러오지 못했어요.',
          status: 'error',
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, refreshKey])

  useEffect(() => {
    if (!calendar || !scrollContainerRef.current) return
    scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth
  }, [calendar])

  return (
    <section aria-labelledby="github-contribution-heading" className="mt-6 border-t border-line pt-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink" id="github-contribution-heading">GitHub 기여도</h3>
        {calendar && (
          <a
            className="shrink-0 text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
            href={`https://github.com/${encodeURIComponent(calendar.login)}`}
            rel="noreferrer"
            target="_blank"
          >
            {calendar.totalContributions}회
          </a>
        )}
      </div>

      {!accessToken ? (
        <div className="mt-3">
          <p className="text-sm leading-6 text-muted">GitHub 로그인 후 최근 1년 활동이 표시됩니다.</p>
          <Link className="mt-3 inline-block text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-accent" to="/login">
            GitHub 로그인
          </Link>
        </div>
      ) : isLoading ? (
        <LoadingCalendar />
      ) : error ? (
        <div className="mt-3">
          <p className="text-sm leading-6 text-muted" role="alert">{error}</p>
          <button
            className="mt-3 text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-accent"
            onClick={() => {
              setRequestState({ accessToken, calendar: null, error: '', status: 'loading' })
              setRefreshKey((current) => current + 1)
            }}
            type="button"
          >
            다시 불러오기
          </button>
        </div>
      ) : calendar && calendar.weeks.length > 0 ? (
        <>
          <div className="mt-4 overflow-x-auto pb-2" ref={scrollContainerRef}>
            <div
              aria-label={`최근 1년 GitHub 기여도, 총 ${calendar.totalContributions}회`}
              className="flex w-max gap-2"
              role="img"
            >
              <div className="grid grid-rows-7 gap-[3px] pt-6" aria-hidden="true">
                {weekdayLabels.map((label, index) => (
                  <span className="flex h-2.5 w-5 items-center text-[9px] leading-none text-muted" key={`${label}-${index}`}>
                    {label}
                  </span>
                ))}
              </div>

              <div className="flex w-max gap-[3px] pt-6" aria-hidden="true">
                {calendar.weeks.map((week, weekIndex) => {
                  const daysByWeekday = new Map(week.contributionDays.map((day) => [day.weekday, day]))
                  const monthLabel = getMonthLabel(week, weekIndex)

                  return (
                    <div className="relative grid grid-rows-7 gap-[3px]" key={week.firstDay}>
                      {monthLabel && (
                        <span className="absolute -top-5 left-0 whitespace-nowrap text-[10px] leading-none text-muted">
                          {monthLabel}
                        </span>
                      )}
                      {Array.from({ length: 7 }, (_, weekday) => {
                        const day = daysByWeekday.get(weekday)
                        return day ? (
                          <span
                            className="size-2.5 rounded-[2px] border border-line"
                            key={day.date}
                            style={{ backgroundColor: day.color }}
                            title={getDayLabel(day)}
                          />
                        ) : (
                          <span className="size-2.5" key={`${week.firstDay}-${weekday}`} />
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-muted" aria-label="기여도 색상 범례">
            <span>적음</span>
            {legendColors.map((color) => (
              <span className="size-2.5 rounded-[2px] border border-line" key={color} style={{ backgroundColor: color }} />
            ))}
            <span>많음</span>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm leading-6 text-muted">표시할 GitHub 기여도가 없어요.</p>
      )}
    </section>
  )
}

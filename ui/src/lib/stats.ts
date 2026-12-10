import type {
  ApplicationStatus,
  Interview,
  JobApplication,
  Offer,
} from '../types'
import { APPLICATION_STATUSES } from '../types'
import {
  formatDateShort,
  formatRange,
  parseDateTime,
  toISODate,
  todayISO,
} from './format'

const MS_PER_DAY = 86_400_000

export function countByStatus(
  applications: JobApplication[],
): Record<ApplicationStatus, number> {
  const counts = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, 0]),
  ) as Record<ApplicationStatus, number>

  for (const application of applications) {
    counts[application.status] += 1
  }

  return counts
}

export function interviewDateTime(interview: Interview): Date {
  return parseDateTime(interview.date, interview.time || '23:59')
}

export function isUpcomingInterview(interview: Interview, now = Date.now()): boolean {
  return (
    interview.status === 'scheduled' &&
    interviewDateTime(interview).getTime() >= now
  )
}

export function getUpcomingInterviews(interviews: Interview[]): Interview[] {
  const now = Date.now()
  return interviews
    .filter((interview) => isUpcomingInterview(interview, now))
    .sort((a, b) => interviewDateTime(a).getTime() - interviewDateTime(b).getTime())
}

export function getPastInterviews(interviews: Interview[]): Interview[] {
  const now = Date.now()
  return interviews
    .filter((interview) => !isUpcomingInterview(interview, now))
    .sort((a, b) => interviewDateTime(b).getTime() - interviewDateTime(a).getTime())
}

export interface DashboardStats {
  total: number
  thisMonth: number
  active: number
  interviewing: number
  offers: number
  upcomingInterviews: number
  nextInterview: Interview | null
  responseRate: number
  counts: Record<ApplicationStatus, number>
}

export function getDashboardStats(
  applications: JobApplication[],
  interviews: Interview[],
  offers: Offer[] = [],
): DashboardStats {
  const counts = countByStatus(applications)
  const total = applications.length
  const upcoming = getUpcomingInterviews(interviews)
  const openOffers = offers.filter(
    (offer) => offer.status === 'pending' || offer.status === 'negotiating',
  ).length

  const responded =
    counts.interviewing + counts.offer + counts.rejected
  const reachedOut =
    counts.applied + counts.interviewing + counts.offer + counts.rejected
  const responseRate = reachedOut
    ? Math.round((responded / reachedOut) * 100)
    : 0

  const monthPrefix = todayISO().slice(0, 7)
  const thisMonth = applications.filter((application) =>
    application.appliedDate.startsWith(monthPrefix),
  ).length

  return {
    total,
    thisMonth,
    active: counts.applied + counts.interviewing,
    interviewing: counts.interviewing,
    offers: openOffers,
    upcomingInterviews: upcoming.length,
    nextInterview: upcoming[0] ?? null,
    responseRate,
    counts,
  }
}

export interface WeekPoint {
  label: string
  range: string
  count: number
}

/** Application volume per week, oldest first. Wishlist items are excluded. */
export function weeklyActivity(
  applications: JobApplication[],
  weeks = 8,
): WeekPoint[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const mondayOffset = (today.getDay() + 6) % 7
  const currentMonday = new Date(today)
  currentMonday.setDate(today.getDate() - mondayOffset)

  const eligible = applications.filter(
    (application) => application.status !== 'wishlist',
  )

  const points: WeekPoint[] = []

  for (let index = weeks - 1; index >= 0; index -= 1) {
    const start = new Date(currentMonday)
    start.setDate(currentMonday.getDate() - index * 7)

    const end = new Date(start)
    end.setDate(start.getDate() + 6)

    const startDate = toISODate(start)
    const endDate = toISODate(end)
    const count = eligible.filter(
      (application) =>
        application.appliedDate >= startDate &&
        application.appliedDate <= endDate,
    ).length

    points.push({
      label: formatDateShort(startDate),
      range: formatRange(startDate, endDate),
      count,
    })
  }

  return points
}

export function countInterviewsNextDays(
  interviews: Interview[],
  days: number,
): number {
  const now = Date.now()
  const limit = now + days * MS_PER_DAY
  return interviews.filter((interview) => {
    const timestamp = interviewDateTime(interview).getTime()
    return (
      interview.status === 'scheduled' &&
      timestamp >= now &&
      timestamp <= limit
    )
  }).length
}

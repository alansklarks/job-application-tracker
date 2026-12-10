import { useMemo } from 'react'
import type { WeekPoint } from '../../lib/stats'
import {
  getDashboardStats,
  getUpcomingInterviews,
  weeklyActivity,
} from '../../lib/stats'
import {
  formatDayMonth,
  formatTime,
  relativeDayLabel,
} from '../../lib/format'
import type { Interview, JobApplication, Offer, View } from '../../types'
import {
  INTERVIEW_TYPE_LABEL,
  STATUS_META,
} from '../../types'
import { Icon } from '../Icons'
import type { IconName } from '../Icons'
import { StatusBadge } from '../ui/StatusBadge'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { EmptyState } from '../ui/Feedback'
import { StatusDonut } from './StatusDonut'
import { ActivityBarChart } from './ActivityBarChart'

interface DashboardProps {
  applications: JobApplication[]
  interviews: Interview[]
  offers: Offer[]
  onNavigate: (view: View) => void
  onOpenApplication: (id: string) => void
}

type Tone = 'indigo' | 'blue' | 'amber' | 'green'

interface StatCardProps {
  label: string
  value: number | string
  hint: string
  icon: IconName
  tone: Tone
  onClick: () => void
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone,
  onClick,
}: StatCardProps) {
  return (
    <button type="button" className="stat-card" onClick={onClick}>
      <span className="stat-top">
        <span className="stat-label">{label}</span>
        <span className={`stat-icon tone-${tone}`}>
          <Icon name={icon} size={18} />
        </span>
      </span>
      <span className="stat-value">{value}</span>
      <span className="stat-hint">{hint}</span>
    </button>
  )
}

export function Dashboard({
  applications,
  interviews,
  offers,
  onNavigate,
  onOpenApplication,
}: DashboardProps) {
  const stats = useMemo(
    () => getDashboardStats(applications, interviews, offers),
    [applications, interviews, offers],
  )
  const activity = useMemo<WeekPoint[]>(
    () => weeklyActivity(applications),
    [applications],
  )
  const upcoming = useMemo(
    () => getUpcomingInterviews(interviews),
    [interviews],
  )
  const recent = useMemo(
    () =>
      [...applications]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 5),
    [applications],
  )

  const applicationMap = useMemo(
    () => new Map(applications.map((application) => [application.id, application])),
    [applications],
  )

  return (
    <div className="dashboard">
      <section className="stat-grid" aria-label="Application statistics">
        <StatCard
          label="Total applications"
          value={stats.total}
          hint={`${stats.thisMonth} added this month`}
          icon="briefcase"
          tone="indigo"
          onClick={() => onNavigate('applications')}
        />
        <StatCard
          label="Active pipeline"
          value={stats.active}
          hint={`${stats.interviewing} in interview loops`}
          icon="clock"
          tone="blue"
          onClick={() => onNavigate('applications')}
        />
        <StatCard
          label="Interviews scheduled"
          value={stats.upcomingInterviews}
          hint={
            stats.nextInterview
              ? `Next interview ${relativeDayLabel(stats.nextInterview.date).toLowerCase()}`
              : 'Nothing on the calendar'
          }
          icon="calendar"
          tone="amber"
          onClick={() => onNavigate('interviews')}
        />
        <StatCard
          label="Offers"
          value={stats.offers}
          hint={`Response rate ${stats.responseRate}%`}
          icon="trophy"
          tone="green"
          onClick={() => onNavigate('offers')}
        />
      </section>

      <div className="dashboard-grid">
        <section className="card card-pad chart-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Pipeline breakdown</h2>
              <p className="card-subtitle">Where every application stands</p>
            </div>
            <span className="card-kicker">By status</span>
          </div>
          <StatusDonut counts={stats.counts} />
        </section>

        <section className="card card-pad chart-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Application activity</h2>
              <p className="card-subtitle">
                Roles submitted over the last 8 weeks
              </p>
            </div>
            <span className="card-kicker">
              {activity.reduce((sum, point) => sum + point.count, 0)} total
            </span>
          </div>
          <ActivityBarChart data={activity} />
        </section>
      </div>

      <div className="dashboard-grid dashboard-grid--even">
        <section className="card card-pad">
          <div className="card-header">
            <div>
              <h2 className="card-title">Upcoming interviews</h2>
              <p className="card-subtitle">The next conversations on deck</p>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate('interviews')}
            >
              View all <Icon name="chevron-right" size={14} />
            </button>
          </div>

          {upcoming.length === 0 ? (
            <EmptyState icon="calendar" title="No interviews scheduled" compact>
              When you book an interview, it will show up here.
            </EmptyState>
          ) : (
            <ul className="mini-list">
              {upcoming.slice(0, 4).map((interview) => {
                const application = applicationMap.get(
                  interview.applicationId,
                )
                const stamp = formatDayMonth(interview.date)

                return (
                  <li key={interview.id}>
                    <button
                      type="button"
                      className="mini-interview"
                      onClick={() => {
                        if (application) onOpenApplication(application.id)
                      }}
                    >
                      <span className="date-chip" aria-hidden="true">
                        <span>{stamp.month}</span>
                        <strong>{stamp.day}</strong>
                      </span>
                      <span className="mini-main">
                        <span className="mini-title">
                          {application?.role ?? 'Interview'}
                        </span>
                        <span className="mini-sub">
                          {application?.company ?? 'Application'} ·{' '}
                          {INTERVIEW_TYPE_LABEL[interview.type]}
                        </span>
                      </span>
                      <span className="mini-when">
                        {relativeDayLabel(interview.date)}
                        {interview.time
                          ? ` · ${formatTime(interview.time)}`
                          : ''}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="card card-pad">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recently updated</h2>
              <p className="card-subtitle">Pick up where you left off</p>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate('applications')}
            >
              View all <Icon name="chevron-right" size={14} />
            </button>
          </div>

          {recent.length === 0 ? (
            <EmptyState icon="briefcase" title="No applications yet" compact>
              Add your first role to start tracking your search.
            </EmptyState>
          ) : (
            <ul className="mini-list">
              {recent.map((application) => (
                <li key={application.id}>
                  <button
                    type="button"
                    className="mini-app"
                    onClick={() => onOpenApplication(application.id)}
                  >
                    <CompanyAvatar
                      company={application.company}
                      status={application.status}
                      size="sm"
                    />
                    <span className="mini-main">
                      <span className="mini-title">{application.role}</span>
                      <span className="mini-sub">
                        {application.company} ·{' '}
                        {STATUS_META[application.status].label}
                      </span>
                    </span>
                    <StatusBadge status={application.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

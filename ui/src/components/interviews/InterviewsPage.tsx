import { useMemo, useState } from 'react'
import type { Interview, JobApplication } from '../../types'
import {
  countInterviewsNextDays,
  getPastInterviews,
  getUpcomingInterviews,
} from '../../lib/stats'
import { Icon } from '../Icons'
import { EmptyState } from '../ui/Feedback'
import { InterviewItem } from './InterviewItem'

interface InterviewsPageProps {
  applications: JobApplication[]
  interviews: Interview[]
  onAddInterview: (applicationId?: string) => void
  onEditInterview: (interview: Interview) => void
  onDeleteInterview: (id: string) => Promise<void>
  onToggleInterview: (interview: Interview) => void
}

export function InterviewsPage({
  applications,
  interviews,
  onAddInterview,
  onEditInterview,
  onDeleteInterview,
  onToggleInterview,
}: InterviewsPageProps) {
  const [applicationFilter, setApplicationFilter] = useState('all')

  const upcoming = useMemo(
    () => getUpcomingInterviews(interviews),
    [interviews],
  )
  const past = useMemo(() => getPastInterviews(interviews), [interviews])
  const thisWeek = useMemo(
    () => countInterviewsNextDays(interviews, 7),
    [interviews],
  )
  const applicationMap = useMemo(
    () => new Map(applications.map((application) => [application.id, application])),
    [applications],
  )

  const matchesFilter = (interview: Interview) =>
    applicationFilter === 'all' ||
    interview.applicationId === applicationFilter

  const visibleUpcoming = upcoming.filter(matchesFilter)
  const visiblePast = past.filter(matchesFilter)
  const filterLabel =
    applicationFilter === 'all'
      ? null
      : applications.find((application) => application.id === applicationFilter)

  return (
    <div className="interviews-page">
      <section className="interview-summary card">
        <div className="summary-item">
          <span className="summary-value">{upcoming.length}</span>
          <span className="summary-label">Upcoming</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{thisWeek}</span>
          <span className="summary-label">Next 7 days</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{past.length}</span>
          <span className="summary-label">Past</span>
        </div>

        <div className="summary-actions">
          <label className="select-field">
            <span className="sr-only">Filter by application</span>
            <select
              className="select"
              value={applicationFilter}
              onChange={(event) => setApplicationFilter(event.target.value)}
            >
              <option value="all">All applications</option>
              {applications.map((application) => (
                <option key={application.id} value={application.id}>
                  {application.role} · {application.company}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAddInterview()}
            disabled={applications.length === 0}
          >
            <Icon name="plus" size={16} />
            Schedule interview
          </button>
        </div>
      </section>

      <section className="card card-pad">
        <div className="card-header">
          <div>
            <h2 className="card-title">Upcoming interviews</h2>
            <p className="card-subtitle">
              {filterLabel
                ? `Filtered to ${filterLabel.company}`
                : 'Sorted by the next conversation'}
            </p>
          </div>
          <span className="card-kicker">{visibleUpcoming.length}</span>
        </div>

        {visibleUpcoming.length === 0 ? (
          <EmptyState icon="calendar" title="Nothing scheduled">
            {applications.length === 0
              ? 'Add an application first, then schedule interviews from its detail view.'
              : 'Schedule an interview to keep your next steps visible.'}
          </EmptyState>
        ) : (
          <div className="interview-list">
            {visibleUpcoming.map((interview) => (
              <InterviewItem
                key={interview.id}
                interview={interview}
                application={applicationMap.get(interview.applicationId)}
                showApplication
                onEdit={onEditInterview}
                onDelete={onDeleteInterview}
                onToggle={onToggleInterview}
              />
            ))}
          </div>
        )}
      </section>

      <section className="card card-pad">
        <div className="card-header">
          <div>
            <h2 className="card-title">Past interviews</h2>
            <p className="card-subtitle">Completed, cancelled, or already past</p>
          </div>
          <span className="card-kicker">{visiblePast.length}</span>
        </div>

        {visiblePast.length === 0 ? (
          <EmptyState icon="clock" title="No past interviews" compact>
            Once an interview happens, it will be archived here.
          </EmptyState>
        ) : (
          <div className="interview-list">
            {visiblePast.map((interview) => (
              <InterviewItem
                key={interview.id}
                interview={interview}
                application={applicationMap.get(interview.applicationId)}
                showApplication
                onEdit={onEditInterview}
                onDelete={onDeleteInterview}
                onToggle={onToggleInterview}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

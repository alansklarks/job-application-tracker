import { useMemo, useState } from 'react'
import type { ApplicationStatus, Interview, JobApplication } from '../../types'
import {
  APPLICATION_STATUSES,
  STATUS_META,
  WORK_MODE_LABEL,
} from '../../types'
import { relativeDayLabel, formatDateShort } from '../../lib/format'
import { countByStatus } from '../../lib/stats'
import { Icon } from '../Icons'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { StatusBadge } from '../ui/StatusBadge'
import { EmptyState } from '../ui/Feedback'

type StatusFilter = 'all' | ApplicationStatus
type SortKey = 'newest' | 'oldest' | 'company' | 'status'

const STATUS_ORDER = new Map(
  APPLICATION_STATUSES.map((status, index) => [status, index]),
)

interface ApplicationsPageProps {
  applications: JobApplication[]
  interviews: Interview[]
  onOpenApplication: (id: string) => void
  onNewApplication: () => void
}

export function ApplicationsPage({
  applications,
  interviews,
  onOpenApplication,
  onNewApplication,
}: ApplicationsPageProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('newest')

  const counts = useMemo(() => countByStatus(applications), [applications])
  const interviewCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const interview of interviews) {
      map.set(
        interview.applicationId,
        (map.get(interview.applicationId) ?? 0) + 1,
      )
    }
    return map
  }, [interviews])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    const filtered = applications.filter((application) => {
      if (statusFilter !== 'all' && application.status !== statusFilter) {
        return false
      }
      if (!needle) return true
      return [
        application.company,
        application.role,
        application.location,
        application.source,
        application.notes,
      ].some((value) => value.toLowerCase().includes(needle))
    })

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'oldest':
          return a.appliedDate.localeCompare(b.appliedDate)
        case 'company':
          return a.company.localeCompare(b.company)
        case 'status':
          return (
            (STATUS_ORDER.get(a.status) ?? 0) -
              (STATUS_ORDER.get(b.status) ?? 0) ||
            b.updatedAt.localeCompare(a.updatedAt)
          )
        case 'newest':
        default:
          return (
            b.appliedDate.localeCompare(a.appliedDate) ||
            b.updatedAt.localeCompare(a.updatedAt)
          )
      }
    })
  }, [applications, query, sortKey, statusFilter])

  const hasFilters = statusFilter !== 'all' || query.trim().length > 0

  const resetFilters = () => {
    setStatusFilter('all')
    setQuery('')
  }

  return (
    <div className="applications-page">
      <section className="filter-panel" aria-label="Filter applications">
        <div className="toolbar">
          <div className="search-field">
            <Icon name="search" size={17} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search company, role, location, or notes…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search applications"
            />
            {query ? (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <Icon name="close" size={14} />
              </button>
            ) : null}
          </div>

          <label className="select-field">
            <span className="sr-only">Sort applications</span>
            <select
              className="select"
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as SortKey)}
            >
              <option value="newest">Newest applied</option>
              <option value="oldest">Oldest applied</option>
              <option value="company">Company A–Z</option>
              <option value="status">Status</option>
            </select>
          </label>

          <span className="result-count">
            {visible.length} of {applications.length}
          </span>
        </div>

        <div className="chip-row" role="group" aria-label="Filter by status">
          <button
            type="button"
            className={`chip${statusFilter === 'all' ? ' is-active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All
            <span className="chip-count">{applications.length}</span>
          </button>
          {APPLICATION_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              className={`chip${statusFilter === status ? ' is-active' : ''}${
                counts[status] === 0 ? ' is-empty' : ''
              }`}
              onClick={() => setStatusFilter(status)}
            >
              <span
                className="chip-dot"
                style={{ background: STATUS_META[status].color }}
              />
              {STATUS_META[status].label}
              <span className="chip-count">{counts[status]}</span>
            </button>
          ))}
        </div>
      </section>

      {visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={hasFilters ? 'search' : 'briefcase'}
            title={hasFilters ? 'No matching applications' : 'No applications yet'}
            action={
              hasFilters ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onNewApplication}
                >
                  <Icon name="plus" size={16} />
                  Add your first application
                </button>
              )
            }
          >
            {hasFilters
              ? 'Try a different search term or status.'
              : 'Track company details, documents, interviews, and outcomes as you go.'}
          </EmptyState>
        </div>
      ) : (
        <div className="card app-list">
          {visible.map((application) => {
            const interviewCount =
              interviewCounts.get(application.id) ?? 0

            return (
              <button
                key={application.id}
                type="button"
                className="app-row"
                onClick={() => onOpenApplication(application.id)}
              >
                <CompanyAvatar
                  company={application.company}
                  status={application.status}
                />

                <span className="app-row-main">
                  <span className="app-row-titleline">
                    <span className="app-row-role">{application.role}</span>
                    <span className="app-row-company">
                      {application.company}
                    </span>
                  </span>
                  <span className="app-row-meta">
                    {application.location ? (
                      <span>
                        <Icon name="map-pin" size={13} />
                        {application.location}
                      </span>
                    ) : null}
                    <span>{WORK_MODE_LABEL[application.workMode]}</span>
                    {application.salary ? (
                      <span>{application.salary}</span>
                    ) : null}
                    {interviewCount > 0 ? (
                      <span>
                        <Icon name="calendar" size={13} />
                        {interviewCount} interview
                        {interviewCount === 1 ? '' : 's'}
                      </span>
                    ) : null}
                  </span>
                </span>

                <span className="app-row-side">
                  <StatusBadge status={application.status} />
                  <span className="app-row-date">
                    {application.status === 'wishlist' ? 'Added' : 'Applied'}{' '}
                    {relativeDayLabel(application.appliedDate)}
                  </span>
                </span>

                <Icon
                  name="chevron-right"
                  size={16}
                  className="app-row-chevron"
                />
              </button>
            )
          })}
        </div>
      )}

      {hasFilters && visible.length > 0 ? (
        <p className="filter-footnote">
          Showing {visible.length} of {applications.length} applications ·{' '}
          <button type="button" className="link-btn" onClick={resetFilters}>
            Clear filters
          </button>
        </p>
      ) : null}

      {!hasFilters && applications.length > 0 ? (
        <p className="filter-footnote">
          Last application added{' '}
          {formatDateShort(
            [...applications]
              .map((application) => application.appliedDate)
              .sort()
              .at(-1) ?? '',
          )}
        </p>
      ) : null}
    </div>
  )
}

import { useMemo } from 'react'
import type { JobApplication, View } from '../../types'
import { WORK_MODE_LABEL } from '../../types'
import { formatDate, relativeDayLabel } from '../../lib/format'
import { Icon } from '../Icons'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { StatusBadge } from '../ui/StatusBadge'
import { EmptyState } from '../ui/Feedback'

interface OffersPageProps {
  applications: JobApplication[]
  onOpenApplication: (id: string) => void
  onEditApplication: (application: JobApplication) => void
  onNavigate: (view: View) => void
}

export function OffersPage({
  applications,
  onOpenApplication,
  onEditApplication,
  onNavigate,
}: OffersPageProps) {
  const offers = useMemo(
    () =>
      applications
        .filter((application) => application.status === 'offer')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [applications],
  )

  const companyCount = useMemo(
    () => new Set(offers.map((offer) => offer.company)).size,
    [offers],
  )
  const withSalary = offers.filter((offer) => offer.salary.trim()).length

  return (
    <div className="offers-page">
      <section className="interview-summary card">
        <div className="summary-item">
          <span className="summary-value">{offers.length}</span>
          <span className="summary-label">Active offers</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{companyCount}</span>
          <span className="summary-label">Companies</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{withSalary}</span>
          <span className="summary-label">With salary listed</span>
        </div>

        <div className="summary-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('applications')}
          >
            <Icon name="briefcase" size={16} />
            All applications
          </button>
        </div>
      </section>

      {offers.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="trophy"
            title="No offers yet"
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('applications')}
              >
                <Icon name="briefcase" size={16} />
                Browse applications
              </button>
            }
          >
            When an application moves to the Offer stage, it will appear here
            with its compensation and contact details.
          </EmptyState>
        </div>
      ) : (
        <div className="offer-grid">
          {offers.map((offer) => (
            <article className="card offer-card" key={offer.id}>
              <div className="offer-head">
                <CompanyAvatar
                  company={offer.company}
                  status={offer.status}
                />
                <div className="offer-heading">
                  <h2 className="offer-role">{offer.role}</h2>
                  <p className="offer-company">{offer.company}</p>
                </div>
                <StatusBadge status={offer.status} />
              </div>

              <dl className="offer-facts">
                <div>
                  <dt>Salary</dt>
                  <dd>{offer.salary || 'Not specified'}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{offer.location || '—'}</dd>
                </div>
                <div>
                  <dt>Work mode</dt>
                  <dd>{WORK_MODE_LABEL[offer.workMode]}</dd>
                </div>
                <div>
                  <dt>Applied</dt>
                  <dd>{formatDate(offer.appliedDate)}</dd>
                </div>
                {offer.contactName || offer.contactEmail ? (
                  <div className="span-2">
                    <dt>Contact</dt>
                    <dd>
                      {offer.contactName || 'Contact'}
                      {offer.contactEmail ? (
                        <a
                          className="detail-link"
                          href={`mailto:${offer.contactEmail}`}
                        >
                          {offer.contactEmail}
                        </a>
                      ) : null}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {offer.notes ? (
                <p className="offer-note">{offer.notes}</p>
              ) : null}

              <div className="offer-foot">
                <span className="offer-updated">
                  Updated {relativeDayLabel(offer.updatedAt.slice(0, 10))}
                </span>
                <div className="offer-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onEditApplication(offer)}
                  >
                    <Icon name="pencil" size={14} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onOpenApplication(offer.id)}
                  >
                    Open
                    <Icon name="chevron-right" size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

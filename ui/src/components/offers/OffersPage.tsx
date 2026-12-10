import { useMemo, useState } from 'react'
import type { JobApplication, Offer, View } from '../../types'
import {
  formatDateShort,
  parseDateTime,
  relativeDayLabel,
  todayISO,
} from '../../lib/format'
import { Icon } from '../Icons'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { OfferStatusBadge } from '../ui/OfferStatusBadge'
import { EmptyState } from '../ui/Feedback'
import { Modal } from '../ui/Modal'

const MS_PER_DAY = 86_400_000

function daysUntil(date: string): number {
  const target = parseDateTime(date)
  const today = parseDateTime(todayISO())
  return Math.round((target.getTime() - today.getTime()) / MS_PER_DAY)
}

function deadlineValue(offer: Offer): number {
  return offer.deadline
    ? parseDateTime(offer.deadline).getTime()
    : Number.POSITIVE_INFINITY
}

function isOpenOffer(offer: Offer): boolean {
  return offer.status === 'pending' || offer.status === 'negotiating'
}

interface OfferCardProps {
  offer: Offer
  application?: JobApplication
  onEdit: (offer: Offer) => void
  onDelete: (offer: Offer) => void
  onOpenApplication: (id: string) => void
}

function OfferCard({
  offer,
  application,
  onEdit,
  onDelete,
  onOpenApplication,
}: OfferCardProps) {
  const dueIn = offer.deadline ? daysUntil(offer.deadline) : null
  const dueSoon = dueIn !== null && dueIn >= 0 && dueIn <= 7

  return (
    <article className="card offer-card">
      <div className="offer-head">
        <CompanyAvatar
          company={application?.company ?? 'Offer'}
          status={application?.status ?? 'offer'}
        />
        <div className="offer-heading">
          <h3 className="offer-role">
            {application?.role ?? 'Offer details'}
          </h3>
          <p className="offer-company">
            {application?.company ?? 'Application unavailable'}
          </p>
        </div>
        <OfferStatusBadge status={offer.status} />
      </div>

      <dl className="offer-facts">
        <div>
          <dt>Base salary</dt>
          <dd>{offer.baseSalary || 'Not specified'}</dd>
        </div>
        <div>
          <dt>Bonus</dt>
          <dd>{offer.bonus || '—'}</dd>
        </div>
        <div>
          <dt>Equity</dt>
          <dd>{offer.equity || '—'}</dd>
        </div>
        <div>
          <dt>Received</dt>
          <dd>
            {formatDateShort(offer.receivedDate)}
            <span className="detail-sub">
              {relativeDayLabel(offer.receivedDate)}
            </span>
          </dd>
        </div>
        <div className="span-2">
          <dt>Deadline</dt>
          <dd>
            {offer.deadline ? (
              <>
                {formatDateShort(offer.deadline)}
                <span
                  className={`offer-deadline${dueSoon ? ' is-soon' : ''}`}
                >
                  {relativeDayLabel(offer.deadline)}
                </span>
              </>
            ) : (
              'No deadline'
            )}
          </dd>
        </div>
        {application?.contactName || application?.contactEmail ? (
          <div className="span-2">
            <dt>Contact</dt>
            <dd>
              {application.contactName || 'Contact'}
              {application.contactEmail ? (
                <a
                  className="detail-link"
                  href={`mailto:${application.contactEmail}`}
                >
                  {application.contactEmail}
                </a>
              ) : null}
            </dd>
          </div>
        ) : null}
      </dl>

      {offer.notes ? <p className="offer-note">{offer.notes}</p> : null}

      <div className="offer-foot">
        <span className="offer-updated">
          Updated {relativeDayLabel(offer.updatedAt.slice(0, 10))}
        </span>
        <div className="offer-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(offer)}
          >
            <Icon name="pencil" size={14} />
            Edit
          </button>
          {application ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onOpenApplication(application.id)}
            >
              Open
              <Icon name="chevron-right" size={14} />
            </button>
          ) : null}
          <button
            type="button"
            className="btn-quiet"
            onClick={() => onDelete(offer)}
            aria-label="Delete this offer"
            title="Delete offer"
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      </div>
    </article>
  )
}

interface OffersPageProps {
  applications: JobApplication[]
  offers: Offer[]
  onAddOffer: (applicationId?: string) => void
  onEditOffer: (offer: Offer) => void
  onDeleteOffer: (offer: Offer) => Promise<void>
  onOpenApplication: (id: string) => void
  onNavigate: (view: View) => void
}

export function OffersPage({
  applications,
  offers,
  onAddOffer,
  onEditOffer,
  onDeleteOffer,
  onOpenApplication,
  onNavigate,
}: OffersPageProps) {
  const [deleting, setDeleting] = useState<Offer | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const applicationMap = useMemo(
    () =>
      new Map(applications.map((application) => [application.id, application])),
    [applications],
  )

  const openOffers = useMemo(
    () =>
      offers
        .filter(isOpenOffer)
        .sort(
          (a, b) =>
            deadlineValue(a) - deadlineValue(b) ||
            b.receivedDate.localeCompare(a.receivedDate),
        ),
    [offers],
  )

  const closedOffers = useMemo(
    () =>
      offers
        .filter((offer) => !isOpenOffer(offer))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [offers],
  )

  const acceptedCount = offers.filter(
    (offer) => offer.status === 'accepted',
  ).length
  const dueSoonCount = openOffers.filter((offer) => {
    if (!offer.deadline) return false
    const dueIn = daysUntil(offer.deadline)
    return dueIn >= 0 && dueIn <= 7
  }).length

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    setDeleteError(null)
    try {
      await onDeleteOffer(deleting)
      setDeleting(null)
    } catch (cause) {
      setDeleteError(
        cause instanceof Error ? cause.message : 'Could not remove this offer.',
      )
    } finally {
      setDeleteBusy(false)
    }
  }

  const renderCard = (offer: Offer) => (
    <OfferCard
      key={offer.id}
      offer={offer}
      application={applicationMap.get(offer.applicationId)}
      onEdit={onEditOffer}
      onDelete={(item) => {
        setDeleteError(null)
        setDeleting(item)
      }}
      onOpenApplication={onOpenApplication}
    />
  )

  return (
    <div className="offers-page">
      <section className="interview-summary card">
        <div className="summary-item">
          <span className="summary-value">{openOffers.length}</span>
          <span className="summary-label">Open offers</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{acceptedCount}</span>
          <span className="summary-label">Accepted</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{dueSoonCount}</span>
          <span className="summary-label">Due in 7 days</span>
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
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAddOffer()}
            disabled={applications.length === 0}
          >
            <Icon name="plus" size={16} />
            Record offer
          </button>
        </div>
      </section>

      {offers.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="trophy"
            title="No offers yet"
            action={
              applications.length === 0 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('applications')}
                >
                  <Icon name="briefcase" size={16} />
                  Browse applications
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onAddOffer()}
                >
                  <Icon name="plus" size={16} />
                  Record your first offer
                </button>
              )
            }
          >
            {applications.length === 0
              ? 'Add an application first, then record its offer details here.'
              : 'Record compensation, deadlines, and your decision status to keep every offer in one place.'}
          </EmptyState>
        </div>
      ) : null}

      {openOffers.length > 0 ? (
        <section className="offer-section">
          <div className="offer-section-head">
            <div>
              <h2 className="card-title">Open offers</h2>
              <p className="card-subtitle">
                Pending decisions and active negotiations
              </p>
            </div>
            <span className="card-kicker">{openOffers.length}</span>
          </div>
          <div className="offer-grid">{openOffers.map(renderCard)}</div>
        </section>
      ) : null}

      {closedOffers.length > 0 ? (
        <section className="offer-section">
          <div className="offer-section-head">
            <div>
              <h2 className="card-title">Closed offers</h2>
              <p className="card-subtitle">Accepted, declined, or expired</p>
            </div>
            <span className="card-kicker">{closedOffers.length}</span>
          </div>
          <div className="offer-grid">{closedOffers.map(renderCard)}</div>
        </section>
      ) : null}

      {deleting ? (
        <Modal
          title="Delete offer?"
          description="The application and its other details will be kept."
          onClose={() => setDeleting(null)}
          size="sm"
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDeleting(null)}
                disabled={deleteBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => void handleDelete()}
                disabled={deleteBusy}
              >
                {deleteBusy ? 'Deleting…' : 'Delete offer'}
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            <strong>
              {applicationMap.get(deleting.applicationId)?.company ??
                'This application'}
            </strong>{' '}
            — the offer details will be removed. You can record a new offer
            later.
          </p>
          {deleteError ? (
            <p className="form-error" role="alert">
              {deleteError}
            </p>
          ) : null}
        </Modal>
      ) : null}
    </div>
  )
}

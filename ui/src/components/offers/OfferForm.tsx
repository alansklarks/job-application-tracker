import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type {
  JobApplication,
  Offer,
  OfferInput,
  OfferStatus,
} from '../../types'
import { OFFER_STATUSES, OFFER_STATUS_META } from '../../types'
import { todayISO } from '../../lib/format'
import { Modal } from '../ui/Modal'

const FORM_ID = 'offer-form'

function createInput(
  applications: JobApplication[],
  offers: Offer[],
  defaultApplicationId?: string,
): OfferInput {
  const taken = new Set(offers.map((offer) => offer.applicationId))
  const firstAvailable = applications.find(
    (application) => !taken.has(application.id),
  )

  return {
    applicationId:
      defaultApplicationId && !taken.has(defaultApplicationId)
        ? defaultApplicationId
        : firstAvailable?.id ?? '',
    status: 'pending',
    baseSalary: '',
    bonus: '',
    equity: '',
    receivedDate: todayISO(),
    deadline: null,
    notes: '',
  }
}

function fromOffer(offer: Offer): OfferInput {
  return {
    applicationId: offer.applicationId,
    status: offer.status,
    baseSalary: offer.baseSalary,
    bonus: offer.bonus,
    equity: offer.equity,
    receivedDate: offer.receivedDate,
    deadline: offer.deadline,
    notes: offer.notes,
  }
}

interface OfferFormProps {
  applications: JobApplication[]
  offers: Offer[]
  initial?: Offer | null
  defaultApplicationId?: string
  onClose: () => void
  onSubmit: (input: OfferInput) => Promise<void>
}

export function OfferForm({
  applications,
  offers,
  initial,
  defaultApplicationId,
  onClose,
  onSubmit,
}: OfferFormProps) {
  const [form, setForm] = useState<OfferInput>(() =>
    initial
      ? fromOffer(initial)
      : createInput(applications, offers, defaultApplicationId),
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const takenApplicationIds = useMemo(
    () => new Set(offers.map((offer) => offer.applicationId)),
    [offers],
  )

  const availableApplications = useMemo(
    () =>
      applications.filter(
        (application) =>
          application.id === form.applicationId ||
          !takenApplicationIds.has(application.id),
      ),
    [applications, form.applicationId, takenApplicationIds],
  )

  const update = <K extends keyof OfferInput>(
    key: K,
    value: OfferInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    if (!form.applicationId) {
      setError('Choose an application for this offer.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await onSubmit({
        ...form,
        baseSalary: form.baseSalary.trim(),
        bonus: form.bonus.trim(),
        equity: form.equity.trim(),
        deadline: form.deadline || null,
        notes: form.notes.trim(),
      })
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save this offer.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={initial ? 'Edit offer' : 'Record offer'}
      description={
        initial
          ? 'Update compensation, timing, or the decision status.'
          : 'Capture the offer details so the decision is easy to track.'
      }
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={submitting || !form.applicationId}
          >
            {submitting
              ? 'Saving…'
              : initial
                ? 'Save changes'
                : 'Record offer'}
          </button>
        </>
      }
    >
      <form id={FORM_ID} className="form" onSubmit={handleSubmit}>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        {applications.length === 0 ? (
          <p className="form-hint">
            Add an application first, then you can record an offer for it.
          </p>
        ) : null}

        {applications.length > 0 && availableApplications.length === 0 ? (
          <p className="form-hint">
            Every application already has an offer. Edit an existing offer
            instead.
          </p>
        ) : null}

        <label className="field">
          <span>Application *</span>
          <select
            className="select"
            value={form.applicationId}
            onChange={(event) => update('applicationId', event.target.value)}
            required
            autoFocus
          >
            {availableApplications.length === 0 ? (
              <option value="">No applications available</option>
            ) : null}
            {availableApplications.map((application) => (
              <option key={application.id} value={application.id}>
                {application.role} · {application.company}
              </option>
            ))}
          </select>
        </label>

        <div className="form-grid">
          <label className="field">
            <span>Status</span>
            <select
              className="select"
              value={form.status}
              onChange={(event) =>
                update('status', event.target.value as OfferStatus)
              }
            >
              {OFFER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {OFFER_STATUS_META[status].label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Received *</span>
            <input
              className="input"
              type="date"
              value={form.receivedDate}
              onChange={(event) => update('receivedDate', event.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Base salary</span>
            <input
              className="input"
              value={form.baseSalary}
              onChange={(event) => update('baseSalary', event.target.value)}
              placeholder="$150,000"
            />
          </label>
          <label className="field">
            <span>Bonus</span>
            <input
              className="input"
              value={form.bonus}
              onChange={(event) => update('bonus', event.target.value)}
              placeholder="10% annual target"
            />
          </label>
          <label className="field">
            <span>Equity</span>
            <input
              className="input"
              value={form.equity}
              onChange={(event) => update('equity', event.target.value)}
              placeholder="0.05% options"
            />
          </label>
          <label className="field">
            <span>Deadline</span>
            <input
              className="input"
              type="date"
              value={form.deadline ?? ''}
              onChange={(event) =>
                update('deadline', event.target.value || null)
              }
            />
          </label>
        </div>

        <label className="field">
          <span>Notes</span>
          <textarea
            className="textarea"
            rows={4}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            placeholder="Negotiation points, start date, questions to ask…"
          />
        </label>
      </form>
    </Modal>
  )
}

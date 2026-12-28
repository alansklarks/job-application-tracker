import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import type {
  JobApplication,
  Offer,
  OfferInput,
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
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<OfferInput>({
    defaultValues: initial
      ? fromOffer(initial)
      : createInput(applications, offers, defaultApplicationId),
  })

  const form = watch()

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

  const onFormSubmit = async (data: OfferInput) => {
    if (!data.applicationId) {
      setError('root', { message: 'Choose an application for this offer.' })
      return
    }
    try {
      await onSubmit({
        ...data,
        baseSalary: data.baseSalary.trim(),
        bonus: data.bonus.trim(),
        equity: data.equity.trim(),
        deadline: data.deadline || null,
        notes: data.notes.trim(),
      })
    } catch (cause) {
      setError('root', {
        message: cause instanceof Error ? cause.message : 'Could not save this offer.',
      })
    }
  }

  const rootError = errors.root?.message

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
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={isSubmitting || !form.applicationId}
          >
            {isSubmitting
              ? 'Saving…'
              : initial
                ? 'Save changes'
                : 'Record offer'}
          </button>
        </>
      }
    >
      <form id={FORM_ID} className="form" onSubmit={handleSubmit(onFormSubmit)}>
        {rootError ? (
          <p className="form-error" role="alert">
            {rootError}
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
            onChange={(event) => setValue('applicationId', event.target.value)}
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
            <select className="select" {...register('status')}>
              {OFFER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {OFFER_STATUS_META[status].label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Received *</span>
            <input className="input" type="date" {...register('receivedDate')} required />
          </label>
          <label className="field">
            <span>Base salary</span>
            <input className="input" {...register('baseSalary')} placeholder="$150,000" />
          </label>
          <label className="field">
            <span>Bonus</span>
            <input className="input" {...register('bonus')} placeholder="10% annual target" />
          </label>
          <label className="field">
            <span>Equity</span>
            <input className="input" {...register('equity')} placeholder="0.05% options" />
          </label>
          <label className="field">
            <span>Deadline</span>
            <input
              className="input"
              type="date"
              value={form.deadline ?? ''}
              onChange={(event) => setValue('deadline', event.target.value || null)}
            />
          </label>
        </div>

        <label className="field">
          <span>Notes</span>
          <textarea
            className="textarea"
            rows={4}
            {...register('notes')}
            placeholder="Negotiation points, start date, questions to ask…"
          />
        </label>
      </form>
    </Modal>
  )
}

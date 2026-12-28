import { useForm } from 'react-hook-form'
import type {
  Interview,
  InterviewInput,
  InterviewStatus,
  JobApplication,
} from '../../types'
import {
  INTERVIEW_STATUS_META,
  INTERVIEW_TYPES,
} from '../../types'
import { todayISO } from '../../lib/format'
import { Modal } from '../ui/Modal'

const FORM_ID = 'interview-form'
const INTERVIEW_STATUSES: InterviewStatus[] = [
  'scheduled',
  'completed',
  'cancelled',
]

function createInput(
  applications: JobApplication[],
  defaultApplicationId?: string,
): InterviewInput {
  return {
    applicationId: defaultApplicationId ?? applications[0]?.id ?? '',
    date: todayISO(),
    time: '',
    type: 'video',
    status: 'scheduled',
    notes: '',
  }
}

function fromInterview(interview: Interview): InterviewInput {
  return {
    applicationId: interview.applicationId,
    date: interview.date,
    time: interview.time,
    type: interview.type,
    status: interview.status,
    notes: interview.notes,
  }
}

interface InterviewFormProps {
  applications: JobApplication[]
  initial?: Interview | null
  defaultApplicationId?: string
  onClose: () => void
  onSubmit: (input: InterviewInput) => Promise<void>
}

export function InterviewForm({
  applications,
  initial,
  defaultApplicationId,
  onClose,
  onSubmit,
}: InterviewFormProps) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<InterviewInput>({
    defaultValues: initial
      ? fromInterview(initial)
      : createInput(applications, defaultApplicationId),
  })

  const onFormSubmit = async (data: InterviewInput) => {
    if (!data.applicationId) {
      setError('root', { message: 'Choose an application for this interview.' })
      return
    }
    try {
      await onSubmit({ ...data, notes: data.notes.trim() })
    } catch (cause) {
      setError('root', {
        message: cause instanceof Error ? cause.message : 'Could not save this interview.',
      })
    }
  }

  const rootError = errors.root?.message

  return (
    <Modal
      title={initial ? 'Edit interview' : 'Schedule interview'}
      description={
        initial
          ? 'Update the timing or details for this conversation.'
          : 'Add the date so upcoming interviews show up on your dashboard.'
      }
      onClose={onClose}
      size="sm"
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
            disabled={isSubmitting || applications.length === 0}
          >
            {isSubmitting
              ? 'Saving…'
              : initial
                ? 'Save changes'
                : 'Schedule interview'}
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
            Add an application first, then you can schedule an interview for it.
          </p>
        ) : null}

        <label className="field">
          <span>Application *</span>
          <select className="select" {...register('applicationId')} required autoFocus>
            {applications.map((application) => (
              <option key={application.id} value={application.id}>
                {application.role} · {application.company}
              </option>
            ))}
          </select>
        </label>

        <div className="form-grid">
          <label className="field">
            <span>Date *</span>
            <input className="input" type="date" {...register('date')} required />
          </label>
          <label className="field">
            <span>Time</span>
            <input className="input" type="time" {...register('time')} />
          </label>
          <label className="field">
            <span>Type</span>
            <select className="select" {...register('type')}>
              {INTERVIEW_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Status</span>
            <select className="select" {...register('status')}>
              {INTERVIEW_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {INTERVIEW_STATUS_META[status].label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span>Notes</span>
          <textarea
            className="textarea"
            rows={4}
            {...register('notes')}
            placeholder="Interviewers, format, prep notes…"
          />
        </label>
      </form>
    </Modal>
  )
}

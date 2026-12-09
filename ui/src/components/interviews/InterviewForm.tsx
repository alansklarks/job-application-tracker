import { useState } from 'react'
import type { FormEvent } from 'react'
import type {
  Interview,
  InterviewInput,
  InterviewStatus,
  InterviewType,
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
  const [form, setForm] = useState<InterviewInput>(() =>
    initial
      ? fromInterview(initial)
      : createInput(applications, defaultApplicationId),
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    if (!form.applicationId) {
      setError('Choose an application for this interview.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await onSubmit({
        ...form,
        notes: form.notes.trim(),
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not save this interview.',
      )
    } finally {
      setSubmitting(false)
    }
  }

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
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={submitting || applications.length === 0}
          >
            {submitting
              ? 'Saving…'
              : initial
                ? 'Save changes'
                : 'Schedule interview'}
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
            Add an application first, then you can schedule an interview for it.
          </p>
        ) : null}

        <label className="field">
          <span>Application *</span>
          <select
            className="select"
            value={form.applicationId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                applicationId: event.target.value,
              }))
            }
            required
            autoFocus
          >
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
            <input
              className="input"
              type="date"
              value={form.date}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
              required
            />
          </label>
          <label className="field">
            <span>Time</span>
            <input
              className="input"
              type="time"
              value={form.time}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  time: event.target.value,
                }))
              }
            />
          </label>
          <label className="field">
            <span>Type</span>
            <select
              className="select"
              value={form.type}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  type: event.target.value as InterviewType,
                }))
              }
            >
              {INTERVIEW_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Status</span>
            <select
              className="select"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as InterviewStatus,
                }))
              }
            >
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
            value={form.notes}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                notes: event.target.value,
              }))
            }
            placeholder="Interviewers, format, prep notes…"
          />
        </label>
      </form>
    </Modal>
  )
}

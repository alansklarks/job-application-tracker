import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type {
  ApplicationInput,
  Attachment,
  JobApplication,
  WorkMode,
} from '../../types'
import {
  APPLICATION_STATUSES,
  STATUS_META,
  WORK_MODES,
} from '../../types'
import { formatBytes, todayISO, uid } from '../../lib/format'
import { Icon } from '../Icons'
import { Modal } from '../ui/Modal'

const MAX_PDF_BYTES = 1.5 * 1024 * 1024
const SOURCE_OPTIONS = [
  'LinkedIn',
  'Referral',
  'Company site',
  'Indeed',
  'Recruiter',
  'Job board',
  'Job fair',
  'Other',
]

function createEmptyInput(): ApplicationInput {
  return {
    company: '',
    role: '',
    status: 'applied',
    appliedDate: todayISO(),
    location: '',
    workMode: 'remote',
    salary: '',
    url: '',
    source: '',
    contactName: '',
    contactEmail: '',
    notes: '',
    attachments: [],
  }
}

function toInput(application: JobApplication): ApplicationInput {
  return {
    company: application.company,
    role: application.role,
    status: application.status,
    appliedDate: application.appliedDate,
    location: application.location,
    workMode: application.workMode,
    salary: application.salary,
    url: application.url,
    source: application.source,
    contactName: application.contactName,
    contactEmail: application.contactEmail,
    notes: application.notes,
    attachments: application.attachments.map((attachment) => ({
      ...attachment,
    })),
  }
}

interface ApplicationFormProps {
  initial?: JobApplication | null
  onClose: () => void
  onSubmit: (input: ApplicationInput) => Promise<void>
}

const FORM_ID = 'application-form'

export function ApplicationForm({
  initial,
  onClose,
  onSubmit,
}: ApplicationFormProps) {
  const [form, setForm] = useState<ApplicationInput>(() =>
    initial ? toInput(initial) : createEmptyInput(),
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [docError, setDocError] = useState<string | null>(null)
  const [emailOpen, setEmailOpen] = useState(false)
  const [emailDraft, setEmailDraft] = useState({
    from: '',
    subject: '',
    body: '',
  })
  const [emailError, setEmailError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const update = <K extends keyof ApplicationInput>(
    key: K,
    value: ApplicationInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const handlePdfFile = (file?: File) => {
    if (!file) return
    setDocError(null)

    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      setDocError('Only PDF files can be attached.')
      return
    }

    if (file.size > MAX_PDF_BYTES) {
      setDocError('PDFs must be 1.5 MB or smaller in this local demo.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : ''
      if (!content) {
        setDocError('That file could not be read. Try another PDF.')
        return
      }

      setForm((current) => ({
        ...current,
        attachments: [
          ...current.attachments,
          {
            id: uid('att'),
            kind: 'pdf',
            name: file.name,
            size: file.size,
            content,
            addedAt: new Date().toISOString(),
          },
        ],
      }))
    }
    reader.onerror = () => {
      setDocError('That file could not be read. Try another PDF.')
    }
    reader.readAsDataURL(file)
  }

  const addEmailAttachment = () => {
    const body = emailDraft.body.trim()
    if (!body) {
      setEmailError('Paste the email body before adding it.')
      return
    }

    const subject = emailDraft.subject.trim() || 'Pasted email'
    const attachment: Attachment = {
      id: uid('att'),
      kind: 'email',
      name: subject,
      size: new Blob([body]).size,
      content: body,
      subject,
      from: emailDraft.from.trim(),
      addedAt: new Date().toISOString(),
    }

    setForm((current) => ({
      ...current,
      attachments: [...current.attachments, attachment],
    }))
    setEmailDraft({ from: '', subject: '', body: '' })
    setEmailError(null)
    setEmailOpen(false)
  }

  const removeAttachment = (id: string) => {
    setForm((current) => ({
      ...current,
      attachments: current.attachments.filter(
        (attachment) => attachment.id !== id,
      ),
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    if (!form.company.trim() || !form.role.trim()) {
      setError('Company and job title are required.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await onSubmit({
        ...form,
        company: form.company.trim(),
        role: form.role.trim(),
        location: form.location.trim(),
        salary: form.salary.trim(),
        url: form.url.trim(),
        source: form.source.trim(),
        contactName: form.contactName.trim(),
        contactEmail: form.contactEmail.trim(),
        notes: form.notes.trim(),
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not save this application.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={initial ? 'Edit application' : 'New application'}
      description={
        initial
          ? 'Keep the details current so nothing slips through the cracks.'
          : 'Add a role, capture the details, and attach any documents you have.'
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
            disabled={submitting}
          >
            {submitting
              ? 'Saving…'
              : initial
                ? 'Save changes'
                : 'Add application'}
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

        <fieldset className="form-section">
          <legend className="form-section-title">Role &amp; company</legend>
          <div className="form-grid">
            <label className="field">
              <span>Company name *</span>
              <input
                className="input"
                value={form.company}
                onChange={(event) => update('company', event.target.value)}
                placeholder="e.g. Northwind Labs"
                required
                autoFocus
              />
            </label>
            <label className="field">
              <span>Job title *</span>
              <input
                className="input"
                value={form.role}
                onChange={(event) => update('role', event.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
                required
              />
            </label>
            <label className="field span-2">
              <span>Job posting URL</span>
              <input
                className="input"
                type="url"
                value={form.url}
                onChange={(event) => update('url', event.target.value)}
                placeholder="https://company.com/jobs/role"
              />
            </label>
            <label className="field">
              <span>Source</span>
              <input
                className="input"
                list="application-sources"
                value={form.source}
                onChange={(event) => update('source', event.target.value)}
                placeholder="Where did you find it?"
              />
              <datalist id="application-sources">
                {SOURCE_OPTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>
            <label className="field">
              <span>Work mode</span>
              <select
                className="select"
                value={form.workMode}
                onChange={(event) =>
                  update('workMode', event.target.value as WorkMode)
                }
              >
                {WORK_MODES.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Application details</legend>
          <div className="form-grid">
            <label className="field">
              <span>Status</span>
              <select
                className="select"
                value={form.status}
                onChange={(event) =>
                  update(
                    'status',
                    event.target.value as ApplicationInput['status'],
                  )
                }
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_META[status].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{form.status === 'wishlist' ? 'Added on' : 'Applied on'} *</span>
              <input
                className="input"
                type="date"
                value={form.appliedDate}
                onChange={(event) => update('appliedDate', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Location</span>
              <input
                className="input"
                value={form.location}
                onChange={(event) => update('location', event.target.value)}
                placeholder="City, state, or region"
              />
            </label>
            <label className="field">
              <span>Salary range</span>
              <input
                className="input"
                value={form.salary}
                onChange={(event) => update('salary', event.target.value)}
                placeholder="e.g. $140k – $170k"
              />
            </label>
            <label className="field">
              <span>Contact name</span>
              <input
                className="input"
                value={form.contactName}
                onChange={(event) => update('contactName', event.target.value)}
                placeholder="Recruiter or hiring manager"
              />
            </label>
            <label className="field">
              <span>Contact email</span>
              <input
                className="input"
                type="email"
                value={form.contactEmail}
                onChange={(event) => update('contactEmail', event.target.value)}
                placeholder="name@company.com"
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Documents</legend>
          <p className="form-hint">
            Attach the job description as a PDF, or paste an email thread for
            reference.
          </p>

          <div className="attach-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Icon name="file-text" size={15} />
              Upload PDF
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setEmailOpen((open) => !open)}
            >
              <Icon name="mail" size={15} />
              Paste email
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(event) => {
                handlePdfFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>

          {docError ? (
            <p className="form-error" role="alert">
              {docError}
            </p>
          ) : null}

          {emailOpen ? (
            <div className="email-panel">
              <div className="form-grid">
                <label className="field">
                  <span>From</span>
                  <input
                    className="input"
                    value={emailDraft.from}
                    onChange={(event) =>
                      setEmailDraft((draft) => ({
                        ...draft,
                        from: event.target.value,
                      }))
                    }
                    placeholder="recruiter@company.com"
                  />
                </label>
                <label className="field">
                  <span>Subject</span>
                  <input
                    className="input"
                    value={emailDraft.subject}
                    onChange={(event) =>
                      setEmailDraft((draft) => ({
                        ...draft,
                        subject: event.target.value,
                      }))
                    }
                    placeholder="Interview invitation"
                  />
                </label>
                <label className="field span-2">
                  <span>Email body *</span>
                  <textarea
                    className="textarea"
                    rows={4}
                    value={emailDraft.body}
                    onChange={(event) =>
                      setEmailDraft((draft) => ({
                        ...draft,
                        body: event.target.value,
                      }))
                    }
                    placeholder="Paste the email content here…"
                  />
                </label>
              </div>
              {emailError ? (
                <p className="form-error" role="alert">
                  {emailError}
                </p>
              ) : null}
              <div className="email-panel-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setEmailOpen(false)
                    setEmailError(null)
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={addEmailAttachment}
                >
                  Add email
                </button>
              </div>
            </div>
          ) : null}

          {form.attachments.length > 0 ? (
            <ul className="attach-list">
              {form.attachments.map((attachment) => (
                <li key={attachment.id} className="attach-item">
                  <span className="attach-icon">
                    <Icon
                      name={attachment.kind === 'pdf' ? 'file-text' : 'mail'}
                      size={17}
                    />
                  </span>
                  <span className="attach-meta">
                    <span className="attach-name">{attachment.name}</span>
                    <span className="attach-sub">
                      {attachment.kind === 'pdf' ? 'PDF' : 'Email'} ·{' '}
                      {formatBytes(attachment.size)}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={() => removeAttachment(attachment.id)}
                    aria-label={`Remove ${attachment.name}`}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="form-hint form-hint--muted">
              No documents attached yet.
            </p>
          )}

          <p className="form-hint form-hint--muted">
            PDFs up to 1.5 MB are stored in this browser for the demo.
          </p>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Notes</legend>
          <label className="field">
            <span className="sr-only">Notes</span>
            <textarea
              className="textarea"
              rows={4}
              value={form.notes}
              onChange={(event) => update('notes', event.target.value)}
              placeholder="Interview prep, follow-up reminders, feedback, salary notes…"
            />
          </label>
        </fieldset>
      </form>
    </Modal>
  )
}

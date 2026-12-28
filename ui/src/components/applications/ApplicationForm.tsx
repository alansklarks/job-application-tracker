import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import type {
  ApplicationInput,
  Attachment,
  JobApplication,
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
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm<ApplicationInput>({
    defaultValues: initial ? toInput(initial) : createEmptyInput(),
  })

  const [docError, setDocError] = useState<string | null>(null)
  const [emailOpen, setEmailOpen] = useState(false)
  const [emailDraft, setEmailDraft] = useState({
    from: '',
    subject: '',
    body: '',
  })
  const [emailError, setEmailError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const form = watch()
  const attachments = form.attachments ?? []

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

      setValue('attachments', [
        ...attachments,
        {
          id: uid('att'),
          kind: 'pdf',
          name: file.name,
          size: file.size,
          content,
          addedAt: new Date().toISOString(),
        },
      ])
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

    setValue('attachments', [...attachments, attachment])
    setEmailDraft({ from: '', subject: '', body: '' })
    setEmailError(null)
    setEmailOpen(false)
  }

  const removeAttachment = (id: string) => {
    setValue(
      'attachments',
      attachments.filter((attachment) => attachment.id !== id),
    )
  }

  const onFormSubmit = async (data: ApplicationInput) => {
    if (!data.company.trim() || !data.role.trim()) {
      setError('Company and job title are required.')
      return
    }
    try {
      await onSubmit({
        ...data,
        company: data.company.trim(),
        role: data.role.trim(),
        location: data.location.trim(),
        salary: data.salary.trim(),
        url: data.url.trim(),
        source: data.source.trim(),
        contactName: data.contactName.trim(),
        contactEmail: data.contactEmail.trim(),
        notes: data.notes.trim(),
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not save this application.',
      )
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
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'Saving…'
              : initial
                ? 'Save changes'
                : 'Add application'}
          </button>
        </>
      }
    >
      <form id={FORM_ID} className="form" onSubmit={handleSubmit(onFormSubmit)}>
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
                {...register('company')}
                placeholder="e.g. Northwind Labs"
                required
                autoFocus
              />
            </label>
            <label className="field">
              <span>Job title *</span>
              <input
                className="input"
                {...register('role')}
                placeholder="e.g. Senior Frontend Engineer"
                required
              />
            </label>
            <label className="field span-2">
              <span>Job posting URL</span>
              <input
                className="input"
                type="url"
                {...register('url')}
                placeholder="https://company.com/jobs/role"
              />
            </label>
            <label className="field">
              <span>Source</span>
              <input
                className="input"
                list="application-sources"
                {...register('source')}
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
              <select className="select" {...register('workMode')}>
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
              <select className="select" {...register('status')}>
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_META[status].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{form.status === 'wishlist' ? 'Added on' : 'Applied on'} *</span>
              <input className="input" type="date" {...register('appliedDate')} required />
            </label>
            <label className="field">
              <span>Location</span>
              <input className="input" {...register('location')} placeholder="City, state, or region" />
            </label>
            <label className="field">
              <span>Salary range</span>
              <input className="input" {...register('salary')} placeholder="e.g. $140k – $170k" />
            </label>
            <label className="field">
              <span>Contact name</span>
              <input className="input" {...register('contactName')} placeholder="Recruiter or hiring manager" />
            </label>
            <label className="field">
              <span>Contact email</span>
              <input className="input" type="email" {...register('contactEmail')} placeholder="name@company.com" />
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

          {attachments.length > 0 ? (
            <ul className="attach-list">
              {attachments.map((attachment) => (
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
              {...register('notes')}
              placeholder="Interview prep, follow-up reminders, feedback, salary notes…"
            />
          </label>
        </fieldset>
      </form>
    </Modal>
  )
}

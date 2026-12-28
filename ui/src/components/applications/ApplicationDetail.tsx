import { useMemo, useState } from 'react'
import type {
  ApplicationInput,
  ApplicationStatus,
  Attachment,
  Contact,
  Interview,
  JobApplication,
} from '../../types'
import {
  APPLICATION_STATUSES,
  STATUS_META,
  WORK_MODE_LABEL,
} from '../../types'
import {
  formatBytes,
  formatDate,
  initials,
  relativeDayLabel,
} from '../../lib/format'
import { getPastInterviews, getUpcomingInterviews } from '../../lib/stats'
import { Icon } from '../Icons'
import { Dialog } from '../ui/Dialog'
import { Modal } from '../ui/Modal'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { StatusBadge } from '../ui/StatusBadge'
import { InterviewItem } from '../interviews/InterviewItem'

interface ApplicationDetailProps {
  application: JobApplication
  contacts: Contact[]
  interviews: Interview[]
  onClose: () => void
  onEdit: (application: JobApplication) => void
  onUpdate: (
    id: string,
    patch: Partial<ApplicationInput>,
  ) => Promise<JobApplication>
  onDelete: (application: JobApplication) => Promise<void>
  onAddContact: (applicationId: string) => void
  onEditContact: (contact: Contact) => void
  onDeleteContact: (contact: Contact) => Promise<void>
  onAddInterview: (applicationId: string) => void
  onEditInterview: (interview: Interview) => void
  onDeleteInterview: (id: string) => Promise<void>
  onToggleInterview: (interview: Interview) => void
}

function emailDownloadLink(attachment: Attachment): string {
  const headers = [
    attachment.from ? `From: ${attachment.from}` : '',
    attachment.subject ? `Subject: ${attachment.subject}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  const content = `${headers ? `${headers}\n\n` : ''}${attachment.content}`
  return `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`
}

function openPdf(attachment: Attachment): void {
  fetch(attachment.content)
    .then((response) => response.blob())
    .then((blob) => {
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener,noreferrer')
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    })
    .catch(() => {
      window.open(attachment.content, '_blank', 'noopener,noreferrer')
    })
}

export function ApplicationDetail({
  application,
  contacts,
  interviews,
  onClose,
  onEdit,
  onUpdate,
  onDelete,
  onAddContact,
  onEditContact,
  onDeleteContact,
  onAddInterview,
  onEditInterview,
  onDeleteInterview,
  onToggleInterview,
}: ApplicationDetailProps) {
  const [statusBusy, setStatusBusy] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [viewingEmail, setViewingEmail] = useState<Attachment | null>(null)

  const relatedInterviews = useMemo(
    () => interviews.filter((item) => item.applicationId === application.id),
    [interviews, application.id],
  )
  const relatedContacts = useMemo(
    () =>
      contacts
        .filter((contact) => contact.applicationId === application.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [contacts, application.id],
  )
  const upcoming = useMemo(
    () => getUpcomingInterviews(relatedInterviews),
    [relatedInterviews],
  )
  const past = useMemo(
    () => getPastInterviews(relatedInterviews),
    [relatedInterviews],
  )

  const handleStatusChange = async (status: ApplicationStatus) => {
    if (status === application.status) return
    setStatusBusy(true)
    setStatusError(null)
    try {
      await onUpdate(application.id, { status })
    } catch (cause) {
      setStatusError(
        cause instanceof Error ? cause.message : 'Could not update the status.',
      )
    } finally {
      setStatusBusy(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await onDelete(application)
    } catch (cause) {
      setDeleteError(
        cause instanceof Error
          ? cause.message
          : 'Could not delete this application.',
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog
      label={`${application.role} at ${application.company}`}
      onClose={onClose}
    >
      <header className="detail-head">
        <div className="detail-head-top">
          <CompanyAvatar
            company={application.company}
            status={application.status}
            size="lg"
          />
          <div className="detail-heading">
            <p className="detail-company">{application.company}</p>
            <h2 className="detail-role">{application.role}</h2>
            <div className="detail-badges">
              <StatusBadge status={application.status} />
              <span className="detail-meta-text">
                {WORK_MODE_LABEL[application.workMode]}
                {application.location ? ` · ${application.location}` : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--plain detail-close"
            onClick={onClose}
            aria-label="Close details"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="detail-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(application)}
          >
            <Icon name="pencil" size={14} />
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmingDelete(true)}
          >
            <Icon name="trash" size={14} />
            Delete
          </button>
        </div>
      </header>

      <div className="detail-body">
        <div className="status-switcher">
          <label className="field field--inline">
            <span>Status</span>
            <select
              className="select"
              value={application.status}
              onChange={(event) =>
                void handleStatusChange(
                  event.target.value as ApplicationStatus,
                )
              }
              disabled={statusBusy}
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_META[status].label}
                </option>
              ))}
            </select>
          </label>
          {statusBusy ? <span className="saving-note">Saving…</span> : null}
          {statusError ? (
            <p className="form-error" role="alert">
              {statusError}
            </p>
          ) : null}
        </div>

        <section className="detail-section">
          <h3 className="detail-section-title">Overview</h3>
          <dl className="detail-grid">
            <div>
              <dt>Applied</dt>
              <dd>
                {formatDate(application.appliedDate)}
                <span className="detail-sub">
                  {relativeDayLabel(application.appliedDate)}
                </span>
              </dd>
            </div>
            <div>
              <dt>Work mode</dt>
              <dd>{WORK_MODE_LABEL[application.workMode]}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{application.location || '—'}</dd>
            </div>
            <div>
              <dt>Salary</dt>
              <dd>{application.salary || 'Not specified'}</dd>
            </div>
            <div>
              <dt>Source</dt>
              <dd>{application.source || '—'}</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>
                {application.contactName || application.contactEmail ? (
                  <>
                    {application.contactName || 'Contact'}
                    {application.contactEmail ? (
                      <a
                        className="detail-link"
                        href={`mailto:${application.contactEmail}`}
                      >
                        {application.contactEmail}
                      </a>
                    ) : null}
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            {application.url ? (
              <div className="span-2">
                <dt>Job posting</dt>
                <dd>
                  <a
                    className="detail-link detail-link--inline"
                    href={application.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {application.url}
                    <Icon name="external-link" size={13} />
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section className="detail-section">
          <div className="section-head">
            <h3 className="detail-section-title">
              Interviews
              <span className="section-count">{relatedInterviews.length}</span>
            </h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onAddInterview(application.id)}
            >
              <Icon name="plus" size={14} />
              Add interview
            </button>
          </div>

          {relatedInterviews.length === 0 ? (
            <p className="detail-empty">
              No interviews yet. Add a date to start building the timeline.
            </p>
          ) : (
            <div className="interview-list">
              {[...upcoming, ...past].map((interview) => (
                <InterviewItem
                  key={interview.id}
                  interview={interview}
                  onEdit={onEditInterview}
                  onDelete={onDeleteInterview}
                  onToggle={onToggleInterview}
                />
              ))}
            </div>
          )}
        </section>

        <section className="detail-section">
          <div className="section-head">
            <h3 className="detail-section-title">
              Contacts
              <span className="section-count">{relatedContacts.length}</span>
            </h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onAddContact(application.id)}
            >
              <Icon name="plus" size={14} />
              Add contact
            </button>
          </div>

          {relatedContacts.length === 0 ? (
            <p className="detail-empty">
              No contacts yet. Add the recruiter or hiring manager you are
              talking with so you can keep track of next steps.
            </p>
          ) : (
            <ul className="contact-list">
              {relatedContacts.map((contact) => (
                <li key={contact.id} className="contact-list-item">
                  <span className="contact-avatar" aria-hidden="true">
                    {initials(contact.name)}
                  </span>
                  <span className="contact-list-main">
                    <span className="contact-list-name">{contact.name}</span>
                    <span className="contact-list-role">
                      {contact.role || 'Contact'}
                      {contact.email ? ` · ${contact.email}` : ''}
                      {contact.phone ? ` · ${contact.phone}` : ''}
                    </span>
                  </span>
                  <span className="row-actions">
                    <button
                      type="button"
                      className="btn-quiet"
                      onClick={() => onEditContact(contact)}
                      aria-label={`Edit ${contact.name}`}
                      title="Edit contact"
                    >
                      <Icon name="pencil" size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-quiet"
                      onClick={() => {
                        void onDeleteContact(contact).catch(() => {})
                      }}
                      aria-label={`Delete ${contact.name}`}
                      title="Delete contact"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="detail-section">
          <h3 className="detail-section-title">
            Documents
            <span className="section-count">{application.attachments.length}</span>
          </h3>

          {application.attachments.length === 0 ? (
            <p className="detail-empty">
              No documents attached. Use Edit to add a PDF or paste an email.
            </p>
          ) : (
            <ul className="attach-list">
              {application.attachments.map((attachment) => (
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
                      {attachment.kind === 'pdf' ? 'PDF' : 'Email'}
                      {attachment.from ? ` · ${attachment.from}` : ''} ·{' '}
                      {formatBytes(attachment.size)}
                    </span>
                  </span>
                  {attachment.kind === 'email' ? (
                    <>
                      <button
                        type="button"
                        className="btn-quiet"
                        onClick={() => setViewingEmail(attachment)}
                        title="View email"
                        aria-label={`View ${attachment.name}`}
                      >
                        <Icon name="eye" size={16} />
                      </button>
                      <a
                        className="btn-quiet"
                        href={emailDownloadLink(attachment)}
                        download={`${attachment.name}.txt`}
                        title="Download email"
                        aria-label={`Download ${attachment.name}`}
                      >
                        <Icon name="download" size={16} />
                      </a>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-quiet"
                        onClick={() => openPdf(attachment)}
                        title="Open PDF"
                        aria-label={`Open ${attachment.name}`}
                      >
                        <Icon name="eye" size={16} />
                      </button>
                      <a
                        className="btn-quiet"
                        href={attachment.content}
                        download={attachment.name}
                        title="Download PDF"
                        aria-label={`Download ${attachment.name}`}
                      >
                        <Icon name="download" size={16} />
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="detail-section">
          <h3 className="detail-section-title">Notes</h3>
          {application.notes ? (
            <p className="detail-notes">{application.notes}</p>
          ) : (
            <p className="detail-empty">
              No notes yet. Use Edit to add context for your future self.
            </p>
          )}
        </section>

        <footer className="detail-foot">
          Added {formatDate(application.createdAt.slice(0, 10))} · Updated{' '}
          {formatDate(application.updatedAt.slice(0, 10))}
        </footer>
      </div>

      {viewingEmail ? (
        <Modal
          title={viewingEmail.subject ?? viewingEmail.name}
          description={
            viewingEmail.from ? `From ${viewingEmail.from}` : undefined
          }
          onClose={() => setViewingEmail(null)}
          size="sm"
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setViewingEmail(null)}
              >
                Close
              </button>
              <a
                className="btn btn-primary"
                href={emailDownloadLink(viewingEmail)}
                download={`${viewingEmail.name}.txt`}
              >
                <Icon name="download" size={15} />
                Download
              </a>
            </>
          }
        >
          <pre className="email-view">{viewingEmail.content}</pre>
        </Modal>
      ) : null}

      {confirmingDelete ? (
        <Modal
          title="Delete application?"
          description="This action cannot be undone."
          onClose={() => setConfirmingDelete(false)}
          size="sm"
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => void handleDelete()}
                disabled={deleting}
              >
                {deleting ? 'Deleting…' : 'Delete application'}
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            <strong>
              {application.company} — {application.role}
            </strong>{' '}
            and its {relatedInterviews.length} interview
            {relatedInterviews.length === 1 ? '' : 's'} will be removed.
          </p>
          {deleteError ? (
            <p className="form-error" role="alert">
              {deleteError}
            </p>
          ) : null}
        </Modal>
      ) : null}
    </Dialog>
  )
}

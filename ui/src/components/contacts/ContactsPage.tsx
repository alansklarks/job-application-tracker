import { useMemo, useState } from 'react'
import type { Contact, JobApplication, View } from '../../types'
import { initials, relativeDayLabel, todayISO } from '../../lib/format'
import { Icon } from '../Icons'
import { EmptyState } from '../ui/Feedback'
import { Modal } from '../ui/Modal'

interface ContactsPageProps {
  applications: JobApplication[]
  contacts: Contact[]
  onAddContact: (applicationId?: string) => void
  onEditContact: (contact: Contact) => void
  onDeleteContact: (contact: Contact) => Promise<void>
  onOpenApplication: (id: string) => void
  onNavigate: (view: View) => void
}

interface ContactCardProps {
  contact: Contact
  application?: JobApplication
  onEdit: (contact: Contact) => void
  onDelete: (contact: Contact) => void
  onOpenApplication: (id: string) => void
}

function ContactCard({
  contact,
  application,
  onEdit,
  onDelete,
  onOpenApplication,
}: ContactCardProps) {
  const company =
    contact.company || application?.company || 'Unknown company'

  return (
    <article className="card contact-card">
      <div className="contact-head">
        <span className="contact-avatar" aria-hidden="true">
          {initials(contact.name)}
        </span>
        <div className="contact-heading">
          <h3 className="contact-name">{contact.name}</h3>
          <p className="contact-role">{contact.role || 'Contact'}</p>
        </div>
        <span className="contact-company">{company}</span>
      </div>

      <dl className="contact-facts">
        {contact.email ? (
          <div>
            <dt>Email</dt>
            <dd>
              <a className="detail-link" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </dd>
          </div>
        ) : null}
        {contact.phone ? (
          <div>
            <dt>Phone</dt>
            <dd>
              <a className="detail-link" href={`tel:${contact.phone}`}>
                {contact.phone}
              </a>
            </dd>
          </div>
        ) : null}
        {application ? (
          <div>
            <dt>Application</dt>
            <dd>
              <button
                type="button"
                className="link-btn"
                onClick={() => onOpenApplication(application.id)}
              >
                {application.role} · {application.company}
                <Icon name="chevron-right" size={13} />
              </button>
            </dd>
          </div>
        ) : null}
      </dl>

      {contact.notes ? (
        <p className="contact-notes">{contact.notes}</p>
      ) : null}

      <div className="contact-foot">
        <span className="contact-updated">
          Updated {relativeDayLabel(contact.updatedAt.slice(0, 10))}
        </span>
        <div className="contact-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(contact)}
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
            onClick={() => onDelete(contact)}
            aria-label={`Delete ${contact.name}`}
            title="Delete contact"
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      </div>
    </article>
  )
}

export function ContactsPage({
  applications,
  contacts,
  onAddContact,
  onEditContact,
  onDeleteContact,
  onOpenApplication,
  onNavigate,
}: ContactsPageProps) {
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [applicationFilter, setApplicationFilter] = useState('all')
  const [deleting, setDeleting] = useState<Contact | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const applicationMap = useMemo(
    () => new Map(applications.map((application) => [application.id, application])),
    [applications],
  )

  const applicationOptions = useMemo(
    () =>
      [...applications].sort((a, b) =>
        `${a.company} · ${a.role}`.localeCompare(`${b.company} · ${b.role}`),
      ),
    [applications],
  )

  const roles = useMemo(
    () =>
      Array.from(new Set(contacts.map((contact) => contact.role))).filter(
        (role) => Boolean(role),
      ),
    [contacts],
  )

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return contacts
      .filter((contact) => {
        if (roleFilter !== 'all' && contact.role !== roleFilter) return false
        if (
          applicationFilter !== 'all' &&
          contact.applicationId !== applicationFilter
        ) {
          return false
        }
        if (!needle) return true
        const application = applicationMap.get(contact.applicationId)
        return [
          contact.name,
          contact.role,
          contact.email,
          contact.phone,
          contact.company,
          contact.notes,
          application?.role,
          application?.company,
        ]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(needle))
      })
      .sort(
        (a, b) =>
          b.updatedAt.localeCompare(a.updatedAt) ||
          a.name.localeCompare(b.name),
      )
  }, [applicationFilter, applicationMap, contacts, query, roleFilter])

  const applicationsCovered = useMemo(
    () => new Set(contacts.map((contact) => contact.applicationId)).size,
    [contacts],
  )

  const monthPrefix = todayISO().slice(0, 7)
  const addedThisMonth = contacts.filter((contact) =>
    contact.createdAt.startsWith(monthPrefix),
  ).length

  const hasFilters =
    query.trim().length > 0 ||
    roleFilter !== 'all' ||
    applicationFilter !== 'all'

  const resetFilters = () => {
    setQuery('')
    setRoleFilter('all')
    setApplicationFilter('all')
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    setDeleteError(null)
    try {
      await onDeleteContact(deleting)
      setDeleting(null)
    } catch (cause) {
      setDeleteError(
        cause instanceof Error ? cause.message : 'Could not remove this contact.',
      )
    } finally {
      setDeleteBusy(false)
    }
  }

  const renderCard = (contact: Contact) => (
    <ContactCard
      key={contact.id}
      contact={contact}
      application={applicationMap.get(contact.applicationId)}
      onEdit={onEditContact}
      onDelete={(item) => {
        setDeleteError(null)
        setDeleting(item)
      }}
      onOpenApplication={onOpenApplication}
    />
  )

  return (
    <div className="contacts-page">
      <section className="interview-summary card">
        <div className="summary-item">
          <span className="summary-value">{contacts.length}</span>
          <span className="summary-label">Contacts</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{applicationsCovered}</span>
          <span className="summary-label">Applications covered</span>
        </div>
        <div className="summary-item">
          <span className="summary-value">{addedThisMonth}</span>
          <span className="summary-label">Added this month</span>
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
            onClick={() => onAddContact()}
            disabled={applications.length === 0}
          >
            <Icon name="plus" size={16} />
            Add contact
          </button>
        </div>
      </section>

      <section className="filter-panel" aria-label="Filter contacts">
        <div className="toolbar">
          <div className="search-field">
            <Icon name="search" size={17} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search name, role, email, company, or notes…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search contacts"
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
            <span className="sr-only">Filter by role</span>
            <select
              className="select"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="all">All roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>

          <label className="select-field">
            <span className="sr-only">Filter by application</span>
            <select
              className="select"
              value={applicationFilter}
              onChange={(event) => setApplicationFilter(event.target.value)}
            >
              <option value="all">All applications</option>
              {applicationOptions.map((application) => (
                <option key={application.id} value={application.id}>
                  {application.role} · {application.company}
                </option>
              ))}
            </select>
          </label>

          <span className="result-count">
            {visible.length} of {contacts.length}
          </span>
        </div>
      </section>

      {contacts.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="users"
            title={
              applications.length === 0
                ? 'No applications yet'
                : 'No contacts yet'
            }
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
                  onClick={() => onAddContact()}
                >
                  <Icon name="plus" size={16} />
                  Add your first contact
                </button>
              )
            }
          >
            {applications.length === 0
              ? 'Add an application first, then track the recruiters and hiring managers who help move it forward.'
              : 'Add recruiters, hiring managers, and other contacts so you always know who to follow up with.'}
          </EmptyState>
        </div>
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="search"
            title="No matching contacts"
            action={
              <button
                type="button"
                className="btn btn-ghost"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            }
          >
            Try a different search term, role, or application.
          </EmptyState>
        </div>
      ) : (
        <section className="contact-section">
          <div className="contact-section-head">
            <div>
              <h2 className="card-title">All contacts</h2>
              <p className="card-subtitle">
                {hasFilters
                  ? 'Filtered to your current search'
                  : 'Everyone you are tracking across the search'}
              </p>
            </div>
            <span className="card-kicker">{visible.length}</span>
          </div>
          <div className="contact-grid">{visible.map(renderCard)}</div>
        </section>
      )}

      {deleting ? (
        <Modal
          title="Delete contact?"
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
                {deleteBusy ? 'Deleting…' : 'Delete contact'}
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            <strong>
              {deleting.name} —{' '}
              {applicationMap.get(deleting.applicationId)?.company ??
                'this application'}
            </strong>{' '}
            — the contact will be removed. You can add them again later.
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
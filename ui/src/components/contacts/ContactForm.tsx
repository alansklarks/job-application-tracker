import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Contact, ContactInput, JobApplication } from '../../types'
import { CONTACT_ROLE_SUGGESTIONS } from '../../types'
import { Modal } from '../ui/Modal'

const FORM_ID = 'contact-form'

function createInput(
  applications: JobApplication[],
  defaultApplicationId?: string,
): ContactInput {
  const application =
    applications.find((item) => item.id === defaultApplicationId) ??
    applications[0]

  return {
    applicationId: application?.id ?? '',
    name: '',
    role: '',
    email: '',
    phone: '',
    company: application?.company ?? '',
    notes: '',
  }
}

function fromContact(contact: Contact): ContactInput {
  return {
    applicationId: contact.applicationId,
    name: contact.name,
    role: contact.role,
    email: contact.email,
    phone: contact.phone,
    company: contact.company,
    notes: contact.notes,
  }
}

interface ContactFormProps {
  applications: JobApplication[]
  initial?: Contact | null
  defaultApplicationId?: string
  onClose: () => void
  onSubmit: (input: ContactInput) => Promise<void>
}

export function ContactForm({
  applications,
  initial,
  defaultApplicationId,
  onClose,
  onSubmit,
}: ContactFormProps) {
  const [form, setForm] = useState<ContactInput>(() =>
    initial ? fromContact(initial) : createInput(applications, defaultApplicationId),
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = <K extends keyof ContactInput>(
    key: K,
    value: ContactInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const handleApplicationChange = (applicationId: string) => {
    const application = applications.find((item) => item.id === applicationId)
    setForm((current) => ({
      ...current,
      applicationId,
      company: application?.company ?? current.company,
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    if (!form.applicationId) {
      setError('Choose an application for this contact.')
      return
    }

    if (!form.name.trim()) {
      setError('Add a name for this contact.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await onSubmit({
        ...form,
        name: form.name.trim(),
        role: form.role.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        company: form.company.trim(),
        notes: form.notes.trim(),
      })
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save this contact.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={initial ? 'Edit contact' : 'Add contact'}
      description={
        initial
          ? 'Update this recruiter or hiring manager and their notes.'
          : 'Capture the person who can help move an application forward.'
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
            disabled={submitting || applications.length === 0}
          >
            {submitting
              ? 'Saving…'
              : initial
                ? 'Save changes'
                : 'Add contact'}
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
            Add an application first, then you can add a contact for it.
          </p>
        ) : null}

        <label className="field">
          <span>Application *</span>
          <select
            className="select"
            value={form.applicationId}
            onChange={(event) => handleApplicationChange(event.target.value)}
            required
            autoFocus
          >
            {applications.length === 0 ? (
              <option value="">No applications available</option>
            ) : null}
            {applications.map((application) => (
              <option key={application.id} value={application.id}>
                {application.role} · {application.company}
              </option>
            ))}
          </select>
        </label>

        <div className="form-grid">
          <label className="field">
            <span>Name *</span>
            <input
              className="input"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              placeholder="Jordan Avery"
              required
            />
          </label>
          <label className="field">
            <span>Role</span>
            <input
              className="input"
              value={form.role}
              onChange={(event) => update('role', event.target.value)}
              placeholder="Recruiter / hiring manager"
              list="contact-role-suggestions"
            />
            <datalist id="contact-role-suggestions">
              {CONTACT_ROLE_SUGGESTIONS.map((role) => (
                <option key={role} value={role} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Email</span>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              placeholder="name@company.com"
            />
          </label>
          <label className="field">
            <span>Phone</span>
            <input
              className="input"
              type="tel"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
              placeholder="+1 555 0100"
            />
          </label>
        </div>

        <label className="field">
          <span>Company</span>
          <input
            className="input"
            value={form.company}
            onChange={(event) => update('company', event.target.value)}
            placeholder="Company name"
          />
        </label>

        <label className="field">
          <span>Notes</span>
          <textarea
            className="textarea"
            rows={4}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            placeholder="Relationship, next step, or context to remember…"
          />
        </label>
      </form>
    </Modal>
  )
}
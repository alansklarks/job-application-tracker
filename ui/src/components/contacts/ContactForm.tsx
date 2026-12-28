import { useForm } from 'react-hook-form'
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
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<ContactInput>({
    defaultValues: initial
      ? fromContact(initial)
      : createInput(applications, defaultApplicationId),
  })

  const applicationId = watch('applicationId')

  const handleApplicationChange = (value: string) => {
    const application = applications.find((item) => item.id === value)
    setValue('applicationId', value)
    if (application) setValue('company', application.company)
  }

  const onFormSubmit = async (data: ContactInput) => {
    if (!data.applicationId) {
      setError('applicationId', { message: 'Choose an application for this contact.' })
      return
    }
    if (!data.name.trim()) {
      setError('name', { message: 'Add a name for this contact.' })
      return
    }
    try {
      await onSubmit({
        ...data,
        name: data.name.trim(),
        role: data.role.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        company: data.company.trim(),
        notes: data.notes.trim(),
      })
    } catch (cause) {
      setError('root', {
        message: cause instanceof Error ? cause.message : 'Could not save this contact.',
      })
    }
  }

  const rootError = errors.root?.message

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
                : 'Add contact'}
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
            Add an application first, then you can add a contact for it.
          </p>
        ) : null}

        <label className="field">
          <span>Application *</span>
          <select
            className="select"
            value={applicationId}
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
          {errors.applicationId?.message ? (
            <p className="form-error">{errors.applicationId.message}</p>
          ) : null}
        </label>

        <div className="form-grid">
          <label className="field">
            <span>Name *</span>
            <input
              className="input"
              {...register('name')}
              placeholder="Jordan Avery"
              required
            />
            {errors.name?.message ? (
              <p className="form-error">{errors.name.message}</p>
            ) : null}
          </label>
          <label className="field">
            <span>Role</span>
            <input
              className="input"
              {...register('role')}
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
              {...register('email')}
              placeholder="name@company.com"
            />
          </label>
          <label className="field">
            <span>Phone</span>
            <input
              className="input"
              type="tel"
              {...register('phone')}
              placeholder="+1 555 0100"
            />
          </label>
        </div>

        <label className="field">
          <span>Company</span>
          <input
            className="input"
            {...register('company')}
            placeholder="Company name"
          />
        </label>

        <label className="field">
          <span>Notes</span>
          <textarea
            className="textarea"
            rows={4}
            {...register('notes')}
            placeholder="Relationship, next step, or context to remember…"
          />
        </label>
      </form>
    </Modal>
  )
}

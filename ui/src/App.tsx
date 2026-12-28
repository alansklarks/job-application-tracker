import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Layout } from './components/Layout'
import { Dashboard } from './components/dashboard/Dashboard'
import { ApplicationsPage } from './components/applications/ApplicationsPage'
import { ApplicationForm } from './components/applications/ApplicationForm'
import { ApplicationDetail } from './components/applications/ApplicationDetail'
import { InterviewsPage } from './components/interviews/InterviewsPage'
import { InterviewForm } from './components/interviews/InterviewForm'
import { OffersPage } from './components/offers/OffersPage'
import { OfferForm } from './components/offers/OfferForm'
import { ContactsPage } from './components/contacts/ContactsPage'
import { ContactForm } from './components/contacts/ContactForm'
import { ErrorState, LoadingState } from './components/ui/Feedback'
import { Toast } from './components/ui/Toast'
import type { ToastData } from './components/ui/Toast'
import { useApplications } from './hooks/useApplications'
import { useTheme } from './hooks/useTheme'
import { isView, VIEW_META } from './lib/navigation'
import { getUpcomingInterviews } from './lib/stats'
import type {
  ApplicationInput,
  Contact,
  ContactInput,
  Interview,
  InterviewInput,
  JobApplication,
  Offer,
  OfferInput,
  View,
} from './types'

function readViewFromHash(): View {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return isView(hash) ? hash : 'dashboard'
}

const TOAST_DURATION = 3500

function App() {
  const { theme, toggleTheme } = useTheme()
  const {
    applications,
    interviews,
    offers,
    contacts,
    loading,
    error,
    reload,
    createApplication,
    updateApplication,
    deleteApplication,
    addInterview,
    updateInterview,
    deleteInterview,
    createOffer,
    updateOffer,
    deleteOffer,
    createContact,
    updateContact,
    deleteContact,
    resetDemoData,
    deleteDemoData,
  } = useApplications()

  const [view, setView] = useState<View>(readViewFromHash)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<JobApplication | null>(null)
  const [interviewEditor, setInterviewEditor] = useState<{
    interview: Interview | null
    applicationId?: string
  } | null>(null)
  const [offerEditor, setOfferEditor] = useState<{
    offer: Offer | null
    applicationId?: string
  } | null>(null)
  const [contactEditor, setContactEditor] = useState<{
    contact: Contact | null
    applicationId?: string
  } | null>(null)
  const [toast, setToast] = useState<ToastData | null>(null)
  const [resetting, setResetting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const notify = useCallback(
    (message: string, tone: 'success' | 'error' = 'success') => {
      setToast({ id: Date.now(), message, tone })
    },
    [],
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), TOAST_DURATION)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const handleHashChange = () => {
      const next = readViewFromHash()
      setView(next)
      if (next !== 'applications') setSelectedId(null)
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    document.title = `${VIEW_META[view].title} · JobTrack`
  }, [view])

  const navigate = useCallback((next: View) => {
    setView(next)
    setSelectedId(null)
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`
    }
  }, [])

  const openApplication = useCallback((id: string) => {
    setSelectedId(id)
    setView('applications')
    if (window.location.hash !== '#/applications') {
      window.location.hash = '#/applications'
    }
  }, [])

  const selectedApplication = useMemo(
    () =>
      applications.find((application) => application.id === selectedId) ?? null,
    [applications, selectedId],
  )

  const upcomingCount = useMemo(
    () => getUpcomingInterviews(interviews).length,
    [interviews],
  )

  const offerCount = useMemo(
    () =>
      offers.filter(
        (offer) => offer.status === 'pending' || offer.status === 'negotiating',
      ).length,
    [offers],
  )

  const closeForm = useCallback(() => {
    setFormOpen(false)
    setEditing(null)
  }, [])

  const handleNewApplication = useCallback(() => {
    setEditing(null)
    setFormOpen(true)
  }, [])

  const handleEditApplication = useCallback((application: JobApplication) => {
    setEditing(application)
    setFormOpen(true)
  }, [])

  const handleSaveApplication = useCallback(
    async (input: ApplicationInput) => {
      if (editing) {
        await updateApplication(editing.id, input)
        notify('Application updated.')
        closeForm()
        return
      }

      const created = await createApplication(input)
      notify('Application added.')
      closeForm()
      setView('applications')
      setSelectedId(created.id)
      if (window.location.hash !== '#/applications') {
        window.location.hash = '#/applications'
      }
    },
    [editing, updateApplication, createApplication, notify, closeForm],
  )

  const handleDeleteApplication = useCallback(
    async (application: JobApplication) => {
      await deleteApplication(application.id)
      notify(`${application.company} was removed.`)
      setSelectedId(null)
    },
    [deleteApplication, notify],
  )

  const handleAddInterview = useCallback((applicationId?: string) => {
    setInterviewEditor({ interview: null, applicationId })
  }, [])

  const handleEditInterview = useCallback((interview: Interview) => {
    setInterviewEditor({ interview })
  }, [])

  const handleSaveInterview = useCallback(
    async (input: InterviewInput) => {
      if (interviewEditor?.interview) {
        await updateInterview(interviewEditor.interview.id, input)
        notify('Interview updated.')
      } else {
        await addInterview(input)
        notify('Interview scheduled.')
      }
      setInterviewEditor(null)
    },
    [interviewEditor, updateInterview, addInterview, notify],
  )

  const handleDeleteInterview = useCallback(
    async (id: string) => {
      try {
        await deleteInterview(id)
        notify('Interview removed.')
      } catch (cause) {
        notify(
          cause instanceof Error ? cause.message : 'Could not remove interview.',
          'error',
        )
      }
    },
    [deleteInterview, notify],
  )

  const handleToggleInterview = useCallback(
    async (interview: Interview) => {
      try {
        await updateInterview(interview.id, {
          status: interview.status === 'scheduled' ? 'completed' : 'scheduled',
        })
        notify('Interview updated.')
      } catch (cause) {
        notify(
          cause instanceof Error ? cause.message : 'Could not update interview.',
          'error',
        )
      }
    },
    [updateInterview, notify],
  )

  const handleAddOffer = useCallback((applicationId?: string) => {
    setOfferEditor({ offer: null, applicationId })
  }, [])

  const handleEditOffer = useCallback((offer: Offer) => {
    setOfferEditor({ offer })
  }, [])

  const handleSaveOffer = useCallback(
    async (input: OfferInput) => {
      if (offerEditor?.offer) {
        await updateOffer(offerEditor.offer.id, input)
        notify('Offer updated.')
      } else {
        await createOffer(input)
        notify('Offer recorded.')
      }
      setOfferEditor(null)
    },
    [offerEditor, updateOffer, createOffer, notify],
  )

  const handleDeleteOffer = useCallback(
    async (offer: Offer) => {
      try {
        await deleteOffer(offer.id)
        notify('Offer removed.')
      } catch (cause) {
        notify(
          cause instanceof Error ? cause.message : 'Could not remove offer.',
          'error',
        )
        throw cause
      }
    },
    [deleteOffer, notify],
  )

  const handleAddContact = useCallback((applicationId?: string) => {
    setContactEditor({ contact: null, applicationId })
  }, [])

  const handleEditContact = useCallback((contact: Contact) => {
    setContactEditor({ contact })
  }, [])

  const handleSaveContact = useCallback(
    async (input: ContactInput) => {
      if (contactEditor?.contact) {
        await updateContact(contactEditor.contact.id, input)
        notify('Contact updated.')
      } else {
        await createContact(input)
        notify('Contact added.')
      }
      setContactEditor(null)
    },
    [contactEditor, updateContact, createContact, notify],
  )

  const handleDeleteContact = useCallback(
    async (contact: Contact) => {
      try {
        await deleteContact(contact.id)
        notify('Contact removed.')
      } catch (cause) {
        notify(
          cause instanceof Error ? cause.message : 'Could not remove contact.',
          'error',
        )
        throw cause
      }
    },
    [deleteContact, notify],
  )

  const handleResetData = useCallback(async () => {
    setResetting(true)
    try {
      await resetDemoData()
      setSelectedId(null)
      notify('Demo data restored.')
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : 'Could not reset the demo data.',
        'error',
      )
    } finally {
      setResetting(false)
    }
  }, [resetDemoData, notify])

  const handleDeleteData = useCallback(async () => {
    setDeleting(true)
    try {
      await deleteDemoData()
      setSelectedId(null)
      notify('All data deleted.')
    } catch (cause) {
      notify(
        cause instanceof Error ? cause.message : 'Could not delete the data.',
        'error',
      )
    } finally {
      setDeleting(false)
    }
  }, [deleteDemoData, notify])

  let content: ReactNode

  if (loading) {
    content = <LoadingState />
  } else if (error) {
    content = <ErrorState message={error} onRetry={() => void reload()} />
  } else if (view === 'dashboard') {
    content = (
      <Dashboard
        applications={applications}
        interviews={interviews}
        offers={offers}
        onNavigate={navigate}
        onOpenApplication={openApplication}
      />
    )
  } else if (view === 'applications') {
    content = (
      <ApplicationsPage
        applications={applications}
        interviews={interviews}
        onOpenApplication={openApplication}
        onNewApplication={handleNewApplication}
      />
    )
  } else if (view === 'interviews') {
    content = (
      <InterviewsPage
        applications={applications}
        interviews={interviews}
        onAddInterview={handleAddInterview}
        onEditInterview={handleEditInterview}
        onDeleteInterview={handleDeleteInterview}
        onToggleInterview={handleToggleInterview}
      />
    )
  } else if (view === 'contacts') {
    content = (
      <ContactsPage
        applications={applications}
        contacts={contacts}
        onAddContact={handleAddContact}
        onEditContact={handleEditContact}
        onDeleteContact={handleDeleteContact}
        onOpenApplication={openApplication}
        onNavigate={navigate}
      />
    )
  } else {
    content = (
      <OffersPage
        applications={applications}
        offers={offers}
        onAddOffer={handleAddOffer}
        onEditOffer={handleEditOffer}
        onDeleteOffer={handleDeleteOffer}
        onOpenApplication={openApplication}
        onNavigate={navigate}
      />
    )
  }

  return (
    <>
      <Layout
        view={view}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNewApplication={handleNewApplication}
        onResetData={handleResetData}
        resetting={resetting}
        onDeleteData={handleDeleteData}
        deleting={deleting}
        applicationCount={applications.length}
        upcomingCount={upcomingCount}
        offerCount={offerCount}
        contactCount={contacts.length}
      >
        {content}
      </Layout>

      {selectedApplication ? (
        <ApplicationDetail
          application={selectedApplication}
          contacts={contacts}
          interviews={interviews}
          onClose={() => setSelectedId(null)}
          onEdit={handleEditApplication}
          onUpdate={updateApplication}
          onDelete={handleDeleteApplication}
          onAddContact={handleAddContact}
          onEditContact={handleEditContact}
          onDeleteContact={handleDeleteContact}
          onAddInterview={handleAddInterview}
          onEditInterview={handleEditInterview}
          onDeleteInterview={handleDeleteInterview}
          onToggleInterview={handleToggleInterview}
        />
      ) : null}

      {formOpen ? (
        <ApplicationForm
          initial={editing}
          onClose={closeForm}
          onSubmit={handleSaveApplication}
        />
      ) : null}

      {interviewEditor ? (
        <InterviewForm
          applications={applications}
          initial={interviewEditor.interview}
          defaultApplicationId={interviewEditor.applicationId}
          onClose={() => setInterviewEditor(null)}
          onSubmit={handleSaveInterview}
        />
      ) : null}

      {offerEditor ? (
        <OfferForm
          applications={applications}
          offers={offers}
          initial={offerEditor.offer}
          defaultApplicationId={offerEditor.applicationId}
          onClose={() => setOfferEditor(null)}
          onSubmit={handleSaveOffer}
        />
      ) : null}

      {contactEditor ? (
        <ContactForm
          applications={applications}
          initial={contactEditor.contact}
          defaultApplicationId={contactEditor.applicationId}
          onClose={() => setContactEditor(null)}
          onSubmit={handleSaveContact}
        />
      ) : null}

      {toast ? <Toast toast={toast} /> : null}
    </>
  )
}

export default App

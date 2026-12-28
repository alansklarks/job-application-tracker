import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '../lib/api'
import type {
  ApplicationInput,
  ContactInput,
  InterviewInput,
  OfferInput,
  Snapshot,
} from '../types'

const EMPTY: Snapshot = { applications: [], interviews: [], offers: [] }

const QUERY_KEY = ['jobtrack', 'snapshot'] as const
const CONTACTS_KEY = ['jobtrack', 'contacts'] as const

export function useApplications() {
  const queryClient = useQueryClient()

  const snapshotQuery = useQuery({
    queryKey: QUERY_KEY,
    queryFn: api.fetchSnapshot,
  })

  const contactsQuery = useQuery({
    queryKey: CONTACTS_KEY,
    queryFn: api.fetchContacts,
  })

  const snapshot = snapshotQuery.data ?? EMPTY
  const contacts = contactsQuery.data ?? []
  const loading = snapshotQuery.isLoading || contactsQuery.isLoading
  const error =
    snapshotQuery.error instanceof Error
      ? snapshotQuery.error.message
      : contactsQuery.error instanceof Error
        ? contactsQuery.error.message
        : null

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    queryClient.invalidateQueries({ queryKey: CONTACTS_KEY })
  }

  const createApplication = useMutation({
    mutationFn: (input: ApplicationInput) => api.createApplication(input),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const updateApplication = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<ApplicationInput> }) =>
      api.updateApplication(id, patch),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const deleteApplication = useMutation({
    mutationFn: (id: string) => api.deleteApplication(id),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const addInterview = useMutation({
    mutationFn: (input: InterviewInput) => api.addInterview(input),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const updateInterview = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<InterviewInput> }) =>
      api.updateInterview(id, patch),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const deleteInterview = useMutation({
    mutationFn: (id: string) => api.deleteInterview(id),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const createOffer = useMutation({
    mutationFn: (input: OfferInput) => api.createOffer(input),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const updateOffer = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<OfferInput> }) =>
      api.updateOffer(id, patch),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const deleteOffer = useMutation({
    mutationFn: (id: string) => api.deleteOffer(id),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const createContact = useMutation({
    mutationFn: (input: ContactInput) => api.createContact(input),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const updateContact = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<ContactInput> }) =>
      api.updateContact(id, patch),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const deleteContact = useMutation({
    mutationFn: (id: string) => api.deleteContact(id),
    onSuccess: () => invalidate(),
  }).mutateAsync

  const resetDemoData = useMutation({
    mutationFn: async () => {
      const fresh = await api.resetDemoData()
      const nextContacts = await api.fetchContacts()
      queryClient.setQueryData(QUERY_KEY, fresh)
      queryClient.setQueryData(CONTACTS_KEY, nextContacts)
    },
  }).mutateAsync

  const deleteDemoData = useMutation({
    mutationFn: async () => {
      const fresh = await api.deleteDemoData()
      const nextContacts = await api.fetchContacts()
      queryClient.setQueryData(QUERY_KEY, fresh)
      queryClient.setQueryData(CONTACTS_KEY, nextContacts)
    },
  }).mutateAsync

  const reload = () => {
    snapshotQuery.refetch()
    contactsQuery.refetch()
  }

  return {
    applications: snapshot.applications,
    interviews: snapshot.interviews,
    offers: snapshot.offers,
    contacts,
    loading,
    error,
    reload,
    createApplication,
    updateApplication: (id: string, patch: Partial<ApplicationInput>) =>
      updateApplication({ id, patch }),
    deleteApplication,
    addInterview,
    updateInterview: (id: string, patch: Partial<InterviewInput>) =>
      updateInterview({ id, patch }),
    deleteInterview,
    createOffer,
    updateOffer: (id: string, patch: Partial<OfferInput>) =>
      updateOffer({ id, patch }),
    deleteOffer,
    createContact,
    updateContact: (id: string, patch: Partial<ContactInput>) =>
      updateContact({ id, patch }),
    deleteContact,
    resetDemoData,
    deleteDemoData,
  }
}

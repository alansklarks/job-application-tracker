import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'
import type {
  ApplicationInput,
  Interview,
  InterviewInput,
  JobApplication,
  Offer,
  OfferInput,
  Snapshot,
} from '../types'

const EMPTY: Snapshot = { applications: [], interviews: [], offers: [] }

export function useApplications() {
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setSnapshot(await api.fetchSnapshot())
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load your applications.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        const snapshot = await api.fetchSnapshot()
        if (!active) return
        setSnapshot(snapshot)
        setError(null)
      } catch (cause) {
        if (!active) return
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not load your applications.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [])

  const createApplication = useCallback(
    async (input: ApplicationInput) => {
      const application = await api.createApplication(input)
      setSnapshot((current) => ({
        ...current,
        applications: [application, ...current.applications],
      }))
      return application
    },
    [],
  )

  const updateApplication = useCallback(
    async (id: string, patch: Partial<ApplicationInput>) => {
      const application = await api.updateApplication(id, patch)
      setSnapshot((current) => ({
        ...current,
        applications: current.applications.map((item) =>
          item.id === id ? application : item,
        ),
      }))
      return application
    },
    [],
  )

  const deleteApplication = useCallback(async (id: string) => {
    await api.deleteApplication(id)
    setSnapshot((current) => ({
      applications: current.applications.filter((item) => item.id !== id),
      interviews: current.interviews.filter(
        (interview) => interview.applicationId !== id,
      ),
      offers: current.offers.filter((offer) => offer.applicationId !== id),
    }))
  }, [])

  const addInterview = useCallback(async (input: InterviewInput) => {
    const interview = await api.addInterview(input)
    setSnapshot((current) => ({
      ...current,
      interviews: [...current.interviews, interview],
    }))
    return interview
  }, [])

  const updateInterview = useCallback(
    async (id: string, patch: Partial<InterviewInput>) => {
      const interview = await api.updateInterview(id, patch)
      setSnapshot((current) => ({
        ...current,
        interviews: current.interviews.map((item) =>
          item.id === id ? interview : item,
        ),
      }))
      return interview
    },
    [],
  )

  const deleteInterview = useCallback(async (id: string) => {
    await api.deleteInterview(id)
    setSnapshot((current) => ({
      ...current,
      interviews: current.interviews.filter((item) => item.id !== id),
    }))
  }, [])

  const createOffer = useCallback(async (input: OfferInput) => {
    const offer = await api.createOffer(input)
    setSnapshot((current) => ({
      ...current,
      offers: [offer, ...current.offers],
    }))
    return offer
  }, [])

  const updateOffer = useCallback(
    async (id: string, patch: Partial<OfferInput>) => {
      const offer = await api.updateOffer(id, patch)
      setSnapshot((current) => ({
        ...current,
        offers: current.offers.map((item) =>
          item.id === id ? offer : item,
        ),
      }))
      return offer
    },
    [],
  )

  const deleteOffer = useCallback(async (id: string) => {
    await api.deleteOffer(id)
    setSnapshot((current) => ({
      ...current,
      offers: current.offers.filter((offer) => offer.id !== id),
    }))
  }, [])

  const resetDemoData = useCallback(async () => {
    const fresh = await api.resetDemoData()
    setSnapshot(fresh)
  }, [])

  const deleteDemoData = useCallback(async () => {
    const fresh = await api.deleteDemoData()
    setSnapshot(fresh)
  }, [])

  return {
    applications: snapshot.applications,
    interviews: snapshot.interviews,
    offers: snapshot.offers,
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
    resetDemoData,
    deleteDemoData,
  }
}

export type ApplicationsStore = {
  applications: JobApplication[]
  interviews: Interview[]
  offers: Offer[]
}

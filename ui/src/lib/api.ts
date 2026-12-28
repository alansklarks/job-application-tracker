import type {
  ApplicationInput,
  Contact,
  ContactInput,
  Interview,
  InterviewInput,
  JobApplication,
  Offer,
  OfferInput,
  Snapshot,
} from '../types'

/**
 * FastAPI client.
 *
 * In development Vite proxies `/api` to http://127.0.0.1:8000. Set
 * `VITE_API_URL` to an absolute URL (for example `http://localhost:8000/api`)
 * when the UI is hosted separately. The response shapes match `types.ts`.
 */

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

function describeError(detail: unknown): string | null {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (item && typeof item === 'object' && 'msg' in item) {
          return String((item as { msg: unknown }).msg)
        }
        return null
      })
      .filter((message): message is string => Boolean(message))
    return messages.length > 0 ? messages.join(' ') : null
  }
  return null
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Accept', 'application/json')
  if (init?.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch {
    throw new Error('Could not reach the JobTrack API. Is the server running?')
  }

  if (!response.ok) {
    let message: string | null = null
    try {
      const body = (await response.json()) as { detail?: unknown }
      message = describeError(body.detail)
    } catch {
      // The server may return an empty or non-JSON error body.
    }
    throw new Error(message ?? `Request failed (${response.status}).`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export async function fetchSnapshot(): Promise<Snapshot> {
  return request<Snapshot>('/snapshot')
}

export async function createApplication(
  input: ApplicationInput,
): Promise<JobApplication> {
  return request<JobApplication>('/applications', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateApplication(
  id: string,
  patch: Partial<ApplicationInput>,
): Promise<JobApplication> {
  return request<JobApplication>(`/applications/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function deleteApplication(id: string): Promise<void> {
  await request<void>(`/applications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function addInterview(input: InterviewInput): Promise<Interview> {
  return request<Interview>('/interviews', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateInterview(
  id: string,
  patch: Partial<InterviewInput>,
): Promise<Interview> {
  return request<Interview>(`/interviews/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function deleteInterview(id: string): Promise<void> {
  await request<void>(`/interviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function createOffer(input: OfferInput): Promise<Offer> {
  return request<Offer>('/offers', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateOffer(
  id: string,
  patch: Partial<OfferInput>,
): Promise<Offer> {
  return request<Offer>(`/offers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function deleteOffer(id: string): Promise<void> {
  await request<void>(`/offers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function fetchContacts(): Promise<Contact[]> {
  return request<Contact[]>('/contacts')
}

export async function createContact(input: ContactInput): Promise<Contact> {
  return request<Contact>('/contacts', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateContact(
  id: string,
  patch: Partial<ContactInput>,
): Promise<Contact> {
  return request<Contact>(`/contacts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function deleteContact(id: string): Promise<void> {
  await request<void>(`/contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function resetDemoData(): Promise<Snapshot> {
  return request<Snapshot>('/demo/reset', { method: 'POST' })
}

export async function deleteDemoData(): Promise<Snapshot> {
  return request<Snapshot>('/demo/data', { method: 'DELETE' })
}

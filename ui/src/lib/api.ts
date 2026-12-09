import type {
  ApplicationInput,
  Interview,
  InterviewInput,
  JobApplication,
  Snapshot,
} from '../types'
import { uid } from './format'
import { seedSnapshot } from './seed'

/**
 * Mock API layer.
 *
 * Everything the UI needs is exposed as async functions so the local
 * localStorage store can be swapped for the real FastAPI client later.
 * Suggested REST endpoints are documented in PLAN.md.
 */

const DB_KEY = 'jobtrack.db.v1'
const LATENCY = 160

let memoryDb: Snapshot | null = null

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function delay(ms = LATENCY): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function readDb(): Snapshot {
  if (memoryDb) return clone(memoryDb)

  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Snapshot
      if (
        Array.isArray(parsed.applications) &&
        Array.isArray(parsed.interviews)
      ) {
        memoryDb = parsed
        return clone(parsed)
      }
    }
  } catch (error) {
    console.warn('[JobTrack] Unable to read local data, starting fresh.', error)
  }

  const seeded = seedSnapshot()
  writeDb(seeded)
  return clone(seeded)
}

function writeDb(db: Snapshot): void {
  memoryDb = clone(db)
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch (error) {
    // Most commonly the 5 MB localStorage quota. Keep working in memory so the
    // current session is not lost; the user is told about local-only storage.
    console.warn('[JobTrack] Unable to persist local data.', error)
  }
}

export async function fetchSnapshot(): Promise<Snapshot> {
  await delay()
  return readDb()
}

export async function createApplication(
  input: ApplicationInput,
): Promise<JobApplication> {
  await delay(200)
  const db = readDb()
  const now = new Date().toISOString()
  const application: JobApplication = {
    ...clone(input),
    id: uid('app'),
    createdAt: now,
    updatedAt: now,
  }

  db.applications = [application, ...db.applications]
  writeDb(db)
  return clone(application)
}

export async function updateApplication(
  id: string,
  patch: Partial<ApplicationInput>,
): Promise<JobApplication> {
  await delay(200)
  const db = readDb()
  const index = db.applications.findIndex(
    (application) => application.id === id,
  )

  if (index < 0) throw new Error('That application no longer exists.')

  const updated: JobApplication = {
    ...db.applications[index],
    ...clone(patch),
    id,
    updatedAt: new Date().toISOString(),
  }

  db.applications[index] = updated
  writeDb(db)
  return clone(updated)
}

export async function deleteApplication(id: string): Promise<void> {
  await delay(180)
  const db = readDb()
  db.applications = db.applications.filter(
    (application) => application.id !== id,
  )
  db.interviews = db.interviews.filter(
    (interview) => interview.applicationId !== id,
  )
  writeDb(db)
}

export async function addInterview(input: InterviewInput): Promise<Interview> {
  await delay(180)
  const db = readDb()

  if (
    !db.applications.some(
      (application) => application.id === input.applicationId,
    )
  ) {
    throw new Error('Choose an application before scheduling an interview.')
  }

  const interview: Interview = {
    ...clone(input),
    id: uid('int'),
    createdAt: new Date().toISOString(),
  }

  db.interviews = [...db.interviews, interview]
  writeDb(db)
  return clone(interview)
}

export async function updateInterview(
  id: string,
  patch: Partial<InterviewInput>,
): Promise<Interview> {
  await delay(180)
  const db = readDb()
  const index = db.interviews.findIndex((interview) => interview.id === id)

  if (index < 0) throw new Error('That interview no longer exists.')

  const updated: Interview = {
    ...db.interviews[index],
    ...clone(patch),
    id,
  }

  db.interviews[index] = updated
  writeDb(db)
  return clone(updated)
}

export async function deleteInterview(id: string): Promise<void> {
  await delay(160)
  const db = readDb()
  db.interviews = db.interviews.filter((interview) => interview.id !== id)
  writeDb(db)
}

export async function resetDemoData(): Promise<Snapshot> {
  await delay(260)
  const seeded = seedSnapshot()
  writeDb(seeded)
  return clone(seeded)
}

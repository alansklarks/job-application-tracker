export type View =
  | 'dashboard'
  | 'applications'
  | 'interviews'
  | 'offers'
  | 'contacts'

export type ApplicationStatus =
  | 'wishlist'
  | 'applied'
  | 'interviewing'
  | 'offer'
  | 'rejected'
  | 'withdrawn'

export type WorkMode = 'remote' | 'hybrid' | 'onsite'

export type InterviewType = 'phone' | 'video' | 'technical' | 'onsite' | 'panel'

export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled'

export type AttachmentKind = 'pdf' | 'email'

export type OfferStatus =
  | 'pending'
  | 'negotiating'
  | 'accepted'
  | 'declined'
  | 'expired'

export interface Attachment {
  id: string
  kind: AttachmentKind
  name: string
  /** Byte size (approximate for pasted emails). */
  size: number
  /** Data URL for PDFs, plain text for emails. */
  content: string
  subject?: string
  from?: string
  addedAt: string
}

export interface JobApplication {
  id: string
  company: string
  role: string
  status: ApplicationStatus
  /** YYYY-MM-DD */
  appliedDate: string
  location: string
  workMode: WorkMode
  salary: string
  url: string
  source: string
  contactName: string
  contactEmail: string
  notes: string
  attachments: Attachment[]
  createdAt: string
  updatedAt: string
}

export type ApplicationInput = Omit<
  JobApplication,
  'id' | 'createdAt' | 'updatedAt'
>

export interface Interview {
  id: string
  applicationId: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM (24h), may be empty */
  time: string
  type: InterviewType
  status: InterviewStatus
  notes: string
  createdAt: string
}

export type InterviewInput = Omit<Interview, 'id' | 'createdAt'>

export interface Offer {
  id: string
  applicationId: string
  status: OfferStatus
  baseSalary: string
  bonus: string
  equity: string
  /** YYYY-MM-DD */
  receivedDate: string
  /** YYYY-MM-DD, or null when there is no deadline */
  deadline: string | null
  notes: string
  createdAt: string
  updatedAt: string
}

export type OfferInput = Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>

export interface Contact {
  id: string
  applicationId: string
  name: string
  role: string
  email: string
  phone: string
  company: string
  notes: string
  createdAt: string
  updatedAt: string
}

export type ContactInput = Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>

export const CONTACT_ROLE_SUGGESTIONS = [
  'Recruiter',
  'Technical Recruiter',
  'Hiring Manager',
  'Team Lead',
  'Other',
]

export interface Snapshot {
  applications: JobApplication[]
  interviews: Interview[]
  offers: Offer[]
}

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'wishlist',
  'applied',
  'interviewing',
  'offer',
  'rejected',
  'withdrawn',
]

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; color: string; description: string }
> = {
  wishlist: {
    label: 'Wishlist',
    color: 'var(--status-wishlist)',
    description: 'Roles worth exploring',
  },
  applied: {
    label: 'Applied',
    color: 'var(--status-applied)',
    description: 'Waiting to hear back',
  },
  interviewing: {
    label: 'Interviewing',
    color: 'var(--status-interviewing)',
    description: 'In the interview loop',
  },
  offer: {
    label: 'Offer',
    color: 'var(--status-offer)',
    description: 'Offer received',
  },
  rejected: {
    label: 'Rejected',
    color: 'var(--status-rejected)',
    description: 'Not moving forward',
  },
  withdrawn: {
    label: 'Withdrawn',
    color: 'var(--status-withdrawn)',
    description: 'You stepped away',
  },
}

export const WORK_MODES: { value: WorkMode; label: string }[] = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-site' },
]

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  onsite: 'On-site',
}

export const INTERVIEW_TYPES: { value: InterviewType; label: string }[] = [
  { value: 'phone', label: 'Phone screen' },
  { value: 'video', label: 'Video call' },
  { value: 'technical', label: 'Technical' },
  { value: 'onsite', label: 'On-site' },
  { value: 'panel', label: 'Panel' },
]

export const INTERVIEW_TYPE_LABEL: Record<InterviewType, string> = {
  phone: 'Phone screen',
  video: 'Video call',
  technical: 'Technical',
  onsite: 'On-site',
  panel: 'Panel',
}

export const INTERVIEW_STATUS_META: Record<
  InterviewStatus,
  { label: string }
> = {
  scheduled: { label: 'Scheduled' },
  completed: { label: 'Completed' },
  cancelled: { label: 'Cancelled' },
}

export const OFFER_STATUSES: OfferStatus[] = [
  'pending',
  'negotiating',
  'accepted',
  'declined',
  'expired',
]

export const OFFER_STATUS_META: Record<
  OfferStatus,
  { label: string; description: string }
> = {
  pending: {
    label: 'Pending',
    description: 'Waiting on your decision',
  },
  negotiating: {
    label: 'Negotiating',
    description: 'Working through the details',
  },
  accepted: {
    label: 'Accepted',
    description: 'You accepted this offer',
  },
  declined: {
    label: 'Declined',
    description: 'You turned this offer down',
  },
  expired: {
    label: 'Expired',
    description: 'The deadline passed',
  },
}

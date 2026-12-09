import type { ApplicationStatus, InterviewStatus } from '../../types'
import {
  INTERVIEW_STATUS_META,
  STATUS_META,
} from '../../types'

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      {STATUS_META[status].label}
    </span>
  )
}

export function InterviewStatusBadge({ status }: { status: InterviewStatus }) {
  return (
    <span className={`interview-badge interview-badge--${status}`}>
      {INTERVIEW_STATUS_META[status].label}
    </span>
  )
}

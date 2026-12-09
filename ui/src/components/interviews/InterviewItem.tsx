import { useState } from 'react'
import type { Interview, JobApplication } from '../../types'
import { INTERVIEW_TYPE_LABEL } from '../../types'
import {
  formatDateTimeShort,
  formatDayMonth,
  relativeDayLabel,
} from '../../lib/format'
import { Icon } from '../Icons'
import { InterviewStatusBadge } from '../ui/StatusBadge'

interface InterviewItemProps {
  interview: Interview
  application?: JobApplication
  showApplication?: boolean
  onEdit: (interview: Interview) => void
  onDelete: (id: string) => Promise<void>
  onToggle?: (interview: Interview) => void
}

export function InterviewItem({
  interview,
  application,
  showApplication = false,
  onEdit,
  onDelete,
  onToggle,
}: InterviewItemProps) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const stamp = formatDayMonth(interview.date)

  const handleDelete = async () => {
    setBusy(true)
    try {
      await onDelete(interview.id)
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <article className="interview-item">
      <span className="date-chip" aria-hidden="true">
        <span>{stamp.month}</span>
        <strong>{stamp.day}</strong>
      </span>

      <div className="interview-main">
        {showApplication && application ? (
          <p className="interview-title">
            {application.role}
            <span className="interview-company">{application.company}</span>
          </p>
        ) : null}
        <p className="interview-meta">
          <span>
            <Icon name="clock" size={13} />
            {formatDateTimeShort(interview.date, interview.time)}
          </span>
          <span>{INTERVIEW_TYPE_LABEL[interview.type]}</span>
          <span>{relativeDayLabel(interview.date)}</span>
        </p>
        {interview.notes ? (
          <p className="interview-notes">{interview.notes}</p>
        ) : null}
      </div>

      <div className="interview-side">
        <InterviewStatusBadge status={interview.status} />

        {confirming ? (
          <div className="inline-confirm">
            <span>Delete?</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => void handleDelete()}
              disabled={busy}
            >
              Delete
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirming(false)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="row-actions">
            {onToggle && interview.status === 'scheduled' ? (
              <button
                type="button"
                className="icon-btn icon-btn--small"
                onClick={() => onToggle(interview)}
                title="Mark as completed"
                aria-label="Mark interview as completed"
              >
                <Icon name="check" size={15} />
              </button>
            ) : null}
            <button
              type="button"
              className="icon-btn icon-btn--small"
              onClick={() => onEdit(interview)}
              title="Edit interview"
              aria-label="Edit interview"
            >
              <Icon name="pencil" size={14} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--small icon-btn--danger"
              onClick={() => setConfirming(true)}
              title="Delete interview"
              aria-label="Delete interview"
            >
              <Icon name="trash" size={14} />
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

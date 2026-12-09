import type { ReactNode } from 'react'
import { Icon } from '../Icons'
import type { IconName } from '../Icons'

interface EmptyStateProps {
  icon: IconName
  title: string
  children?: ReactNode
  action?: ReactNode
  compact?: boolean
}

export function EmptyState({
  icon,
  title,
  children,
  action,
  compact = false,
}: EmptyStateProps) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      <span className="empty-icon">
        <Icon name={icon} size={22} />
      </span>
      <p className="empty-title">{title}</p>
      {children ? <p className="empty-text">{children}</p> : null}
      {action}
    </div>
  )
}

export function LoadingState() {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>Loading your workspace…</p>
    </div>
  )
}

interface ErrorStateProps {
  message: string
  onRetry: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="card card-pad error-state" role="alert">
      <span className="empty-icon">
        <Icon name="refresh" size={22} />
      </span>
      <div>
        <p className="empty-title">Something went wrong</p>
        <p className="empty-text">{message}</p>
      </div>
      <button type="button" className="btn btn-ghost" onClick={onRetry}>
        <Icon name="refresh" size={16} />
        Try again
      </button>
    </div>
  )
}

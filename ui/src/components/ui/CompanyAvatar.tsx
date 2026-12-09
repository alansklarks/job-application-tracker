import { initials } from '../../lib/format'
import type { ApplicationStatus } from '../../types'

interface CompanyAvatarProps {
  company: string
  status: ApplicationStatus
  size?: 'sm' | 'md' | 'lg'
}

export function CompanyAvatar({
  company,
  status,
  size = 'md',
}: CompanyAvatarProps) {
  return (
    <span
      className={`company-avatar company-avatar--${status} company-avatar--${size}`}
      aria-hidden="true"
    >
      {initials(company)}
    </span>
  )
}

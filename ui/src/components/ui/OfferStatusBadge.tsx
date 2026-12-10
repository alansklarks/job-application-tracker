import type { OfferStatus } from '../../types'
import { OFFER_STATUS_META } from '../../types'

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  return (
    <span className={`offer-badge offer-badge--${status}`}>
      {OFFER_STATUS_META[status].label}
    </span>
  )
}

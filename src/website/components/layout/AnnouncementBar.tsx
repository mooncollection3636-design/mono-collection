import { ArrowRight } from 'lucide-react'
import { formatPKR, useShop } from '../../../shared/store/shopStore'

export function AnnouncementBar() {
  const { settings } = useShop()
  return (
    <div className="announcement">
      A little something for you — complimentary shipping over{' '}
      {formatPKR(settings.freeShippingOver)}
      <ArrowRight size={13} aria-hidden="true" />
    </div>
  )
}

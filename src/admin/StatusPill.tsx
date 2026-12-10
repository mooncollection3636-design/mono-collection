import type { OrderStatus, PaymentStatus, SaleStatus } from '../shared/types/product'

// Status is always shown as a word inside the pill, never by colour alone.
export function StatusPill({ status }: { status: OrderStatus | PaymentStatus | SaleStatus }) {
  return (
    <span className={`status-pill status-${status.toLowerCase()}`}>
      <span aria-hidden="true" className="status-dot" />
      {status}
    </span>
  )
}

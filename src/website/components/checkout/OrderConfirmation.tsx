import { ArrowRight, CircleCheck } from 'lucide-react'
import { formatPKR, paymentDetails, useShop } from '../../../shared/store/shopStore'
import { CheckoutSteps } from './CheckoutPage'

type OrderConfirmationProps = {
  orderId: string
  onContinue: () => void
}

export function OrderConfirmation({ orderId, onContinue }: OrderConfirmationProps) {
  const { orders, settings } = useShop()
  const order = orders.find((item) => item.id === orderId)

  if (!order) {
    return (
      <section className="checkout-page">
        <div className="empty-results">
          <h3>We couldn't find that order.</h3>
          <button className="text-link" onClick={onContinue} type="button">
            Back to the shop <ArrowRight size={15} />
          </button>
        </div>
      </section>
    )
  }

  const details = paymentDetails(order.paymentMethod, settings)

  return (
    <section className="checkout-page confirmation">
      <CheckoutSteps current={3} />
      <CircleCheck className="confirmation-icon" size={54} strokeWidth={1.4} />
      <p className="eyebrow"><span /> ORDER {order.id}</p>
      <h1 className="checkout-title">
        Thank you, {order.customer.name.split(' ')[0]}
        <span className="heading-period">.</span>
      </h1>
      <p className="confirmation-lead">
        Your order is in. We'll call or WhatsApp you on{' '}
        <strong>{order.customer.phone}</strong> to confirm delivery to{' '}
        {order.customer.city}.
      </p>

      <div className="confirmation-card">
        <ul className="summary-items">
          {order.items.map((item) => (
            <li key={item.productId}>
              <img alt="" src={item.image} />
              <span>
                {item.name}
                <small>Qty {item.quantity}</small>
              </span>
              <span>{formatPKR(item.unitPrice * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="summary-row">
          <span>Shipping</span>
          <span>{order.shipping === 0 ? 'Free' : formatPKR(order.shipping)}</span>
        </div>
        <div className="summary-row total">
          <span>Total</span>
          <span>{formatPKR(order.total)}</span>
        </div>
        <div className="summary-row">
          <span>Payment</span>
          <span>{order.paymentMethod}</span>
        </div>

        {details.length > 0 && (
          <div className="payment-details">
            <p>
              Please send <strong>{formatPKR(order.total)}</strong> to the
              account below and mention <strong>{order.id}</strong>:
            </p>
            <dl>
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || 'Shared by WhatsApp after you order'}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      <button className="checkout-button inline" onClick={onContinue} type="button">
        Keep shopping <ArrowRight size={17} />
      </button>
    </section>
  )
}

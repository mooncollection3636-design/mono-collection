import { useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  Banknote,
  Building2,
  Check,
  Hash,
  HandHeart,
  Home,
  Lock,
  Mail,
  MapPin,
  NotebookPen,
  Phone,
  ShieldCheck,
  Smartphone,
  Truck,
  User,
  Wallet,
} from 'lucide-react'
import {
  currentPrice,
  formatPKR,
  paymentDetails,
  placeOrder,
  shippingFor,
  useShop,
} from '../../../shared/store/shopStore'
import type { Customer, PaymentMethod } from '../../../shared/types/product'

type CheckoutPageProps = {
  onBack: () => void
  onPlaced: (orderId: string) => void
}

const paymentOptions: {
  method: PaymentMethod
  hint: string
  icon: typeof Banknote
  tag?: string
}[] = [
  {
    method: 'Cash on delivery',
    hint: 'Pay in cash when your parcel arrives',
    icon: Banknote,
    tag: 'Most popular',
  },
  { method: 'Bank transfer', hint: 'Transfer to our bank account', icon: Building2 },
  { method: 'JazzCash', hint: 'Send to our JazzCash number', icon: Smartphone },
  { method: 'Easypaisa', hint: 'Send to our Easypaisa number', icon: Wallet },
]

const emptyCustomer: Customer = {
  name: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  notes: '',
}

// Bag → Details → Done, with the current step highlighted.
export function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ['Bag', 'Details', 'Done']
  return (
    <ol className="checkout-steps" aria-label="Checkout progress">
      {steps.map((label, index) => {
        const number = index + 1
        const state = number < current ? 'done' : number === current ? 'current' : 'next'
        return (
          <li
            aria-current={state === 'current' ? 'step' : undefined}
            className={`checkout-step ${state}`}
            key={label}
          >
            <span className="checkout-step-dot">
              {state === 'done' ? <Check size={14} strokeWidth={2.6} /> : number}
            </span>
            {label}
          </li>
        )
      })}
    </ol>
  )
}

export function CheckoutPage({ onBack, onPlaced }: CheckoutPageProps) {
  const { cart, products, settings } = useShop()
  const [customer, setCustomer] = useState<Customer>(emptyCustomer)
  const [method, setMethod] = useState<PaymentMethod>('Cash on delivery')
  const [reference, setReference] = useState('')
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({})
  const [formError, setFormError] = useState('')
  const [placing, setPlacing] = useState(false)

  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId)
    return product ? [{ product, quantity: line.quantity }] : []
  })
  const subtotal = lines.reduce(
    (sum, line) => sum + currentPrice(line.product) * line.quantity,
    0,
  )
  const shipping = shippingFor(subtotal, settings)
  const total = subtotal + shipping
  const saved = lines.reduce(
    (sum, line) => sum + (line.product.price - currentPrice(line.product)) * line.quantity,
    0,
  )
  const details = paymentDetails(method, settings)

  const update = (key: keyof Customer, value: string) => {
    setCustomer((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  // One labelled field with an icon inside the box.
  const field = (
    key: keyof Customer,
    label: string,
    icon: ReactNode,
    options: {
      wide?: boolean
      optional?: boolean
      multiline?: number
      placeholder?: string
      autoComplete?: string
      inputMode?: 'tel' | 'email' | 'text'
      type?: string
    } = {},
  ) => (
    <label
      className={[
        'form-field',
        options.wide && 'wide',
        errors[key] && 'has-error',
      ]
        .filter(Boolean)
        .join(' ')}
      htmlFor={`checkout-${key}`}
    >
      <span className="form-label">
        {label}
        {options.optional && <small>Optional</small>}
      </span>
      <span className={options.multiline ? 'field-box multiline' : 'field-box'}>
        <span aria-hidden="true" className="field-icon">{icon}</span>
        {options.multiline ? (
          <textarea
            aria-invalid={errors[key] ? true : undefined}
            autoComplete={options.autoComplete}
            id={`checkout-${key}`}
            onChange={(event) => update(key, event.target.value)}
            placeholder={options.placeholder}
            rows={options.multiline}
            value={customer[key]}
          />
        ) : (
          <input
            aria-invalid={errors[key] ? true : undefined}
            autoComplete={options.autoComplete}
            id={`checkout-${key}`}
            inputMode={options.inputMode}
            onChange={(event) => update(key, event.target.value)}
            placeholder={options.placeholder}
            type={options.type ?? 'text'}
            value={customer[key]}
          />
        )}
      </span>
      {errors[key] && <span className="form-error">{errors[key]}</span>}
    </label>
  )

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (placing) return
    const next: typeof errors = {}
    if (customer.name.trim().length < 2) next.name = 'Please enter your full name.'
    const digits = customer.phone.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 13) {
      next.phone = 'Please enter a phone number like 0300 1234567.'
    }
    if (customer.email && !/^\S+@\S+\.\S+$/.test(customer.email)) {
      next.email = 'That email address does not look right.'
    }
    if (!customer.city.trim()) next.city = 'Please enter your city.'
    if (customer.address.trim().length < 8) {
      next.address = 'Please enter your full delivery address.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) {
      document
        .getElementById(`checkout-${Object.keys(next)[0]}`)
        ?.focus()
      return
    }

    setFormError('')
    setPlacing(true)
    try {
      const order = await placeOrder(
        {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
          city: customer.city.trim(),
          address: customer.address.trim(),
          notes: customer.notes.trim(),
        },
        method,
        method === 'Cash on delivery' ? '' : reference.trim(),
      )
      onPlaced(order.id)
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.',
      )
      setPlacing(false)
    }
  }

  if (lines.length === 0 && !placing) {
    return (
      <section className="checkout-page">
        <button className="back-link" onClick={onBack} type="button">
          <ArrowLeft size={18} /> Back to bag
        </button>
        <div className="empty-results">
          <h3>Your bag is empty.</h3>
          <p>Add a piece or two before checking out.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="checkout-page">
      <div className="checkout-top">
        <button className="back-link" onClick={onBack} type="button">
          <ArrowLeft size={18} /> Back to bag
        </button>
        <CheckoutSteps current={2} />
      </div>
      <p className="eyebrow"><span /> ALMOST THERE</p>
      <h1 className="checkout-title">
        Checkout<span className="heading-period">.</span>
      </h1>

      <form className="checkout-layout" noValidate onSubmit={submit}>
        <div className="checkout-form">
          <fieldset>
            <legend>
              <span className="legend-step">1</span>
              Delivery details
              <small>Where should we send your parcel?</small>
            </legend>
            <div className="form-grid">
              {field('name', 'Full name', <User size={18} />, {
                wide: true,
                autoComplete: 'name',
                placeholder: 'e.g. Ayesha Khan',
              })}
              {field('phone', 'Phone number', <Phone size={18} />, {
                autoComplete: 'tel',
                inputMode: 'tel',
                placeholder: '0300 1234567',
              })}
              {field('email', 'Email', <Mail size={18} />, {
                optional: true,
                autoComplete: 'email',
                inputMode: 'email',
                type: 'email',
                placeholder: 'you@example.com',
              })}
              {field('city', 'City', <MapPin size={18} />, {
                wide: true,
                autoComplete: 'address-level2',
                placeholder: 'e.g. Lahore',
              })}
              {field('address', 'Full address', <Home size={18} />, {
                wide: true,
                multiline: 3,
                autoComplete: 'street-address',
                placeholder: 'House, street, area, postcode',
              })}
              {field('notes', 'Order notes', <NotebookPen size={18} />, {
                wide: true,
                optional: true,
                multiline: 2,
                placeholder: 'Gift wrap, delivery timing, anything else',
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <span className="legend-step">2</span>
              Payment
              <small>Choose how you'd like to pay.</small>
            </legend>
            <div className="payment-options" role="radiogroup" aria-label="Payment method">
              {paymentOptions.map(({ method: option, hint, icon: Icon, tag }) => {
                const selected = option === method
                return (
                  <label
                    className={selected ? 'payment-option selected' : 'payment-option'}
                    key={option}
                  >
                    <input
                      checked={selected}
                      name="payment"
                      onChange={() => setMethod(option)}
                      type="radio"
                    />
                    <span aria-hidden="true" className="payment-icon">
                      <Icon size={20} strokeWidth={1.7} />
                    </span>
                    <span className="payment-text">
                      <strong>
                        {option}
                        {tag && <em className="payment-tag">{tag}</em>}
                      </strong>
                      <small>{hint}</small>
                    </span>
                    <span aria-hidden="true" className="payment-radio">
                      {selected && <Check size={13} strokeWidth={3} />}
                    </span>
                  </label>
                )
              })}
            </div>

            {method === 'Cash on delivery' ? (
              <p className="payment-note">
                <Truck size={17} /> Keep <strong>{formatPKR(total)}</strong> ready for the
                courier. We'll call to confirm before we send it.
              </p>
            ) : (
              <div className="payment-details">
                <p>
                  Send <strong>{formatPKR(total)}</strong> to:
                </p>
                <dl>
                  {details.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || 'Shared by WhatsApp after you order'}</dd>
                    </div>
                  ))}
                </dl>
                <label className="form-field" htmlFor="checkout-reference">
                  <span className="form-label">
                    Transaction ID <small>Optional</small>
                  </span>
                  <span className="field-box">
                    <span aria-hidden="true" className="field-icon"><Hash size={18} /></span>
                    <input
                      id="checkout-reference"
                      onChange={(event) => setReference(event.target.value)}
                      placeholder="Add it if you've already paid"
                      value={reference}
                    />
                  </span>
                </label>
                <p className="summary-hint">
                  We'll confirm your order once the payment arrives.
                </p>
              </div>
            )}
          </fieldset>
        </div>

        <aside className="order-summary">
          <h2>
            Your order
            <span>
              {lines.reduce((sum, line) => sum + line.quantity, 0)}{' '}
              {lines.length === 1 && lines[0].quantity === 1 ? 'piece' : 'pieces'}
            </span>
          </h2>
          <ul className="summary-items">
            {lines.map(({ product, quantity }) => (
              <li key={product.id}>
                <span className="summary-thumb">
                  <img alt="" src={product.image} />
                  <b>{quantity}</b>
                </span>
                <span>
                  {product.name}
                  <small>{product.category}</small>
                </span>
                <span>{formatPKR(currentPrice(product) * quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="summary-rows">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            {saved > 0 && (
              <div className="summary-row saving">
                <span>You save</span>
                <span>− {formatPKR(saved)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>Shipping</span>
              <span className={shipping === 0 ? 'free' : undefined}>
                {shipping === 0 ? 'Free' : formatPKR(shipping)}
              </span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <span>{formatPKR(total)}</span>
            </div>
          </div>
          {formError && <p className="form-error">{formError}</p>}
          <button className="checkout-button" disabled={placing} type="submit">
            <Lock size={16} />{' '}
            {placing ? 'Placing your order…' : `Place order · ${formatPKR(total)}`}
          </button>
          <ul className="trust-list">
            <li><ShieldCheck size={16} /> Your details are only used for this order</li>
            <li><HandHeart size={16} /> Handmade and packed with care</li>
            <li><Truck size={16} /> We confirm by phone before dispatch</li>
          </ul>
        </aside>
      </form>
    </section>
  )
}

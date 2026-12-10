import { useState } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Building2,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Clock,
  History,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Search,
  ShoppingBag,
  Smartphone,
  Truck,
  Wallet,
} from 'lucide-react'
import {
  formatPKR,
  setOrderStatus,
  setPaymentStatus,
  useShop,
} from '../shared/store/shopStore'
import type { Order, OrderStatus, PaymentMethod } from '../shared/types/product'
import { formatDateTime, orderStatuses, safely } from './adminShared'
import { Dropdown } from './Dropdown'
import { StatusPill } from './StatusPill'

type PaymentFilter = 'all' | 'unpaid' | 'paid'
type SortKey = 'newest' | 'oldest' | 'highest'

const paymentIcon = (method: PaymentMethod) =>
  method === 'Cash on delivery' ? (
    <Banknote size={15} />
  ) : method === 'Bank transfer' ? (
    <Building2 size={15} />
  ) : (
    <Smartphone size={15} />
  )

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

// "Today", "Yesterday", or "Mon, 8 Dec"
function dayLabel(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((startOf(today) - startOf(date)) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return date.toLocaleDateString('en-PK', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  })
}

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' })

// The four stages an order moves through, shown as boxes at the top.
const stages: {
  status: OrderStatus
  label: string
  hint: string
  icon: typeof Clock
  tone: string
}[] = [
  { status: 'Pending', label: 'To confirm', hint: 'New orders waiting for you', icon: Clock, tone: 'warn' },
  { status: 'Confirmed', label: 'To ship', hint: 'Confirmed, pack and send', icon: PackageCheck, tone: 'info' },
  { status: 'Shipped', label: 'On the way', hint: 'With the courier', icon: Truck, tone: 'ship' },
  { status: 'Delivered', label: 'Delivered', hint: 'Completed orders', icon: CircleCheck, tone: 'good' },
]

const nextActionLabel: Partial<Record<OrderStatus, string>> = {
  Pending: 'Confirm',
  Confirmed: 'Mark shipped',
  Shipped: 'Mark delivered',
}

export function OrdersAdmin() {
  const { orders } = useShop()
  const [filter, setFilter] = useState<OrderStatus | 'All'>('All')
  const [payment, setPayment] = useState<PaymentFilter>('all')
  const [sort, setSort] = useState<SortKey>('newest')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const digits = q.replace(/\D/g, '')
  const shown = orders
    .filter(
      (order) =>
        (filter === 'All' || order.status === filter) &&
        (payment === 'all' ||
          (payment === 'paid' ? order.paymentStatus === 'Paid' : order.paymentStatus === 'Unpaid')) &&
        (!q ||
          order.id.toLowerCase().includes(q) ||
          order.customer.name.toLowerCase().includes(q) ||
          order.customer.city.toLowerCase().includes(q) ||
          (digits.length >= 3 && order.customer.phone.replace(/\D/g, '').includes(digits))),
    )
    .sort((a, b) =>
      sort === 'highest'
        ? b.total - a.total
        : sort === 'oldest'
          ? a.createdAt.localeCompare(b.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
    )

  // Group by day, except when sorting by total (then one flat list).
  const groups: { label: string; orders: Order[] }[] = []
  for (const order of shown) {
    const label = sort === 'highest' ? 'Highest total first' : dayLabel(order.createdAt)
    const last = groups[groups.length - 1]
    if (last?.label === label) last.orders.push(order)
    else groups.push({ label, orders: [order] })
  }

  const count = (status: OrderStatus) =>
    orders.filter((order) => order.status === status).length
  const cancelled = count('Cancelled')

  const advance = (order: Order) => {
    const next = nextStep[order.status]
    if (next) safely(() => setOrderStatus(order.id, next))
  }

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <p className="admin-eyebrow">SALES</p>
          <h1>Customer orders</h1>
          <p className="admin-page-sub">
            {orders.length === 0
              ? 'Orders from your shop will appear here.'
              : `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} so far · ${count('Pending')} waiting for you`}
          </p>
        </div>
      </header>

      <div className="order-stages">
        {stages.map(({ status, label, hint, icon: Icon, tone }) => {
          const on = filter === status
          return (
            <button
              aria-pressed={on}
              className={`order-stage tone-${tone}${on ? ' active' : ''}`}
              key={status}
              onClick={() => setFilter(on ? 'All' : status)}
              type="button"
            >
              <span className="order-stage-icon">
                <Icon size={20} />
              </span>
              <span className="order-stage-text">
                <span className="order-stage-label">{label}</span>
                <strong>{count(status)}</strong>
                <small>{hint}</small>
              </span>
            </button>
          )
        })}
      </div>

      <section className="admin-card orders-board">
        <div className="admin-toolbar">
          <label className="admin-search">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Search orders"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Order no., name, phone or city"
              value={query}
            />
          </label>
          <div className="toolbar-selects">
            <Dropdown
              heading="Payment"
              label="Payment"
              onChange={setPayment}
              options={[
                { value: 'all', label: 'All payments', icon: <Wallet size={17} /> },
                {
                  value: 'unpaid',
                  label: 'Unpaid',
                  icon: <CircleDashed size={17} />,
                  meta: String(orders.filter((order) => order.paymentStatus === 'Unpaid').length),
                },
                {
                  value: 'paid',
                  label: 'Paid',
                  icon: <BadgeCheck size={17} />,
                  meta: String(orders.filter((order) => order.paymentStatus === 'Paid').length),
                },
              ]}
              value={payment}
            />
            <Dropdown
              heading="Sort by"
              label="Sort"
              onChange={setSort}
              options={[
                { value: 'newest', label: 'Newest first', icon: <Clock size={17} /> },
                { value: 'oldest', label: 'Oldest first', icon: <History size={17} /> },
                { value: 'highest', label: 'Highest total', icon: <Banknote size={17} /> },
              ]}
              value={sort}
            />
          </div>
        </div>

        <div className="admin-tabs status-tabs" role="group" aria-label="Filter by status">
          <button
            aria-pressed={filter === 'All'}
            className={filter === 'All' ? 'admin-tab active' : 'admin-tab'}
            onClick={() => setFilter('All')}
            type="button"
          >
            All <span>{orders.length}</span>
          </button>
          {orderStatuses.map((status) => (
            <button
              aria-pressed={filter === status}
              className={filter === status ? 'admin-tab active' : 'admin-tab'}
              key={status}
              onClick={() => setFilter(status)}
              type="button"
            >
              <i aria-hidden="true" className={`tab-dot status-${status.toLowerCase()}`} />
              {status} <span>{count(status)}</span>
            </button>
          ))}
        </div>

        {orders.length === 0 ? (
          <div className="orders-empty">
            <span className="orders-empty-icon">
              <ShoppingBag size={30} strokeWidth={1.5} />
            </span>
            <h3>No orders yet</h3>
            <p>
              When a customer checks out in your shop, their order lands here.
              Try placing a test order to see how it works.
            </p>
            <a className="admin-button primary" href="#top">
              Open the shop
            </a>
          </div>
        ) : shown.length === 0 ? (
          <div className="orders-empty small">
            <span className="orders-empty-icon">
              <Search size={26} strokeWidth={1.6} />
            </span>
            <h3>No orders match</h3>
            <p>Try another search, or clear the filters.</p>
            <button
              className="admin-button"
              onClick={() => {
                setFilter('All')
                setPayment('all')
                setQuery('')
              }}
              type="button"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="order-groups">
            {groups.map((group) => (
              <div className="order-group" key={group.label}>
                <h3 className="order-group-label">
                  {group.label}
                  <span>
                    {group.orders.length} · {formatPKR(group.orders.reduce((sum, order) => sum + order.total, 0))}
                  </span>
                </h3>
                <ul className="order-cards">
                  {group.orders.map((order) => {
                    const action = nextActionLabel[order.status]
                    const units = order.items.reduce((sum, item) => sum + item.quantity, 0)
                    return (
                      <li key={order.id}>
                        <article
                          className={`order-card status-edge-${order.status.toLowerCase()}`}
                          onClick={() => (window.location.hash = `/admin/orders/${order.id}`)}
                        >
                          <span aria-hidden="true" className="order-avatar">
                            {initials(order.customer.name)}
                          </span>

                          <div className="order-card-who">
                            <a
                              className="order-card-id"
                              href={`#/admin/orders/${order.id}`}
                              onClick={(event) => event.stopPropagation()}
                            >
                              {order.id}
                            </a>
                            <strong>{order.customer.name}</strong>
                            <small>
                              <MapPin size={12} /> {order.customer.city} · {timeOf(order.createdAt)}
                            </small>
                          </div>

                          <div className="order-card-items">
                            <div className="order-thumbs">
                              {order.items.slice(0, 3).map((item) => (
                                <img alt={item.name} key={item.productId} src={item.image} title={item.name} />
                              ))}
                              {order.items.length > 3 && <span>+{order.items.length - 3}</span>}
                            </div>
                            <small>
                              {units} {units === 1 ? 'piece' : 'pieces'}
                            </small>
                          </div>

                          <div className="order-card-money">
                            <strong>{formatPKR(order.total)}</strong>
                            <span className="order-pay">
                              {paymentIcon(order.paymentMethod)}
                              {order.paymentMethod === 'Cash on delivery' ? 'COD' : order.paymentMethod}
                              <StatusPill status={order.paymentStatus} />
                            </span>
                          </div>

                          <div className="order-card-status">
                            <StatusPill status={order.status} />
                          </div>

                          <div className="order-card-action">
                            {action ? (
                              <button
                                className="admin-button small primary"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  advance(order)
                                }}
                                type="button"
                              >
                                {action}
                              </button>
                            ) : (
                              <span className="order-card-done">
                                {order.status === 'Delivered' ? 'Complete' : 'Closed'}
                              </span>
                            )}
                            <ChevronRight className="order-card-chevron" size={18} />
                          </div>
                        </article>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}

        {cancelled > 0 && filter !== 'Cancelled' && (
          <p className="admin-hint orders-foot">
            {cancelled} cancelled {cancelled === 1 ? 'order' : 'orders'} ·{' '}
            <button className="link-toggle" onClick={() => setFilter('Cancelled')} type="button">
              show
            </button>
          </p>
        )}
      </section>
    </div>
  )
}

// What the next sensible step is for each status.
const nextStep: Partial<Record<OrderStatus, OrderStatus>> = {
  Pending: 'Confirmed',
  Confirmed: 'Shipped',
  Shipped: 'Delivered',
}

export function OrderDetail({ orderId }: { orderId: string }) {
  const { orders } = useShop()
  const order = orders.find((item) => item.id === orderId)

  if (!order) {
    return (
      <div className="admin-page">
        <a className="admin-back" href="#/admin/orders">
          <ArrowLeft size={17} /> Orders
        </a>
        <p className="admin-empty-note">We couldn't find order {orderId}.</p>
      </div>
    )
  }

  const changeStatus = (status: OrderStatus) => {
    if (
      status === 'Cancelled' &&
      !window.confirm(
        `Cancel ${order.id}? Its pieces go back into stock, and a cancelled order can't be reopened.`,
      )
    ) {
      return
    }
    safely(() => setOrderStatus(order.id, status))
  }

  const cancelled = order.status === 'Cancelled'
  const next = nextStep[order.status]
  // wa.me needs the number in international form: 0300… becomes 92300…
  const whatsapp = order.customer.phone.replace(/\D/g, '').replace(/^0/, '92')

  return (
    <div className="admin-page">
      <a className="admin-back" href="#/admin/orders">
        <ArrowLeft size={17} /> Orders
      </a>
      <header className="admin-page-head">
        <div>
          <p className="admin-eyebrow">PLACED {formatDateTime(order.createdAt).toUpperCase()}</p>
          <h1>
            {order.id} <StatusPill status={order.status} />
          </h1>
        </div>
        {next && (
          <button
            className="admin-button primary"
            onClick={() => changeStatus(next)}
            type="button"
          >
            <CircleCheck size={18} /> Mark as {next.toLowerCase()}
          </button>
        )}
      </header>

      <div className="admin-two-col wide-left">
        <section className="admin-card">
          <h2>Items</h2>
          <ul className="order-items">
            {order.items.map((item) => (
              <li key={item.productId}>
                <img alt="" src={item.image} />
                <span>
                  <strong>{item.name}</strong>
                  <small>
                    {formatPKR(item.unitPrice)} × {item.quantity}
                  </small>
                </span>
                <strong>{formatPKR(item.unitPrice * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <div className="order-totals">
            <div><span>Subtotal</span><span>{formatPKR(order.subtotal)}</span></div>
            <div>
              <span>Shipping</span>
              <span>{order.shipping === 0 ? 'Free' : formatPKR(order.shipping)}</span>
            </div>
            <div className="total"><span>Total</span><span>{formatPKR(order.total)}</span></div>
          </div>

          <h2 className="spaced">Order status</h2>
          <div className="status-steps" role="group" aria-label="Set order status">
            {orderStatuses.map((status) => (
              <button
                aria-pressed={order.status === status}
                className={order.status === status ? 'status-step active' : 'status-step'}
                disabled={cancelled && status !== 'Cancelled'}
                key={status}
                onClick={() => changeStatus(status)}
                type="button"
              >
                {status}
              </button>
            ))}
          </div>
          {cancelled && (
            <p className="admin-hint">
              This order was cancelled and its pieces went back into stock.
            </p>
          )}
        </section>

        <div className="admin-stack">
          <section className="admin-card">
            <h2>Customer</h2>
            <p className="customer-name">{order.customer.name}</p>
            <div className="contact-buttons">
              <a className="admin-button" href={`tel:${order.customer.phone.replace(/\s/g, '')}`}>
                <Phone size={16} /> Call
              </a>
              <a
                className="admin-button"
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                  `Hi ${order.customer.name.split(' ')[0]}, this is Moon Collection about your order ${order.id}.`,
                )}`}
                rel="noreferrer"
                target="_blank"
              >
                <MessageCircle size={16} /> WhatsApp
              </a>
            </div>
            <dl className="detail-list">
              <div><dt>Phone</dt><dd>{order.customer.phone}</dd></div>
              {order.customer.email && (
                <div><dt>Email</dt><dd>{order.customer.email}</dd></div>
              )}
              <div>
                <dt><MapPin size={14} /> Deliver to</dt>
                <dd>{order.customer.address}, {order.customer.city}</dd>
              </div>
              {order.customer.notes && (
                <div><dt>Notes</dt><dd>{order.customer.notes}</dd></div>
              )}
            </dl>
          </section>

          <section className="admin-card">
            <h2>Payment</h2>
            <dl className="detail-list">
              <div><dt>Method</dt><dd>{order.paymentMethod}</dd></div>
              <div><dt>Status</dt><dd><StatusPill status={order.paymentStatus} /></dd></div>
              {order.paymentReference && (
                <div><dt>Transaction ID</dt><dd>{order.paymentReference}</dd></div>
              )}
            </dl>
            <button
              className={order.paymentStatus === 'Paid' ? 'admin-button' : 'admin-button primary'}
              onClick={() =>
                safely(() =>
                  setPaymentStatus(order.id, order.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid'),
                )
              }
              type="button"
            >
              {order.paymentStatus === 'Paid' ? 'Mark as unpaid' : 'Mark as paid'}
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { AlertTriangle, ArrowRight, PackagePlus } from 'lucide-react'
import { formatPKR, isOnSale, useShop } from '../shared/store/shopStore'
import type { Order } from '../shared/types/product'
import { formatDate } from './adminShared'
import { StatusPill } from './StatusPill'

const CHART_DAYS = 14
const LOW_STOCK = 3

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`

// Revenue and order count for each of the last CHART_DAYS days (today last).
function dailyRevenue(orders: Order[]) {
  const days = Array.from({ length: CHART_DAYS }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (CHART_DAYS - 1 - index))
    return { date, revenue: 0, orders: 0 }
  })
  const byKey = new Map(days.map((day) => [dayKey(day.date), day]))
  for (const order of orders) {
    if (order.status === 'Cancelled') continue
    const day = byKey.get(dayKey(new Date(order.createdAt)))
    if (day) {
      day.revenue += order.total
      day.orders += 1
    }
  }
  return days
}

export function Dashboard() {
  const { orders, products } = useShop()
  const [hovered, setHovered] = useState<number | null>(null)

  const liveOrders = orders.filter((order) => order.status !== 'Cancelled')
  const revenue = liveOrders.reduce((sum, order) => sum + order.total, 0)
  const pending = orders.filter((order) => order.status === 'Pending').length
  const unpaid = liveOrders.filter(
    (order) => order.paymentStatus === 'Unpaid' && order.paymentMethod !== 'Cash on delivery',
  ).length
  const lowStock = products
    .filter((product) => product.stock <= LOW_STOCK)
    .sort((a, b) => a.stock - b.stock)
  const onSale = products.filter(isOnSale).length

  // Units sold per product, across orders that were not cancelled.
  const sold = new Map<string, { name: string; image: string; units: number; revenue: number }>()
  for (const order of liveOrders) {
    for (const item of order.items) {
      const entry = sold.get(item.productId) ?? {
        name: item.name,
        image: item.image,
        units: 0,
        revenue: 0,
      }
      entry.units += item.quantity
      entry.revenue += item.unitPrice * item.quantity
      sold.set(item.productId, entry)
    }
  }
  const bestSellers = [...sold.values()].sort((a, b) => b.units - a.units).slice(0, 5)

  const days = dailyRevenue(orders)
  const maxRevenue = Math.max(...days.map((day) => day.revenue), 1)
  const chartTotal = days.reduce((sum, day) => sum + day.revenue, 0)

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <p className="admin-eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
        </div>
        <a className="admin-button primary" href="#/admin/products/new">
          <PackagePlus size={18} /> Add product
        </a>
      </header>

      <div className="stat-grid">
        <div className="stat-tile">
          <span className="stat-label">Revenue</span>
          <strong className="stat-value">{formatPKR(revenue)}</strong>
          <span className="stat-foot">From {liveOrders.length} orders, cancelled excluded</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Orders waiting</span>
          <strong className="stat-value">{pending}</strong>
          <a className="stat-foot link" href="#/admin/orders">
            {pending === 1 ? '1 order needs' : `${pending} orders need`} confirming →
          </a>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Average order</span>
          <strong className="stat-value">
            {formatPKR(liveOrders.length ? revenue / liveOrders.length : 0)}
          </strong>
          <span className="stat-foot">
            {unpaid} prepaid {unpaid === 1 ? 'order' : 'orders'} still unpaid
          </span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Products</span>
          <strong className="stat-value">{products.length}</strong>
          <span className="stat-foot">
            {lowStock.length} low on stock · {onSale} on sale
          </span>
        </div>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>Sales, last {CHART_DAYS} days</h2>
            <p>{formatPKR(chartTotal)} in total</p>
          </div>
        </div>
        <div
          aria-label={`Daily revenue for the last ${CHART_DAYS} days`}
          className="bar-chart"
          role="img"
        >
          <div className="bar-chart-grid" aria-hidden="true">
            <span>{formatPKR(maxRevenue)}</span>
            <span>{formatPKR(maxRevenue / 2)}</span>
            <span>PKR 0</span>
          </div>
          <div className="bar-chart-bars">
            {days.map((day, index) => (
              <div
                className="bar-chart-col"
                key={day.date.toISOString()}
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
              >
                {hovered === index && (
                  <div className="bar-tooltip">
                    <strong>
                      {day.date.toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </strong>
                    <span>{formatPKR(day.revenue)}</span>
                    <span>
                      {day.orders} {day.orders === 1 ? 'order' : 'orders'}
                    </span>
                  </div>
                )}
                <div className="bar-chart-track">
                  <div
                    className={hovered === index ? 'bar active' : 'bar'}
                    style={{ height: `${(day.revenue / maxRevenue) * 100}%` }}
                  />
                </div>
                <span className="bar-label">
                  {index % 2 === 1 || index === CHART_DAYS - 1
                    ? day.date.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' })
                    : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
        {chartTotal === 0 && (
          <p className="admin-empty-note">
            No sales yet. Place a test order from the store to see it here.
          </p>
        )}
      </section>

      <div className="admin-two-col">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Recent orders</h2>
            <a className="admin-text-link" href="#/admin/orders">
              All orders <ArrowRight size={15} />
            </a>
          </div>
          {orders.length === 0 ? (
            <p className="admin-empty-note">No orders yet.</p>
          ) : (
            <table className="admin-table compact">
              <tbody>
                {orders.slice(0, 6).map((order) => (
                  <tr
                    className="clickable"
                    key={order.id}
                    onClick={() => (window.location.hash = `/admin/orders/${order.id}`)}
                  >
                    <td>
                      <a href={`#/admin/orders/${order.id}`}>
                        <strong>{order.id}</strong>
                      </a>
                      <small>{order.customer.name} · {formatDate(order.createdAt)}</small>
                    </td>
                    <td className="num">{formatPKR(order.total)}</td>
                    <td><StatusPill status={order.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>
              <AlertTriangle size={18} /> Low stock
            </h2>
            <a className="admin-text-link" href="#/admin/products">
              Manage stock <ArrowRight size={15} />
            </a>
          </div>
          {lowStock.length === 0 ? (
            <p className="admin-empty-note">Everything is well stocked.</p>
          ) : (
            <ul className="admin-mini-list">
              {lowStock.slice(0, 6).map((product) => (
                <li key={product.id}>
                  <img alt="" src={product.image} />
                  <a href={`#/admin/products/${product.id}`}>{product.name}</a>
                  <span className={product.stock === 0 ? 'stock-chip out' : 'stock-chip low'}>
                    {product.stock === 0 ? 'Sold out' : `${product.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Best sellers</h2>
        </div>
        {bestSellers.length === 0 ? (
          <p className="admin-empty-note">Best sellers appear once orders come in.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="num">Units sold</th>
                <th className="num">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {bestSellers.map((item) => (
                <tr key={item.name}>
                  <td>
                    <div className="admin-product-cell">
                      <img alt="" src={item.image} />
                      {item.name}
                    </div>
                  </td>
                  <td className="num">{item.units}</td>
                  <td className="num">{formatPKR(item.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}

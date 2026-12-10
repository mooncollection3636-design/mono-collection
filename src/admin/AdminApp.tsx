import { useState, type FormEvent } from 'react'
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  Tag,
} from 'lucide-react'
import { saleStatus, useShop } from '../shared/store/shopStore'
import { Dashboard } from './Dashboard'
import { OrderDetail, OrdersAdmin } from './OrdersAdmin'
import { ProductForm } from './ProductForm'
import { ProductsAdmin } from './ProductsAdmin'
import { SalesAdmin } from './SalesAdmin'
import { SettingsAdmin } from './SettingsAdmin'
import './admin.css'

// Demo-only lock: the passcode lives in this browser and keeps casual visitors
// out of the admin screens. It is not real security; a live store needs proper
// logins on a server.
const SESSION_KEY = 'mono.admin.session'

// TEMPORARY: the passcode screen is switched off so the admin opens directly.
// Set this back to true to turn the login on again.
const REQUIRE_LOGIN = false

type AdminAppProps = {
  // The part of the address after "#/admin", e.g. "/orders/MONO-1001".
  path: string
}

export function AdminApp({ path }: AdminAppProps) {
  const { orders, sales, settings } = useShop()
  const [signedIn, setSignedIn] = useState(
    () => !REQUIRE_LOGIN || sessionStorage.getItem(SESSION_KEY) === '1',
  )

  if (!signedIn) {
    return (
      <AdminLogin
        passcode={settings.adminPasscode}
        onSignIn={() => {
          sessionStorage.setItem(SESSION_KEY, '1')
          setSignedIn(true)
        }}
      />
    )
  }

  const [, section = '', id = ''] = path.split('/')
  const pending = orders.filter((order) => order.status === 'Pending').length
  const liveSales = sales.filter((sale) => saleStatus(sale) === 'Active').length

  let page
  if (section === 'products' && id) {
    page = <ProductForm productId={id === 'new' ? null : id} />
  } else if (section === 'products') {
    page = <ProductsAdmin />
  } else if (section === 'orders' && id) {
    page = <OrderDetail orderId={decodeURIComponent(id)} />
  } else if (section === 'orders') {
    page = <OrdersAdmin />
  } else if (section === 'sales') {
    page = <SalesAdmin />
  } else if (section === 'settings') {
    page = <SettingsAdmin />
  } else {
    page = <Dashboard />
  }

  const navItems = [
    { key: '', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'products', label: 'Products', icon: Package },
    { key: 'sales', label: 'Sales', icon: Tag, badge: liveSales },
    { key: 'orders', label: 'Orders', icon: Receipt, badge: pending },
    { key: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="#/admin">
          mono<span>.</span>
          <small>ADMIN</small>
        </a>
        <nav aria-label="Admin">
          {navItems.map(({ key, label, icon: Icon, badge }) => (
            <a
              aria-current={section === key ? 'page' : undefined}
              className={section === key ? 'admin-nav-link active' : 'admin-nav-link'}
              href={`#/admin${key ? `/${key}` : ''}`}
              key={key}
            >
              <Icon size={19} strokeWidth={1.7} />
              {label}
              {badge ? <span className="admin-nav-badge">{badge}</span> : null}
            </a>
          ))}
        </nav>
        <div className="admin-sidebar-foot">
          <a className="admin-nav-link" href="#top">
            <ExternalLink size={18} strokeWidth={1.7} /> View store
          </a>
          {REQUIRE_LOGIN && (
            <button
              className="admin-nav-link"
              onClick={() => {
                sessionStorage.removeItem(SESSION_KEY)
                setSignedIn(false)
              }}
              type="button"
            >
              <LogOut size={18} strokeWidth={1.7} /> Sign out
            </button>
          )}
        </div>
      </aside>
      <main className="admin-main">{page}</main>
    </div>
  )
}

function AdminLogin({
  passcode,
  onSignIn,
}: {
  passcode: string
  onSignIn: () => void
}) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (value === passcode) onSignIn()
    else setError(true)
  }

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit}>
        <div className="admin-brand">
          mono<span>.</span>
          <small>ADMIN</small>
        </div>
        <h1>Sign in to manage your shop</h1>
        <label className="admin-field">
          Passcode
          <input
            aria-invalid={error || undefined}
            autoFocus
            onChange={(event) => {
              setValue(event.target.value)
              setError(false)
            }}
            type="password"
            value={value}
          />
        </label>
        {error && <p className="admin-error">That passcode is not right.</p>}
        <button className="admin-button primary" type="submit">
          Sign in
        </button>
        <a className="admin-muted-link" href="#top">
          ← Back to the store
        </a>
      </form>
    </div>
  )
}

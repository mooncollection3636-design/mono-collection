import { useEffect, useState, type FormEvent } from 'react'
import {
  CloudUpload,
  ExternalLink,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Package,
  Receipt,
  Settings,
  Tag,
} from 'lucide-react'
import {
  adminResetPassword,
  adminSignIn,
  adminSignOut,
  useAdminSession,
} from '../shared/adminAuth'
import {
  browserData,
  fillFirebase,
  firebaseEnabled,
  saleStatus,
  startOrdersSync,
  useShop,
} from '../shared/store/shopStore'
import { Dashboard } from './Dashboard'
import { OrderDetail, OrdersAdmin } from './OrdersAdmin'
import { ProductForm } from './ProductForm'
import { ProductsAdmin } from './ProductsAdmin'
import { SalesAdmin } from './SalesAdmin'
import { SettingsAdmin } from './SettingsAdmin'
import './admin.css'

// Two ways in:
// - Firebase mode: a real email + password account (Firebase Authentication).
//   The database rules only let the shop admin's email change anything.
// - Demo mode (no Firebase settings): a passcode kept in this browser. It only
//   keeps casual visitors out and is not real security.
const SESSION_KEY = 'mono.admin.session'

// Demo mode only — TEMPORARY: the passcode screen is switched off so the admin
// opens directly. Set this back to true to turn the passcode on again.
const REQUIRE_LOGIN = false

type AdminAppProps = {
  // The part of the address after "#/admin", e.g. "/orders/MONO-1001".
  path: string
}

export function AdminApp({ path }: AdminAppProps) {
  return firebaseEnabled ? <FirebaseAdmin path={path} /> : <LocalAdmin path={path} />
}

function FirebaseAdmin({ path }: AdminAppProps) {
  const session = useAdminSession()

  if (session.status === 'loading') {
    return (
      <div className="admin-login">
        <p className="admin-loading">
          <LoaderCircle className="spin" size={20} /> Opening the admin…
        </p>
      </div>
    )
  }
  if (session.status === 'signed-out') return <FirebaseLogin />
  return <AdminShell email={session.email} onSignOut={adminSignOut} path={path} />
}

function LocalAdmin({ path }: AdminAppProps) {
  const { settings } = useShop()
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

  return (
    <AdminShell
      onSignOut={
        REQUIRE_LOGIN
          ? () => {
              sessionStorage.removeItem(SESSION_KEY)
              setSignedIn(false)
            }
          : undefined
      }
      path={path}
    />
  )
}

function AdminShell({
  path,
  email,
  onSignOut,
}: AdminAppProps & { email?: string; onSignOut?: () => void }) {
  const { orders, products, ready, sales } = useShop()
  const [ordersError, setOrdersError] = useState('')

  // Orders are private: fetch them only once signed in, stop on sign-out.
  useEffect(() => startOrdersSync(setOrdersError), [])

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
          {email && <p className="admin-signed-in" title={email}>{email}</p>}
          <a className="admin-nav-link" href="#top">
            <ExternalLink size={18} strokeWidth={1.7} /> View store
          </a>
          {onSignOut && (
            <button className="admin-nav-link" onClick={onSignOut} type="button">
              <LogOut size={18} strokeWidth={1.7} /> Sign out
            </button>
          )}
        </div>
      </aside>
      <main className="admin-main">
        {ordersError && <p className="admin-alert">{ordersError}</p>}
        {firebaseEnabled && ready && products.length === 0 && <FirstRunBanner />}
        {page}
      </main>
    </div>
  )
}

// Shown when the Firebase database has no products yet.
function FirstRunBanner() {
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const local = browserData()

  const fill = async (source: 'starter' | 'browser') => {
    setWorking(true)
    setError('')
    try {
      await fillFirebase(source)
    } catch (caught) {
      const code = (caught as { code?: string })?.code ?? ''
      setError(
        code.includes('permission-denied')
          ? 'Firebase refused the upload. Check that your email is listed as the admin in firestore.rules and the rules are published.'
          : caught instanceof Error
            ? caught.message
            : 'The upload failed.',
      )
      setWorking(false)
    }
  }

  return (
    <section className="first-run">
      <span className="first-run-icon">
        <CloudUpload size={22} />
      </span>
      <div>
        <h2>Your online shop is connected — and empty</h2>
        <p>
          Add your first product, or start from what you already have.
          {local && (
            <>
              {' '}
              This browser has {local.products} products, {local.sales} sales and{' '}
              {local.orders} orders saved from the demo.
            </>
          )}
        </p>
        {error && <p className="admin-error">{error}</p>}
      </div>
      <div className="first-run-actions">
        {local && (
          <button
            className="admin-button primary"
            disabled={working}
            onClick={() => fill('browser')}
            type="button"
          >
            {working ? 'Uploading…' : 'Upload this browser’s data'}
          </button>
        )}
        <button
          className={local ? 'admin-button' : 'admin-button primary'}
          disabled={working}
          onClick={() => fill('starter')}
          type="button"
        >
          {working && !local ? 'Uploading…' : 'Load the starting products'}
        </button>
      </div>
    </section>
  )
}

function FirebaseLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [working, setWorking] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setWorking(true)
    setError('')
    setNotice('')
    try {
      await adminSignIn(email, password)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign-in failed.')
      setWorking(false)
    }
  }

  const reset = async () => {
    if (!email.trim()) {
      setError('Type your email first, then press “Forgot password?”.')
      return
    }
    setError('')
    try {
      await adminResetPassword(email)
      setNotice('A password reset link is on its way to your email.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send the link.')
    }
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
          Email
          <input
            autoComplete="username"
            autoFocus
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="admin-field">
          Password
          <input
            aria-invalid={error ? true : undefined}
            autoComplete="current-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        {error && <p className="admin-error">{error}</p>}
        {notice && <p className="admin-notice">{notice}</p>}
        <button className="admin-button primary" disabled={working} type="submit">
          {working ? 'Signing in…' : 'Sign in'}
        </button>
        <button className="admin-muted-link" onClick={reset} type="button">
          Forgot password?
        </button>
        <a className="admin-muted-link" href="#top">
          ← Back to the store
        </a>
      </form>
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

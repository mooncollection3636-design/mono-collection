import { useEffect, useState, type FormEvent } from 'react'
import {
  CircleCheck,
  CloudUpload,
  TriangleAlert,
  X,
  ExternalLink,
  Eye,
  LayoutDashboard,
  LoaderCircle,
  LogIn,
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
  type SyncState,
} from '../shared/store/shopStore'
import { Crescent } from '../shared/Crescent'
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

// Firebase mode — TEMPORARY: open the admin without the sign-in screen.
// Visitors can look around, but the database rules still only let the shop
// admin save changes or see orders, so a Sign in button stays available.
// Set this back to true to require sign-in before the admin opens.
const REQUIRE_FIREBASE_LOGIN = false

type AdminAppProps = {
  // The part of the address after "#/admin", e.g. "/orders/MONO-1001".
  path: string
}

export function AdminApp({ path }: AdminAppProps) {
  return firebaseEnabled ? <FirebaseAdmin path={path} /> : <LocalAdmin path={path} />
}

function FirebaseAdmin({ path }: AdminAppProps) {
  const session = useAdminSession()
  const [wantsLogin, setWantsLogin] = useState(false)

  if (session.status === 'loading') {
    return (
      <div className="admin-login">
        <p className="admin-loading">
          <LoaderCircle className="spin" size={20} /> Opening the admin…
        </p>
      </div>
    )
  }
  if (session.status === 'signed-out') {
    if (REQUIRE_FIREBASE_LOGIN || wantsLogin) {
      return (
        <FirebaseLogin
          onCancel={REQUIRE_FIREBASE_LOGIN ? undefined : () => setWantsLogin(false)}
        />
      )
    }
    return <AdminShell onSignIn={() => setWantsLogin(true)} path={path} />
  }
  return (
    <AdminShell
      email={session.email}
      onSignOut={() => {
        setWantsLogin(false)
        adminSignOut()
      }}
      path={path}
    />
  )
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
  onSignIn,
  onSignOut,
}: AdminAppProps & { email?: string; onSignIn?: () => void; onSignOut?: () => void }) {
  const { orders, products, ready, sales, sync } = useShop()
  const [ordersError, setOrdersError] = useState('')

  // Orders are private: fetch them only once signed in, stop on sign-out.
  // (In view-only mode nobody is signed in, so orders are not fetched.)
  const viewOnly = Boolean(onSignIn)
  useEffect(() => (viewOnly ? undefined : startOrdersSync(setOrdersError)), [viewOnly])

  // Changes still on their way to Firebase would be lost if the tab closed.
  useEffect(() => {
    if (sync.saving === 0) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [sync.saving])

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
          moon<Crescent />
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
          {firebaseEnabled && <SyncBadge sync={sync} />}
          {email && <p className="admin-signed-in" title={email}>{email}</p>}
          <a className="admin-nav-link" href="#top">
            <ExternalLink size={18} strokeWidth={1.7} /> View store
          </a>
          {onSignIn && (
            <button className="admin-nav-link" onClick={onSignIn} type="button">
              <LogIn size={18} strokeWidth={1.7} /> Sign in
            </button>
          )}
          {onSignOut && (
            <button className="admin-nav-link" onClick={onSignOut} type="button">
              <LogOut size={18} strokeWidth={1.7} /> Sign out
            </button>
          )}
        </div>
      </aside>
      <main className="admin-main">
        {viewOnly && (
          <section className="view-only">
            <Eye size={20} />
            <p>
              <strong>Viewing without signing in.</strong> You can look around, but
              changes won’t be saved and customer orders stay hidden until you sign in
              as the shop admin.
            </p>
            <button className="admin-button primary" onClick={onSignIn} type="button">
              Sign in
            </button>
          </section>
        )}
        {ordersError && <p className="admin-alert">{ordersError}</p>}
        {firebaseEnabled && <SyncAlert sync={sync} />}
        {firebaseEnabled && ready && !viewOnly && <FirstRunBanner empty={products.length === 0} />}
        {page}
      </main>
    </div>
  )
}

// Small status line in the sidebar: is the admin really talking to Firebase?
function SyncBadge({ sync }: { sync: SyncState }) {
  let tone = 'ok'
  let text = 'Live · connected to Firebase'
  if (sync.stuck || sync.connection === 'unreachable') {
    tone = 'bad'
    text = 'Not reaching Firebase'
  } else if (sync.connection === 'connecting') {
    tone = 'wait'
    text = 'Connecting to Firebase…'
  } else if (sync.saving > 0) {
    tone = 'wait'
    text = 'Saving to Firebase…'
  }
  return (
    <p className={`sync-badge ${tone}`} role="status">
      <span className="sync-dot" />
      <span>
        {text}
        {tone === 'ok' && sync.lastSavedAt && (
          <small>
            Last saved{' '}
            {new Date(sync.lastSavedAt).toLocaleTimeString('en-PK', {
              hour: 'numeric',
              minute: '2-digit',
            })}
          </small>
        )}
      </span>
    </p>
  )
}

// Big warning when changes show in the admin but are not on the website.
function SyncAlert({ sync }: { sync: SyncState }) {
  if (!sync.stuck && sync.connection !== 'unreachable') return null
  return (
    <section className="sync-alert" role="alert">
      <TriangleAlert size={22} />
      <div>
        <h2>
          {sync.saving > 0
            ? `${sync.saving} change${sync.saving === 1 ? ' is' : 's are'} not saved yet`
            : 'This admin can’t reach Firebase'}
        </h2>
        <p>
          What you see here is not on the website yet. This is usually caused by an ad
          blocker or browser shield, antivirus “web protection”, a VPN, or no internet.
          Turn it off for this site (or try another browser) and keep this tab open —
          waiting changes are sent automatically once the connection works.
        </p>
      </div>
    </section>
  )
}

// Fills an empty Firebase shop. Stays on screen until Firebase confirms the
// upload, so it can't look finished when nothing was saved.
function FirstRunBanner({ empty }: { empty: boolean }) {
  const { sync } = useShop()
  const [phase, setPhase] = useState<'idle' | 'working' | 'done'>('idle')
  const [error, setError] = useState('')
  const local = browserData()

  if (phase === 'idle' && !empty) return null

  const fill = async (source: 'starter' | 'browser') => {
    setPhase('working')
    setError('')
    try {
      await fillFirebase(source)
      setPhase('done')
    } catch (caught) {
      const code = (caught as { code?: string })?.code ?? ''
      setError(
        code.includes('permission-denied')
          ? 'Firebase refused the upload. Check that you are signed in as mooncollection3636@gmail.com and that the security rules are published.'
          : caught instanceof Error
            ? caught.message
            : 'The upload failed.',
      )
      setPhase('idle')
    }
  }

  if (phase === 'done') {
    return (
      <section className="first-run done">
        <span className="first-run-icon">
          <CircleCheck size={22} />
        </span>
        <div>
          <h2>Saved to Firebase — your products are live</h2>
          <p>Firebase confirmed the upload. Open the website to see them.</p>
        </div>
        <div className="first-run-actions">
          <a className="admin-button primary" href="/" rel="noreferrer" target="_blank">
            View the website
          </a>
          <button
            aria-label="Close"
            className="admin-button"
            onClick={() => setPhase('idle')}
            type="button"
          >
            <X size={16} />
          </button>
        </div>
      </section>
    )
  }

  const working = phase === 'working'
  return (
    <section className="first-run">
      <span className="first-run-icon">
        {working ? <LoaderCircle className="spin" size={22} /> : <CloudUpload size={22} />}
      </span>
      <div>
        <h2>
          {working
            ? 'Uploading to Firebase…'
            : 'Your online shop is connected — and empty'}
        </h2>
        <p>
          {working ? (
            sync.stuck ? (
              <strong>
                Firebase hasn’t confirmed the upload yet — see the warning above.
              </strong>
            ) : (
              'Waiting for Firebase to confirm. Keep this tab open.'
            )
          ) : (
            <>
              Add your first product, or start from what you already have.
              {local && (
                <>
                  {' '}
                  This browser has {local.products} products, {local.sales} sales and{' '}
                  {local.orders} orders saved from the demo.
                </>
              )}
            </>
          )}
        </p>
        {error && <p className="admin-error">{error}</p>}
      </div>
      {!working && (
        <div className="first-run-actions">
          {local && (
            <button
              className="admin-button primary"
              onClick={() => fill('browser')}
              type="button"
            >
              Upload this browser’s data
            </button>
          )}
          <button
            className={local ? 'admin-button' : 'admin-button primary'}
            onClick={() => fill('starter')}
            type="button"
          >
            Load the starting products
          </button>
        </div>
      )}
    </section>
  )
}

function FirebaseLogin({ onCancel }: { onCancel?: () => void }) {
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
          moon<Crescent />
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
        {onCancel ? (
          <button className="admin-muted-link" onClick={onCancel} type="button">
            ← Back to the dashboard
          </button>
        ) : (
          <a className="admin-muted-link" href="#top">
            ← Back to the store
          </a>
        )}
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
          moon<Crescent />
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

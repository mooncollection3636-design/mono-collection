import {
  useEffect,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  CalendarClock,
  CalendarRange,
  Check,
  Infinity as InfinityIcon,
  Pencil,
  Percent,
  Search,
  Square,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import {
  createSale,
  deleteSale,
  endSale,
  formatPKR,
  priceAfterPercent,
  saleCovers,
  saleStatus,
  updateProduct,
  updateSale,
  useShop,
} from '../shared/store/shopStore'
import type { Category, Product, Sale, SaleScope } from '../shared/types/product'
import { allCategories, formatDateTime, safely } from './adminShared'
import { StatusPill } from './StatusPill'

type ScopeKind = SaleScope['kind']
type Duration = 'full' | 'dates'

const percentChoices = [10, 15, 20, 25, 30, 40, 50]
const presets = [
  { label: '1 day', days: 1 },
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
]

// <input type="datetime-local"> works in local time as "YYYY-MM-DDTHH:mm".
const toLocalInput = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000)

// "2d 5h", "3h 20m", "12m"
function timeLeft(to: string, now: number) {
  const ms = new Date(to).getTime() - now
  if (ms <= 0) return 'now'
  const minutes = Math.floor(ms / 60_000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const mins = minutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${mins}m`
  return `${Math.max(mins, 1)}m`
}

const scopeLabel = (scope: SaleScope) =>
  scope.kind === 'all'
    ? 'All products'
    : scope.kind === 'category'
      ? scope.category
      : `${scope.productIds.length} chosen ${scope.productIds.length === 1 ? 'product' : 'products'}`

export function SalesAdmin() {
  const { sales, products } = useShop()
  // The form at the top either creates a new sale or edits an existing one.
  const [editing, setEditing] = useState<Sale | null>(null)
  // Bumped after a sale is created, so the form starts fresh.
  const [formRound, setFormRound] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  // Keep countdowns and statuses fresh while the page is open.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const withStatus = sales.map((sale) => ({ sale, status: saleStatus(sale, now) }))
  const active = withStatus.filter((item) => item.status === 'Active')
  const scheduled = withStatus.filter((item) => item.status === 'Scheduled')
  const ended = withStatus.filter((item) => item.status === 'Ended')
  const ownPrices = products.filter(
    (product) => product.salePrice !== null && product.salePrice < product.price,
  )

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <p className="admin-eyebrow">PROMOTIONS</p>
          <h1>Sales</h1>
          <p className="admin-page-sub">
            Put products on sale for set dates, or full time until you end it.
          </p>
        </div>
      </header>

      <SaleForm
        editing={editing}
        key={editing ? `edit-${editing.id}` : `new-${formRound}`}
        now={now}
        onDone={() => {
          if (editing) setEditing(null)
          else setFormRound((round) => round + 1)
        }}
        products={products}
      />

      <SaleList
        empty="No sale is running right now."
        icon={<Tag size={18} />}
        items={active.map((item) => item.sale)}
        now={now}
        onEdit={(sale) => {
          setEditing(sale)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        products={products}
        title="Running now"
      />
      {scheduled.length > 0 && (
        <SaleList
          icon={<CalendarClock size={18} />}
          items={scheduled.map((item) => item.sale)}
          now={now}
          onEdit={(sale) => {
            setEditing(sale)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          products={products}
          title="Coming up"
        />
      )}

      {ownPrices.length > 0 && (
        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2>Single-product sale prices</h2>
              <p>Set on a product's own page. These stay until you remove them.</p>
            </div>
          </div>
          <ul className="own-sale-list">
            {ownPrices.map((product) => (
              <li key={product.id}>
                <img alt="" src={product.image} />
                <a href={`#/admin/products/${product.id}`}>{product.name}</a>
                <span className="own-sale-price">
                  <s>{formatPKR(product.price)}</s> {formatPKR(product.salePrice as number)}
                </span>
                <button
                  className="admin-button small"
                  onClick={() => safely(() => updateProduct(product.id, { salePrice: null }))}
                  type="button"
                >
                  <X size={15} /> Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ended.length > 0 && (
        <SaleList
          icon={<CalendarRange size={18} />}
          items={ended.map((item) => item.sale)}
          muted
          now={now}
          products={products}
          title="Past sales"
        />
      )}
    </div>
  )
}

function SaleList({
  title,
  icon,
  items,
  products,
  now,
  empty,
  muted = false,
  onEdit,
}: {
  title: string
  icon: ReactNode
  items: Sale[]
  products: Product[]
  now: number
  empty?: string
  muted?: boolean
  onEdit?: (sale: Sale) => void
}) {
  return (
    <section className="admin-card">
      <div className="admin-card-head">
        <h2>
          {icon} {title}
        </h2>
      </div>
      {items.length === 0 ? (
        <p className="admin-empty-note">{empty}</p>
      ) : (
        <div className="sale-cards">
          {items.map((sale) => (
            <SaleCard
              key={sale.id}
              muted={muted}
              now={now}
              onEdit={onEdit}
              products={products}
              sale={sale}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function SaleCard({
  sale,
  products,
  now,
  muted,
  onEdit,
}: {
  sale: Sale
  products: Product[]
  now: number
  muted: boolean
  onEdit?: (sale: Sale) => void
}) {
  const status = saleStatus(sale, now)
  const covered = products.filter((product) => saleCovers(sale.scope, product))

  const end = () => {
    const question =
      status === 'Scheduled'
        ? `Cancel "${sale.name}" before it starts?`
        : `End "${sale.name}" now? Prices go back to normal straight away.`
    if (window.confirm(question)) safely(() => endSale(sale.id))
  }

  const remove = () => {
    if (window.confirm(`Delete "${sale.name}" from the history?`)) {
      safely(() => deleteSale(sale.id))
    }
  }

  return (
    <article className={muted ? 'sale-card muted' : 'sale-card'}>
      <div className="sale-card-percent">
        <strong>{sale.percent}%</strong>
        <span>OFF</span>
      </div>
      <div className="sale-card-body">
        <div className="sale-card-title">
          <h3>{sale.name}</h3>
          <StatusPill status={status} />
        </div>
        <p className="sale-card-scope">
          {scopeLabel(sale.scope)} · {covered.length}{' '}
          {covered.length === 1 ? 'product' : 'products'}
        </p>
        <div className="sale-card-thumbs">
          {covered.slice(0, 6).map((product) => (
            <img alt={product.name} key={product.id} src={product.image} title={product.name} />
          ))}
          {covered.length > 6 && <span>+{covered.length - 6}</span>}
        </div>
        <p className="sale-card-time">
          {status === 'Scheduled' && (
            <>
              <CalendarClock size={15} /> Starts {formatDateTime(sale.startsAt)} · in{' '}
              <strong>{timeLeft(sale.startsAt, now)}</strong>
              {sale.endsAt ? ` · ends ${formatDateTime(sale.endsAt)}` : ' · full time'}
            </>
          )}
          {status === 'Active' &&
            (sale.endsAt ? (
              <>
                <CalendarClock size={15} /> Ends {formatDateTime(sale.endsAt)} ·{' '}
                <strong>{timeLeft(sale.endsAt, now)} left</strong>
              </>
            ) : (
              <>
                <InfinityIcon size={15} /> <strong>Full time</strong> · running since{' '}
                {formatDateTime(sale.startsAt)}, until you end it
              </>
            ))}
          {status === 'Ended' && (
            <>
              <CalendarRange size={15} /> {formatDateTime(sale.startsAt)} –{' '}
              {formatDateTime(sale.endsAt as string)}
            </>
          )}
        </p>
      </div>
      <div className="sale-card-actions">
        {status === 'Ended' ? (
          <button
            aria-label={`Delete ${sale.name}`}
            className="icon-button danger"
            onClick={remove}
            type="button"
          >
            <Trash2 size={16} />
          </button>
        ) : (
          <>
          {onEdit && (
            <button className="admin-button small" onClick={() => onEdit(sale)} type="button">
              <Pencil size={13} /> Edit
            </button>
          )}
          <button className="admin-button danger small" onClick={end} type="button">
            <Square size={13} /> {status === 'Scheduled' ? 'Cancel' : 'End now'}
          </button>
          </>
        )}
      </div>
    </article>
  )
}

function SaleForm({
  products,
  now,
  onDone,
  editing,
}: {
  products: Product[]
  now: number
  onDone: () => void
  // When set, the form changes this sale instead of creating a new one.
  editing: Sale | null
}) {
  const [name, setName] = useState(editing?.name ?? '')
  const [percent, setPercent] = useState(String(editing?.percent ?? 20))
  // True when the % was typed or slid rather than picked from the buttons.
  const [customPercent, setCustomPercent] = useState(
    () => Boolean(editing && !percentChoices.includes(editing.percent)),
  )
  // New sales start on "Pick products" so several can be chosen at once.
  const [scopeKind, setScopeKind] = useState<ScopeKind>(editing?.scope.kind ?? 'products')
  const [category, setCategory] = useState<Category>(
    editing?.scope.kind === 'category' ? editing.scope.category : 'Unstitched',
  )
  const [picked, setPicked] = useState<string[]>(
    editing?.scope.kind === 'products' ? editing.scope.productIds : [],
  )
  const [pickQuery, setPickQuery] = useState('')
  const [duration, setDuration] = useState<Duration>(
    editing && !editing.endsAt ? 'full' : 'dates',
  )
  const [startsAt, setStartsAt] = useState(() =>
    toLocalInput(editing ? new Date(editing.startsAt) : new Date()),
  )
  const [endsAt, setEndsAt] = useState(() =>
    toLocalInput(
      editing?.endsAt ? new Date(editing.endsAt) : addDays(new Date(), 7),
    ),
  )
  const [error, setError] = useState('')

  const pct = Number(percent)
  const validPct = Number.isFinite(pct) && pct >= 1 && pct <= 90
  const scope: SaleScope =
    scopeKind === 'all'
      ? { kind: 'all' }
      : scopeKind === 'category'
        ? { kind: 'category', category }
        : { kind: 'products', productIds: picked }
  const covered = products.filter((product) => saleCovers(scope, product))

  // New sale: the length counts from the start. Editing: it extends the
  // current end date (or from now, if switching a full-time sale to dates).
  const applyPreset = (days: number) => {
    const from = editing ? new Date(endsAt) : new Date(startsAt)
    const base = Number.isNaN(from.getTime()) || from.getTime() < Date.now() ? new Date() : from
    setEndsAt(toLocalInput(addDays(base, days)))
  }

  const togglePick = (id: string) =>
    setPicked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!validPct) return setError('Choose a discount between 1% and 90%.')
    if (covered.length === 0) return setError('Choose at least one product for the sale.')

    // Full time keeps an edited sale's original start; a new one starts now.
    let start = editing ? new Date(editing.startsAt) : new Date()
    let end: Date | null = null
    if (duration === 'dates') {
      start = new Date(startsAt)
      end = new Date(endsAt)
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return setError('Please pick a start and an end date.')
      }
      if (end <= start) return setError('The end must be after the start.')
      if (end.getTime() <= Date.now()) return setError('The end date has already passed.')
    }

    const sale = {
      name: name.trim() || `${Math.round(pct)}% off sale`,
      percent: Math.round(pct),
      scope,
      startsAt: start.toISOString(),
      endsAt: end ? end.toISOString() : null,
    }
    const ok = safely(() => (editing ? updateSale(editing.id, sale) : createSale(sale)))
    if (ok) onDone()
  }

  const q = pickQuery.trim().toLowerCase()
  const pickable = products.filter((product) => product.name.toLowerCase().includes(q))

  return (
    <form className={editing ? 'admin-card sale-form editing' : 'admin-card sale-form'} noValidate onSubmit={submit}>
      <div className="sale-form-head">
        <div>
          <h2>
            {editing ? <Pencil size={20} /> : <Percent size={20} />}
            {editing ? `Edit "${editing.name}"` : 'Create a sale'}
          </h2>
          <p>
            {editing
              ? 'Change the discount, products or dates. Prices update straight away.'
              : 'Pick one or many products, set the % off, and choose how long it runs.'}
          </p>
        </div>
        {editing && (
          <button aria-label="Stop editing" className="icon-button" onClick={onDone} type="button">
            <X size={17} />
          </button>
        )}
      </div>

      <div className="sale-form-grid">
        <div className="sale-form-main">
          <label className="admin-field">
            Sale name
            <input
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Eid Sale, Winter Clearance"
              value={name}
            />
          </label>

          <div className="admin-field">
            Discount
            <div className="percent-picker">
              {percentChoices.map((choice) => {
                const on = !customPercent && pct === choice
                return (
                  <button
                    aria-pressed={on}
                    className={on ? 'percent-chip active' : 'percent-chip'}
                    key={choice}
                    onClick={() => {
                      setCustomPercent(false)
                      setPercent(String(choice))
                    }}
                    type="button"
                  >
                    {choice}%
                  </button>
                )
              })}
            </div>

            <div className={customPercent ? 'custom-percent on' : 'custom-percent'}>
              <label className="custom-percent-field">
                <span className="custom-percent-label">Or type your own</span>
                <span className="custom-percent-input">
                  <input
                    aria-invalid={customPercent && !validPct ? true : undefined}
                    inputMode="decimal"
                    maxLength={4}
                    onChange={(event) => {
                      setCustomPercent(true)
                      setPercent(event.target.value.replace(/[^\d.]/g, ''))
                    }}
                    onFocus={() => {
                      if (!customPercent) {
                        setCustomPercent(true)
                        setPercent('')
                      }
                    }}
                    placeholder="e.g. 35"
                    value={customPercent ? percent : ''}
                  />
                  <span aria-hidden="true">%</span>
                </span>
              </label>
              <div
                className="slider-wrap"
                // --p is how far along the track the value is, from 0 to 1.
                style={{ '--p': ((validPct ? pct : 1) - 1) / 89 } as CSSProperties}
              >
                <span aria-hidden="true" className="slider-bubble">
                  {validPct ? Math.round(pct) : '—'}%
                </span>
                <input
                  aria-label="Discount slider"
                  aria-valuetext={`${validPct ? Math.round(pct) : 1}% off`}
                  className="percent-slider"
                  max={90}
                  min={1}
                  onChange={(event) => {
                    setCustomPercent(true)
                    setPercent(event.target.value)
                  }}
                  type="range"
                  value={validPct ? Math.round(pct) : 1}
                />
                <div className="slider-ticks">
                  {[1, 25, 50, 75, 90].map((mark) => (
                    <button
                      className={validPct && Math.round(pct) >= mark ? 'slider-tick passed' : 'slider-tick'}
                      key={mark}
                      onClick={() => {
                        setCustomPercent(true)
                        setPercent(String(mark))
                      }}
                      style={{ '--at': (mark - 1) / 89 } as CSSProperties}
                      tabIndex={-1}
                      type="button"
                    >
                      {mark}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {customPercent && percent !== '' && !validPct && (
              <span className="admin-error">Enter a discount between 1% and 90%.</span>
            )}
          </div>

          <div className="admin-field">
            Which products
            <div className="segmented">
              {(
                [
                  ['all', 'All products'],
                  ['category', 'A category'],
                  ['products', 'Pick products'],
                ] as const
              ).map(([key, label]) => (
                <button
                  aria-pressed={scopeKind === key}
                  className={scopeKind === key ? 'active' : undefined}
                  key={key}
                  onClick={() => setScopeKind(key)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {scopeKind === 'category' && (
            <div className="category-chips">
              {allCategories.map((item) => (
                <button
                  aria-pressed={category === item}
                  className={category === item ? 'percent-chip active' : 'percent-chip'}
                  key={item}
                  onClick={() => setCategory(item)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
          )}

          {scopeKind === 'products' && (
            <div className="product-picker">
              <label className="admin-search">
                <Search size={17} aria-hidden="true" />
                <input
                  aria-label="Find products"
                  onChange={(event) => setPickQuery(event.target.value)}
                  placeholder="Find a product"
                  value={pickQuery}
                />
              </label>
              <div className="product-picker-grid">
                {pickable.map((product) => {
                  const on = picked.includes(product.id)
                  return (
                    <button
                      aria-pressed={on}
                      className={on ? 'pick-tile on' : 'pick-tile'}
                      key={product.id}
                      onClick={() => togglePick(product.id)}
                      type="button"
                    >
                      <img alt="" src={product.image} />
                      <span>{product.name}</span>
                      <span className="pick-check">{on && <Check size={14} />}</span>
                    </button>
                  )
                })}
              </div>
              <div className="picker-foot">
                <span>
                  <strong>{picked.length}</strong> selected
                </span>
                <button
                  className="link-toggle"
                  onClick={() =>
                    setPicked((current) => [
                      ...new Set([...current, ...pickable.map((product) => product.id)]),
                    ])
                  }
                  type="button"
                >
                  Select all{q ? ' shown' : ''}
                </button>
                {picked.length > 0 && (
                  <button className="link-toggle" onClick={() => setPicked([])} type="button">
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="admin-field">
            How long
            <div className="duration-options">
              <button
                aria-pressed={duration === 'dates'}
                className={duration === 'dates' ? 'duration-option active' : 'duration-option'}
                onClick={() => setDuration('dates')}
                type="button"
              >
                <CalendarRange size={22} />
                <strong>Set dates</strong>
                <small>Starts and ends on its own</small>
              </button>
              <button
                aria-pressed={duration === 'full'}
                className={duration === 'full' ? 'duration-option active' : 'duration-option'}
                onClick={() => setDuration('full')}
                type="button"
              >
                <InfinityIcon size={22} />
                <strong>Full time</strong>
                <small>Starts now, runs until you end it</small>
              </button>
            </div>
          </div>

          {duration === 'dates' && (
            <div className="date-range">
              <div className="admin-field-row two">
                <label className="admin-field">
                  Starts
                  <input
                    onChange={(event) => setStartsAt(event.target.value)}
                    type="datetime-local"
                    value={startsAt}
                  />
                </label>
                <label className="admin-field">
                  Ends
                  <input
                    min={startsAt}
                    onChange={(event) => setEndsAt(event.target.value)}
                    type="datetime-local"
                    value={endsAt}
                  />
                </label>
              </div>
              <div className="preset-row">
                <span>Quick length:</span>
                {presets.map((preset) => (
                  <button
                    className="preset-chip"
                    key={preset.label}
                    onClick={() => applyPreset(preset.days)}
                    type="button"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="sale-summary">
          <span className="preview-label">Summary</span>
          <div className="sale-summary-badge">
            <strong>{validPct ? Math.round(pct) : '—'}%</strong>
            <span>OFF</span>
          </div>
          <p>
            <strong>{covered.length}</strong>{' '}
            {covered.length === 1 ? 'product' : 'products'} ·{' '}
            {duration === 'full' ? 'full time' : 'set dates'}
          </p>
          {validPct && covered.length > 0 && (
            <ul className="sale-summary-examples">
              {covered.slice(0, 4).map((product) => (
                <li key={product.id}>
                  <span>{product.name}</span>
                  <span>
                    <s>{formatPKR(product.price)}</s>{' '}
                    <strong>{formatPKR(priceAfterPercent(product.price, pct))}</strong>
                  </span>
                </li>
              ))}
              {covered.length > 4 && <li className="more">and {covered.length - 4} more</li>}
            </ul>
          )}
          {error && <p className="admin-error">{error}</p>}
          <button className="admin-button primary large" type="submit">
            {editing
              ? 'Save changes'
              : duration === 'dates' && new Date(startsAt).getTime() > now + 60_000
                ? 'Schedule sale'
                : 'Start sale'}
          </button>
          <button className="admin-button" onClick={onDone} type="button">
            {editing ? 'Cancel' : 'Clear form'}
          </button>
        </aside>
      </div>
    </form>
  )
}

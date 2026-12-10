import { useSyncExternalStore } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import { seedProducts } from '../data/products'
import { db, firebaseEnabled } from '../firebase'
import type {
  CartLine,
  Customer,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Sale,
  SaleScope,
  SaleStatus,
  ShopSettings,
} from '../types/product'

// Where the shop's data lives:
//
// - Firebase mode (when .env.local has the Firebase settings): products,
//   sales, settings and orders are in Firestore, shared by every visitor.
//   Screens redraw from live Firestore listeners, so a change made in the
//   admin shows up in every open shop straight away.
// - Demo mode (no Firebase settings): everything is kept in this browser's
//   localStorage, as before.
//
// In both modes the bag (cart) stays on the shopper's own device.

export { firebaseEnabled }

const STORAGE_KEY = 'mono.shop.v1'
const CART_KEY = 'mono.cart.v1'
const PLACED_KEY = 'mono.placedOrders.v1'

export type ShopState = {
  products: Product[]
  orders: Order[]
  cart: CartLine[]
  sales: Sale[]
  settings: ShopSettings
  // False until the first products arrive from Firebase.
  ready: boolean
  sync: SyncState
}

// How the connection to Firebase is doing (always 'local' in demo mode).
export type SyncState = {
  // 'connecting' until Firebase's server answers; 'live' once it has;
  // 'unreachable' if it hasn't answered after a while or the link dropped.
  connection: 'local' | 'connecting' | 'live' | 'unreachable'
  // Changes sent but not yet confirmed by Firebase's server.
  saving: number
  // True when a change has waited too long for Firebase to confirm it.
  stuck: boolean
  // When Firebase last confirmed a change.
  lastSavedAt: number | null
}

export const defaultSettings: ShopSettings = {
  shippingFee: 250,
  freeShippingOver: 28000,
  bankName: '',
  accountTitle: '',
  accountNumber: '',
  jazzcashNumber: '',
  easypaisaNumber: '',
  adminPasscode: 'mono123',
}

const seedCopy = () => seedProducts.map((product) => ({ ...product }))

/* ---------- Loading and saving in the browser ---------- */

type LocalData = Pick<ShopState, 'products' | 'orders' | 'sales' | 'settings'> & {
  cart?: CartLine[]
}

const readLocal = (): LocalData | null => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const parsed = JSON.parse(saved) as Partial<LocalData>
    return {
      products: parsed.products ?? seedCopy(),
      orders: parsed.orders ?? [],
      sales: parsed.sales ?? [],
      settings: { ...defaultSettings, ...parsed.settings },
      cart: parsed.cart,
    }
  } catch {
    return null
  }
}

const readCart = (): CartLine[] => {
  try {
    const saved = localStorage.getItem(CART_KEY)
    if (saved) return JSON.parse(saved) as CartLine[]
  } catch {
    // fall through
  }
  // Older versions kept the bag inside the main demo data.
  return readLocal()?.cart ?? []
}

const initialState = (): ShopState => {
  const cart = readCart()
  if (firebaseEnabled) {
    return {
      products: [],
      orders: [],
      sales: [],
      settings: { ...defaultSettings },
      cart,
      ready: false,
      sync: { connection: 'connecting', saving: 0, stuck: false, lastSavedAt: null },
    }
  }
  const local = readLocal()
  return {
    products: local?.products ?? seedCopy(),
    orders: local?.orders ?? [],
    sales: local?.sales ?? [],
    settings: local?.settings ?? { ...defaultSettings },
    cart,
    ready: true,
    sync: { connection: 'local', saving: 0, stuck: false, lastSavedAt: null },
  }
}

let state: ShopState = initialState()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

const setState = (patch: Partial<ShopState>) => {
  state = { ...state, ...patch }
  emit()
}

export class StorageFullError extends Error {
  constructor() {
    super(
      'The browser storage is full. Use smaller photos or delete some products, then try again.',
    )
  }
}

// Demo mode: save to localStorage, then redraw. Throws if storage is full.
const commitLocal = (patch: Partial<ShopState>) => {
  const next = { ...state, ...patch }
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        products: next.products,
        orders: next.orders,
        sales: next.sales,
        settings: next.settings,
      }),
    )
  } catch {
    throw new StorageFullError()
  }
  state = next
  emit()
}

const saveCart = (cart: CartLine[]) => {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  } catch {
    // The bag still works for this visit even if it can't be saved.
  }
  setState({ cart })
}

// Another tab changed the data: pick it up here too.
window.addEventListener('storage', (event) => {
  if (event.key === CART_KEY) setState({ cart: readCart() })
  if (event.key === STORAGE_KEY && !firebaseEnabled) {
    const local = readLocal()
    if (local) setState({ ...local, cart: state.cart })
  }
})

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useShop(): ShopState {
  return useSyncExternalStore(subscribe, () => state)
}

/* ---------- Errors from Firebase ---------- */

const friendlyError = (error: unknown) => {
  const code = (error as { code?: string })?.code ?? ''
  if (code.includes('permission-denied')) {
    return 'Firebase refused this change. Make sure you are signed in with the shop admin account.'
  }
  if (code.includes('invalid-argument') || code.includes('resource-exhausted')) {
    return 'That could not be saved — the photo may be too large. Try a smaller photo.'
  }
  if (code.includes('unavailable')) {
    return 'Could not reach Firebase. Check the internet connection; the change will be sent when it is back.'
  }
  return error instanceof Error ? error.message : 'Something went wrong while saving.'
}

let reportError = (message: string) => window.alert(message)

// Lets a screen show save errors its own way instead of a pop-up.
export function setErrorReporter(reporter: (message: string) => void) {
  reportError = reporter
}

// Firebase shows a change on screen at once, but only counts it as saved when
// its server confirms. Keep count of changes still waiting, so the admin can
// say "Saving…" and warn when they aren't getting through.
const STUCK_AFTER = 10_000
const waiting = new Map<number, number>()
let waitId = 0

const setSync = (patch: Partial<SyncState>) => setState({ sync: { ...state.sync, ...patch } })

const refreshWaiting = () => {
  const oldest = Math.min(...waiting.values())
  setSync({
    saving: waiting.size,
    stuck: waiting.size > 0 && Date.now() - oldest >= STUCK_AFTER,
  })
}

function track<T>(write: Promise<T>): Promise<T> {
  const id = ++waitId
  waiting.set(id, Date.now())
  refreshWaiting()
  const timer = window.setTimeout(refreshWaiting, STUCK_AFTER + 50)
  return write
    .then((result) => {
      setSync({ lastSavedAt: Date.now(), connection: 'live' })
      return result
    })
    .finally(() => {
      waiting.delete(id)
      window.clearTimeout(timer)
      refreshWaiting()
    })
}

const send = (write: Promise<unknown>) => {
  track(write).catch((error) => reportError(friendlyError(error)))
}

/* ---------- Live data from Firebase ---------- */

const byNewest = <T extends { createdAt?: string }>(a: T, b: T) =>
  (b.createdAt ?? '').localeCompare(a.createdAt ?? '')

const withId = <T,>(id: string, data: DocumentData) => ({ ...data, id }) as T

// Firestore refuses fields set to undefined, so drop them before writing.
const clean = <T extends object>(data: T) =>
  Object.fromEntries(
    Object.entries(data).filter(([key, value]) => key !== 'id' && value !== undefined),
  )

if (firebaseEnabled && db) {
  const firestore = db
  // If Firebase's server hasn't answered within 12 seconds, say so.
  window.setTimeout(() => {
    if (state.sync.connection === 'connecting') setSync({ connection: 'unreachable' })
  }, 12_000)

  onSnapshot(
    collection(firestore, 'products'),
    // Also hear about connection changes, not only data changes.
    { includeMetadataChanges: true },
    (snapshot) => {
      const products = snapshot.docs
        .map((item) => withId<Product>(item.id, item.data()))
        .sort(byNewest)
      const fromServer = !snapshot.metadata.fromCache
      setState({
        products,
        ready: state.ready || fromServer || products.length > 0,
        sync: {
          ...state.sync,
          connection: fromServer
            ? 'live'
            : state.sync.connection === 'live'
              ? 'unreachable'
              : state.sync.connection,
        },
      })
    },
    (error) => {
      setState({ ready: true, sync: { ...state.sync, connection: 'unreachable' } })
      reportError(friendlyError(error))
    },
  )
  onSnapshot(
    collection(firestore, 'sales'),
    (snapshot) => {
      setState({
        sales: snapshot.docs.map((item) => withId<Sale>(item.id, item.data())).sort(byNewest),
      })
    },
    (error) => reportError(friendlyError(error)),
  )
  onSnapshot(
    doc(firestore, 'settings', 'shop'),
    (snapshot) => {
      setState({ settings: { ...defaultSettings, ...(snapshot.data() as Partial<ShopSettings>) } })
    },
    (error) => reportError(friendlyError(error)),
  )
}

// Orders are private, so they are only fetched once the admin has signed in.
// Returns a function that stops listening (call it on sign-out).
export function startOrdersSync(onError?: (message: string) => void) {
  if (!firebaseEnabled || !db) return () => {}
  return onSnapshot(
    collection(db, 'orders'),
    (snapshot) => {
      setState({
        orders: snapshot.docs.map((item) => withId<Order>(item.id, item.data())).sort(byNewest),
      })
    },
    (error) => {
      const message = (error as { code?: string }).code?.includes('permission-denied')
        ? 'This account is not allowed to see orders. Sign in with the shop admin email.'
        : friendlyError(error)
      if (onError) onError(message)
      else reportError(message)
    },
  )
}

/* ---------- Prices ---------- */

// Sales start and end on their own. Every 20 seconds, check whether any sale
// has crossed its start or end time, and if so redraw so prices update.
const saleSignature = () =>
  state.sales.map((sale) => `${sale.id}:${saleStatus(sale)}`).join('|')
let lastSignature = saleSignature()
window.setInterval(() => {
  const signature = saleSignature()
  if (signature !== lastSignature) {
    lastSignature = signature
    setState({})
  }
}, 20_000)

// A price can come down two ways: a sale price typed on the product itself
// (stays until removed), or a sale campaign from the Sales page (% off, for set
// dates or full time). When several apply, the customer gets the lowest price.

export function saleStatus(sale: Sale, now = Date.now()): SaleStatus {
  if (now < new Date(sale.startsAt).getTime()) return 'Scheduled'
  if (sale.endsAt && now >= new Date(sale.endsAt).getTime()) return 'Ended'
  return 'Active'
}

export const saleCovers = (scope: SaleScope, product: Product) =>
  scope.kind === 'all' ||
  (scope.kind === 'category' && scope.category === product.category) ||
  (scope.kind === 'products' && scope.productIds.includes(product.id))

// Sale prices are rounded down to the nearest PKR 10.
export const priceAfterPercent = (price: number, percent: number) =>
  Math.floor((price * (1 - percent / 100)) / 10) * 10

const hasOwnSalePrice = (product: Product) =>
  product.salePrice !== null &&
  product.salePrice > 0 &&
  product.salePrice < product.price

// The active campaign giving this product its lowest price, if any.
export function bestActiveSale(product: Product): Sale | null {
  let best: Sale | null = null
  for (const sale of state.sales) {
    if (saleStatus(sale) !== 'Active' || !saleCovers(sale.scope, product)) continue
    if (!best || sale.percent > best.percent) best = sale
  }
  return best
}

export function currentPrice(product: Product) {
  let price = product.price
  if (hasOwnSalePrice(product)) price = product.salePrice as number
  const sale = bestActiveSale(product)
  if (sale) price = Math.min(price, priceAfterPercent(product.price, sale.percent))
  return price
}

export const isOnSale = (product: Product) => currentPrice(product) < product.price

export const discountPercent = (product: Product) =>
  isOnSale(product)
    ? Math.round((1 - currentPrice(product) / product.price) * 100)
    : 0

// When the price shown comes from a campaign with an end date, that date.
export function saleEndsAt(product: Product): string | null {
  const sale = bestActiveSale(product)
  if (!sale?.endsAt) return null
  const own = hasOwnSalePrice(product) ? (product.salePrice as number) : Infinity
  return priceAfterPercent(product.price, sale.percent) <= own ? sale.endsAt : null
}

export const formatPKR = (amount: number) =>
  `PKR ${Math.round(amount).toLocaleString('en-PK')}`

export const shippingFor = (subtotal: number, settings: ShopSettings) =>
  subtotal === 0 || subtotal >= settings.freeShippingOver
    ? 0
    : settings.shippingFee

/* ---------- Products (admin) ---------- */

const newId = (prefix: string) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function addProduct(product: Omit<Product, 'id'>) {
  const full: Product = { ...product, id: newId('p'), createdAt: new Date().toISOString() }
  if (firebaseEnabled && db) {
    send(setDoc(doc(db, 'products', full.id), clean(full)))
    return
  }
  commitLocal({ products: [full, ...state.products] })
}

export function updateProduct(id: string, patch: Partial<Product>) {
  if (firebaseEnabled && db) {
    send(updateDoc(doc(db, 'products', id), clean(patch)))
    return
  }
  commitLocal({
    products: state.products.map((product) =>
      product.id === id ? { ...product, ...patch } : product,
    ),
  })
}

export function deleteProduct(id: string) {
  saveCart(state.cart.filter((line) => line.productId !== id))
  if (firebaseEnabled && db) {
    send(deleteDoc(doc(db, 'products', id)))
    return
  }
  commitLocal({ products: state.products.filter((product) => product.id !== id) })
}

/* ---------- Bag (customer) ---------- */

export function addToCart(productId: string) {
  const product = state.products.find((item) => item.id === productId)
  if (!product || product.stock <= 0) return
  const line = state.cart.find((item) => item.productId === productId)
  const quantity = Math.min((line?.quantity ?? 0) + 1, product.stock)
  setCartQuantity(productId, quantity)
}

export function setCartQuantity(productId: string, quantity: number) {
  const product = state.products.find((item) => item.id === productId)
  const capped = Math.max(0, Math.min(quantity, product?.stock ?? 0))
  const others = state.cart.filter((line) => line.productId !== productId)
  const exists = state.cart.some((line) => line.productId === productId)
  saveCart(
    capped === 0
      ? others
      : exists
        ? state.cart.map((line) =>
            line.productId === productId ? { ...line, quantity: capped } : line,
          )
        : [...state.cart, { productId, quantity: capped }],
  )
}

/* ---------- Orders ---------- */

// The customer's own recent orders, kept on their device so the thank-you
// page can show them (in Firebase mode only the admin can read orders).
const rememberPlaced = (order: Order) => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PLACED_KEY) ?? '[]') as Order[]
    sessionStorage.setItem(PLACED_KEY, JSON.stringify([order, ...saved].slice(0, 5)))
  } catch {
    // Not critical: the order itself is saved.
  }
}

export function getPlacedOrder(id: string): Order | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PLACED_KEY) ?? '[]') as Order[]
    const found = saved.find((order) => order.id === id)
    if (found) return found
  } catch {
    // fall through
  }
  return state.orders.find((order) => order.id === id)
}

const buildItems = (products: Product[]) =>
  state.cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId)
    if (!product || product.stock <= 0) return []
    return [
      {
        productId: product.id,
        name: product.name,
        image: product.image,
        unitPrice: currentPrice(product),
        quantity: Math.min(line.quantity, product.stock),
      },
    ]
  })

export async function placeOrder(
  customer: Customer,
  paymentMethod: PaymentMethod,
  paymentReference: string,
): Promise<Order> {
  const makeOrder = (number: number, items: Order['items']): Order => {
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const shipping = shippingFor(subtotal, state.settings)
    return {
      id: `MONO-${number}`,
      createdAt: new Date().toISOString(),
      customer,
      items,
      subtotal,
      shipping,
      total: subtotal + shipping,
      paymentMethod,
      paymentStatus: 'Unpaid',
      paymentReference,
      status: 'Pending',
    }
  }

  if (firebaseEnabled && db) {
    const firestore = db
    // One transaction: check stock against the latest numbers, take the next
    // order number, save the order and reduce stock — all or nothing, so two
    // customers can't buy the same last piece.
    const order = await track(runTransaction(firestore, async (tx) => {
      const counterRef = doc(firestore, 'meta', 'orders')
      const counter = await tx.get(counterRef)
      const fresh: Product[] = []
      for (const line of state.cart) {
        const snap = await tx.get(doc(firestore, 'products', line.productId))
        if (snap.exists()) fresh.push(withId<Product>(snap.id, snap.data()))
      }
      for (const line of state.cart) {
        const product = fresh.find((item) => item.id === line.productId)
        if (!product || product.stock < line.quantity) {
          throw new Error(
            product && product.stock > 0
              ? `Only ${product.stock} of "${product.name}" left. Please update your bag.`
              : `"${product?.name ?? 'A piece'}" just sold out. Please update your bag.`,
          )
        }
      }
      const items = buildItems(fresh)
      if (items.length === 0) throw new Error('Your bag is empty.')
      const number = ((counter.data()?.last as number | undefined) ?? 1000) + 1
      const placed = makeOrder(number, items)
      tx.set(counterRef, { last: number })
      tx.set(doc(firestore, 'orders', placed.id), clean(placed))
      for (const item of items) {
        const product = fresh.find((entry) => entry.id === item.productId) as Product
        tx.update(doc(firestore, 'products', item.productId), {
          stock: product.stock - item.quantity,
        })
      }
      return placed
    }))
    rememberPlaced(order)
    saveCart([])
    return order
  }

  const items = buildItems(state.products)
  if (items.length === 0) throw new Error('Your bag is empty or the pieces just sold out.')
  const lastNumber = state.orders.reduce(
    (max, order) => Math.max(max, Number(order.id.replace(/\D/g, '')) || 0),
    1000,
  )
  const order = makeOrder(lastNumber + 1, items)
  commitLocal({
    orders: [order, ...state.orders],
    products: state.products.map((product) => {
      const sold = items.find((item) => item.productId === product.id)
      return sold ? { ...product, stock: Math.max(0, product.stock - sold.quantity) } : product
    }),
  })
  rememberPlaced(order)
  saveCart([])
  return order
}

export function setOrderStatus(id: string, status: OrderStatus) {
  const order = state.orders.find((item) => item.id === id)
  // A cancelled order has already given its stock back, so it stays cancelled.
  if (!order || order.status === 'Cancelled' || order.status === status) return
  const restock = status === 'Cancelled'

  if (firebaseEnabled && db) {
    const batch = writeBatch(db)
    batch.update(doc(db, 'orders', id), { status })
    if (restock) {
      for (const item of order.items) {
        if (state.products.some((product) => product.id === item.productId)) {
          batch.update(doc(db, 'products', item.productId), {
            stock: increment(item.quantity),
          })
        }
      }
    }
    send(batch.commit())
    return
  }

  commitLocal({
    orders: state.orders.map((item) => (item.id === id ? { ...item, status } : item)),
    products: restock
      ? state.products.map((product) => {
          const returned = order.items.find((item) => item.productId === product.id)
          return returned ? { ...product, stock: product.stock + returned.quantity } : product
        })
      : state.products,
  })
}

export function setPaymentStatus(id: string, paymentStatus: PaymentStatus) {
  if (firebaseEnabled && db) {
    send(updateDoc(doc(db, 'orders', id), { paymentStatus }))
    return
  }
  commitLocal({
    orders: state.orders.map((order) => (order.id === id ? { ...order, paymentStatus } : order)),
  })
}

/* ---------- Sale campaigns ---------- */

export function createSale(sale: Omit<Sale, 'id' | 'createdAt'>) {
  const full: Sale = { ...sale, id: newId('s'), createdAt: new Date().toISOString() }
  if (firebaseEnabled && db) {
    send(setDoc(doc(db, 'sales', full.id), clean(full)))
    return
  }
  commitLocal({ sales: [full, ...state.sales] })
}

// Change a sale (discount, products or dates) without ending it.
export function updateSale(id: string, patch: Partial<Omit<Sale, 'id' | 'createdAt'>>) {
  if (firebaseEnabled && db) {
    send(updateDoc(doc(db, 'sales', id), clean(patch)))
    return
  }
  commitLocal({
    sales: state.sales.map((sale) => (sale.id === id ? { ...sale, ...patch } : sale)),
  })
}

// Ends a running sale now (or cancels a scheduled one), keeping it in history.
export function endSale(id: string) {
  const sale = state.sales.find((item) => item.id === id)
  if (!sale) return
  const now = new Date().toISOString()
  const patch =
    saleStatus(sale) === 'Scheduled' ? { startsAt: now, endsAt: now } : { endsAt: now }
  updateSale(id, patch)
}

export function deleteSale(id: string) {
  if (firebaseEnabled && db) {
    send(deleteDoc(doc(db, 'sales', id)))
    return
  }
  commitLocal({ sales: state.sales.filter((sale) => sale.id !== id) })
}

/* ---------- Payment details ---------- */

// The account details shown to the customer for each prepaid option.
export function paymentDetails(method: PaymentMethod, settings: ShopSettings) {
  if (method === 'Bank transfer') {
    return [
      ['Bank', settings.bankName],
      ['Account title', settings.accountTitle],
      ['Account no. / IBAN', settings.accountNumber],
    ]
  }
  if (method === 'JazzCash') return [['JazzCash number', settings.jazzcashNumber]]
  if (method === 'Easypaisa') return [['Easypaisa number', settings.easypaisaNumber]]
  return []
}

/* ---------- Settings ---------- */

export function updateSettings(patch: Partial<ShopSettings>) {
  if (firebaseEnabled && db) {
    // The passcode is only for demo mode; Firebase uses real admin sign-in.
    const { adminPasscode: _unused, ...shared } = patch
    void _unused
    send(setDoc(doc(db, 'settings', 'shop'), clean(shared), { merge: true }))
    return
  }
  commitLocal({ settings: { ...state.settings, ...patch } })
}

// Demo mode only: wipes products, orders, bag and settings back to the start.
export function resetShop() {
  if (firebaseEnabled) return
  commitLocal({
    products: seedCopy(),
    orders: [],
    sales: [],
    settings: { ...defaultSettings },
  })
  saveCart([])
}

/* ---------- Moving data into Firebase (admin) ---------- */

// Data saved in this browser while the shop ran in demo mode, if any.
export function browserData() {
  const local = readLocal()
  if (!local) return null
  return {
    products: local.products.length,
    orders: local.orders.length,
    sales: local.sales.length,
    data: local,
  }
}

// Fills an empty Firebase shop: either the starting demo products, or a copy
// of everything this browser saved in demo mode (products, sales, settings
// and orders).
export async function fillFirebase(source: 'starter' | 'browser') {
  if (!firebaseEnabled || !db) return
  const local = source === 'browser' ? readLocal() : null
  const products = local?.products ?? seedCopy()
  const now = Date.now()

  // Firestore takes at most 500 writes per batch; photos can be large, so
  // write products in small groups.
  for (let start = 0; start < products.length; start += 8) {
    const batch = writeBatch(db)
    products.slice(start, start + 8).forEach((product, index) => {
      // Keep the current order: earlier in the list = newer.
      const createdAt = product.createdAt ?? new Date(now - (start + index) * 1000).toISOString()
      batch.set(doc(db!, 'products', product.id), clean({ ...product, createdAt }))
    })
    await track(batch.commit())
  }

  const rest = writeBatch(db)
  for (const sale of local?.sales ?? []) rest.set(doc(db, 'sales', sale.id), clean(sale))
  for (const order of local?.orders ?? []) rest.set(doc(db, 'orders', order.id), clean(order))
  const settings = local?.settings ?? defaultSettings
  const { adminPasscode: _unused, ...shared } = settings
  void _unused
  rest.set(doc(db, 'settings', 'shop'), clean(shared), { merge: true })
  const lastOrder = (local?.orders ?? []).reduce(
    (max, order) => Math.max(max, Number(order.id.replace(/\D/g, '')) || 0),
    1000,
  )
  if (lastOrder > 1000) rest.set(doc(db, 'meta', 'orders'), { last: lastOrder })
  await track(rest.commit())
}

// Adds the demo pieces (ten per section, with photos) that aren't in the
// shop yet. Returns how many were added.
export async function addDemoProducts(): Promise<number> {
  const have = new Set(state.products.map((product) => product.id))
  const missing = seedCopy().filter((product) => !have.has(product.id))
  if (missing.length === 0) return 0
  const now = Date.now()
  const stamped = missing.map((product, index) => ({
    ...product,
    createdAt: product.createdAt ?? new Date(now - index * 1000).toISOString(),
  }))
  if (firebaseEnabled && db) {
    for (let start = 0; start < stamped.length; start += 20) {
      const batch = writeBatch(db)
      for (const product of stamped.slice(start, start + 20)) {
        batch.set(doc(db, 'products', product.id), clean(product))
      }
      await track(batch.commit())
    }
  } else {
    commitLocal({ products: [...state.products, ...stamped] })
  }
  return stamped.length
}

/* ---------- Photos ---------- */

// In Firebase mode photos are saved inside the product's database record,
// which can hold at most 1 MB. All of a product's photos together must stay
// under PHOTO_BUDGET, so each one gets an equal share.
export const MAX_PHOTOS = 6
export const PHOTO_BUDGET = 900_000
const MAX_PHOTO_CHARS = Math.floor(PHOTO_BUDGET / MAX_PHOTOS)

// A product's photos, cover first.
export const productPhotos = (product: Pick<Product, 'image' | 'images'>) =>
  product.images?.length ? product.images : product.image ? [product.image] : []

// Shrinks an uploaded photo to at most 1000px on its longest side and saves it
// as a JPEG (usually 100–250 KB), lowering quality further if still too big.
export function readPhoto(file: File, maxChars = MAX_PHOTO_CHARS): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG or WebP).'))
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      let longest = 1000
      let quality = 0.8
      for (let attempt = 0; attempt < 10; attempt++) {
        const scale = Math.min(1, longest / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(image.width * scale)
        canvas.height = Math.round(image.height * scale)
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('This browser could not read the photo.'))
          return
        }
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        const result = canvas.toDataURL('image/jpeg', quality)
        if (result.length <= maxChars) {
          resolve(result)
          return
        }
        quality = Math.max(0.55, quality - 0.06)
        longest = Math.round(longest * 0.9)
      }
      reject(new Error('This photo is too detailed to save. Try a smaller or simpler photo.'))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('This photo could not be opened. Try another file.'))
    }
    image.src = url
  })
}

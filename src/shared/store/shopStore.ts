import { useSyncExternalStore } from 'react'
import { seedProducts } from '../data/products'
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

// Demo storage: everything lives in this browser's localStorage, so the admin
// and the shop share data only on the same computer and browser. To go live,
// swap the load/save functions below for calls to a real database.

const STORAGE_KEY = 'mono.shop.v1'

export type ShopState = {
  products: Product[]
  orders: Order[]
  cart: CartLine[]
  sales: Sale[]
  settings: ShopSettings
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

const freshState = (): ShopState => ({
  products: seedProducts.map((product) => ({ ...product })),
  orders: [],
  cart: [],
  sales: [],
  settings: { ...defaultSettings },
})

const load = (): ShopState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return freshState()
    const parsed = JSON.parse(saved) as Partial<ShopState>
    return {
      products: parsed.products ?? freshState().products,
      orders: parsed.orders ?? [],
      cart: parsed.cart ?? [],
      sales: parsed.sales ?? [],
      settings: { ...defaultSettings, ...parsed.settings },
    }
  } catch {
    return freshState()
  }
}

let state: ShopState = load()
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((listener) => listener())

export class StorageFullError extends Error {
  constructor() {
    super(
      'The browser storage is full. Use smaller photos or delete some products, then try again.',
    )
  }
}

// Replace the whole state, save it, and tell every screen to redraw.
// If the browser refuses to save (storage full), nothing changes.
const commit = (next: ShopState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    throw new StorageFullError()
  }
  state = next
  emit()
}

// Another tab (for example the admin) changed the data: pick it up here too.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) {
    state = load()
    emit()
  }
})

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useShop(): ShopState {
  return useSyncExternalStore(subscribe, () => state)
}

// Sales start and end on their own. Every 20 seconds, check whether any sale
// has crossed its start or end time, and if so redraw so prices update.
const saleSignature = () =>
  state.sales.map((sale) => `${sale.id}:${saleStatus(sale)}`).join('|')
let lastSignature = saleSignature()
window.setInterval(() => {
  const signature = saleSignature()
  if (signature !== lastSignature) {
    lastSignature = signature
    state = { ...state }
    emit()
  }
}, 20_000)

/* ---------- Prices ---------- */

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
  commit({
    ...state,
    products: [{ ...product, id: newId('p') }, ...state.products],
  })
}

export function updateProduct(id: string, patch: Partial<Product>) {
  commit({
    ...state,
    products: state.products.map((product) =>
      product.id === id ? { ...product, ...patch } : product,
    ),
  })
}

export function deleteProduct(id: string) {
  commit({
    ...state,
    products: state.products.filter((product) => product.id !== id),
    cart: state.cart.filter((line) => line.productId !== id),
  })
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
  commit({
    ...state,
    cart:
      capped === 0
        ? others
        : exists
          ? state.cart.map((line) =>
              line.productId === productId ? { ...line, quantity: capped } : line,
            )
          : [...state.cart, { productId, quantity: capped }],
  })
}

/* ---------- Orders ---------- */

export function placeOrder(
  customer: Customer,
  paymentMethod: PaymentMethod,
  paymentReference: string,
): Order {
  const items = state.cart.flatMap((line) => {
    const product = state.products.find((item) => item.id === line.productId)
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
  if (items.length === 0) {
    throw new Error('Your bag is empty or the pieces just sold out.')
  }

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  )
  const shipping = shippingFor(subtotal, state.settings)
  const lastNumber = state.orders.reduce(
    (max, order) => Math.max(max, Number(order.id.replace(/\D/g, '')) || 0),
    1000,
  )

  const order: Order = {
    id: `MONO-${lastNumber + 1}`,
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

  commit({
    ...state,
    orders: [order, ...state.orders],
    cart: [],
    // Take the sold pieces out of stock.
    products: state.products.map((product) => {
      const sold = items.find((item) => item.productId === product.id)
      return sold
        ? { ...product, stock: Math.max(0, product.stock - sold.quantity) }
        : product
    }),
  })
  return order
}

export function setOrderStatus(id: string, status: OrderStatus) {
  const order = state.orders.find((item) => item.id === id)
  // A cancelled order has already given its stock back, so it stays cancelled.
  if (!order || order.status === 'Cancelled' || order.status === status) return

  const restock = status === 'Cancelled'
  commit({
    ...state,
    orders: state.orders.map((item) =>
      item.id === id ? { ...item, status } : item,
    ),
    products: restock
      ? state.products.map((product) => {
          const returned = order.items.find(
            (item) => item.productId === product.id,
          )
          return returned
            ? { ...product, stock: product.stock + returned.quantity }
            : product
        })
      : state.products,
  })
}

export function setPaymentStatus(id: string, paymentStatus: PaymentStatus) {
  commit({
    ...state,
    orders: state.orders.map((order) =>
      order.id === id ? { ...order, paymentStatus } : order,
    ),
  })
}

/* ---------- Sale campaigns ---------- */

export function createSale(sale: Omit<Sale, 'id' | 'createdAt'>) {
  commit({
    ...state,
    sales: [
      { ...sale, id: newId('s'), createdAt: new Date().toISOString() },
      ...state.sales,
    ],
  })
}

// Change a sale (discount, products or dates) without ending it.
export function updateSale(id: string, patch: Partial<Omit<Sale, 'id' | 'createdAt'>>) {
  commit({
    ...state,
    sales: state.sales.map((sale) => (sale.id === id ? { ...sale, ...patch } : sale)),
  })
}

// Ends a running sale now (or cancels a scheduled one), keeping it in history.
export function endSale(id: string) {
  const now = new Date().toISOString()
  commit({
    ...state,
    sales: state.sales.map((sale) =>
      sale.id !== id
        ? sale
        : saleStatus(sale) === 'Scheduled'
          ? { ...sale, startsAt: now, endsAt: now }
          : { ...sale, endsAt: now },
    ),
  })
}

export function deleteSale(id: string) {
  commit({ ...state, sales: state.sales.filter((sale) => sale.id !== id) })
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
  commit({ ...state, settings: { ...state.settings, ...patch } })
}

// Wipes products, orders, bag and settings back to the starting demo data.
export function resetShop() {
  commit(freshState())
}

/* ---------- Photos ---------- */

// Shrinks an uploaded photo to at most 1000px on its longest side and saves it
// as a JPEG, so each one takes roughly 100–250 KB of the ~5 MB browser storage.
export function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG or WebP).'))
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(url)
        reject(new Error('This browser could not read the photo.'))
        return
      }
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('This photo could not be opened. Try another file.'))
    }
    image.src = url
  })
}

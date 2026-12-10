export type Category =
  | 'Unstitched'
  | 'Stitched'
  | 'Jewellery'
  | 'Home accessories'

export type CollectionFilter = Category | 'All pieces'

export type Product = {
  id: string
  name: string
  category: Category
  // Regular price in PKR.
  price: number
  // Sale price in PKR, or null when the product is not on sale.
  salePrice: number | null
  // How many pieces are left to buy. 0 shows the product as sold out.
  stock: number
  // A web address, or an uploaded photo stored as a data: URL.
  image: string
  note: string
  // Hidden products stay in the admin but are not shown in the shop.
  visible: boolean
  // Every photo, cover first (image is always the cover). Older products
  // only have image.
  images?: string[]
  // When it was added (used to list newest first). Missing on older products.
  createdAt?: string
}

export type CartLine = {
  productId: string
  quantity: number
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'

export type PaymentMethod =
  | 'Cash on delivery'
  | 'Bank transfer'
  | 'JazzCash'
  | 'Easypaisa'

export type PaymentStatus = 'Unpaid' | 'Paid'

export type OrderItem = {
  productId: string
  name: string
  image: string
  unitPrice: number
  quantity: number
}

export type Customer = {
  name: string
  phone: string
  email: string
  city: string
  address: string
  notes: string
}

export type Order = {
  id: string
  createdAt: string
  customer: Customer
  items: OrderItem[]
  subtotal: number
  shipping: number
  total: number
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  // Transaction ID the customer typed for a transfer, if any.
  paymentReference: string
  status: OrderStatus
}

export type ShopSettings = {
  shippingFee: number
  freeShippingOver: number
  bankName: string
  accountTitle: string
  accountNumber: string
  jazzcashNumber: string
  easypaisaNumber: string
  adminPasscode: string
}

// A sale campaign: a % off for a set of products, either for set dates or
// "full time" (no end date) until the admin ends it.
export type SaleScope =
  | { kind: 'all' }
  | { kind: 'category'; category: Category }
  | { kind: 'products'; productIds: string[] }

export type Sale = {
  id: string
  name: string
  percent: number
  scope: SaleScope
  startsAt: string
  // null means full time: runs until ended by hand.
  endsAt: string | null
  createdAt: string
}

export type SaleStatus = 'Scheduled' | 'Active' | 'Ended'

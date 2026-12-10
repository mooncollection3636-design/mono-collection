import { useState } from 'react'
import {
  ArrowDownAZ,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Banknote,
  Clock,
  Gem,
  Lamp,
  LayoutGrid,
  Scissors,
  Shirt,
  Boxes,
  Eye,
  EyeOff,
  PackageX,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  TriangleAlert,
  Wallet,
} from 'lucide-react'
import {
  currentPrice,
  deleteProduct,
  discountPercent,
  formatPKR,
  isOnSale,
  updateProduct,
  useShop,
} from '../shared/store/shopStore'
import type { Category, Product } from '../shared/types/product'
import { allCategories, safely } from './adminShared'
import { Dropdown } from './Dropdown'

const LOW_STOCK = 3

const categoryIcon = (category: Category) => {
  const Icon = { Unstitched: Scissors, Stitched: Shirt, Jewellery: Gem, 'Home accessories': Lamp }[category]
  return <Icon size={17} />
}
// The stock bar is drawn against this many pieces; 10 or more shows full.
const FULL_STOCK = 10

type StockFilter = 'all' | 'in' | 'low' | 'out'
type SortKey = 'newest' | 'stock-low' | 'stock-high' | 'name' | 'price'

const stockLevel = (stock: number): Exclude<StockFilter, 'all'> =>
  stock <= 0 ? 'out' : stock <= LOW_STOCK ? 'low' : 'in'

export function ProductsAdmin() {
  const { products } = useShop()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')
  const [sort, setSort] = useState<SortKey>('newest')

  const totalUnits = products.reduce((sum, product) => sum + product.stock, 0)
  const stockValue = products.reduce(
    (sum, product) => sum + product.stock * currentPrice(product),
    0,
  )
  const lowCount = products.filter((product) => stockLevel(product.stock) === 'low').length
  const outCount = products.filter((product) => stockLevel(product.stock) === 'out').length
  const inCount = products.length - lowCount - outCount

  const q = query.trim().toLowerCase()
  const shown = products
    .filter(
      (product) =>
        (category === 'All' || product.category === category) &&
        (stockFilter === 'all' || stockLevel(product.stock) === stockFilter) &&
        (!q || product.name.toLowerCase().includes(q)),
    )
    .sort((a, b) => {
      if (sort === 'stock-low') return a.stock - b.stock
      if (sort === 'stock-high') return b.stock - a.stock
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'price') return currentPrice(b) - currentPrice(a)
      return 0 // newest: products are stored newest first
    })

  const stockTabs: { key: StockFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: products.length },
    { key: 'in', label: 'In stock', count: inCount },
    { key: 'low', label: 'Low stock', count: lowCount },
    { key: 'out', label: 'Sold out', count: outCount },
  ]

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <p className="admin-eyebrow">CATALOGUE</p>
          <h1>Products</h1>
          <p className="admin-page-sub">
            Every product and how many you have left. Click a number to change it.
          </p>
        </div>
        <a className="admin-button primary" href="#/admin/products/new">
          <Plus size={18} /> Add product
        </a>
      </header>

      <div className="stat-grid">
        <div className="stat-tile with-icon">
          <span className="stat-icon"><Boxes size={20} /></span>
          <span className="stat-label">Pieces in stock</span>
          <strong className="stat-value">{totalUnits.toLocaleString('en-PK')}</strong>
          <span className="stat-foot">Across {products.length} products</span>
        </div>
        <div className="stat-tile with-icon">
          <span className="stat-icon"><Wallet size={20} /></span>
          <span className="stat-label">Stock value</span>
          <strong className="stat-value">{formatPKR(stockValue)}</strong>
          <span className="stat-foot">At today's selling prices</span>
        </div>
        <button
          className={stockFilter === 'low' ? 'stat-tile with-icon as-button active' : 'stat-tile with-icon as-button'}
          onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
          type="button"
        >
          <span className="stat-icon warn"><TriangleAlert size={20} /></span>
          <span className="stat-label">Low stock</span>
          <strong className="stat-value">{lowCount}</strong>
          <span className="stat-foot">{LOW_STOCK} or fewer left · click to see</span>
        </button>
        <button
          className={stockFilter === 'out' ? 'stat-tile with-icon as-button active' : 'stat-tile with-icon as-button'}
          onClick={() => setStockFilter(stockFilter === 'out' ? 'all' : 'out')}
          type="button"
        >
          <span className="stat-icon danger"><PackageX size={20} /></span>
          <span className="stat-label">Sold out</span>
          <strong className="stat-value">{outCount}</strong>
          <span className="stat-foot">Restock to sell again · click to see</span>
        </button>
      </div>

      <section className="admin-card">
        <div className="admin-toolbar">
          <label className="admin-search">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Search products"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name"
              value={query}
            />
          </label>
          <div className="toolbar-selects">
            <Dropdown
              heading="Category"
              label="Category"
              onChange={setCategory}
              options={[
                {
                  value: 'All',
                  label: 'All categories',
                  icon: <LayoutGrid size={17} />,
                  meta: String(products.length),
                },
                ...allCategories.map((item) => ({
                  value: item,
                  label: item,
                  icon: categoryIcon(item),
                  meta: String(products.filter((product) => product.category === item).length),
                })),
              ]}
              value={category}
            />
            <Dropdown
              heading="Sort by"
              label="Sort"
              onChange={setSort}
              options={[
                { value: 'newest', label: 'Newest first', icon: <Clock size={17} /> },
                { value: 'stock-low', label: 'Quantity: low to high', icon: <ArrowUpNarrowWide size={17} /> },
                { value: 'stock-high', label: 'Quantity: high to low', icon: <ArrowDownWideNarrow size={17} /> },
                { value: 'price', label: 'Price: high to low', icon: <Banknote size={17} /> },
                { value: 'name', label: 'Name A–Z', icon: <ArrowDownAZ size={17} /> },
              ]}
              value={sort}
            />
          </div>
        </div>

        <div className="admin-tabs stock-tabs" role="group" aria-label="Filter by stock">
          {stockTabs.map((tab) => (
            <button
              aria-pressed={stockFilter === tab.key}
              className={stockFilter === tab.key ? 'admin-tab active' : 'admin-tab'}
              key={tab.key}
              onClick={() => setStockFilter(tab.key)}
              type="button"
            >
              {tab.label} <span>{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th className="num">Price (PKR)</th>
                <th>Selling at</th>
                <th>In shop</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="admin-empty-note">No products match.</p>}
        </div>
      </section>
    </div>
  )
}

function ProductRow({ product }: { product: Product }) {
  const level = stockLevel(product.stock)
  const onSale = isOnSale(product)

  const remove = () => {
    if (window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      safely(() => deleteProduct(product.id))
    }
  }

  return (
    <tr className={product.visible ? undefined : 'muted-row'}>
      <td>
        <div className="admin-product-cell">
          <img alt="" src={product.image} />
          <span>
            <a href={`#/admin/products/${product.id}`}>
              <strong>{product.name}</strong>
            </a>
            <small>{product.category}</small>
          </span>
        </div>
      </td>
      <td>
        <div className="qty-cell">
          <NumberCell
            label={`Quantity of ${product.name}`}
            onSave={(value) => value !== null && updateProduct(product.id, { stock: value })}
            tone={level === 'out' ? 'out' : level === 'low' ? 'low' : undefined}
            value={product.stock}
          />
          <span className="qty-meta">
            <span aria-hidden="true" className={`qty-bar ${level}`}>
              <span style={{ width: `${Math.min(product.stock / FULL_STOCK, 1) * 100}%` }} />
            </span>
            <span className={`qty-label ${level}`}>
              {level === 'out' ? 'Sold out' : level === 'low' ? 'Low' : 'In stock'}
            </span>
          </span>
        </div>
      </td>
      <td className="num">
        <NumberCell
          label={`Price of ${product.name}`}
          onSave={(value) => value !== null && value > 0 && updateProduct(product.id, { price: value })}
          value={product.price}
        />
      </td>
      <td>
        {onSale ? (
          <span className="selling-at">
            <strong>{formatPKR(currentPrice(product))}</strong>
            <em className="sale-tag">
              <Tag size={11} /> −{discountPercent(product)}%
            </em>
          </span>
        ) : (
          <span className="selling-at plain">Full price</span>
        )}
      </td>
      <td>
        <button
          aria-pressed={product.visible}
          className={product.visible ? 'visibility-toggle on' : 'visibility-toggle'}
          onClick={() => safely(() => updateProduct(product.id, { visible: !product.visible }))}
          type="button"
        >
          {product.visible ? <Eye size={16} /> : <EyeOff size={16} />}
          {product.visible ? 'Showing' : 'Hidden'}
        </button>
      </td>
      <td>
        <div className="row-actions">
          <a
            aria-label={`Edit ${product.name}`}
            className="icon-button"
            href={`#/admin/products/${product.id}`}
          >
            <Pencil size={16} />
          </a>
          <button
            aria-label={`Delete ${product.name}`}
            className="icon-button danger"
            onClick={remove}
            type="button"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}

// A number box that saves on Enter or when it loses focus. Escape undoes.
function NumberCell({
  value,
  onSave,
  label,
  tone,
}: {
  value: number
  onSave: (value: number | null) => unknown
  label: string
  tone?: 'low' | 'out'
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? String(value)

  const commit = () => {
    if (draft === null) return
    const trimmed = draft.replace(/[,\s]/g, '')
    setDraft(null)
    const number = Number(trimmed)
    if (trimmed === '' || !Number.isFinite(number) || number < 0) return
    const rounded = Math.round(number)
    if (rounded !== value) safely(() => onSave(rounded))
  }

  return (
    <input
      aria-label={label}
      className={tone ? `cell-input ${tone}` : 'cell-input'}
      inputMode="numeric"
      onBlur={commit}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          setDraft(null)
          event.currentTarget.blur()
        }
      }}
      value={shown}
    />
  )
}

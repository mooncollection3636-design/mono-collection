import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Gem,
  ImagePlus,
  Lamp,
  Link2,
  Minus,
  Plus,
  RefreshCw,
  Scissors,
  Shirt,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import {
  addProduct,
  deleteProduct,
  formatPKR,
  readPhoto,
  updateProduct,
  useShop,
} from '../shared/store/shopStore'
import type { Category, Product } from '../shared/types/product'
import { allCategories, goAdmin, safely } from './adminShared'

type Draft = {
  name: string
  category: Category
  note: string
  price: string
  salePrice: string
  stock: string
  image: string
  visible: boolean
}

const categoryIcons: Record<Category, typeof Gem> = {
  Unstitched: Scissors,
  Stitched: Shirt,
  Jewellery: Gem,
  'Home accessories': Lamp,
}

const toDraft = (product?: Product): Draft => ({
  name: product?.name ?? '',
  category: product?.category ?? 'Unstitched',
  note: product?.note ?? '',
  price: product ? String(product.price) : '',
  salePrice: product?.salePrice != null ? String(product.salePrice) : '',
  stock: product ? String(product.stock) : '1',
  image: product?.image ?? '',
  visible: product?.visible ?? true,
})

const toNumber = (value: string) => Number(value.replace(/[,\s]/g, ''))

export function ProductForm({ productId }: { productId: string | null }) {
  const { products } = useShop()
  const existing = productId ? products.find((item) => item.id === productId) : undefined
  const [draft, setDraft] = useState<Draft>(() => toDraft(existing))
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [photoError, setPhotoError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [showLink, setShowLink] = useState(
    () => Boolean(existing?.image && !existing.image.startsWith('data:')),
  )
  const fileInput = useRef<HTMLInputElement>(null)

  if (productId && !existing) {
    return (
      <div className="admin-page">
        <a className="admin-back" href="#/admin/products">
          <ArrowLeft size={17} /> Products
        </a>
        <p className="admin-empty-note">This product no longer exists.</p>
      </div>
    )
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const takePhoto = async (file: File | undefined) => {
    if (!file) return
    setPhotoError('')
    setBusy(true)
    try {
      set('image', await readPhoto(file))
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'That photo could not be used.')
    } finally {
      setBusy(false)
    }
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    void takePhoto(event.dataTransfer.files[0])
  }

  const price = toNumber(draft.price)
  const sale = draft.salePrice.trim() ? toNumber(draft.salePrice) : null
  const stock = toNumber(draft.stock)
  const validSale = sale !== null && price > 0 && sale > 0 && sale < price
  const discount = validSale ? Math.round((1 - (sale as number) / price) * 100) : 0

  const changeStock = (by: number) =>
    set('stock', String(Math.max(0, (Number.isFinite(stock) ? stock : 0) + by)))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (!draft.name.trim()) next.name = 'Give the product a name.'
    if (!Number.isFinite(price) || price <= 0) next.price = 'Enter a price above 0.'
    if (sale !== null && !validSale) {
      next.salePrice = 'Must be above 0 and lower than the price.'
    }
    if (!Number.isInteger(stock) || stock < 0) next.stock = 'Enter a whole number, 0 or more.'
    if (!draft.image) next.image = 'Add a photo so customers can see it.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const product = {
      name: draft.name.trim(),
      category: draft.category,
      note: draft.note.trim(),
      price: Math.round(price),
      salePrice: sale === null ? null : Math.round(sale),
      stock,
      image: draft.image,
      visible: draft.visible,
    }
    const saved = safely(() =>
      existing ? updateProduct(existing.id, product) : addProduct(product),
    )
    if (saved) goAdmin('/products')
  }

  const remove = () => {
    if (!existing) return
    if (window.confirm(`Delete "${existing.name}"? This cannot be undone.`)) {
      if (safely(() => deleteProduct(existing.id))) goAdmin('/products')
    }
  }

  const soldOut = !Number.isFinite(stock) || stock <= 0
  const stockLabel = soldOut
    ? 'Sold out'
    : stock <= 3
      ? `Only ${stock} left`
      : `${stock} in stock`

  return (
    <div className="admin-page">
      <a className="admin-back" href="#/admin/products">
        <ArrowLeft size={17} /> Products
      </a>
      <header className="admin-page-head">
        <div>
          <p className="admin-eyebrow">{existing ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</p>
          <h1>{existing ? existing.name : 'Add a product'}</h1>
          <p className="admin-page-sub">
            Fill in the details. The preview shows how it will look in your shop.
          </p>
        </div>
      </header>

      <form className="product-form" noValidate onSubmit={submit}>
        {/* ---------- Left: photo + live shop preview ---------- */}
        <section className="admin-card preview-card">
          <div
            className={[
              'photo-drop',
              dragging && 'dragging',
              draft.image && 'has-photo',
              errors.image && 'invalid',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => !draft.image && fileInput.current?.click()}
            onDragLeave={() => setDragging(false)}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDrop={onDrop}
          >
            {draft.image ? (
              <>
                <img alt="Product preview" src={draft.image} />
                {validSale && <span className="preview-sale">SALE −{discount}%</span>}
                <div className="photo-overlay">
                  <button
                    className="photo-chip"
                    onClick={() => fileInput.current?.click()}
                    type="button"
                  >
                    <RefreshCw size={15} /> Replace
                  </button>
                  <button
                    aria-label="Remove photo"
                    className="photo-chip icon"
                    onClick={() => set('image', '')}
                    type="button"
                  >
                    <X size={15} />
                  </button>
                </div>
              </>
            ) : (
              <button className="photo-drop-empty" type="button">
                <span className="photo-drop-icon">
                  {busy ? <RefreshCw className="spin" size={26} /> : <UploadCloud size={28} />}
                </span>
                <strong>{busy ? 'Preparing photo…' : 'Drop your photo here'}</strong>
                <span>JPG, PNG or WebP · portrait looks best</span>
                <span className="photo-drop-button">
                  <ImagePlus size={16} /> Browse files
                </span>
              </button>
            )}
          </div>
          <input
            accept="image/*"
            hidden
            onChange={(event) => {
              void takePhoto(event.target.files?.[0])
              event.target.value = ''
            }}
            ref={fileInput}
            type="file"
          />
          {(photoError || errors.image) && (
            <p className="admin-error">{photoError || errors.image}</p>
          )}

          {showLink ? (
            <label className="admin-field link-field">
              Photo link
              <span className="input-with-icon">
                <Link2 size={16} />
                <input
                  onChange={(event) => set('image', event.target.value.trim())}
                  placeholder="https://…"
                  value={draft.image.startsWith('data:') ? '' : draft.image}
                />
              </span>
            </label>
          ) : (
            <button className="link-toggle" onClick={() => setShowLink(true)} type="button">
              <Link2 size={15} /> Use a photo link instead
            </button>
          )}

          <div className="preview-info">
            <span className="preview-label">Shop preview</span>
            <span className="preview-category">{draft.category}</span>
            <strong className="preview-name">{draft.name.trim() || 'Product name'}</strong>
            <span className="preview-note">{draft.note.trim() || 'Short description'}</span>
            <div className="preview-bottom">
              <span className="preview-price">
                {price > 0 ? formatPKR(validSale ? (sale as number) : price) : 'PKR —'}
                {validSale && <s>{formatPKR(price)}</s>}
              </span>
              <span
                className={
                  soldOut ? 'preview-stock out' : stock <= 3 ? 'preview-stock low' : 'preview-stock'
                }
              >
                {stockLabel}
              </span>
            </div>
            {!draft.visible && (
              <span className="preview-hidden">
                <EyeOff size={14} /> Hidden from the shop
              </span>
            )}
          </div>
        </section>

        {/* ---------- Right: the details, in three steps ---------- */}
        <div className="form-sections">
          <section className="admin-card">
            <div className="form-section-head">
              <span className="form-step">1</span>
              <div>
                <h2>About the product</h2>
                <p>What it's called and where it sits in the shop.</p>
              </div>
            </div>

            <label className="admin-field">
              Name
              <input
                aria-invalid={errors.name ? true : undefined}
                onChange={(event) => set('name', event.target.value)}
                placeholder="e.g. Saffron Garden — 3pc"
                value={draft.name}
              />
              {errors.name && <span className="admin-error">{errors.name}</span>}
            </label>

            <div className="admin-field">
              Category
              <div aria-label="Category" className="category-picker" role="radiogroup">
                {allCategories.map((item) => {
                  const Icon = categoryIcons[item]
                  const selected = draft.category === item
                  return (
                    <label
                      className={selected ? 'category-option selected' : 'category-option'}
                      key={item}
                    >
                      <input
                        checked={selected}
                        name="category"
                        onChange={() => set('category', item)}
                        type="radio"
                      />
                      <Icon size={22} strokeWidth={1.6} />
                      {item}
                    </label>
                  )
                })}
              </div>
            </div>

            <label className="admin-field">
              <span className="label-row">
                Short description <small>Optional</small>
              </span>
              <input
                maxLength={60}
                onChange={(event) => set('note', event.target.value)}
                placeholder="e.g. Hand-printed cotton"
                value={draft.note}
              />
              <span className="char-count">{draft.note.length}/60</span>
            </label>
          </section>

          <section className="admin-card">
            <div className="form-section-head">
              <span className="form-step">2</span>
              <div>
                <h2>Price &amp; sale</h2>
                <p>Add a sale price to show a sale tag in the shop.</p>
              </div>
            </div>

            <div className="admin-field-row two">
              <label className="admin-field">
                <span className="label-row">Price</span>
                <span className="money-input">
                  <span>PKR</span>
                  <input
                    aria-invalid={errors.price ? true : undefined}
                    inputMode="numeric"
                    onChange={(event) => set('price', event.target.value)}
                    placeholder="0"
                    value={draft.price}
                  />
                </span>
                {errors.price && <span className="admin-error">{errors.price}</span>}
              </label>
              <label className="admin-field">
                <span className="label-row">
                  Sale price <small>Optional</small>
                </span>
                <span className="money-input">
                  <span>PKR</span>
                  <input
                    aria-invalid={errors.salePrice ? true : undefined}
                    inputMode="numeric"
                    onChange={(event) => set('salePrice', event.target.value)}
                    placeholder="No sale"
                    value={draft.salePrice}
                  />
                  {validSale && <em className="discount-chip">−{discount}%</em>}
                </span>
                {errors.salePrice && <span className="admin-error">{errors.salePrice}</span>}
              </label>
            </div>
            {validSale && (
              <p className="sale-note">
                Customers pay <strong>{formatPKR(sale as number)}</strong> instead of{' '}
                {formatPKR(price)}, saving {formatPKR(price - (sale as number))}.
              </p>
            )}
          </section>

          <section className="admin-card">
            <div className="form-section-head">
              <span className="form-step">3</span>
              <div>
                <h2>Stock &amp; visibility</h2>
                <p>How many you have, and whether customers can see it.</p>
              </div>
            </div>

            <div className="stock-visibility">
              <div className="admin-field">
                Quantity in stock
                <div className="stock-stepper">
                  <button
                    aria-label="One less"
                    disabled={soldOut}
                    onClick={() => changeStock(-1)}
                    type="button"
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    aria-invalid={errors.stock ? true : undefined}
                    aria-label="Quantity in stock"
                    inputMode="numeric"
                    onChange={(event) => set('stock', event.target.value)}
                    value={draft.stock}
                  />
                  <button aria-label="One more" onClick={() => changeStock(1)} type="button">
                    <Plus size={16} />
                  </button>
                </div>
                {errors.stock && <span className="admin-error">{errors.stock}</span>}
              </div>

              <label className={draft.visible ? 'visibility-switch on' : 'visibility-switch'}>
                <input
                  checked={draft.visible}
                  onChange={(event) => set('visible', event.target.checked)}
                  role="switch"
                  type="checkbox"
                />
                <span aria-hidden="true" className="switch-track">
                  <span className="switch-thumb" />
                </span>
                <span className="switch-text">
                  <strong>
                    {draft.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                    {draft.visible ? 'Showing in shop' : 'Hidden from shop'}
                  </strong>
                  <small>
                    {draft.visible ? 'Customers can see and buy it.' : 'Only you can see it here.'}
                  </small>
                </span>
              </label>
            </div>
          </section>
        </div>

        {/* ---------- Action bar, pinned to the bottom of the screen ---------- */}
        <div className="form-action-bar">
          {existing && (
            <button className="admin-button danger" onClick={remove} type="button">
              <Trash2 size={16} /> Delete
            </button>
          )}
          <span className="action-bar-note">
            {Object.values(errors).some(Boolean)
              ? 'Please fix the highlighted fields.'
              : existing
                ? 'Changes go live in the shop as soon as you save.'
                : 'It appears in the shop as soon as you add it.'}
          </span>
          <a className="admin-button" href="#/admin/products">Cancel</a>
          <button className="admin-button primary large" disabled={busy} type="submit">
            {existing ? 'Save changes' : 'Add product'}
          </button>
        </div>
      </form>
    </div>
  )
}

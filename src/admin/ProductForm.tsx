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
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import {
  addProduct,
  deleteProduct,
  firebaseEnabled,
  formatPKR,
  MAX_PHOTOS,
  PHOTO_BUDGET,
  productPhotos,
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
  // Cover first.
  photos: string[]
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
  photos: product ? productPhotos(product) : [],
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
  const [showLink, setShowLink] = useState(false)
  const [link, setLink] = useState('')
  // Which photo is shown large.
  const [active, setActive] = useState(0)
  const addInput = useRef<HTMLInputElement>(null)
  const replaceInput = useRef<HTMLInputElement>(null)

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

  const photos = draft.photos
  const shown = Math.min(active, Math.max(photos.length - 1, 0))
  const setPhotos = (change: (current: string[]) => string[]) => {
    setDraft((current) => ({ ...current, photos: change(current.photos) }))
    setErrors((current) => ({ ...current, photos: undefined }))
  }

  // Adds new photos after the ones already there (up to MAX_PHOTOS).
  const addPhotos = async (files: FileList | File[] | null | undefined) => {
    const list = Array.from(files ?? []).filter((file) => file.type.startsWith('image/'))
    if (list.length === 0) return
    const room = MAX_PHOTOS - photos.length
    setPhotoError(
      room <= 0
        ? `A product can have up to ${MAX_PHOTOS} photos. Remove one to add another.`
        : list.length > room
          ? `Only ${room} more fit (up to ${MAX_PHOTOS} photos), so the first ${room} were added.`
          : '',
    )
    if (room <= 0) return
    setBusy(true)
    const firstNew = photos.length
    for (const file of list.slice(0, room)) {
      try {
        const photo = await readPhoto(file)
        setPhotos((current) => [...current, photo].slice(0, MAX_PHOTOS))
      } catch (error) {
        setPhotoError(error instanceof Error ? error.message : 'That photo could not be used.')
      }
    }
    setActive(firstNew)
    setBusy(false)
  }

  const replacePhoto = async (file: File | undefined) => {
    if (!file) return
    setPhotoError('')
    setBusy(true)
    try {
      const photo = await readPhoto(file)
      setPhotos((current) => current.map((item, index) => (index === shown ? photo : item)))
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'That photo could not be used.')
    } finally {
      setBusy(false)
    }
  }

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_, i) => i !== index))
    setActive((current) => (current >= index ? Math.max(0, current - 1) : current))
    setPhotoError('')
  }

  const makeCover = (index: number) => {
    setPhotos((current) => [current[index], ...current.filter((_, i) => i !== index)])
    setActive(0)
  }

  const addLink = () => {
    const url = link.trim()
    if (!/^https?:\/\/\S+$/.test(url)) {
      setPhotoError('Paste a full link starting with https://')
      return
    }
    if (photos.length >= MAX_PHOTOS) {
      setPhotoError(`A product can have up to ${MAX_PHOTOS} photos. Remove one to add another.`)
      return
    }
    setPhotos((current) => [...current, url])
    setActive(photos.length)
    setLink('')
    setPhotoError('')
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    void addPhotos(event.dataTransfer.files)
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
    if (photos.length === 0) next.photos = 'Add a photo so customers can see it.'
    const photoSize = photos.reduce((sum, photo) => sum + photo.length, 0)
    if (firebaseEnabled && photoSize > PHOTO_BUDGET) {
      next.photos = 'These photos are too large together. Remove one, or remove and re-add the older ones so they get resized.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const product = {
      name: draft.name.trim(),
      category: draft.category,
      note: draft.note.trim(),
      price: Math.round(price),
      salePrice: sale === null ? null : Math.round(sale),
      stock,
      image: photos[0],
      images: photos,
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
              photos.length > 0 && 'has-photo',
              errors.photos && 'invalid',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => photos.length === 0 && addInput.current?.click()}
            onDragLeave={() => setDragging(false)}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDrop={onDrop}
          >
            {photos.length > 0 ? (
              <>
                <img alt={`Photo ${shown + 1} of ${photos.length}`} src={photos[shown]} />
                {validSale && <span className="preview-sale">SALE −{discount}%</span>}
                {shown === 0 && photos.length > 1 && (
                  <span className="cover-tag">
                    <Star size={13} fill="currentColor" /> Cover
                  </span>
                )}
                {busy && (
                  <span className="photo-busy">
                    <RefreshCw className="spin" size={15} /> Preparing photos…
                  </span>
                )}
                <div className="photo-overlay">
                  {shown > 0 && (
                    <button className="photo-chip" onClick={() => makeCover(shown)} type="button">
                      <Star size={15} /> Make cover
                    </button>
                  )}
                  <button
                    className="photo-chip"
                    onClick={() => replaceInput.current?.click()}
                    type="button"
                  >
                    <RefreshCw size={15} /> Replace
                  </button>
                  <button
                    aria-label="Remove this photo"
                    className="photo-chip icon"
                    onClick={() => removePhoto(shown)}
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
                <strong>{busy ? 'Preparing photos…' : 'Drop your photos here'}</strong>
                <span>
                  Up to {MAX_PHOTOS} photos · JPG, PNG or WebP · the first one is the cover
                </span>
                <span className="photo-drop-button">
                  <ImagePlus size={16} /> Browse files
                </span>
              </button>
            )}
          </div>

          {photos.length > 0 && (
            <div className="photo-strip">
              {photos.map((photo, index) => (
                <div
                  className={index === shown ? 'photo-thumb active' : 'photo-thumb'}
                  key={`${index}-${photo.slice(-24)}`}
                >
                  <button
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={index === shown}
                    className="photo-thumb-view"
                    onClick={() => setActive(index)}
                    type="button"
                  >
                    <img alt="" src={photo} />
                    {index === 0 && <span className="photo-thumb-cover">Cover</span>}
                  </button>
                  <button
                    aria-label={`Remove photo ${index + 1}`}
                    className="photo-thumb-remove"
                    onClick={() => removePhoto(index)}
                    type="button"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <button
                  className="photo-thumb add"
                  disabled={busy}
                  onClick={() => addInput.current?.click()}
                  type="button"
                >
                  {busy ? <RefreshCw className="spin" size={18} /> : <Plus size={18} />}
                  <span>Add</span>
                </button>
              )}
            </div>
          )}
          {photos.length > 0 && (
            <p className="photo-count">
              {photos.length} of {MAX_PHOTOS} photos · drop more on the photo, or click a
              thumbnail and choose “Make cover”
            </p>
          )}

          <input
            accept="image/*"
            hidden
            multiple
            onChange={(event) => {
              void addPhotos(event.target.files)
              event.target.value = ''
            }}
            ref={addInput}
            type="file"
          />
          <input
            accept="image/*"
            hidden
            onChange={(event) => {
              void replacePhoto(event.target.files?.[0])
              event.target.value = ''
            }}
            ref={replaceInput}
            type="file"
          />
          {(photoError || errors.photos) && (
            <p className="admin-error">{photoError || errors.photos}</p>
          )}

          {showLink ? (
            <div className="admin-field link-field">
              Add a photo link
              <span className="link-add">
                <span className="input-with-icon">
                  <Link2 size={16} />
                  <input
                    onChange={(event) => setLink(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addLink()
                      }
                    }}
                    placeholder="https://…"
                    value={link}
                  />
                </span>
                <button className="admin-button" onClick={addLink} type="button">
                  Add
                </button>
              </span>
            </div>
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

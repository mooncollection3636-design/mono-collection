import { useState } from 'react'
import { ChevronLeft, ChevronRight, Heart, ShoppingBag } from 'lucide-react'
import type { Product } from '../../../shared/types/product'
import {
  currentPrice,
  discountPercent,
  formatPKR,
  isOnSale,
  productPhotos,
  saleEndsAt,
} from '../../../shared/store/shopStore'

type ProductCardProps = {
  index: number
  isWishlisted: boolean
  onAddToCart: () => void
  onToggleWishlist: () => void
  product: Product
}

// At or below this many pieces, the stock note turns rust to nudge shoppers.
const LOW_STOCK = 3
// The bar is drawn against this many pieces, so 10+ in stock shows full.
const FULL_STOCK = 10

const stockLabel = (stock: number) => {
  if (stock <= 0) return 'Sold out'
  if (stock === 1) return 'Last piece!'
  if (stock <= LOW_STOCK) return `Only ${stock} left`
  return `${stock} in stock`
}

export function ProductCard({
  index,
  isWishlisted,
  onAddToCart,
  onToggleWishlist,
  product,
}: ProductCardProps) {
  const onSale = isOnSale(product)
  const endsAt = onSale ? saleEndsAt(product) : null
  const soldOut = product.stock <= 0
  const lowStock = !soldOut && product.stock <= LOW_STOCK
  const stockState = soldOut ? 'sold-out' : lowStock ? 'low' : 'ok'
  const stockFill = Math.min(product.stock / FULL_STOCK, 1) * 100
  const photos = productPhotos(product)
  const [shown, setShown] = useState(0)
  const current = Math.min(shown, photos.length - 1)
  const step = (by: number) => setShown((current + by + photos.length) % photos.length)

  return (
    <article className={soldOut ? 'product-card sold-out' : 'product-card'}>
      <div className="product-image-wrap">
        <img
          alt={photos.length > 1 ? `${product.name}, photo ${current + 1} of ${photos.length}` : product.name}
          className="product-image"
          key={current}
          loading={index > 2 ? 'lazy' : 'eager'}
          src={photos[current]}
        />
        {photos.length > 1 && (
          <>
            <button
              aria-label="Previous photo"
              className="photo-arrow prev"
              onClick={() => step(-1)}
              type="button"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              aria-label="Next photo"
              className="photo-arrow next"
              onClick={() => step(1)}
              type="button"
            >
              <ChevronRight size={18} />
            </button>
            <div className="photo-dots">
              {photos.map((_, dot) => (
                <button
                  aria-label={`Show photo ${dot + 1}`}
                  aria-pressed={dot === current}
                  className={dot === current ? 'active' : undefined}
                  key={dot}
                  onClick={() => setShown(dot)}
                  type="button"
                />
              ))}
            </div>
          </>
        )}
        {onSale ? (
          <span className="product-number sale">
            SALE −{discountPercent(product)}%
          </span>
        ) : (
          <span className="product-number">
            NO. {String(index + 1).padStart(2, '0')}
          </span>
        )}
        {lowStock && <span className="product-badge">Few left</span>}
        {soldOut && <span className="product-badge sold">Sold out</span>}
        <button
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={isWishlisted ? 'wishlist-button selected' : 'wishlist-button'}
          onClick={onToggleWishlist}
          type="button"
        >
          <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <span className="product-category">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="product-note">{product.note}</p>
        {endsAt && (
          <p className="product-sale-ends">
            Sale ends{' '}
            {new Date(endsAt).toLocaleString('en-PK', {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </p>
        )}

        <div className={`product-stock ${stockState}`}>
          <div className="product-stock-row">
            <span className="product-stock-dot" />
            <span>{stockLabel(product.stock)}</span>
          </div>
          <div
            aria-hidden="true"
            className="product-stock-bar"
          >
            <span style={{ width: `${stockFill}%` }} />
          </div>
        </div>

        <div className="product-footer">
          <span className="product-price">
            {formatPKR(currentPrice(product))}
            {onSale && <s>{formatPKR(product.price)}</s>}
          </span>
          <button
            className="add-to-bag"
            disabled={soldOut}
            onClick={onAddToCart}
            type="button"
          >
            <ShoppingBag size={16} strokeWidth={1.8} />
            {soldOut ? 'Sold out' : 'Add to bag'}
          </button>
        </div>
      </div>
    </article>
  )
}

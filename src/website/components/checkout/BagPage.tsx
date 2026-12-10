import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import {
  currentPrice,
  formatPKR,
  setCartQuantity,
  shippingFor,
  useShop,
} from '../../../shared/store/shopStore'
import { CheckoutSteps } from './CheckoutPage'

type BagPageProps = {
  onCheckout: () => void
  onContinue: () => void
}

export function BagPage({ onCheckout, onContinue }: BagPageProps) {
  const { cart, products, settings } = useShop()

  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId)
    return product ? [{ product, quantity: line.quantity }] : []
  })
  const subtotal = lines.reduce(
    (sum, line) => sum + currentPrice(line.product) * line.quantity,
    0,
  )
  const shipping = shippingFor(subtotal, settings)
  const toFreeShipping = settings.freeShippingOver - subtotal

  return (
    <section className="checkout-page">
      <div className="checkout-top">
        <button className="back-link" onClick={onContinue} type="button">
          <ArrowLeft size={18} /> Continue shopping
        </button>
        {lines.length > 0 && <CheckoutSteps current={1} />}
      </div>
      <p className="eyebrow"><span /> YOUR BAG</p>
      <h1 className="checkout-title">
        Your bag<span className="heading-period">.</span>
      </h1>

      {lines.length === 0 ? (
        <div className="empty-results">
          <ShoppingBag size={34} strokeWidth={1.4} />
          <h3>Your bag is empty.</h3>
          <p>Find something lovely and it will wait for you here.</p>
          <button className="text-link" onClick={onContinue} type="button">
            Start shopping <ArrowRight size={15} />
          </button>
        </div>
      ) : (
        <div className="checkout-layout">
          <ul className="bag-lines">
            {lines.map(({ product, quantity }) => (
              <li className="bag-line" key={product.id}>
                <img alt={product.name} src={product.image} />
                <div className="bag-line-info">
                  <span className="product-category">{product.category}</span>
                  <h3>{product.name}</h3>
                  <span className="bag-line-unit">
                    {formatPKR(currentPrice(product))} each
                  </span>
                  <div className="quantity-stepper">
                    <button
                      aria-label={`One less ${product.name}`}
                      onClick={() => setCartQuantity(product.id, quantity - 1)}
                      type="button"
                    >
                      <Minus size={15} />
                    </button>
                    <span aria-live="polite">{quantity}</span>
                    <button
                      aria-label={`One more ${product.name}`}
                      disabled={quantity >= product.stock}
                      onClick={() => setCartQuantity(product.id, quantity + 1)}
                      type="button"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                  {quantity >= product.stock && (
                    <span className="bag-line-limit">
                      That's all we have ({product.stock} left)
                    </span>
                  )}
                </div>
                <div className="bag-line-end">
                  <strong>{formatPKR(currentPrice(product) * quantity)}</strong>
                  <button
                    aria-label={`Remove ${product.name}`}
                    className="bag-line-remove"
                    onClick={() => setCartQuantity(product.id, 0)}
                    type="button"
                  >
                    <Trash2 size={16} /> Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <aside className="order-summary">
            <h2>Order summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : formatPKR(shipping)}</span>
            </div>
            {toFreeShipping > 0 && (
              <p className="summary-hint">
                Add {formatPKR(toFreeShipping)} more for free shipping.
              </p>
            )}
            <div className="summary-row total">
              <span>Total</span>
              <span>{formatPKR(subtotal + shipping)}</span>
            </div>
            <button className="checkout-button" onClick={onCheckout} type="button">
              Go to checkout <ArrowRight size={17} />
            </button>
          </aside>
        </div>
      )}
    </section>
  )
}

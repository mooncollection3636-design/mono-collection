import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { useShop } from '../../../shared/store/shopStore'
import { ProductCard } from './ProductCard'
import type {
  CollectionFilter,
  Product,
} from '../../../shared/types/product'

type ProductSectionProps = {
  activeCategory: CollectionFilter
  onAddToCart: (productId: string) => void
  onBack: () => void
  onClearFilters: () => void
  onToggleWishlist: (name: string) => void
  products: Product[]
  search: string
  wishlist: string[]
}

export function ProductSection({
  activeCategory,
  onAddToCart,
  onBack,
  onClearFilters,
  onToggleWishlist,
  products,
  search,
  wishlist,
}: ProductSectionProps) {
  const { ready } = useShop()
  const query = search.trim()

  return (
    <section className="shop-section" id="shop">
      <button className="back-link" onClick={onBack} type="button">
        <ArrowLeft size={18} /> All collections
      </button>

      <div className="section-heading">
        <div>
          <p className="eyebrow">
            <span /> {products.length}{' '}
            {products.length === 1 ? 'PIECE' : 'PIECES'}
            {query ? ` FOR “${query.toUpperCase()}”` : ''}
          </p>
          <h2>
            {activeCategory === 'All pieces' ? 'All pieces' : activeCategory}
            <span className="heading-period">.</span>
          </h2>
        </div>
        {(activeCategory !== 'All pieces' || query) && (
          <button className="text-link" onClick={onClearFilters} type="button">
            View all pieces <ArrowUpRight size={15} />
          </button>
        )}
      </div>

      {!ready ? (
        <div className="empty-results" role="status">
          <span className="tiny-sun">✳</span>
          <h3>Loading the collection…</h3>
        </div>
      ) : products.length > 0 ? (
        <div className="product-grid">
          {products.map((product, index) => (
            <ProductCard
              index={index}
              isWishlisted={wishlist.includes(product.name)}
              key={product.id}
              onAddToCart={() => onAddToCart(product.id)}
              onToggleWishlist={() => onToggleWishlist(product.name)}
              product={product}
            />
          ))}
        </div>
      ) : (
        <div className="empty-results">
          <span className="tiny-sun">✳</span>
          <h3>Nothing here just yet.</h3>
          <p>Try another search or take a look at all of our handmade finds.</p>
          <button className="text-link" onClick={onClearFilters} type="button">
            See all pieces <ArrowRight size={15} />
          </button>
        </div>
      )}
    </section>
  )
}

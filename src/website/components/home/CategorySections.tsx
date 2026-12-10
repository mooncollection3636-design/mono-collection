import { ArrowUpRight } from 'lucide-react'
import { collections } from '../../data/collections'
import type { Category } from '../../../shared/types/product'

type CategorySectionsProps = {
  productCounts: Record<Category, number>
  onCategorySelect: (category: Category) => void
}

export function CategorySections({
  productCounts,
  onCategorySelect,
}: CategorySectionsProps) {
  return (
    <section className="category-sections" id="categories">
      <div className="section-heading">
        <div>
          <p className="eyebrow"><span /> SHOP BY CATEGORY</p>
          <h2>
            Choose your corner<span className="heading-period">.</span>
          </h2>
        </div>
      </div>

      <div className="category-grid">
        {collections.map((collection, index) => (
          <button
            className="category-tile"
            key={collection.category}
            onClick={() => onCategorySelect(collection.category)}
            type="button"
          >
            <img alt="" src={collection.image} />
            <span className="category-tile-shade" />
            <span className="category-tile-content">
              <span className="category-tile-count">
                0{index + 1} · {productCounts[collection.category]}{' '}
                {productCounts[collection.category] === 1 ? 'PIECE' : 'PIECES'}
              </span>
              <span className="category-tile-name">{collection.category}</span>
              <span className="category-tile-description">
                {collection.description}
              </span>
              <span className="category-tile-cta">
                Shop {collection.category} <ArrowUpRight size={18} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

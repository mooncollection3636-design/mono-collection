import { useState } from 'react'
import { Crescent } from '../../../shared/Crescent'
import {
  ArrowUpRight,
  Menu,
  Search,
  X,
} from 'lucide-react'
import { AnnouncementBar } from './AnnouncementBar'
import { BagIcon } from './BagIcon'
import type { Category, CollectionFilter } from '../../../shared/types/product'

type SiteHeaderProps = {
  activeCategory: CollectionFilter
  cartCount: number
  categories: readonly Category[]
  isHome: boolean
  onBrowseShop: () => void
  onCategorySelect: (category: CollectionFilter) => void
  onSearchChange: (value: string) => void
  search: string
}

export function SiteHeader({
  activeCategory,
  cartCount,
  categories,
  isHome,
  onBrowseShop,
  onCategorySelect,
  onSearchChange,
  search,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const selectCategory = (category: Category) => {
    onCategorySelect(category)
    setMenuOpen(false)
  }

  const goHome = () => {
    onCategorySelect('All pieces')
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <AnnouncementBar />
      <header className="site-header">
        <a
          aria-label="Moon Collection home"
          className="wordmark"
          href="#top"
          onClick={() => onCategorySelect('All pieces')}
        >
          moon<Crescent />
          <small>COLLECTION</small>
        </a>

        <nav className="desktop-nav" aria-label="Shop collections">
          <button
            aria-current={isHome ? 'page' : undefined}
            className={isHome ? 'nav-link active' : 'nav-link'}
            onClick={goHome}
            type="button"
          >
            Home
          </button>
          {categories.map((category) => (
            <button
              className={
                activeCategory === category ? 'nav-link active' : 'nav-link'
              }
              key={category}
              onClick={() => selectCategory(category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <label className="search-box">
            <Search size={18} strokeWidth={1.8} aria-hidden="true" />
            <input
              aria-label="Search products"
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Find something lovely"
              value={search}
            />
            {search && (
              <button
                aria-label="Clear search"
                className="clear-search"
                onClick={() => onSearchChange('')}
                type="button"
              >
                <X size={14} strokeWidth={2.2} />
              </button>
            )}
          </label>
          <button
            aria-label={`Shopping bag, ${cartCount} items`}
            className="bag-button"
            onClick={onBrowseShop}
            type="button"
          >
            <BagIcon />
            <span className="bag-label">Bag</span>
            {/* key restarts the little pop each time the count changes */}
            <span
              className={cartCount > 0 ? 'bag-count filled' : 'bag-count'}
              key={cartCount}
            >
              {cartCount}
            </span>
          </button>
          <button
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="mobile-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            type="button"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav className="mobile-nav" aria-label="Shop collections">
          <button onClick={goHome} type="button">
            Home
            <ArrowUpRight size={16} />
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => selectCategory(category)}
              type="button"
            >
              {category}
              <ArrowUpRight size={16} />
            </button>
          ))}
        </nav>
      )}
    </>
  )
}

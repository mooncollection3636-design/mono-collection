import { useEffect, useMemo, useState } from 'react'
import { AdminApp } from '../admin/AdminApp'
import { addToCart, useShop } from '../shared/store/shopStore'
import type { Category, CollectionFilter } from '../shared/types/product'
import { BagPage } from './components/checkout/BagPage'
import { CheckoutPage } from './components/checkout/CheckoutPage'
import { OrderConfirmation } from './components/checkout/OrderConfirmation'
import { CategorySections } from './components/home/CategorySections'
import { CollectionSlider } from './components/home/CollectionSlider'
import { HeroSection } from './components/home/HeroSection'
import { MakerNote } from './components/home/MakerNote'
import { Newsletter } from './components/home/Newsletter'
import { SiteFooter } from './components/layout/SiteFooter'
import { SiteHeader } from './components/layout/SiteHeader'
import { ProductSection } from './components/products/ProductSection'
import { categories } from './data/collections'

// Pages live in the URL hash so links, refresh and the back button all work:
//   (anything else)       -> home page with the category sections
//   #/shop/all            -> every product
//   #/shop/<category>     -> one category, e.g. #/shop/home-accessories
//   #/bag, #/checkout     -> the bag and checkout
//   #/order/<order no.>   -> thank-you page after ordering
//   #/admin...            -> the admin side (src/admin)
type Page =
  | { kind: 'home' }
  | { kind: 'shop'; category: CollectionFilter }
  | { kind: 'bag' }
  | { kind: 'checkout' }
  | { kind: 'order'; orderId: string }
  | { kind: 'admin'; path: string }

const slugFor = (category: CollectionFilter) =>
  category === 'All pieces'
    ? 'all'
    : category.toLowerCase().replace(/\s+/g, '-')

const pageFromHash = (hash: string): Page => {
  if (hash === '#/admin' || hash.startsWith('#/admin/')) {
    return { kind: 'admin', path: hash.slice('#/admin'.length) }
  }
  if (hash === '#/bag') return { kind: 'bag' }
  if (hash === '#/checkout') return { kind: 'checkout' }
  const order = hash.match(/^#\/order\/([\w-]+)$/)
  if (order) return { kind: 'order', orderId: order[1] }
  const match = hash.match(/^#\/shop\/([\w-]+)$/)
  if (!match) return { kind: 'home' }
  if (match[1] === 'all') return { kind: 'shop', category: 'All pieces' }
  const category = categories.find((item) => slugFor(item) === match[1])
  return category ? { kind: 'shop', category } : { kind: 'home' }
}

function App() {
  const { products, cart } = useShop()
  const [page, setPage] = useState<Page>(() => pageFromHash(window.location.hash))
  const [search, setSearch] = useState('')
  const [wishlist, setWishlist] = useState<string[]>([])

  useEffect(() => {
    const onHashChange = () => {
      const next = pageFromHash(window.location.hash)
      setPage(next)
      // In-page anchors like #categories should keep their own scrolling.
      if (next.kind !== 'home' || window.location.hash === '#top') {
        window.scrollTo({ top: 0 })
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // Coming back from a product page to #categories: scroll once home is drawn.
  useEffect(() => {
    if (page.kind === 'home' && window.location.hash === '#categories') {
      document.getElementById('categories')?.scrollIntoView()
    }
  }, [page])

  // Only products the admin has left visible are for sale.
  const shopProducts = useMemo(
    () => products.filter((product) => product.visible),
    [products],
  )

  const productCounts = useMemo(
    () =>
      Object.fromEntries(
        categories.map((category) => [
          category,
          shopProducts.filter((product) => product.category === category).length,
        ]),
      ) as Record<Category, number>,
    [shopProducts],
  )

  const activeCategory: CollectionFilter =
    page.kind === 'shop' ? page.category : 'All pieces'

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    return shopProducts.filter((product) => {
      const matchesCategory =
        activeCategory === 'All pieces' || product.category === activeCategory
      const matchesSearch =
        !query ||
        `${product.name} ${product.category} ${product.note}`
          .toLowerCase()
          .includes(query)
      return matchesCategory && matchesSearch
    })
  }, [activeCategory, search, shopProducts])

  if (page.kind === 'admin') return <AdminApp path={page.path} />

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0)

  const openCategory = (category: CollectionFilter) => {
    window.location.hash = `/shop/${slugFor(category)}`
  }

  const goHome = () => {
    window.location.hash = 'top'
  }

  const changeSearch = (value: string) => {
    setSearch(value)
    // Typing anywhere but a product page takes the shopper to the results.
    if (value.trim() && page.kind !== 'shop') openCategory('All pieces')
  }

  const clearFilters = () => {
    setSearch('')
    openCategory('All pieces')
  }

  const toggleWishlist = (name: string) => {
    setWishlist((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    )
  }

  const showCategories = () => {
    if (page.kind === 'home') {
      document
        .getElementById('categories')
        ?.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.location.hash = 'categories'
    }
  }

  let content
  if (page.kind === 'home') {
    content = (
      <>
        <HeroSection onCategorySelect={showCategories} />
        <CategorySections
          onCategorySelect={openCategory}
          productCounts={productCounts}
        />
        <CollectionSlider onCategorySelect={openCategory} />
        <MakerNote />
        <Newsletter />
      </>
    )
  } else if (page.kind === 'bag') {
    content = (
      <BagPage
        onCheckout={() => (window.location.hash = '/checkout')}
        onContinue={showCategories}
      />
    )
  } else if (page.kind === 'checkout') {
    content = (
      <CheckoutPage
        onBack={() => (window.location.hash = '/bag')}
        onPlaced={(orderId) => (window.location.hash = `/order/${orderId}`)}
      />
    )
  } else if (page.kind === 'order') {
    content = <OrderConfirmation onContinue={showCategories} orderId={page.orderId} />
  } else {
    content = (
      <ProductSection
        activeCategory={activeCategory}
        onAddToCart={addToCart}
        onBack={showCategories}
        onClearFilters={clearFilters}
        onToggleWishlist={toggleWishlist}
        products={visibleProducts}
        search={search}
        wishlist={wishlist}
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#faf8f3] text-[#29251f]">
      <SiteHeader
        activeCategory={page.kind === 'shop' ? activeCategory : 'All pieces'}
        cartCount={cartCount}
        categories={categories}
        isHome={page.kind === 'home'}
        onBrowseShop={() => (window.location.hash = '/bag')}
        onCategorySelect={(category) =>
          category === 'All pieces' ? goHome() : openCategory(category)
        }
        onSearchChange={changeSearch}
        search={search}
      />
      <main id="top">{content}</main>
      <SiteFooter
        categories={categories}
        onCategorySelect={(category: Category) => openCategory(category)}
      />
    </div>
  )
}

export default App

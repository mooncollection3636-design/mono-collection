import { useEffect, useState, type FocusEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { collections } from '../../data/collections'
import type { CollectionFilter } from '../../../shared/types/product'

type CollectionSliderProps = {
  onCategorySelect: (category: CollectionFilter) => void
}

export function CollectionSlider({
  onCategorySelect,
}: CollectionSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPointerInside, setIsPointerInside] = useState(false)
  const [hasFocus, setHasFocus] = useState(false)
  const isPaused = isPointerInside || hasFocus

  useEffect(() => {
    if (
      isPaused ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % collections.length)
    }, 5000)

    return () => window.clearInterval(intervalId)
  }, [isPaused])

  const showSlide = (index: number) => {
    setActiveIndex((index + collections.length) % collections.length)
  }

  const leaveKeyboardFocus = (event: FocusEvent<HTMLElement>) => {
    const nextTarget = event.relatedTarget
    if (
      !(nextTarget instanceof Node) ||
      !event.currentTarget.contains(nextTarget)
    ) {
      setHasFocus(false)
    }
  }

  return (
    <section
      aria-label="Shop our collections"
      aria-roledescription="carousel"
      className="collection-carousel"
      onBlurCapture={leaveKeyboardFocus}
      onFocusCapture={() => setHasFocus(true)}
      onPointerEnter={() => setIsPointerInside(true)}
      onPointerLeave={() => setIsPointerInside(false)}
    >
      <div className="collection-carousel-heading">
        <div>
          <p className="eyebrow"><span /> FIND YOUR KIND OF LOVELY</p>
          <h2>Explore our collections<span className="heading-period">.</span></h2>
        </div>
        <div className="collection-carousel-controls">
          <button
            aria-label="Previous collection"
            className="carousel-arrow"
            onClick={() => showSlide(activeIndex - 1)}
            type="button"
          >
            <ArrowLeft size={17} />
          </button>
          <button
            aria-label="Next collection"
            className="carousel-arrow"
            onClick={() => showSlide(activeIndex + 1)}
            type="button"
          >
            <ArrowRight size={17} />
          </button>
        </div>
      </div>

      <div className="collection-carousel-window">
        <div
          className="collection-carousel-track"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {collections.map((collection, index) => (
            <article
              aria-hidden={index !== activeIndex}
              aria-label={`${index + 1} of ${collections.length}: ${collection.category}`}
              aria-roledescription="slide"
              className="collection-slide"
              key={collection.category}
              role="group"
            >
              <img alt="" className="collection-slide-image" src={collection.image} />
              <div className="collection-slide-content">
                <p className="collection-slide-count">
                  COLLECTION — 0{index + 1} / 0{collections.length}
                </p>
                <h3>{collection.category}</h3>
                <p className="collection-slide-description">
                  {collection.description}
                </p>
                <button
                  className="collection-slide-link"
                  onClick={() => onCategorySelect(collection.category)}
                  tabIndex={index === activeIndex ? 0 : -1}
                  type="button"
                >
                  Explore the collection <ArrowUpRight size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div aria-label="Choose a collection slide" className="collection-carousel-dots">
        {collections.map((collection, index) => (
          <button
            aria-current={index === activeIndex ? 'true' : undefined}
            aria-label={`Show ${collection.category} collection`}
            className={index === activeIndex ? 'carousel-dot active' : 'carousel-dot'}
            key={collection.category}
            onClick={() => showSlide(index)}
            type="button"
          />
        ))}
        <span aria-live="polite" className="carousel-count">
          0{activeIndex + 1} <span>/</span> 0{collections.length}
        </span>
      </div>
    </section>
  )
}

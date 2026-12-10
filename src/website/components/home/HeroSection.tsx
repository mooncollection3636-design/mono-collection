import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { heroImage } from '../../../shared/data/products'
import type { CollectionFilter } from '../../../shared/types/product'

type HeroSectionProps = {
  onCategorySelect: (category: CollectionFilter) => void
}

export function HeroSection({ onCategorySelect }: HeroSectionProps) {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow"><span /> LITTLE THINGS, MADE WITH LOVE</p>
        <h1>
          Keep the
          <br />
          <em>beautiful</em>
          <br />
          things close.
        </h1>
        <p className="hero-description">
          Thoughtful pieces for the way you dress, gather, and make a home.
          Made slowly, by hand, and meant to be kept.
        </p>
        <button
          className="dark-button"
          onClick={() => onCategorySelect('All pieces')}
          type="button"
        >
          Explore the collection <ArrowUpRight size={16} />
        </button>
        <div className="hero-footnote">
          <span className="tiny-sun">✳</span> Made in small batches, always.
        </div>
      </div>
      <div className="hero-visual">
        <img src={heroImage} alt="Handmade gold jewellery in warm sunlight" />
        <div className="image-note">
          <span>OBJECTS WITH A STORY</span>
          <span>01 — 04</span>
        </div>
        <div className="hero-sticker">
          <span>made</span>
          <span>by hand</span>
          <span className="sticker-star">✳</span>
        </div>
      </div>
      <a className="scroll-cue" href="#categories">
        <ArrowDown size={15} /> TAKE A LOOK AROUND
      </a>
    </section>
  )
}

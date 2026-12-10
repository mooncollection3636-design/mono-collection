import type { Category } from '../../../shared/types/product'
import { instagramHandle, instagramUrl } from '../../data/social'
import { InstagramIcon } from './InstagramIcon'

type SiteFooterProps = {
  categories: readonly Category[]
  onCategorySelect: (category: Category) => void
}

export function SiteFooter({
  categories,
  onCategorySelect,
}: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <a aria-label="Mono home" className="wordmark footer-wordmark" href="#top">
            mono<span>.</span>
            <small>HANDMADE, HEARTMADE</small>
          </a>
          <p>
            Small-batch treasures for everyday living.
            <br />
            Made with care, kept with love.
          </p>
          <a
            className="footer-instagram"
            href={instagramUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            <span className="footer-instagram-icon">
              <InstagramIcon size={20} />
            </span>
            <span>
              <small>Follow us on Instagram</small>
              @{instagramHandle}
            </span>
          </a>
        </div>
        <div className="footer-column">
          <h3>THE COLLECTION</h3>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => onCategorySelect(category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>
        <div className="footer-column">
          <h3>HERE TO HELP</h3>
          <a href="mailto:hello@monostudio.shop">Get in touch</a>
          <a href="mailto:hello@monostudio.shop">Shipping &amp; returns</a>
          <a href="mailto:hello@monostudio.shop">A little FAQ</a>
        </div>
        <div className="footer-aside">
          <span>GOOD THINGS, MADE TO LAST.</span>
          <span>EST. WITH LOVE — 2025</span>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2025 mono studio. Made slowly, with love.</span>
        <div><a href="#top">Privacy</a><a href={instagramUrl} rel="noopener noreferrer" target="_blank">Instagram ↗</a></div>
      </div>
    </footer>
  )
}

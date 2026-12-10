import { ArrowUpRight, MessageCircle } from 'lucide-react'
import { instagramHandle, instagramUrl, whatsappNumber, whatsappUrl } from '../../data/social'
import { InstagramIcon } from '../layout/InstagramIcon'

export function Newsletter() {
  return (
    <section className="newsletter" id="newsletter">
      <span className="newsletter-star">✳</span>
      <p className="eyebrow">HERE WHEN YOU NEED US</p>
      <h2>Let&apos;s talk about something lovely.</h2>
      <p className="newsletter-description">
        Questions about a piece or need a little help? We&apos;re just a WhatsApp
        message away — and new pieces land on our Instagram first.
      </p>
      <div className="contact-buttons">
      <a
        className="whatsapp-button"
        href={whatsappUrl('Hello! I have a question about the Mono collection.')}
        rel="noopener noreferrer"
        target="_blank"
      >
        <MessageCircle size={18} />
        WhatsApp {whatsappNumber}
        <ArrowUpRight size={15} />
      </a>
      <a
        className="instagram-button"
        href={instagramUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        <InstagramIcon size={18} />
        Follow @{instagramHandle}
        <ArrowUpRight size={15} />
      </a>
      </div>
    </section>
  )
}

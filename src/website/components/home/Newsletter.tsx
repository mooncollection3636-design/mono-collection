import { ArrowUpRight, MessageCircle } from 'lucide-react'

export function Newsletter() {
  return (
    <section className="newsletter" id="newsletter">
      <span className="newsletter-star">✳</span>
      <p className="eyebrow">HERE WHEN YOU NEED US</p>
      <h2>Let&apos;s talk about something lovely.</h2>
      <p className="newsletter-description">
        Questions about a piece or need a little help? We&apos;re just a WhatsApp
        message away.
      </p>
      <a
        className="whatsapp-button"
        href={`https://wa.me/923091812140?text=${encodeURIComponent(
          'Hello! I have a question about the Mono collection.',
        )}`}
        rel="noopener noreferrer"
        target="_blank"
      >
        <MessageCircle size={18} />
        Chat with us on WhatsApp
        <ArrowUpRight size={15} />
      </a>
    </section>
  )
}

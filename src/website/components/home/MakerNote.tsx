import { ArrowUpRight } from 'lucide-react'

export function MakerNote() {
  return (
    <section className="maker-note">
      <div className="maker-photo">
        <img
          alt="Carefully made home details in soft natural light"
          loading="lazy"
          src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85"
        />
        <span className="maker-photo-label">A SLOWER KIND OF MAKING</span>
      </div>
      <div className="maker-copy">
        <p className="eyebrow"><span /> A NOTE FROM OUR STUDIO</p>
        <h2>Good things take the time they take.</h2>
        <p>
          We work with independent makers and small family-run studios to bring
          you pieces with a little more meaning. No rushing, no overproduction —
          just lovely things, made thoughtfully.
        </p>
        <a href="#newsletter" className="text-link">
          A little more about us <ArrowUpRight size={15} />
        </a>
        <div className="maker-signature">with care, mono <span>♡</span></div>
      </div>
    </section>
  )
}

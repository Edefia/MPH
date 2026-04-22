import './Hero.css';

interface HeroProps {
  name: string;
  tagline: string;
  heroImage: string;
}

export default function Hero({ name, tagline, heroImage }: HeroProps) {
  return (
    <section className="hero" role="banner" aria-label="Restaurant hero">
      <div className="hero__bg">
        <img
          src={heroImage}
          alt={`${name} — luxury dining atmosphere`}
          className="hero__bg-image"
        />
        <div className="hero__overlay" />
      </div>

      <div className="hero__content">
        <p className="hero__subtitle">METRO PLUS HOSTEL</p>
        <h1 className="hero__title">{name}</h1>
        <p className="hero__tagline">{tagline}</p>
        <div className="hero__actions">
          <a href="#call-to-order" className="hero__cta" aria-label="Call to Order">
            CALL TO ORDER
          </a>
          <a href="/menu" className="hero__cta hero__cta--outline" aria-label="View Menu">
            VIEW MENU
          </a>
        </div>
      </div>

      <div className="hero__scroll-hint" aria-hidden="true">
        <span className="hero__scroll-line" />
      </div>
    </section>
  );
}

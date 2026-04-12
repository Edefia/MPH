import './Hero.css';

interface HeroProps {
  name: string;
  tagline: string;
  heroImage: string;
  onBookClick: () => void;
}

export default function Hero({ name, tagline, heroImage, onBookClick }: HeroProps) {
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
        <button
          className="hero__cta"
          onClick={onBookClick}
          aria-label="Reserve a table"
        >
          RESERVE A TABLE
        </button>
      </div>

      <div className="hero__scroll-hint" aria-hidden="true">
        <span className="hero__scroll-line" />
      </div>
    </section>
  );
}

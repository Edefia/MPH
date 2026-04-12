import './LandingHero.css';

interface LandingHeroProps {
  heroImage: string;
}

export default function LandingHero({ heroImage }: LandingHeroProps) {
  return (
    <section className="landing-hero" role="banner" aria-label="Hero">
      <div className="landing-hero__bg">
        <img
          src={heroImage}
          alt="Metro Plus Hostel — premium student accommodation"
          className="landing-hero__bg-image"
        />
        <div className="landing-hero__overlay" />
      </div>

      <div className="landing-hero__content">
        <p className="landing-hero__label">METRO PLUS HOSTEL</p>
        <h1 className="landing-hero__title">Your Perfect Home Away From Home</h1>
        <p className="landing-hero__tagline">
          Built with you in mind — premium accommodation designed for comfort,
          security, and academic excellence. Inspiring minds, building futures.
        </p>
        <a href="#rooms" className="landing-hero__cta">
          EXPLORE ROOMS
        </a>
      </div>

      <div className="landing-hero__scroll" aria-hidden="true">
        <span className="landing-hero__scroll-line" />
      </div>
    </section>
  );
}

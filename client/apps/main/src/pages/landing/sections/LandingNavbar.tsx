import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './LandingNavbar.css';

export default function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  return (
    <nav
      className={`landing-nav ${scrolled ? 'landing-nav--scrolled' : ''}`}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="landing-nav__inner">
        <Link to="/" className="landing-nav__logo" aria-label="Home">
          <span className="landing-nav__logo-icon">✦</span>
          <span>METRO PLUS</span>
        </Link>

        <div className="landing-nav__links">
          <Link to="/about" className="landing-nav__link">About</Link>
          <Link to="/facilities" className="landing-nav__link">Facilities</Link>
          <Link to="/rooms" className="landing-nav__link">Rooms</Link>
          <Link to="/gallery" className="landing-nav__link">Gallery</Link>
          <Link to="/contact" className="landing-nav__link">Contact</Link>
        </div>

        <div className="landing-nav__actions">
          <Link to="/login" className="landing-nav__cta">PORTAL LOGIN</Link>
          <button
            className="landing-nav__mobile-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      <div className={`landing-nav__mobile ${mobileOpen ? 'landing-nav__mobile--open' : ''}`}>
        <div className="landing-nav__mobile-inner">
          <Link to="/about" className="landing-nav__mobile-link" onClick={() => setMobileOpen(false)}>About</Link>
          <Link to="/facilities" className="landing-nav__mobile-link" onClick={() => setMobileOpen(false)}>Facilities</Link>
          <Link to="/rooms" className="landing-nav__mobile-link" onClick={() => setMobileOpen(false)}>Rooms</Link>
          <Link to="/gallery" className="landing-nav__mobile-link" onClick={() => setMobileOpen(false)}>Gallery</Link>
          <Link to="/contact" className="landing-nav__mobile-link" onClick={() => setMobileOpen(false)}>Contact</Link>
          <Link to="/login" className="landing-nav__mobile-cta" onClick={() => setMobileOpen(false)}>
            PORTAL LOGIN
          </Link>
        </div>
      </div>
    </nav>
  );
}

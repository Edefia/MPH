import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import './Navbar.css';

interface NavbarProps {
  onBookClick: () => void;
}

export default function Navbar({ onBookClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  return (
    <nav
      className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="navbar__inner">
        <a href="/" className="navbar__logo" aria-label="Home">
          <span className="navbar__logo-icon">✦</span>
          <span className="navbar__logo-text">METRO PLUS</span>
        </a>

        <div className="navbar__links">
          <a href="#experience" className="navbar__link">Experience</a>
          <a href="#menu" className="navbar__link">Menu</a>
          <a href="#gallery" className="navbar__link">Gallery</a>
          <a href="#contact" className="navbar__link">Contact</a>
        </div>

        <div className="navbar__actions">
          <button
            className="navbar__cta"
            onClick={onBookClick}
            aria-label="Book a table"
          >
            BOOK NOW
          </button>
          <button
            className="navbar__mobile-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={`navbar__mobile ${mobileOpen ? 'navbar__mobile--open' : ''}`}>
        <div className="navbar__mobile-inner">
          <a href="#experience" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Experience</a>
          <a href="#menu" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Menu</a>
          <a href="#gallery" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Gallery</a>
          <a href="#contact" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Contact</a>
          <button
            className="navbar__mobile-cta"
            onClick={() => { setMobileOpen(false); onBookClick(); }}
          >
            BOOK NOW
          </button>
        </div>
      </div>
    </nav>
  );
}

import { useState, useEffect } from 'react';
import { Menu, X, ShoppingBag } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { RestaurantStatusBanner } from '@/components/RestaurantStatusBanner';
import './Navbar.css';

interface NavbarProps {
  onBookClick?: () => void;
}

export default function Navbar({ onBookClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalItems, openCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const isFullNavbarPage = 
    location.pathname.includes('/menu') || 
    location.pathname.includes('/track') || 
    location.pathname.includes('/checkout') || 
    location.pathname.includes('/order') ||
    location.pathname.includes('/review');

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
      className={`navbar ${scrolled || isFullNavbarPage ? 'navbar--scrolled' : ''} ${mobileOpen ? 'navbar--mobile-open' : ''}`}
      role="navigation"
      aria-label="Main navigation"
    >
      <RestaurantStatusBanner />
      <div className="navbar__inner">
        <a href="/" className="navbar__logo" aria-label="Home">
          <span className="navbar__logo-icon">✦</span>
          <span className="navbar__logo-text">METRO KITCHEN</span>
        </a>

        <div className="navbar__links">
          {/* <a href="/" className="navbar__link">Experience</a> */}
          <a href="/reviews" className="navbar__link">Reviews</a>
          <a href="/menu" className="navbar__link">Menu</a>
          <a href="/track" className="navbar__link">Track Order</a>
        </div>

        <div className="navbar__actions">
          <button className="navbar__cart-btn" onClick={openCart} aria-label="Open cart">
            <ShoppingBag size={20} />
            {totalItems > 0 && <span className="navbar__cart-badge">{totalItems}</span>}
          </button>
          
          <button
            className="navbar__cta"
            onClick={onBookClick || (() => navigate('/menu'))}
            aria-label="Order Food"
          >
            ORDER NOW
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
          {/* <a href="/#experience" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Experience</a> */}
          <a href="/reviews" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Reviews</a>
          <a href="/menu" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Menu</a>
          <a href="/track" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Track Order</a>
          <button
            className="navbar__mobile-cta"
            onClick={() => { setMobileOpen(false); onBookClick ? onBookClick() : navigate('/menu'); }}
          >
            ORDER NOW
          </button>
        </div>
      </div>
    </nav>
  );
}

const Facebook = ({ size = 24 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
  </svg>
);

const Instagram = ({ size = 24 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

const Twitter = ({ size = 24 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/>
  </svg>
);

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '@/lib/api';
import './Footer.css';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    setIsLoading(true);
    try {
      await api.post('/restaurant/newsletter', { email });
      toast.success('Successfully subscribed to our newsletter!', {
        icon: '✉️',
        style: {
          background: 'var(--navy)',
          color: 'var(--cream)',
          border: '1px solid var(--gold)',
        },
      });
      setEmail('');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to subscribe. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <footer className="footer" id="contact" role="contentinfo">
      <div className="footer__inner">
        {/* Top row */}
        <div className="footer__top">
          <div className="footer__col">
            <h4 className="footer__heading">Dine &amp; Stay</h4>
            <Link to="/guarantee" className="footer__link">Best Rate Guarantee</Link>
            <Link to="/shop" className="footer__link">Shop</Link>
            <Link to="/app" className="footer__link">Download our App</Link>
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">Explore</h4>
            <Link to="/about" className="footer__link">About Us</Link>
            <Link to="/careers" className="footer__link">Careers</Link>
            <Link to="/sustainability" className="footer__link">Sustainability</Link>
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">Support</h4>
            <Link to="/contact" className="footer__link">Contact Us</Link>
            <Link to="/delivery-info" className="footer__link">Delivery Information</Link>
          </div>

          <div className="footer__col footer__col--subscribe">
            <h4 className="footer__heading">Sign up for offers and hostel updates</h4>
            <form className="footer__subscribe" onSubmit={handleSubscribe}>
              <input
                type="email"
                placeholder="email@example.com"
                className="footer__input"
                aria-label="Email for newsletter"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
              <button 
                type="submit" 
                className="footer__subscribe-btn" 
                aria-label="Subscribe"
                disabled={isLoading}
              >
                {isLoading ? '...' : '→'}
              </button>
            </form>
          </div>
        </div>

        {/* Social */}
        <div className="footer__social">
          <a href="#" className="footer__social-link" aria-label="Facebook"><Facebook size={18} /></a>
          <a href="#" className="footer__social-link" aria-label="Instagram"><Instagram size={18} /></a>
          <a href="#" className="footer__social-link" aria-label="Twitter"><Twitter size={18} /></a>
        </div>

        {/* Bottom */}
        <div className="footer__bottom">
          <div className="footer__legal">
            <Link to="/legal" className="footer__legal-link">Legal</Link>
            <Link to="/privacy" className="footer__legal-link">Privacy Policy</Link>
          </div>
          <p className="footer__copyright">© {new Date().getFullYear()} Metro Plus Hostel</p>
        </div>
      </div>
    </footer>
  );
}

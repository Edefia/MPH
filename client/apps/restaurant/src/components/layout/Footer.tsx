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

import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer" id="contact" role="contentinfo">
      <div className="footer__inner">
        {/* Top row */}
        <div className="footer__top">
          <div className="footer__col">
            <h4 className="footer__heading">Dine &amp; Stay</h4>
            <a href="#" className="footer__link">Best Rate Guarantee</a>
            <a href="#" className="footer__link">Shop</a>
            <a href="#" className="footer__link">Download our App</a>
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">Explore</h4>
            <a href="#" className="footer__link">About Us</a>
            <a href="#" className="footer__link">Careers</a>
            <a href="#" className="footer__link">Sustainability</a>
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">Support</h4>
            <a href="#" className="footer__link">Contact Us</a>
            <a href="#" className="footer__link">Modify or cancel a booking</a>
            <a href="#" className="footer__link">Press Room</a>
          </div>

          <div className="footer__col footer__col--subscribe">
            <h4 className="footer__heading">Sign up for offers, news and travel inspiration</h4>
            <div className="footer__subscribe">
              <input
                type="email"
                placeholder="email@example.com"
                className="footer__input"
                aria-label="Email for newsletter"
              />
              <button className="footer__subscribe-btn" aria-label="Subscribe">→</button>
            </div>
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
            <a href="#" className="footer__legal-link">Legal</a>
            <a href="#" className="footer__legal-link">Privacy Policy</a>
            <a href="#" className="footer__legal-link">Imprint</a>
            <a href="#" className="footer__legal-link">Sitemap</a>
          </div>
          <p className="footer__copyright">© {new Date().getFullYear()} Metro Plus Hotel</p>
        </div>
      </div>
    </footer>
  );
}

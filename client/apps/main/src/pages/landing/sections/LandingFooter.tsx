import { Link } from 'react-router-dom';
import './LandingFooter.css';

export default function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="landing-footer__inner">
        <div className="landing-footer__grid">
          {/* Brand */}
          <div>
            <div className="landing-footer__brand-logo">
              <span>✦</span>
              <span>METRO PLUS</span>
            </div>
            <p className="landing-footer__brand-desc">
              Your perfect home away from home. Premium student accommodation
              built with comfort, security, and excellence at its core.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="landing-footer__col-title">EXPLORE</h4>
            <div className="landing-footer__links">
              <Link to="/about" className="landing-footer__link">About Us</Link>
              <Link to="/facilities" className="landing-footer__link">Facilities</Link>
              <Link to="/rooms" className="landing-footer__link">Rooms</Link>
              <Link to="/gallery" className="landing-footer__link">Gallery</Link>
            </div>
          </div>

          {/* Resources */}
          <div>
            <h4 className="landing-footer__col-title">RESOURCES</h4>
            <div className="landing-footer__links">
              <Link to="/contact" className="landing-footer__link">Contact Us</Link>
              <Link to="/agreement" className="landing-footer__link">Residency Agreement</Link>
              {/* Note: Kitchen currently links nowhere; might point to restaurant app later */}
              <a href="#" className="landing-footer__link">Metro Plus Kitchen</a>
              <Link to="/login" className="landing-footer__link">Resident Portal</Link>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="landing-footer__col-title">CONTACT</h4>
            <div className="landing-footer__links">
              <a href="tel:0556893894" className="landing-footer__link">055 689 3894</a>
              <span className="landing-footer__link">Metro Plus Hostel, Kumasi</span>
              <span className="landing-footer__link">Mon – Sat: 8AM – 6PM</span>
            </div>
          </div>
        </div>

        <div className="landing-footer__bottom">
          <p className="landing-footer__copy">
            © {new Date().getFullYear()} Metro Plus Hostel. All rights reserved.
          </p>
          <div className="landing-footer__bottom-links">
            <a href="#" className="landing-footer__bottom-link">Privacy Policy</a>
            <a href="#" className="landing-footer__bottom-link">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

import './LandingContact.css';

export default function LandingContact() {
  return (
    <section className="landing-contact" id="contact" aria-label="Contact Us">
      <div className="landing-contact__inner">
        <div className="landing-contact__grid">
          {/* Left — Contact Info */}
          <div>
            <h2 className="landing-contact__heading">Get in Touch</h2>
            <p className="landing-contact__desc">
              Ready to secure your space at Metro Plus? We'd love to hear from you.
              Reach out through any of the channels below.
            </p>

            <div className="landing-contact__info">
              <div className="contact-row">
                <div className="contact-row__icon">📞</div>
                <div>
                  <span className="contact-row__label">PHONE</span>
                  <p className="contact-row__value">
                    <a href="tel:0556893894">055 689 3894</a>
                  </p>
                </div>
              </div>

              <div className="contact-row">
                <div className="contact-row__icon">📍</div>
                <div>
                  <span className="contact-row__label">LOCATION</span>
                  <p className="contact-row__value">Metro Plus Hostel, UCC Cape Coast</p>
                </div>
              </div>

              <div className="contact-row">
                <div className="contact-row__icon">🕐</div>
                <div>
                  <span className="contact-row__label">OFFICE HOURS</span>
                  <p className="contact-row__value">Mon – Sat: 8:00 AM – 6:00 PM</p>
                </div>
              </div>
            </div>

            <div className="landing-contact__socials">
              <a href="#" className="social-link" aria-label="Twitter" title="Twitter">𝕏</a>
              <a href="#" className="social-link" aria-label="Instagram" title="Instagram">📷</a>
              <a href="#" className="social-link" aria-label="Facebook" title="Facebook">f</a>
              <a href="https://wa.me/233556893894" className="social-link" aria-label="WhatsApp" title="WhatsApp">💬</a>
            </div>
          </div>

          {/* Right — CTA Panel */}
          <div className="landing-contact__cta-panel">
            <span className="cta-panel__icon">✦</span>
            <h3 className="cta-panel__title">Ready to Move In?</h3>
            <p className="cta-panel__text">
              Secure your room today and join a community of ambitious students
              building their futures at Metro Plus.
            </p>
            <a href="#rooms" className="cta-panel__btn">VIEW ROOMS</a>
          </div>
        </div>
      </div>
    </section>
  );
}

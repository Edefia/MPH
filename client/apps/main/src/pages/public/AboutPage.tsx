import SEO, { ABOUT_PAGE_SCHEMA, BREADCRUMB_SCHEMA } from '@/components/seo/SEO';
import './AboutPage.css';

export default function AboutPage() {
  return (
    <div className="about-page">
      <SEO
        title="About Us — Our Story & Mission"
        description="Learn about Metro Plus Hostel — a luxury student hostel near UCC, Amamoma. Discover our mission to redefine student living with premium amenities, 24/7 security, and academic-focused design."
        canonical="/about"
        keywords="about Metro Plus Hostel, UCC hostel history, student hostel Cape Coast, luxury student accommodation Ghana, Metro Plus story"
        jsonLd={[ABOUT_PAGE_SCHEMA, BREADCRUMB_SCHEMA([{ name: 'Home', url: '/' }, { name: 'About', url: '/about' }])]}
      />      <header className="page-header">
        <span className="page-header__label">OUR STORY</span>
        <h1 className="page-header__title">Built With You In Mind</h1>
        <p className="page-header__desc">
          Discover the history, mission, and philosophy behind Metro Plus Hostel —
          a community designed to foster academic excellence.
        </p>
      </header>

      <section className="detailed-content">
        <div className="detailed-content__inner">
          <p className="detailed-content__text">
            Metro Plus Hostel was established with a singular vision: to redefine student
            living. We recognize that the environment in which you live profoundly impacts
            your academic success and personal growth. That is why we departed from the
            standard dormitory model to curate a luxury living experience that feels like
            a home away from home.
          </p>

          <blockquote className="detailed-content__quote">
            "Inspiring Minds, Building Futures: Your Path to Success Starts Here."
          </blockquote>

          <p className="detailed-content__text">
            Every architectural decision, from the ambient lighting in our quiet study
            spaces to the high-speed enterprise Wi-Fi infrastructure, was meticulously
            planned. We believe that when students are freed from domestic worries and
            provided with premium comfort, their potential is limitless.
          </p>

          <div className="about-features">
            <div className="about-feature">
              <h3 className="about-feature__title">Community First</h3>
              <p className="detailed-content__text">
                Collaboration and networking are key to university life. Our modern
                lounges and dining areas are designed to encourage meaningful connections
                among driven individuals.
              </p>
            </div>
            <div className="about-feature">
              <h3 className="about-feature__title">Uncompromising Security</h3>
              <p className="detailed-content__text">
                Your peace of mind is our priority. With 24-hour onsite personnel,
                extensive CCTV coverage, and secure perimeters, you are always protected.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

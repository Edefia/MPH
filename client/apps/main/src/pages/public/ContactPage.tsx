import SEO, { CONTACT_PAGE_SCHEMA, BREADCRUMB_SCHEMA } from '@/components/seo/SEO';

export default function ContactPage() {
  return (
    <div className="contact-page" style={{ paddingBottom: '4rem' }}>
      <SEO
        title="Contact Us"
        description="Get in touch with Metro Plus Hostel — room bookings, inquiries, and support. Email info@metroplushostel.com or call +233 (0) 55 123 4567. Located near UCC, Amamoma, Cape Coast."
        canonical="/contact"
        keywords="contact Metro Plus Hostel, UCC hostel phone number, Metro Plus email, book hostel Cape Coast, student hostel inquiries"
        jsonLd={[CONTACT_PAGE_SCHEMA, BREADCRUMB_SCHEMA([{ name: 'Home', url: '/' }, { name: 'Contact', url: '/contact' }])]}
      />
      <header className="page-header" style={{ textAlign: 'center', padding: '6rem 2rem 3rem' }}>
        <span className="page-header__label" style={{ display: 'block', fontSize: '0.75rem', letterSpacing: '0.2em', color: 'var(--gold, #B89C57)', marginBottom: '1rem', fontWeight: 600 }}>GET IN TOUCH</span>
        <h1 className="page-header__title" style={{ fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 400, color: 'var(--text-primary)', margin: 0, lineHeight: 1.1 }}>Contact Us</h1>
        <p className="page-header__desc" style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '1.5rem auto 0', fontSize: '1.125rem', lineHeight: 1.6 }}>
          We are here to answer any questions you may have about Metro Plus Hostel.
        </p>
      </header>

      <section className="detailed-content" style={{ maxWidth: '800px', margin: '0 auto', padding: '0 2rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.125rem', marginBottom: '2rem' }}>
          Our admissions and support team is ready to assist you.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Email: <a href="mailto:info@metroplushostel.com" style={{ color: 'var(--gold, #B89C57)' }}>info@metroplushostel.com</a></p>
          <p style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Phone: <span style={{ color: 'var(--gold, #B89C57)' }}>+233 (0) 55 123 4567</span></p>
        </div>
      </section>
    </div>
  );
}

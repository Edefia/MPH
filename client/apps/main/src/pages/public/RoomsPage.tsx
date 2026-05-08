import SEO, { BREADCRUMB_SCHEMA } from '@/components/seo/SEO';

export default function RoomsPage() {
  return (
    <div className="rooms-page" style={{ paddingBottom: '4rem' }}>
      <SEO
        title="Rooms & Accommodation"
        description="Browse Metro Plus Hostel room types — Executive Single and Premium Double Shared suites near UCC, Amamoma. En-suite bathrooms, study desks, and premium furnishings included."
        canonical="/rooms"
        keywords="Metro Plus Hostel rooms, UCC hostel room types, executive single room, shared room UCC, student accommodation Cape Coast, hostel room prices"
        jsonLd={BREADCRUMB_SCHEMA([{ name: 'Home', url: '/' }, { name: 'Rooms', url: '/rooms' }])}
      />
      <header className="page-header" style={{ textAlign: 'center', padding: '6rem 2rem 3rem' }}>
        <span className="page-header__label" style={{ display: 'block', fontSize: '0.75rem', letterSpacing: '0.2em', color: 'var(--gold, #B89C57)', marginBottom: '1rem', fontWeight: 600 }}>ACCOMMODATION</span>
        <h1 className="page-header__title" style={{ fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 400, color: 'var(--text-primary)', margin: 0, lineHeight: 1.1 }}>Our Rooms</h1>
        <p className="page-header__desc" style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '1.5rem auto 0', fontSize: '1.125rem', lineHeight: 1.6 }}>
          Discover comfort and luxury tailored to your preferences.
        </p>
      </header>

      <section className="detailed-content" style={{ maxWidth: '800px', margin: '0 auto', padding: '0 2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div style={{ padding: '2rem', border: '1px solid var(--border-neutral, #eee)', borderRadius: '8px', display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: '1', minWidth: '250px' }}>
              <h3 style={{ fontFamily: 'var(--font-serif, serif)', color: 'var(--text-primary)', fontSize: '1.5rem', marginBottom: '0.5rem' }}>Executive Single</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Private suite with en-suite bathroom, study desk, and premium amenities.</p>
              <span style={{ color: 'var(--gold, #B89C57)', fontWeight: 600 }}>View Details</span>
            </div>
          </div>
          <div style={{ padding: '2rem', border: '1px solid var(--border-neutral, #eee)', borderRadius: '8px', display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: '1', minWidth: '250px' }}>
              <h3 style={{ fontFamily: 'var(--font-serif, serif)', color: 'var(--text-primary)', fontSize: '1.5rem', marginBottom: '0.5rem' }}>Premium Double Shared</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Spacious shared room with individual study areas and built-in wardrobes.</p>
              <span style={{ color: 'var(--gold, #B89C57)', fontWeight: 600 }}>View Details</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

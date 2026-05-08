import SEO, { BREADCRUMB_SCHEMA } from '@/components/seo/SEO';

export default function GalleryPage() {
  return (
    <div className="gallery-page" style={{ paddingBottom: '4rem' }}>
      <SEO
        title="Gallery — Photos & Virtual Tour"
        description="Take a visual tour of Metro Plus Hostel near UCC, Amamoma. See our premium rooms, study lounges, restaurant, and campus facilities through professional photography."
        canonical="/gallery"
        keywords="Metro Plus Hostel gallery, UCC hostel photos, student hostel images Ghana, Metro Plus rooms pictures"
        jsonLd={BREADCRUMB_SCHEMA([{ name: 'Home', url: '/' }, { name: 'Gallery', url: '/gallery' }])}
      />
      <header className="page-header" style={{ textAlign: 'center', padding: '6rem 2rem 3rem' }}>
        <span className="page-header__label" style={{ display: 'block', fontSize: '0.75rem', letterSpacing: '0.2em', color: 'var(--gold, #B89C57)', marginBottom: '1rem', fontWeight: 600 }}>VISUALS</span>
        <h1 className="page-header__title" style={{ fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 400, color: 'var(--text-primary)', margin: 0, lineHeight: 1.1 }}>Gallery</h1>
        <p className="page-header__desc" style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '1.5rem auto 0', fontSize: '1.125rem', lineHeight: 1.6 }}>
          Take a visual tour of Metro Plus Hostel.
        </p>
      </header>

      <section className="detailed-content" style={{ maxWidth: '800px', margin: '0 auto', padding: '0 2rem', textAlign: 'center' }}>
         <p style={{ color: 'var(--text-secondary)' }}>Our interactive gallery is currently being curated with our latest professional photography. Please check back soon.</p>
      </section>
    </div>
  );
}

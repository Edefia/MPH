import SEO from '@/components/seo/SEO';

export default function AgreementPage() {
  return (
    <div className="agreement-page" style={{ paddingBottom: '4rem' }}>
      <SEO
        title="User Agreement & Terms"
        description="Terms, conditions, and policies for residents at Metro Plus Hostel near UCC, Amamoma."
        canonical="/agreement"
        noIndex={true}
      />
      <header className="page-header" style={{ textAlign: 'center', padding: '6rem 2rem 3rem' }}>
        <span className="page-header__label" style={{ display: 'block', fontSize: '0.75rem', letterSpacing: '0.2em', color: 'var(--gold, #B89C57)', marginBottom: '1rem', fontWeight: 600 }}>LEGAL</span>
        <h1 className="page-header__title" style={{ fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 400, color: 'var(--text-primary)', margin: 0, lineHeight: 1.1 }}>User Agreement</h1>
        <p className="page-header__desc" style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '1.5rem auto 0', fontSize: '1.125rem', lineHeight: 1.6 }}>
          Terms, conditions, and policies for residing at Metro Plus Hostel.
        </p>
      </header>

      <section className="detailed-content" style={{ maxWidth: '800px', margin: '0 auto', padding: '0 2rem' }}>
        <div className="detailed-content__inner">
          <h2 style={{ fontFamily: 'var(--font-serif, serif)', fontSize: '1.75rem', fontWeight: 400, marginTop: '2rem', marginBottom: '1rem' }}>1. Terms of Residence</h2>
          <p className="detailed-content__text" style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '1.5rem' }}>
            By accepting accommodation at Metro Plus Hostel, you agree to abide by all the rules and regulations outlined in this agreement. The management reserves the right to terminate residency for repeated violations of these terms.
          </p>

          <h2 style={{ fontFamily: 'var(--font-serif, serif)', fontSize: '1.75rem', fontWeight: 400, marginTop: '2rem', marginBottom: '1rem' }}>2. Payments and Fees</h2>
          <p className="detailed-content__text" style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '1.5rem' }}>
            All accommodation fees must be paid in full prior to check-in, unless a specific payment plan has been arranged and approved by management. Failure to settle outstanding balances may result in late fees and access restrictions.
          </p>

          <h2 style={{ fontFamily: 'var(--font-serif, serif)', fontSize: '1.75rem', fontWeight: 400, marginTop: '2rem', marginBottom: '1rem' }}>3. Conduct and Behavior</h2>
          <p className="detailed-content__text" style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '1.5rem' }}>
            Residents are expected to conduct themselves in a manner that is respectful to fellow residents and staff. Noise levels must be kept to a minimum during designated quiet hours. Any form of harassment, discrimination, or illegal activity will not be tolerated.
          </p>
          
          <h2 style={{ fontFamily: 'var(--font-serif, serif)', fontSize: '1.75rem', fontWeight: 400, marginTop: '2rem', marginBottom: '1rem' }}>4. Facility Usage</h2>
          <p className="detailed-content__text" style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '1.5rem' }}>
            Residents are responsible for maintaining the cleanliness of their rooms and shared spaces. Any damages to hostel property will be charged to the responsible resident's account.
          </p>
        </div>
      </section>
    </div>
  );
}

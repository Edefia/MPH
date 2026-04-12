import React from 'react';

export default function FacilitiesPage() {
  return (
    <div className="facilities-page" style={{ paddingBottom: '4rem' }}>
      <header className="page-header" style={{ textAlign: 'center', padding: '6rem 2rem 3rem' }}>
        <span className="page-header__label" style={{ display: 'block', fontSize: '0.75rem', letterSpacing: '0.2em', color: 'var(--gold, #B89C57)', marginBottom: '1rem', fontWeight: 600 }}>AMENITIES</span>
        <h1 className="page-header__title" style={{ fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 400, color: 'var(--text-primary)', margin: 0, lineHeight: 1.1 }}>Our Facilities</h1>
        <p className="page-header__desc" style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '1.5rem auto 0', fontSize: '1.125rem', lineHeight: 1.6 }}>
          Experience world-class amenities designed for your academic and personal success.
        </p>
      </header>

      <section className="detailed-content" style={{ maxWidth: '800px', margin: '0 auto', padding: '0 2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
          <div style={{ padding: '2rem', border: '1px solid var(--border-neutral, #eee)', borderRadius: '8px', textAlign: 'center' }}>
            <h3 style={{ fontFamily: 'var(--font-serif, serif)', color: 'var(--text-primary)', fontSize: '1.25rem', marginBottom: '1rem' }}>High-Speed Wi-Fi</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Uninterrupted connectivity throughout the campus.</p>
          </div>
          <div style={{ padding: '2rem', border: '1px solid var(--border-neutral, #eee)', borderRadius: '8px', textAlign: 'center' }}>
            <h3 style={{ fontFamily: 'var(--font-serif, serif)', color: 'var(--text-primary)', fontSize: '1.25rem', marginBottom: '1rem' }}>24/7 Security</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Round-the-clock surveillance and manned security for your peace of mind.</p>
          </div>
          <div style={{ padding: '2rem', border: '1px solid var(--border-neutral, #eee)', borderRadius: '8px', textAlign: 'center' }}>
            <h3 style={{ fontFamily: 'var(--font-serif, serif)', color: 'var(--text-primary)', fontSize: '1.25rem', marginBottom: '1rem' }}>Study Lounges</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Quiet, comfortable spaces dedicated to focused academic work.</p>
          </div>
          <div style={{ padding: '2rem', border: '1px solid var(--border-neutral, #eee)', borderRadius: '8px', textAlign: 'center' }}>
            <h3 style={{ fontFamily: 'var(--font-serif, serif)', color: 'var(--text-primary)', fontSize: '1.25rem', marginBottom: '1rem' }}>Fitness Center</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Fully equipped gym to help you stay physically active.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

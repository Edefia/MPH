import { type ReactNode, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import { useCart } from '@/hooks/useCart';
import './GenericInfoPage.css';

interface GenericInfoPageProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  seoDescription?: string;
}

export default function GenericInfoPage({ title, subtitle, children, seoDescription }: GenericInfoPageProps) {
  const { openCart } = useCart();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <SEO 
        title={`${title} — Metro Kitchen`} 
        description={seoDescription || `Learn more about ${title} at Metro Kitchen.`} 
      />
      <Navbar onBookClick={openCart} />
      
      <main className="info-page">
        <section className="info-hero">
          <div className="info-hero__overlay" />
          <div className="info-hero__content">
            <p className="info-hero__subtitle">METRO KITCHEN</p>
            <h1 className="info-hero__title">{title}</h1>
            {subtitle && <p className="info-hero__tagline">{subtitle}</p>}
          </div>
        </section>

        <section className="info-content container-wide">
          <div className="info-content__inner">
            {children}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

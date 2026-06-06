import { VENUE_INFO } from '@/constants/venueInfo';
import SEO, { RESTAURANT_SCHEMA } from '@/components/seo/SEO';
import api from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { Store } from 'lucide-react';

import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Hero from '@/components/sections/Hero';
import Introduction from '@/components/sections/Introduction';
import Signature from '@/components/sections/Signature';
import Highlights from '@/components/sections/Highlights';
import Atmosphere from '@/components/sections/Atmosphere';
// import BackNav from '@/components/sections/BackNav';
import MenuPreview from '@/components/sections/MenuPreview';

// New sections
import AffordableDining from '@/components/sections/AffordableDining';
import MenuShowcase from '@/components/sections/MenuShowcase';
import CallToOrder from '@/components/sections/CallToOrder';
import GhanaianDishes from '@/components/sections/GhanaianDishes';
import WhyChooseUs from '@/components/sections/WhyChooseUs';
import LocationMap from '@/components/sections/LocationMap';


export default function HomePage() {
  const venue = VENUE_INFO;

  const { data: statusData } = useQuery({
    queryKey: ['restaurant-status'],
    queryFn: async () => {
      const res = await api.get('/restaurant/status');
      return res.data.data.isOpen;
    },
    refetchInterval: 60000,
  });

  const isRestaurantOpen = statusData ?? true;

  return (
    <>
      <SEO
        canonical="/"
        ogType="restaurant"
        jsonLd={RESTAURANT_SCHEMA}
      />
      <Navbar />

      <main>
        <Hero
          name={venue.name}
          tagline={venue.tagline}
          heroImage={venue.images.hero}
        />

        {!isRestaurantOpen && (
          <div className="container-wide" style={{ padding: '24px 20px 0' }}>
            <div style={{ background: 'var(--bg-error, #fef2f2)', color: 'var(--text-error, #dc2626)', padding: '16px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid #f87171' }}>
              <Store size={24} />
              <div>
                <strong style={{ display: 'block', fontSize: '1.1rem', marginBottom: '4px' }}>Currently Closed</strong>
                <p style={{ margin: 0 }}>Metro Kitchen is not accepting orders right now. You can browse our menu, but ordering is temporarily disabled.</p>
              </div>
            </div>
          </div>
        )}

        <Introduction
          heading="Good Food, Local Roots"
          description="Welcome to METRO Kitchen! We're here to serve you the best Ghanaian dishes using fresh ingredients and recipes that have been in our families for years. Whether you're here for lunch or ordering for home, we make sure every plate is made with care and lots of flavor."
          instagramUrl="https://www.instagram.com/"
        />

        <MenuPreview />

        <AffordableDining />
        
        <MenuShowcase />
        
        <CallToOrder />

        <GhanaianDishes />

        <WhyChooseUs />

        <LocationMap />

        <Signature
          image={venue.images.featured[0]}
          cuisine={venue.cuisine}
          experience={venue.experience}
          specialty={venue.specialty}
          hours={venue.hours}
          phone={venue.contact.phone}
          email={venue.contact.email}
        />

        <Highlights highlights={venue.highlights} />
        
        <Atmosphere
          image={venue.images.gallery[0]}
          alt={`${venue.name} — dining atmosphere`}
        />

        {/* <BackNav /> */}
      </main>

      <Footer />
    </>
  );
}

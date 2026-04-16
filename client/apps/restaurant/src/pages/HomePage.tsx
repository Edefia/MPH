import { useState } from 'react';
import { useVenue } from '@/hooks/useVenues';

import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Hero from '@/components/sections/Hero';
import Introduction from '@/components/sections/Introduction';
import MenuPreview from '@/components/sections/MenuPreview';
import Signature from '@/components/sections/Signature';
import Highlights from '@/components/sections/Highlights';
import Atmosphere from '@/components/sections/Atmosphere';
import BackNav from '@/components/sections/BackNav';
import BookingModal from '@/components/ui/BookingModal';

export default function HomePage() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const { data: venue, isLoading, isError } = useVenue('asana-bar-kitchen');

  if (isLoading) {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FAF8F5', color: '#2C2C2C' }}>Loading experience...</div>;
  }

  if (isError || !venue) {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FAF8F5', color: '#2C2C2C' }}>Failed to load experience.</div>;
  }

  return (
    <>
      <Navbar onBookClick={() => setBookingOpen(true)} />

      <main>
        <Hero
          name={venue.name}
          tagline={venue.tagline}
          heroImage={venue.images.hero}
          onBookClick={() => setBookingOpen(true)}
        />

        <Introduction
          heading="A Symphony of Ghanaian Flavors"
          description={`Welcome to Metro Kitchen, an exclusive culinary destination by Metro Plus Hostel, where the rich traditions of authentic Ghanaian cuisine meet modern luxury.\n\nOur Kitchen Cooks crafts each dish with meticulous attention, harmonizing local ingredients and time-honored recipes with contemporary techniques. We deliver not just a meal, but an unforgettable dining experience.`}
          instagramUrl="https://www.instagram.com/"
        />

        <MenuPreview />

        <Signature
          image={venue.images.featured[0]}
          cuisine={venue.cuisine}
          style={venue.style}
          dressCode={venue.dressCode}
          hours={venue.hours}
          phone={venue.contact.phone}
          email={venue.contact.email}
          onBookClick={() => setBookingOpen(true)}
        />

        <Highlights highlights={venue.highlights} />

        <Atmosphere
          image={venue.images.gallery[0]}
          alt={`${venue.name} — dining atmosphere`}
        />

        <BackNav />
      </main>

      <Footer />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        venueName={venue.name}
      />
    </>
  );
}

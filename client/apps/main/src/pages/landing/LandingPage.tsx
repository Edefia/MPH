import LandingHero from './sections/LandingHero';
import LandingAbout from './sections/LandingAbout';
import LandingFacilities from './sections/LandingFacilities';
import LandingRooms from './sections/LandingRooms';
import LandingGallery from './sections/LandingGallery';
import LandingContact from './sections/LandingContact';
import SEO, { HOSTEL_SCHEMA, FAQ_SCHEMA } from '@/components/seo/SEO';

export default function LandingPage() {
  return (
    <>
      <SEO
        canonical="/"
        ogType="website"
        jsonLd={[HOSTEL_SCHEMA, FAQ_SCHEMA]}
      />
      <LandingHero heroImage="https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299364/mph_assets/hero.jpg" />
      <LandingAbout />
      <LandingFacilities />
      <LandingRooms />
      <LandingGallery />
      <LandingContact />
    </>
  );
}

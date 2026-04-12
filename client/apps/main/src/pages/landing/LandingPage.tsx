import LandingHero from './sections/LandingHero';
import LandingAbout from './sections/LandingAbout';
import LandingFacilities from './sections/LandingFacilities';
import LandingRooms from './sections/LandingRooms';
import LandingGallery from './sections/LandingGallery';
import LandingContact from './sections/LandingContact';

export default function LandingPage() {
  return (
    <>
      <LandingHero heroImage="/images/hero.jpg" />
      <LandingAbout />
      <LandingFacilities />
      <LandingRooms />
      <LandingGallery />
      <LandingContact />
    </>
  );
}

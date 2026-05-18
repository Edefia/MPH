import GenericInfoPage from './GenericInfoPage';

export default function AboutPage() {
  return (
    <GenericInfoPage 
      title="About Us" 
      subtitle="Discover the story behind Metro Kitchen."
    >
      <h2>Our Story</h2>
      <p>
        Founded in the heart of UCC Amamoma, Metro Kitchen was born out of a profound love for authentic Ghanaian cuisine. We believe that food is more than just sustenance; it is a celebration of culture, heritage, and community.
      </p>
      <p>
        Our culinary team is dedicated to preserving traditional recipes passed down through generations while presenting them with modern luxury and unmatched hygiene standards.
      </p>

      <h2>Our Mission</h2>
      <p>
        To provide students, faculty, and residents with an unforgettable dining experience, combining the rich, smoky flavors of authentic local dishes with a premium, relaxing atmosphere.
      </p>
      
      <h2>Why Metro Kitchen?</h2>
      <ul>
        <li>Premium ingredients sourced fresh from local markets daily.</li>
        <li>Exceptional culinary hygiene and food safety standards.</li>
        <li>A luxurious, dark-themed ambiance for dine-in guests.</li>
        <li>Fast, reliable, and warm delivery service straight to your hostel or room.</li>
      </ul>
    </GenericInfoPage>
  );
}

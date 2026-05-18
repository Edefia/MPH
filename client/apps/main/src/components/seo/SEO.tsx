import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogType?: string;
  ogImage?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const SITE_NAME = 'Metro Plus Hostel';
const DEFAULT_TITLE = 'Metro Plus Hostel | Premium Student Hostel in UCC Amamoma, Cape Coast';
const DEFAULT_DESCRIPTION =
  'Metro Plus Hostel is a luxury student hostel near UCC, Amamoma, Cape Coast. Premium rooms, 24/7 security, high-speed Wi-Fi, study lounges, and an on-site restaurant. Book your room today.';
const DEFAULT_IMAGE = 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129163/metro-plus/restaurant/migrated/arfkx1upwbwd3tc6i0qq.jpg';
const BASE_URL = 'https://metroplushostel.com';

export default function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords = 'Metro Plus Hostel, UCC hostel, Amamoma hostel, student accommodation Cape Coast, luxury hostel Ghana, hostel near UCC, Cape Coast student housing, premium hostel Ghana, Metro Plus',
  canonical,
  ogType = 'website',
  ogImage = DEFAULT_IMAGE,
  noIndex = false,
  jsonLd,
}: SEOProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
  const canonicalUrl = canonical ? `${BASE_URL}${canonical}` : undefined;

  return (
    <Helmet>
      {/* Primary Meta */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content="Metro Plus Hostel" />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      {!noIndex && <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      {/* Geographic */}
      <meta name="geo.region" content="GH-CP" />
      <meta name="geo.placename" content="Cape Coast, Ghana" />
      <meta name="geo.position" content="5.1115;-1.2915" />
      <meta name="ICBM" content="5.1115, -1.2915" />

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={ogType} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Metro Plus Hostel — Premium Student Living" />
      <meta property="og:locale" content="en_GH" />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content="Metro Plus Hostel — Premium Student Living" />

      {/* JSON-LD Structured Data */}
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(Array.isArray(jsonLd) ? jsonLd : jsonLd)}
        </script>
      )}
    </Helmet>
  );
}

/**
 * Pre-built JSON-LD schemas
 */
export const HOSTEL_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'LodgingBusiness',
  name: 'Metro Plus Hostel',
  alternateName: 'Metro Plus Student Hostel',
  description: DEFAULT_DESCRIPTION,
  image: DEFAULT_IMAGE,
  url: BASE_URL,
  telephone: '+233551234567',
  email: 'info@metroplushostel.com',
  priceRange: '₵₵',
  currenciesAccepted: 'GHS',
  checkinTime: '08:00',
  checkoutTime: '12:00',
  starRating: {
    '@type': 'Rating',
    ratingValue: '4',
  },
  amenityFeature: [
    { '@type': 'LocationFeatureSpecification', name: 'High-Speed Wi-Fi', value: true },
    { '@type': 'LocationFeatureSpecification', name: '24/7 Security', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Study Lounges', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'On-Site Restaurant', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Fitness Center', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'CCTV Surveillance', value: true },
  ],
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Old Casa Deropa Building, UCC Campus',
    addressLocality: 'Amamoma',
    addressRegion: 'Central Region',
    addressCountry: 'GH',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 5.1115,
    longitude: -1.2915,
  },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.8',
    reviewCount: '185',
    bestRating: '5',
  },
  sameAs: [
    'https://www.instagram.com/metroplushostel',
    'https://www.facebook.com/metroplushostel',
  ],
};

export const ABOUT_PAGE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'About Metro Plus Hostel',
  description: 'Learn about Metro Plus Hostel — our mission, vision, and commitment to providing premium student accommodation near the University of Cape Coast.',
  url: `${BASE_URL}/about`,
  mainEntity: {
    '@type': 'Organization',
    name: 'Metro Plus Hostel',
    description: 'Premium student hostel facility near UCC, offering luxury accommodation with modern amenities.',
    foundingLocation: {
      '@type': 'Place',
      name: 'Amamoma, Cape Coast',
    },
  },
};

export const CONTACT_PAGE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: 'Contact Metro Plus Hostel',
  description: 'Get in touch with Metro Plus Hostel for room bookings, inquiries, and support.',
  url: `${BASE_URL}/contact`,
  mainEntity: {
    '@type': 'Organization',
    name: 'Metro Plus Hostel',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+233551234567',
      email: 'info@metroplushostel.com',
      contactType: 'customer service',
      availableLanguage: ['English'],
      areaServed: 'GH',
    },
  },
};

export const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Where is Metro Plus Hostel located?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Metro Plus Hostel is located at the Old Casa Deropa Building near the University of Cape Coast (UCC) campus in Amamoma, Cape Coast, Central Region, Ghana.',
      },
    },
    {
      '@type': 'Question',
      name: 'What amenities does Metro Plus Hostel offer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Metro Plus Hostel offers high-speed enterprise Wi-Fi, 24/7 security with CCTV surveillance, study lounges, a fitness center, an on-site restaurant (Metro Kitchen), and premium furnished rooms.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I book a room at Metro Plus Hostel?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can book a room by contacting us via email at info@metroplushostel.com or by phone at +233 (0) 55 123 4567. Visit our website to explore available room types.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does Metro Plus Hostel have a restaurant?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! Metro Kitchen is our on-site restaurant serving authentic Ghanaian dishes including Jollof Rice, Waakye, Fufu, Banku & Tilapia. You can order online for delivery, pickup, or dine-in.',
      },
    },
  ],
};

export const BREADCRUMB_SCHEMA = (items: { name: string; url: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: `${BASE_URL}${item.url}`,
  })),
});

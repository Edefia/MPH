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

const SITE_NAME = 'Metro Kitchen';
const DEFAULT_TITLE = 'Metro Kitchen | Best Ghanaian Food in UCC Amamoma | Order Online';
const DEFAULT_DESCRIPTION =
  'Metro Kitchen is the top-rated restaurant in UCC, Amamoma, Cape Coast, serving authentic and affordable Ghanaian cuisine. We specialize in rich, smoky Jollof rice, traditional Waakye, authentic Fufu, Banku, and grilled Tilapia. Order online for fast food delivery around the University of Cape Coast campus, convenient pickup, or a dine-in experience. We prioritize fresh, locally-sourced ingredients, hygienic preparation, and affordable dining for students and locals alike.';
const DEFAULT_IMAGE = 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129148/metro-plus/restaurant/migrated/xp1v6mbmoaperoid8lcb.jpg';
const BASE_URL = 'https://metropluskitchen.com';

export default function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords = 'Metro Plus Kitchen, Metro Kitchen, best Ghanaian food UCC, Amamoma restaurant Cape Coast, University of Cape Coast food delivery, authentic Jollof rice Ghana, Waakye delivery, Fufu and light soup, Banku and grilled Tilapia, order food online Cape Coast, affordable student meals UCC, Metro Plus Hostel restaurant, premium dining Cape Coast, fast food delivery Ghana',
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
      <meta property="og:image:alt" content="Metro Kitchen — Authentic Ghanaian Cuisine" />
      <meta property="og:locale" content="en_GH" />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content="Metro Kitchen — Authentic Ghanaian Cuisine" />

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
 * Pre-built JSON-LD schemas for common page types
 */
export const RESTAURANT_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: 'Metro Plus Kitchen',
  alternateName: 'METRO Kitchen at Metro Plus Hostel',
  description: DEFAULT_DESCRIPTION,
  image: DEFAULT_IMAGE,
  url: BASE_URL,
  telephone: '+233242771588',
  email: 'contact@metropluskitchen.com',
  servesCuisine: ['Ghanaian', 'West African', 'African'],
  priceRange: '₵₵',
  currenciesAccepted: 'GHS',
  paymentAccepted: 'Cash, Mobile Money',
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '12:00',
    closes: '00:00',
  },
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
  hasMenu: `${BASE_URL}/menu`,
  acceptsReservations: 'True',
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.8',
    reviewCount: '245',
    bestRating: '5',
  },
  sameAs: [
    'https://www.instagram.com/metrokitchen_gh',
    'https://www.facebook.com/metrokitchen',
  ],
};

export const MENU_PAGE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Menu',
  name: 'Metro Plus Kitchen Full Menu',
  description: 'Browse our complete menu of authentic Ghanaian dishes — Premium Smoky Jollof Rice, traditional Waakye, Fufu, Banku & Tilapia, and more. Order online for instant delivery or convenient pickup in UCC Amamoma.',
  url: `${BASE_URL}/menu`,
  hasMenuSection: [
    {
      '@type': 'MenuSection',
      name: 'Main Dishes',
      description: 'Signature Ghanaian main courses',
    },
    {
      '@type': 'MenuSection',
      name: 'Rice Dishes',
      description: 'Our famous Smoky Jollof and other rice favourites',
    },
  ],
  inLanguage: 'en',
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

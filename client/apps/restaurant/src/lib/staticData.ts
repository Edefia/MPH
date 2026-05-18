const heroImg = 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129141/metro-plus/restaurant/migrated/h6sj2jqd6szclvn2gphv.png';
const diningImg = 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129143/metro-plus/restaurant/migrated/sqnnpxdiucejv49z6cw9.jpg';
const barImg = 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129144/metro-plus/restaurant/migrated/xrvvqi6zpfkwlv1gyvpc.jpg';
const interiorImg = 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129145/metro-plus/restaurant/migrated/h8yhpczyuu9mg6bluizo.jpg';
const dailyDishImg = 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129147/metro-plus/restaurant/migrated/dsvrwsqjnhdzntsjgkzy.jpg';

import type { Venue } from '@/types/venue';

/**
 * Static venue data for demo / fallback when API is unavailable.
 * This mirrors the CMS Venue model and will be replaced by API data in production.
 */
export const defaultVenue: Venue = {
  id: 'metro-plus-kitchen',
  name: 'METRO Kitchen',
  slug: 'metro-plus-kitchen',
  tagline: 'Crafted with the finest local ingredients, enjoy savoury flavours and signature cocktails from our authentic Ghanaian restaurant and bar.',
  description: `Relish a taste of Ghanaian-inspired cuisine, crafted with the finest local ingredients for a truly indulgent dining experience at METRO Kitchen.

Whether you are looking to enjoy signature cocktails by our mixologists or savour bold flavours from our à la carte menu, the METRO Kitchen sets the tone for an indulgent gourmet journey at Metro Plus Hotel.

Designed to elevate your dining experience, the elegant bar offers a 360-degree seating option around its pristine marble counter that will enable you enjoy it up close while the creativity and flair of our seasoned mixologists are at their best. With splendid views of the lush gardens and cascading water fountain, the outdoor restaurant offers a refined take on Ghanaian adventure at its finest.

Embrace a unique dining experience.`,
  cuisine: 'Ghanaian cuisine',
  style: 'À la carte',
  dressCode: 'Smart Casual',
  experience: 'Indulgent Dining',
  specialty: 'Authentic Ghanaian Flavours',
  hours: 'Mon – Sun 12:00 – 00:00',
  contact: {
    phone: '+233 242 436 011',
    email: 'reservation@metroplushotel.com',
  },
  images: {
    hero: heroImg,
    gallery: [interiorImg, barImg, diningImg],
    featured: [barImg, diningImg],
  },
  menuUrl: '#',
  reservationLink: '#',
  highlights: [
    {
      title: 'Indulgent Flavours',
      description: 'Indulge in the most exquisite and hand-picked selection of Ghanaian delicacies crafted with the finest ingredients.',
      image: diningImg,
    },
    {
      title: 'Daily Dish',
      description: 'Discover our chef\'s daily special — a curated selection that changes with the seasons.',
      image: dailyDishImg,
    },
  ],
  isActive: true,
};

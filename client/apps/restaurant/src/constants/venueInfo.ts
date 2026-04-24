import type { Venue } from '../types/venue';

export const VENUE_INFO: Venue = {
  id: 'metro-plus-kitchen', // Managed locally as it is static
  name: 'Metro Kitchen',
  slug: 'metro-plus-kitchen',
  tagline: 'Enjoy your favorite local meals made with fresh ingredients and a lot of love. Good food, good vibes, and a place that feels like home',
  description: `Welcome to Metro Kitchen! Our menu is carefully curated to offer you a delightful dining experience with the best of Ghanaian cuisine.

Whether you are craving the comfort of traditional Fufu, the rich taste of authentic Waakye, or our special Banku and Tilapia, Metro Kitchen sets the perfect tone for an indulgent gourmet journey.

Conveniently located at UCC, Amamoma, inside the Metro Plus Hostel (Old Casa Deropa Building), our restaurant offers premium, middle-class elegance where comfort meets culinary excellence. Enjoy splendid views and a vibrant atmosphere as you explore our local favorites.

Embrace a unique dining experience where every meal is special.`,
  cuisine: 'Home-style Ghanaian',
  experience: 'Casual & Comforting',
  specialty: 'Smoky Jollof & Waakye',
  hours: 'All Day Dining (12pm - 12am)',
  contact: {
    phone: '0242771588', // Call to order / WhatsApp
    email: 'kitchen@metroplushotel.com',
  },
  images: {
    hero: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776990288/hero1_r22xer.jpg',
    gallery: [
      'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303796/metro-plus/restaurant/assets/lwzpogjoijcmxjvy9zil.jpg',
      'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303758/metro-plus/restaurant/assets/chfwejnoknfaxryte2ub.jpg',
      'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303786/metro-plus/restaurant/assets/pz5mhfjcj3stjbnc0agf.jpg'
    ],
    featured: [
      'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776797474/logo_mt61db.jpg',
      'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303758/metro-plus/restaurant/assets/chfwejnoknfaxryte2ub.jpg'
    ],
  },
  menuUrl: '/menu',
  reservationLink: '#',
  highlights: [
    {
      title: 'Our Famous Smoky Jollof',
      description: 'Our Jollof rice is cooked with fresh ginger, garlic, and rich tomato sauce for that authentic smoky flavor you love.',
      image: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303758/metro-plus/restaurant/assets/chfwejnoknfaxryte2ub.jpg',
    },
    {
      title: 'Jollof Rice with Chicken',
      description: 'Enjoy large, fresh Tilapia grilled to perfection and served with hot, soft Banku and our special pepper sauce.',
      image: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776790014/jollof_z1rjfw.jpg',
    },
  ],
  isActive: true,
};

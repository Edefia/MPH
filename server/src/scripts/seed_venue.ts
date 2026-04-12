import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Venue } from '../modules/restaurant/venue.model.js';
import { logger } from '../shared/utils/logger.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

const seedVenue = async () => {
  if (!MONGODB_URI) {
    logger.error('MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    logger.info('Connected to MongoDB');

    const venueData = {
      name: 'METRO PLUS Kitchen',
      slug: 'metro-plus-kitchen',
      tagline: 'Crafted with the finest local ingredients, enjoy savoury flavours and signature cocktails from our Asian-fusion restaurant and bar.',
      description: `Relish a taste of Asian-inspired cuisine, crafted with the finest local ingredients for a truly indulgent dining experience at METRO PLUS Kitchen.

Whether you are looking to enjoy signature cocktails by our mixologists or savour bold flavours from our à la carte menu, the METRO PLUS Kitchen sets the tone for an indulgent gourmet journey at Metro Plus Hotel.

Designed to elevate your dining experience, the elegant bar offers a 360-degree seating option around its pristine marble counter that will enable you enjoy it up close while the creativity and flair of our seasoned mixologists are at their best. With splendid views of the lush gardens and cascading water fountain, the outdoor restaurant offers a refined take on Asian-fusion adventure at its finest.

Embrace a unique dining experience.`,
      cuisine: 'Asian fusion',
      style: 'À la carte',
      dressCode: 'Smart Casual',
      hours: 'Mon – Sun 12:00 – 00:00',
      contact: {
        phone: '+233 242 436 011',
        email: 'reservation@metroplushotel.com',
      },
      images: {
        hero: '/assets/images/hero.png',
        gallery: ['/assets/images/interior.png', '/assets/images/bar.png', '/assets/images/dining.png'],
        featured: ['/assets/images/bar.png', '/assets/images/dining.png'],
      },
      menuUrl: '#',
      reservationLink: '#',
      highlights: [
        {
          title: 'Indulgent Flavours',
          description: 'Indulge in the most exquisite and hand-picked selection of Asian-fusion delicacies crafted with the finest ingredients.',
          image: '/assets/images/dining.png',
        },
        {
          title: 'Daily Dish',
          description: 'Discover our chef\'s daily special — a curated selection that changes with the seasons.',
          image: '/assets/images/daily_dish.png',
        },
      ],
      isActive: true,
    };

    // Upsert the venue
    const updated = await Venue.findOneAndUpdate(
      { slug: venueData.slug },
      venueData,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    logger.info(`Successfully seeded venue: ${updated.name}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error('Error seeding venue:', error);
    process.exit(1);
  }
};

seedVenue();

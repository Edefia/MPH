import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { MenuCategory } from '../modules/restaurant/restaurant.model.js';
import { logger } from '../shared/utils/logger.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

const seedCategories = async () => {
  if (!MONGODB_URI) {
    logger.error('MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    logger.info('Connected to MongoDB');

    const categories = [
      { name: 'Starters', description: 'Begin your meal with these amazing appetizers.', sortOrder: 1 },
      { name: 'Main Course', description: 'Hearty and fulfilling main dishes.', sortOrder: 2 },
      { name: 'Desserts', description: 'Sweet treats to end your perfect meal.', sortOrder: 3 },
      { name: 'Signature Cocktails', description: 'Our mixologist specials.', sortOrder: 4 },
      { name: 'Beverages', description: 'Refreshing drinks and sodas.', sortOrder: 5 }
    ];

    for (const cat of categories) {
      await MenuCategory.findOneAndUpdate(
        { name: cat.name },
        cat,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    logger.info('Successfully seeded menu categories');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error('Error seeding categories:', error);
    process.exit(1);
  }
};

seedCategories();

import 'dotenv/config';
import mongoose, { Schema } from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';

// Configure new Cloudinary (from updated .env)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const OLD_CLOUD_NAME = 'do1cb5bg0';
const URL_REGEX = new RegExp(`https://res\\.cloudinary\\.com/${OLD_CLOUD_NAME}/image/upload/[^\\s'"]+`, 'g');

const urlMap = new Map<string, string>();

async function uploadToNewCloudinary(oldUrl: string): Promise<string> {
  if (urlMap.has(oldUrl)) return urlMap.get(oldUrl)!;
  
  console.log(`Uploading ${oldUrl} ...`);
  try {
    const result = await cloudinary.uploader.upload(oldUrl, {
      folder: 'metro-plus/restaurant/migrated',
      resource_type: 'image',
    });
    console.log(`Success -> ${result.secure_url}`);
    urlMap.set(oldUrl, result.secure_url);
    return result.secure_url;
  } catch (err: any) {
    console.error(`Failed to upload ${oldUrl}:`, err.message);
    return oldUrl; // Fallback
  }
}

// ─── Local Mongoose Models ──────────────────────────────
const menuItemSchema = new Schema({
  name: { type: String },
  image: { type: String, default: '' },
}, { strict: false });
const MenuItem = mongoose.model('MenuItem', menuItemSchema);

const menuCategorySchema = new Schema({
  name: { type: String },
  image: { type: String, default: '' },
}, { strict: false });
const MenuCategory = mongoose.model('MenuCategory', menuCategorySchema);

const venueSchema = new Schema({
  name: { type: String },
  images: { type: Schema.Types.Mixed },
}, { strict: false });
const Venue = mongoose.model('Venue', venueSchema);

async function migrateDatabase() {
  console.log('--- Migrating Database ---');
  
  // 1. Menu Items
  const items = await MenuItem.find();
  for (const item of items) {
    let updated = false;
    if (item.get('image') && item.get('image').includes(OLD_CLOUD_NAME)) {
      item.set('image', await uploadToNewCloudinary(item.get('image')));
      updated = true;
    }
    if (updated) {
      await item.save();
      console.log(`Updated MenuItem: ${item.get('name')}`);
    }
  }

  // 2. Categories
  const categories = await MenuCategory.find();
  for (const cat of categories) {
    if (cat.get('image') && cat.get('image').includes(OLD_CLOUD_NAME)) {
      cat.set('image', await uploadToNewCloudinary(cat.get('image')));
      await cat.save();
      console.log(`Updated Category: ${cat.get('name')}`);
    }
  }

  // 3. Venues
  const venues = await Venue.find();
  for (const venue of venues) {
    let updated = false;
    const images = venue.get('images');
    if (images) {
      if (images.hero && images.hero.includes(OLD_CLOUD_NAME)) {
        images.hero = await uploadToNewCloudinary(images.hero);
        updated = true;
      }
      if (images.gallery) {
        for (let i = 0; i < images.gallery.length; i++) {
          if (images.gallery[i].includes(OLD_CLOUD_NAME)) {
            images.gallery[i] = await uploadToNewCloudinary(images.gallery[i]);
            updated = true;
          }
        }
      }
      if (images.featured) {
        for (let i = 0; i < images.featured.length; i++) {
          if (images.featured[i].includes(OLD_CLOUD_NAME)) {
            images.featured[i] = await uploadToNewCloudinary(images.featured[i]);
            updated = true;
          }
        }
      }
    }
    if (updated) {
      venue.set('images', images);
      venue.markModified('images');
      await venue.save();
      console.log(`Updated Venue: ${venue.get('name')}`);
    }
  }
}

async function migrateFiles() {
  console.log('--- Migrating Frontend Files ---');
  const filesToScan = [
    '../client/apps/restaurant/src/lib/staticData.ts',
    '../client/apps/restaurant/src/constants/venueInfo.ts',
    '../client/apps/restaurant/src/components/seo/SEO.tsx',
    '../client/apps/restaurant/src/components/sections/CallToOrder.tsx',
    '../client/apps/restaurant/src/components/sections/SpecialOffers.tsx',
    '../client/apps/restaurant/src/components/sections/GhanaianDishes.tsx',
    '../client/apps/restaurant/src/components/sections/AffordableDining.tsx',
    '../client/apps/restaurant/src/components/ui/LazyImage.tsx',
    '../client/apps/restaurant/index.html',
    '../client/apps/main/src/components/seo/SEO.tsx',
    '../client/apps/main/src/pages/landing/LandingPage.tsx',
    '../client/apps/main/src/pages/landing/sections/LandingGallery.tsx',
    '../client/apps/main/src/pages/landing/sections/LandingRooms.tsx',
    '../client/apps/main/index.html',
  ];

  for (const relPath of filesToScan) {
    const absPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(absPath)) {
      console.log(`Skipping (not found): ${relPath}`);
      continue;
    }

    let content = fs.readFileSync(absPath, 'utf8');
    const matches = content.match(URL_REGEX);
    
    if (matches && matches.length > 0) {
      console.log(`Found ${matches.length} matches in ${relPath}`);
      // Deduplicate
      const uniqueUrls = [...new Set(matches)];
      
      for (const oldUrl of uniqueUrls) {
        const newUrl = await uploadToNewCloudinary(oldUrl);
        // Replace all occurrences safely without regex issues with special chars
        content = content.split(oldUrl).join(newUrl);
      }

      fs.writeFileSync(absPath, content, 'utf8');
      console.log(`Updated file: ${relPath}`);
    }
  }
}

async function run() {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) throw new Error('MONGODB_URI not found in .env');
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB.');
    
    await migrateDatabase();
    await migrateFiles();
    
    console.log('Migration Complete!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

run();

import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema({ name: String, image: String, imagePublicId: String }, { strict: false });
const MenuItem = mongoose.model('MenuItem', menuItemSchema);

const categorySchema = new mongoose.Schema({ name: String, image: String }, { strict: false });
const MenuCategory = mongoose.model('MenuCategory', categorySchema);

const decode = (s: any) => typeof s === 'string' ? s.replace(/&#x2F;/g, '/') : s;

async function run() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI not defined');
    
    await mongoose.connect(uri);
    console.log('Connected to MongoDB for repair...');

    const items = await MenuItem.find({ $or: [{ image: /&#x2F;/ }, { imagePublicId: /&#x2F;/ }] });
    console.log(`Found ${items.length} items to repair.`);
    for (const item of items as any[]) {
      item.image = decode(item.image);
      item.imagePublicId = decode(item.imagePublicId);
      await item.save();
      console.log('Fixed item:', item.name);
    }

    const cats = await MenuCategory.find({ image: /&#x2F;/ });
    console.log(`Found ${cats.length} categories to repair.`);
    for (const cat of cats as any[]) {
      cat.image = decode(cat.image);
      await cat.save();
      console.log('Fixed category:', cat.name);
    }

    console.log('Cleanup complete.');
    process.exit(0);
  } catch (err: any) {
    console.error(err);
    process.exit(1);
  }
}

run();

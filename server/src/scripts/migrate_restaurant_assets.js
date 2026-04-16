const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const uploadImages = async () => {
  const imageDir = path.join(__dirname, '../../../../client/apps/restaurant/public/assets/images');
  const files = ['bar.png', 'daily_dish.png', 'dining.png', 'hero.png', 'interior.png'];

  const results = {};

  for (const file of files) {
    const filePath = path.join(imageDir, file);
    if (!fs.existsSync(filePath)) {
      console.error(`File not found: ${filePath}`);
      continue;
    }

    try {
      console.log(`Uploading ${file}...`);
      const res = await cloudinary.uploader.upload(filePath, {
        folder: 'metro-plus/restaurant/assets',
        resource_type: 'image',
      });
      console.log(`✅ Uploaded: ${res.secure_url}`);
      results[file] = res.secure_url;
    } catch (error) {
      console.error(`Failed to upload ${file}:`, error);
    }
  }

  console.log('\n--- UPLOAD RESULTS ---');
  console.log(JSON.stringify(results, null, 2));
};

uploadImages();

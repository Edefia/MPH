import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/environment.js';
import { logger } from './logger.js';

// ─── Configure Cloudinary ───────────────────────────────────

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

// ─── Types ──────────────────────────────────────────────────

export interface UploadResult {
  success: boolean;
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  error?: string;
}

export interface UploadOptions {
  folder?: string;
  transformation?: Array<Record<string, any>>;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

// ─── Upload from Buffer ─────────────────────────────────────

export async function uploadImage(
  fileBuffer: Buffer,
  options: UploadOptions = {}
): Promise<UploadResult> {
  const {
    folder = 'metro-plus/restaurant',
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 80,
  } = options;

  try {
    const result = await new Promise<any>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: options.transformation || [
            { width: maxWidth, height: maxHeight, crop: 'limit' },
            { quality, fetch_format: 'auto' },
          ],
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(fileBuffer);
    });

    logger.info(`☁️ Image uploaded: ${result.public_id}`);

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
    };
  } catch (error: any) {
    logger.error('Cloudinary upload error:', error);
    return {
      success: false,
      url: '',
      publicId: '',
      error: error.message || 'Image upload failed',
    };
  }
}

// ─── Upload from URL ────────────────────────────────────────

export async function uploadImageFromUrl(
  imageUrl: string,
  options: UploadOptions = {}
): Promise<UploadResult> {
  const {
    folder = 'metro-plus/restaurant',
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 80,
  } = options;

  try {
    const result = await cloudinary.uploader.upload(imageUrl, {
      folder,
      resource_type: 'image',
      transformation: options.transformation || [
        { width: maxWidth, height: maxHeight, crop: 'limit' },
        { quality, fetch_format: 'auto' },
      ],
    });

    logger.info(`☁️ Image uploaded from URL: ${result.public_id}`);

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
    };
  } catch (error: any) {
    logger.error('Cloudinary URL upload error:', error);
    return {
      success: false,
      url: '',
      publicId: '',
      error: error.message || 'Image upload from URL failed',
    };
  }
}

// ─── Delete Image ───────────────────────────────────────────

export async function deleteImage(publicId: string): Promise<boolean> {
  try {
    await cloudinary.uploader.destroy(publicId);
    logger.info(`☁️ Image deleted: ${publicId}`);
    return true;
  } catch (error) {
    logger.error('Cloudinary delete error:', error);
    return false;
  }
}

// ─── Get Optimized URL ──────────────────────────────────────

export function getOptimizedUrl(
  publicId: string,
  options: { width?: number; height?: number; quality?: number } = {}
): string {
  return cloudinary.url(publicId, {
    width: options.width || 600,
    height: options.height,
    crop: 'fill',
    quality: options.quality || 'auto',
    fetch_format: 'auto',
    secure: true,
  });
}

// ─── Multer Memory Storage (for Express routes) ─────────────

import multer from 'multer';

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, WebP, GIF) are allowed'));
    }
  },
});

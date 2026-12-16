import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

const isConfigured = Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/** Upload an image buffer (from Multer memory storage). Resolves to { url, publicId }. */
export function uploadImage(buffer, { folder = 'splitzy/bills' } = {}) {
  if (!isConfigured) return Promise.reject(new Error('Cloudinary is not configured'));
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (err, result) =>
        err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }),
    );
    stream.end(buffer);
  });
}

export function deleteImage(publicId) {
  if (!isConfigured) return Promise.resolve();
  return cloudinary.uploader.destroy(publicId);
}

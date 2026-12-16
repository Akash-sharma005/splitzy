import multer from 'multer';
import { ApiError } from '../lib/ApiError.js';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

// Memory storage: the buffer goes straight to Cloudinary, nothing touches disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.includes(file.mimetype)
      ? cb(null, true)
      : cb(ApiError.badRequest('Only JPEG, PNG, WebP or HEIC images are allowed')),
});

/** Expects multipart field name "bill". */
export const uploadBillImage = upload.single('bill');

import { withTransaction } from '../../config/db.js';
import { ApiError } from '../../lib/ApiError.js';
import { randomToken } from '../../lib/tokens.js';
import { Photo } from './photo.model.js';
import { User } from './user.model.js';

const isJpeg = (data) =>
  data?.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

/** Save a new profile photo in place of the old one. The app sends a small square JPEG. */
export async function savePhoto(userId, data) {
  if (!isJpeg(data)) throw ApiError.badRequest('Choose a photo', undefined, 'INVALID_PHOTO');
  const key = randomToken(24);
  return withTransaction(async (session) => {
    await Photo.findOneAndUpdate({ user: userId }, { key, data }, { upsert: true, session });
    return setAddress(userId, { avatarUrl: `/api/v1/photos/${key}` }, session);
  });
}

export async function removePhoto(userId) {
  return withTransaction(async (session) => {
    await Photo.deleteOne({ user: userId }, { session });
    return setAddress(userId, { $unset: { avatarUrl: 1 } }, session);
  });
}

export async function getPhoto(key) {
  const photo = await Photo.findOne({ key }).select('data');
  if (!photo) throw ApiError.notFound('Photo');
  return photo.data;
}

async function setAddress(userId, update, session) {
  const user = await User.findOneAndUpdate({ _id: userId, isDeleted: false }, update, {
    new: true,
    session,
  });
  if (!user) throw ApiError.notFound('User');
  return user;
}

import { withTransaction } from '../../config/db.js';
import { ApiError } from '../../lib/ApiError.js';
import { randomToken } from '../../lib/tokens.js';
import { Photo } from './photo.model.js';
import { User } from './user.model.js';

const MAX_SIDE = 1024; // the app sends 320

/**
 * Whether this is a JPEG of a sensible size. A small file can claim to be 60,000 pixels wide, and
 * would use up the memory of every friend's phone that shows it.
 */
function isSmallJpeg(data) {
  if (!data || data.length < 4 || data.readUInt16BE(0) !== 0xffd8) return false;
  // A JPEG is a row of parts: ff, the kind, the length. The part "start of frame" has the size.
  let at = 2;
  while (at + 9 <= data.length && data[at] === 0xff) {
    const kind = data[at + 1];
    const isFrame = kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind);
    if (isFrame) {
      const sides = [data.readUInt16BE(at + 5), data.readUInt16BE(at + 7)];
      return sides.every((side) => side > 0 && side <= MAX_SIDE);
    }
    at += 2 + data.readUInt16BE(at + 2);
  }
  return false;
}

/** Save a new profile photo in place of the old one. The app sends a small square JPEG. */
export async function savePhoto(userId, data) {
  if (!isSmallJpeg(data)) throw ApiError.badRequest('Choose a photo', undefined, 'INVALID_PHOTO');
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
    returnDocument: 'after',
    session,
  });
  if (!user) throw ApiError.notFound('User');
  return user;
}

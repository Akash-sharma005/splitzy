import mongoose from 'mongoose';

// One small profile photo per person, kept apart from the user so lists of people stay light.
// `key` is a random part of the photo's address and changes with every new photo.
const photoSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    key: { type: String, required: true, unique: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true },
);

export const Photo = mongoose.model('Photo', photoSchema);

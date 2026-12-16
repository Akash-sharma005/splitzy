import mongoose from 'mongoose';
import { BASE_CURRENCY } from '@splitzy/shared';

// One document per day. rates[X] = how many units of X one INR buys (as returned by the API).
const exchangeRateSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true }, // "YYYY-MM-DD"
    base: { type: String, default: BASE_CURRENCY },
    rates: { type: Map, of: Number, required: true },
  },
  { timestamps: true },
);

export const ExchangeRate = mongoose.model('ExchangeRate', exchangeRateSchema, 'exchangeRates');

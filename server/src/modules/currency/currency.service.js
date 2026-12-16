import { CURRENCIES } from '@splitzy/shared';
import { ApiError } from '../../lib/ApiError.js';

// Rates are fetched ONCE a day by POST /jobs/refresh-rates and cached in exchangeRates.
// Request paths only ever read the cache, never the external API.

export function listSupported() {
  return CURRENCIES;
}

/** @returns {Promise<{ from, to, rate, date }>} 1 `from` = rate `to` */
export async function getRate(_from, _to) {
  // TODO: latest ExchangeRate doc; rates are INR-based, so rate(from→INR) = 1 / rates[from].
  throw ApiError.notImplemented('Exchange rate');
}

export async function refreshRates() {
  // TODO: fetch env.exchangeRateApiUrl, upsert { date: today } doc.
  throw ApiError.notImplemented('Refresh exchange rates');
}

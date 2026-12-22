/** Icon, colours and the words that give each category away. Ids match CATEGORIES in shared. */
export const CATEGORY_INFO = {
  food: {
    label: 'Food',
    color: '#b45309',
    soft: '#fef3c7',
    path: 'M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21v-7M17 14c-2 0-2.5-2-2.5-5s1-6 2.5-6z',
    words:
      /\b(dinner|lunch|breakfast|brunch|food|chai|tea|coffee|snacks?|pizza|cafe|beers?|drinks|swiggy|zomato|biryani|restaurant)\b/i,
  },
  travel: {
    label: 'Travel',
    color: '#2557d6',
    soft: '#ebf1fc',
    path: 'M5 16l1.5-6a2 2 0 0 1 2-1.5h7a2 2 0 0 1 2 1.5L19 16M4 13.5h16V18H4zM7 18v2M17 18v2',
    words:
      /\b(cab|taxi|uber|ola|rapido|auto|scooter|bike|bus|train|metro|flights?|petrol|diesel|fuel|toll|parking)\b/i,
  },
  stay: {
    label: 'Stay',
    color: '#6d4bb8',
    soft: '#f0ebfb',
    path: 'M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5M7 12.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z',
    words: /\b(hotel|stay|hostel|villa|room|airbnb|oyo|resort)\b/i,
  },
  utilities: {
    label: 'Bills',
    color: '#a16207',
    soft: '#fef9c3',
    path: 'M13 3L5 14h6l-1 7 8-11h-6z',
    words: /\b(wi-?fi|internet|electricity|bill|gas|water|recharge|maid)\b/i,
  },
  rent: {
    label: 'Rent',
    color: '#0f766e',
    soft: '#e6f7f5',
    path: 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
    words: /\b(rent|deposit)\b/i,
  },
  shopping: {
    label: 'Shopping',
    color: '#c0343a',
    soft: '#fdebec',
    path: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1',
    words: /\b(shopping|grocer(y|ies)|market|clothes|blinkit|zepto|amazon|gifts?)\b/i,
  },
  entertainment: {
    label: 'Fun',
    color: '#be3f8b',
    soft: '#fce9f4',
    path: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10',
    words: /\b(movies?|party|tickets?|games?|concert|club|netflix)\b/i,
  },
  other: {
    label: 'Other',
    color: '#5c667a',
    soft: '#f1f3f7',
    path: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    words: null,
  },
};

/** The category that fits what was typed: "Scooter rent" is travel, "October rent" is rent. */
export function guessCategory(text) {
  const found = Object.entries(CATEGORY_INFO).find(([, c]) => c.words?.test(text));
  return found ? found[0] : 'other';
}

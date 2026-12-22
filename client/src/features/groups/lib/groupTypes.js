import { GROUP_TYPES } from '@splitzy/shared';

/** The three kinds of group people can pick, each with its own island. */
export const TYPES = [
  { id: GROUP_TYPES.TRIP, label: 'Trip', example: 'Goa Trip' },
  { id: GROUP_TYPES.FLAT, label: 'Flat', example: 'Flat 302' },
  { id: GROUP_TYPES.FOOD, label: 'Food', example: 'Chai gang' },
];

/** The type with this id, or Trip when it is missing or unknown (?new, ?new=xyz). */
export const typeOf = (id) => TYPES.find((t) => t.id === id) ?? TYPES[0];

export const islandPicture = (id) => `/images/groups/${typeOf(id).id}.webp`;

const COLORS = ['#2557d6', '#f2595f', '#14b8a6', '#d9730d', '#7c4dcc'];
/** Colour of the nth member: same on the island and next to their name. */
export const memberColor = (index) => COLORS[index % COLORS.length];

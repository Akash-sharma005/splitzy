import { memberColor } from '../../groups/lib/groupTypes.js';

export const MY_COLOR = memberColor(0);
const FRIEND_COLORS = [...[1, 2, 3, 4].map(memberColor), '#be3f8b'];

/**
 * A colour for each friend: { [id]: color }. It goes by id, not by place in the list, so nobody
 * changes colour when the amounts change.
 */
export function friendColors(friends) {
  const ids = friends.map((f) => f.id).sort();
  return Object.fromEntries(ids.map((id, i) => [id, FRIEND_COLORS[i % FRIEND_COLORS.length]]));
}

export const owesWords = (paise) => (paise > 0 ? 'owes you' : paise < 0 ? 'you owe' : 'settled up');

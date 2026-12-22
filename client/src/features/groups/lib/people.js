import { memberColor } from './groupTypes.js';

/** "Akash", "Akash and Priya", "Akash, Priya and 3 others" */
export function namesText(names, total = names.length) {
  const shown = total > 3 ? names.slice(0, 2) : names;
  const rest = total - shown.length;
  const parts = rest > 0 ? [...shown, `${rest} ${rest === 1 ? 'other' : 'others'}`] : shown;
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/** Members as the 3D island wants them. */
export const toFigures = (members) => members.map((m, i) => ({ id: m.id, color: memberColor(i) }));

/** Members in `now` that were not in `before`, leaving me out. */
export const newcomers = (before, now, myId) =>
  now.filter((m) => m.id !== myId && !before.some((b) => b.id === m.id));

/**
 * What the dashboard's three islands show: your newest groups first, then the kinds of group
 * you could still start.
 */
export function dashboardIslands(groups, types) {
  const mine = groups.slice(0, 3).map((g) => ({
    key: g.id,
    kind: types.some((t) => t.id === g.type) ? g.type : types[0].id,
    label: g.name,
    to: `/app/groups/${g.id}`,
  }));
  const unused = types.filter((t) => !mine.some((m) => m.kind === t.id));
  const ideas = [...unused, ...types].slice(0, 3 - mine.length).map((t, i) => ({
    key: `new-${t.id}-${i}`,
    kind: t.id,
    label: t.label,
    to: `?new=${t.id}`,
    isIdea: true,
  }));
  return [...mine, ...ideas];
}

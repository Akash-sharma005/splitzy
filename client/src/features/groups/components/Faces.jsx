import { Avatar } from '../../../components/ui/Avatar.jsx';
import { memberColor } from '../lib/groupTypes.js';

/**
 * Overlapping profile photos. `people` is [{ name, avatarUrl? }] in member order;
 * `start` is the place of the first one, which decides the colours. */
export function Faces({ people, max = 4, size = 36, start = 0 }) {
  const extra = people.length - max;
  return (
    <span className="gr-faces" aria-hidden="true">
      {people.slice(0, max).map((p, i) => (
        <span key={p.id ?? i} style={{ '--face': memberColor(start + i) }}>
          <Avatar name={p.name} src={p.avatarUrl} size={size} />
        </span>
      ))}
      {extra > 0 && <b>+{extra}</b>}
    </span>
  );
}

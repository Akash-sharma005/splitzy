import { typeOf } from '../lib/groupTypes.js';

export function TypeBadge({ type }) {
  const { id, label } = typeOf(type);
  return <span className={`gr-type gr-type-${id}`}>{label}</span>;
}

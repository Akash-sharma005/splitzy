/** Small label. Tones: neutral, info (blue), success (mint), warn (amber), danger (red). */
export function Badge({ tone = 'neutral', children }) {
  return <span className={`ui-badge ui-badge-${tone}`}>{children}</span>;
}

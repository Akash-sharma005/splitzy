import { CATEGORY_INFO } from '../lib/categories.js';

/** Coloured tile for a category. Decorative: say the category in text or an aria-label. */
export function CategoryIcon({ category, size = 46 }) {
  const { color, soft, path } = CATEGORY_INFO[category] ?? CATEGORY_INFO.other;
  return (
    <span className="ex-cat" style={{ color, background: soft, width: size, height: size }}>
      <svg
        width={size / 2}
        height={size / 2}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </span>
  );
}

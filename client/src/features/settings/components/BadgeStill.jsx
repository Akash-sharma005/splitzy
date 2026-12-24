import { firstName } from '../../../lib/names.js';

/** The name badge as a drawing, for devices without 3D. */
export function BadgeStill({ name, photoUrl }) {
  const first = firstName(name);
  return (
    <svg viewBox="0 0 400 310">
      <circle cx="52" cy="78" r="22" fill="none" stroke="#1aa38a" strokeWidth="14" />
      <circle cx="350" cy="62" r="20" fill="#d9667b" />
      <circle cx="352" cy="262" r="24" fill="#a56bd6" />
      <path d="M46 214l14 30" stroke="#f0cd5b" strokeWidth="18" strokeLinecap="round" />
      <path d="M160 0l40 74 40-74" fill="none" stroke="#e0bc55" strokeWidth="20" />
      <rect x="184" y="62" width="32" height="34" rx="6" fill="#b9c0cc" />
      <g transform="rotate(2 200 180)">
        <rect x="76" y="92" width="248" height="164" rx="14" fill="#ffffff" />
        <path d="M76 126v-20a14 14 0 0 1 14-14h220a14 14 0 0 1 14 14v20z" fill="#2557d6" />
        <rect x="94" y="144" width="88" height="92" rx="8" fill="#1f63b5" />
        {photoUrl ? (
          <image
            href={photoUrl}
            x="94"
            y="144"
            width="88"
            height="92"
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <text x="138" y="206" textAnchor="middle" fontSize="46" fill="#ffffff">
            {[...first][0]?.toUpperCase()}
          </text>
        )}
        <text x="250" y="168" textAnchor="middle" fontSize="20" fontWeight="600" fill="#14213d">
          {first.length > 11 ? `${first.slice(0, 10)}…` : first}
        </text>
        <path
          d="M200 190h100M200 208h100M200 226h64"
          stroke="#e4ebfb"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

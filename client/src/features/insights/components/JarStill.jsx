import { CATEGORY_INFO } from '../../expenses/lib/categories.js';

const EMPTY = [{}, {}, {}, {}];

/** The shelf of jars as a drawing, for devices without 3D. The fuller a jar, the more was spent. */
export function JarStill({ parts = [], only }) {
  const most = Math.max(1, ...parts.map((p) => p.amountPaise));
  const shown = only ? parts.filter((p) => p.category === only) : parts.slice(0, 8);
  const jars = shown.length ? shown : EMPTY.slice(0, only ? 1 : 4);
  const rows = [jars.slice(0, 4), jars.slice(4)].filter((row) => row.length);
  return (
    <svg viewBox={only ? '110 20 180 165' : '0 0 400 310'}>
      <path d="M0 22q100 44 200 8t200 2" fill="none" stroke="#17123f" strokeWidth="2" />
      {[20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={[32, 40, 44, 43, 38, 31, 28, 29, 34, 38][i]}
          r="4"
          fill="#ffe3a1"
        />
      ))}
      {rows.map((row, r) => (
        <g key={r} transform={`translate(0 ${r * 135})`}>
          <rect x="20" y="160" width="360" height="12" rx="3" fill="#d08a4c" />
          <path d="M60 172v18M340 172v18" stroke="#a5652f" strokeWidth="7" />
          {row.map((p, i) => (
            <Jar
              key={p.category ?? i}
              x={200 + (i - (row.length - 1) / 2) * 88}
              full={(p.amountPaise ?? 0) / most}
              color={CATEGORY_INFO[p.category]?.color}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

function Jar({ x, full, color }) {
  const height = full && 8 + 66 * full;
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="-28" y="78" width="56" height="82" rx="12" fill="#ffffff" fillOpacity="0.16" />
      <rect x="-24" y={156 - height} width="48" height={height} rx="8" fill={color} />
      <rect
        x="-28"
        y="78"
        width="56"
        height="82"
        rx="12"
        fill="none"
        stroke="#b9b2ee"
        strokeWidth="2"
      />
      <rect x="-25" y="66" width="50" height="13" rx="4" fill="#d99a5b" />
      <path
        d="M-18 92v48"
        stroke="#ffffff"
        strokeOpacity="0.5"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  );
}

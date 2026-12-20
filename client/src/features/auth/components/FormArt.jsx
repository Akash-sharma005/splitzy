/**
 * Small looping illustrations at the top of each auth form, like a little GIF but drawn in
 * SVG and animated with CSS (see .art-* in auth.css). Decorative only, hidden from readers.
 * With "reduce motion" on they show as a still picture.
 */

const BLUE = '#2557d6';
const TEAL = '#14b8a6';
const GOLD = '#f4b740';
const INK = '#161c26';

function Coin({ x, y, r = 9, fill = GOLD, className = '', style }) {
  return (
    <g className={className} style={style}>
      <circle cx={x} cy={y} r={r} fill={fill} />
      <circle cx={x} cy={y} r={r - 2.5} fill="none" stroke="#fff" strokeOpacity="0.55" />
      <text
        x={x}
        y={y + 3.6}
        textAnchor="middle"
        fontSize={r}
        fontWeight="800"
        fill="#fff"
        fontFamily="system-ui, sans-serif"
      >
        ₹
      </text>
    </g>
  );
}

/** Login: coins drop into a wallet, then a tick pops up. */
function WalletArt() {
  return (
    <svg viewBox="0 0 160 88" className="art-svg">
      <ellipse cx="80" cy="80" rx="46" ry="5" fill={INK} opacity="0.08" className="art-shadow" />
      {[0, 1, 2].map((i) => (
        <Coin
          key={i}
          x={64 + i * 16}
          y={20}
          r={8}
          fill={i === 1 ? BLUE : GOLD}
          className="art-drop"
          style={{ animationDelay: `${i * 0.45}s` }}
        />
      ))}
      <g className="art-wallet">
        <rect x="42" y="34" width="76" height="44" rx="12" fill={BLUE} />
        <rect x="42" y="34" width="76" height="14" rx="7" fill="#3a6cf0" />
        <rect x="92" y="50" width="30" height="18" rx="9" fill={TEAL} />
        <circle cx="103" cy="59" r="3.5" fill="#fff" />
      </g>
      <g className="art-pop" style={{ animationDelay: '1.5s' }}>
        <circle cx="122" cy="32" r="11" fill={TEAL} />
        <path
          d="m116.5 32 3.8 3.8 7.2-7.6"
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Signup: a bill splits into three friends, with money dots travelling to each. */
function SplitArt() {
  const friends = [
    { x: 26, y: 70, c: BLUE, t: 'A' },
    { x: 80, y: 76, c: TEAL, t: 'P' },
    { x: 134, y: 70, c: GOLD, t: 'R' },
  ];
  return (
    <svg viewBox="0 0 160 92" className="art-svg">
      {friends.map((f, i) => (
        <path
          key={`l${i}`}
          d={`M80 30 Q ${(80 + f.x) / 2} ${f.y - 30} ${f.x} ${f.y - 12}`}
          fill="none"
          stroke="#c8d0de"
          strokeWidth="2"
          strokeDasharray="3 5"
          className="art-dash"
        />
      ))}
      {friends.map((f, i) => (
        <circle key={`d${i}`} r="3.5" fill={f.c} className="art-travel">
          <animateMotion
            dur="2.4s"
            begin={`${i * 0.35}s`}
            repeatCount="indefinite"
            path={`M80 30 Q ${(80 + f.x) / 2} ${f.y - 30} ${f.x} ${f.y - 12}`}
          />
        </circle>
      ))}
      <g className="art-bob">
        <path
          d="M64 6h32v26l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z"
          fill="#fff"
          stroke={INK}
          strokeOpacity="0.15"
        />
        <rect x="69" y="12" width="22" height="3" rx="1.5" fill={INK} opacity="0.25" />
        <rect x="69" y="18" width="14" height="3" rx="1.5" fill={INK} opacity="0.15" />
      </g>
      {friends.map((f, i) => (
        <g key={`f${i}`} className="art-pulse" style={{ animationDelay: `${i * 0.35}s` }}>
          <circle cx={f.x} cy={f.y} r="12" fill={f.c} />
          <text
            x={f.x}
            y={f.y + 4.5}
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill="#fff"
            fontFamily="system-ui, sans-serif"
          >
            {f.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Forgot password: a letter slides out of an envelope and a paper plane flies off. */
function MailArt() {
  return (
    <svg viewBox="0 0 160 88" className="art-svg">
      <ellipse cx="72" cy="82" rx="40" ry="4.5" fill={INK} opacity="0.08" className="art-shadow" />
      <g className="art-bob">
        <rect x="40" y="36" width="64" height="42" rx="8" fill={BLUE} />
        <g className="art-letter">
          <rect
            x="48"
            y="22"
            width="48"
            height="40"
            rx="5"
            fill="#fff"
            stroke={INK}
            strokeOpacity="0.1"
          />
          <rect x="55" y="30" width="26" height="3.5" rx="1.75" fill={BLUE} opacity="0.7" />
          <rect x="55" y="37" width="34" height="3" rx="1.5" fill={INK} opacity="0.15" />
          <rect x="55" y="43" width="20" height="3" rx="1.5" fill={INK} opacity="0.15" />
        </g>
        <path d="M40 48l32 20 32-20v22a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8z" fill="#3a6cf0" />
      </g>
      <g className="art-plane">
        <path d="M118 30l26-12-8 28-7-9-11-7z" fill={TEAL} />
        <path d="M129 37l15-19" stroke="#fff" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/** Reset password: a key turns in a padlock and the shackle clicks open. */
function LockArt() {
  return (
    <svg viewBox="0 0 160 88" className="art-svg">
      <ellipse cx="80" cy="82" rx="30" ry="4" fill={INK} opacity="0.08" className="art-shadow" />
      <path
        d="M66 40V30a14 14 0 0 1 28 0v10"
        fill="none"
        stroke={INK}
        strokeOpacity="0.55"
        strokeWidth="6"
        strokeLinecap="round"
        className="art-shackle"
      />
      <rect x="56" y="38" width="48" height="40" rx="10" fill={BLUE} />
      <rect x="56" y="38" width="48" height="10" rx="5" fill="#3a6cf0" />
      <circle cx="80" cy="58" r="5" fill="#fff" />
      <rect x="78.5" y="58" width="3" height="10" rx="1.5" fill="#fff" />
      <g className="art-key">
        <circle cx="128" cy="58" r="8" fill="none" stroke={GOLD} strokeWidth="4" />
        <path d="M120 58h-16m4 0v5m5-5v4" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      </g>
      {[
        [40, 26],
        [118, 22],
        [36, 62],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y - 5}v10M${x - 5} ${y}h10`}
          stroke={TEAL}
          strokeWidth="2"
          strokeLinecap="round"
          className="art-twinkle"
          style={{ animationDelay: `${i * 0.5}s` }}
        />
      ))}
    </svg>
  );
}

const ART = { login: WalletArt, signup: SplitArt, forgot: MailArt, reset: LockArt };

export default function FormArt({ name, className = '' }) {
  const Art = ART[name];
  if (!Art) return null;
  return (
    <div className={`art-tile ${className}`} aria-hidden="true">
      <Art />
    </div>
  );
}

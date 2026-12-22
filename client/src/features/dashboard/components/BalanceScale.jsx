import { useState } from 'react';
import { formatPaise } from '@splitzy/shared';
import { rupees } from '../../../lib/money.js';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { balanceTilt } from '../lib/balanceTilt.js';

const PANS = [
  { x: 70, fill: '#fef3c7', line: '#b45309' }, // you owe
  { x: 350, fill: '#d9f7f1', line: '#0f766e' }, // you are owed
];

/** Your totals on a balance scale. It leans to the heavier side, and wobbles as you touch it. */
export function BalanceScale({ owedPaise, owePaise }) {
  const [nudge, setNudge] = useState(0);
  const net = owedPaise - owePaise;
  const settled = owedPaise === 0 && owePaise === 0;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setNudge(((e.clientX - r.left) / r.width - 0.5) * 14);
  };

  return (
    <Card
      title="Your balance"
      className="db-scale"
      onPointerMove={onMove}
      onPointerLeave={() => setNudge(0)}
    >
      <svg
        viewBox="0 0 420 190"
        style={{ '--tilt': `${balanceTilt(owedPaise, owePaise) + nudge}deg` }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="db-beam"
            gradientUnits="userSpaceOnUse"
            x1="70"
            x2="350"
            y1="0"
            y2="0"
          >
            <stop offset="0" stopColor="#f0a04b" />
            <stop offset=".5" stopColor="#2557d6" />
            <stop offset="1" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
        <g stroke="#c9d3e6" strokeLinecap="round">
          <path d="M210 48v112" strokeWidth="8" />
          <path d="M165 170h90" strokeWidth="10" />
        </g>
        <g className="db-beam">
          <path d="M70 48h280" stroke="url(#db-beam)" strokeWidth="9" strokeLinecap="round" />
          {PANS.map(({ x, fill, line }) => (
            <g key={x} className="db-pan" style={{ transformOrigin: `${x}px 48px` }}>
              <path
                d={`M${x} 48l-36 62M${x} 48l36 62`}
                stroke="#aab6cc"
                strokeWidth="2.5"
                fill="none"
              />
              <path
                d={`M${x - 46} 110h92a46 30 0 0 1-92 0z`}
                fill={fill}
                stroke={line}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>
        <circle cx="210" cy="48" r="15" fill="#fff" stroke="#2557d6" strokeWidth="5" />
      </svg>
      <div className="db-sums">
        <div>
          <small>You owe</small>
          <b className={owePaise > 0 ? 'neg' : undefined}>{rupees(owePaise)}</b>
        </div>
        {settled ? (
          <span className="ui-badge ui-badge-success">
            <Icon name="check" size={16} />
            All settled up
          </span>
        ) : (
          <span className={`ui-badge ui-badge-${net < 0 ? 'warn' : 'success'}`}>
            Net {formatPaise(net, { showSign: true }).replace(/\.00$/, '')}
          </span>
        )}
        <div>
          <small>You are owed</small>
          <b className={owedPaise > 0 ? 'pos' : undefined}>{rupees(owedPaise)}</b>
        </div>
      </div>
    </Card>
  );
}

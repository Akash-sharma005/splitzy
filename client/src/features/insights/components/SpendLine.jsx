import { useLayoutEffect, useRef, useState } from 'react';
import { rupees } from '../../../lib/money.js';
import { labelStep, shortRupees, ticksFor } from '../lib/chart.js';

const H = 210;
const PAD = { top: 14, right: 12, bottom: 28, left: 46 };

/**
 * Money adding up day by day. `lines` is [{ name, values, main }], one total per day; `days` are
 * the labels under the chart; `limit` draws a dashed line (a trip budget).
 */
export function SpendLine({ lines, days, limit, label }) {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(null);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const ticks = ticksFor(Math.max(limit ?? 0, ...lines.flatMap((l) => l.values)));
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const x = (i) => PAD.left + (innerW * i) / Math.max(1, days.length - 1);
  const y = (v) => H - PAD.bottom - ((H - PAD.bottom - PAD.top) * v) / ticks.at(-1);
  const every = labelStep(days.length, Math.max(...days.map((d) => d.length)), innerW);
  const main = lines.find((l) => l.main);
  const last = main.values.length - 1;

  const move = (e) => {
    const left = e.clientX - box.current.getBoundingClientRect().left;
    const i = Math.round(((left - PAD.left) / innerW) * (days.length - 1));
    setAt(Math.min(days.length - 1, Math.max(0, i)));
  };
  const path = (values) => values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');

  return (
    <div
      className="in-line"
      ref={box}
      onPointerMove={move}
      onPointerDown={move}
      onPointerLeave={() => setAt(null)}
    >
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label={label}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="in-grid" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end">
                {shortRupees(t)}
              </text>
            </g>
          ))}
          {days.map(
            (d, i) =>
              i % every === 0 && (
                <text
                  key={d}
                  x={x(i)}
                  y={H - 6}
                  textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'}
                >
                  {d}
                </text>
              ),
          )}
          <path
            className="in-wash"
            d={`${path(main.values)}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`}
          />
          {limit > 0 && (
            <g>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(limit)}
                y2={y(limit)}
                className="in-limit"
              />
              <text
                x={width - PAD.right}
                y={y(limit) + 18}
                textAnchor="end"
                className="in-limit-name"
              >
                Budget {rupees(limit)}
              </text>
            </g>
          )}
          {lines.map((l) => (
            <path
              key={l.name}
              d={path(l.values)}
              className={l.main ? 'in-main' : 'in-past'}
              pathLength="1"
            />
          ))}
          {at !== null && (
            <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={y(0)} className="in-cross" />
          )}
          <circle
            cx={x(Math.min(at ?? last, last))}
            cy={y(main.values[Math.min(at ?? last, last)])}
            r="5.5"
            className="in-dot"
          />
        </svg>
      )}
      {at !== null && (
        <div className="in-tip" style={{ left: Math.min(width - 92, Math.max(92, x(at))) }}>
          <small>{/^\d+$/.test(days[at]) ? `Day ${days[at]}` : days[at]}</small>
          {[...lines].reverse().map(
            (l) =>
              l.values[at] !== undefined && (
                <span key={l.name}>
                  <i className={l.main ? 'main' : ''} />
                  {l.name}
                  <b>{rupees(l.values[at])}</b>
                </span>
              ),
          )}
        </div>
      )}
    </div>
  );
}

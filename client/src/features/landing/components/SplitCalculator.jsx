import { useState } from 'react';
import { burstFrom } from '../lib/motion.js';
import { BILL_PAISE, CALC_MODES, calculatorRows } from '../lib/calculator.js';
import { rupees, wholeRupees } from '../lib/format.js';

const CIRC = 2 * Math.PI * 46;
const TAB_ON = 'bg-light-primary text-light-on-primary';
const TAB_OFF =
  'border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:bg-light-primary-container';

const SETTLE_LABELS = ['Settle up', 'I’ve paid', 'Confirmed ✓'];

/** Live split calculator card: pick a split mode, and step through settle → paid → confirmed. */
export default function SplitCalculator() {
  const [mode, setMode] = useState('equal');
  const [settle, setSettle] = useState(0);
  const rows = calculatorRows(mode);
  let offset = 0;

  return (
    <section
      id="calculator"
      className="mx-auto max-w-7xl px-gutter-lg py-section-sm md:py-section-lg"
    >
      <div
        id="fx-calc"
        className="grid grid-cols-1 items-center gap-gutter-xl rounded-xl border border-light-outline-variant bg-light-surface-container-low p-gutter-xl shadow-md lg:grid-cols-12"
      >
        <div className="flex flex-col gap-gutter-lg lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase tracking-wide text-light-primary">
                Live split calculator
              </span>
              <h2 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
                Toit Brewpub · Indiranagar · {wholeRupees(BILL_PAISE)}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Split mode">
              {CALC_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={m.id === mode}
                  onClick={() => setMode(m.id)}
                  className={`rounded-full px-4 py-2 font-label text-label-sm transition-colors duration-state-change ${m.id === mode ? TAB_ON : TAB_OFF}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {rows.map((r, i) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-md border border-light-outline-variant/70 bg-light-surface p-gutter-md"
              >
                <div className="flex items-center gap-gutter-sm">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full font-label text-label-sm ${r.avatar}`}
                  >
                    {r.letter}
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">{r.name}</span>
                </div>
                <div className="flex items-center gap-gutter-md">
                  <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant">
                    {r.tag}
                  </span>
                  <span
                    className={`font-mono text-mono-md tabular-nums ${i === 0 ? 'text-mint-jade' : 'text-light-on-surface'}`}
                  >
                    {rupees(r.amountPaise)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface p-gutter-xl lg:col-span-5">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label="Split share breakdown donut chart"
            >
              <circle cx="60" cy="60" r="46" fill="none" stroke="#E2E6EE" strokeWidth="14" />
              {rows.map((r) => {
                const dash = (r.amountPaise / BILL_PAISE) * CIRC;
                const el = (
                  <circle
                    key={r.id}
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke={r.color}
                    strokeWidth="14"
                    strokeDasharray={`${dash} ${CIRC}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += dash;
                return el;
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-label text-label-sm text-light-on-surface-variant">Total</span>
              <span className="font-headline text-headline-md tabular-nums text-light-on-surface">
                {wholeRupees(BILL_PAISE)}
              </span>
            </div>
          </div>

          <div className="flex w-full items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant/60 bg-light-surface-container p-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface">
                <QrGlyph />
              </span>
              <div>
                <p className="font-label text-label-sm text-light-on-surface">UPI QR ready</p>
                <p className="font-mono text-label-sm text-light-on-surface-variant">akash@upi</p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                const next = (settle + 1) % 3;
                setSettle(next);
                if (next === 2) burstFrom(e.currentTarget, 18);
              }}
              className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-sm text-light-on-primary shadow-sm transition-transform duration-state-change hover:-translate-y-0.5"
            >
              {SETTLE_LABELS[settle]}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function QrGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
      <path d="M3 3h8v8H3V3Zm2 2v4h4V5H5Zm8-2h8v8h-8V3Zm2 2v4h4V5h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5Zm8-2h2v2h-2v-2Zm2 2h2v2h-2v-2Zm2-2h4v2h-4v-2Zm2 4h2v4h-4v-2h2v-2Zm-6 2h2v2h-2v-2Z" />
    </svg>
  );
}

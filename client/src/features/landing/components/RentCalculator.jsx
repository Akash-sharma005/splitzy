import { useState } from 'react';
import { DEFAULT_RENT, computeRent } from '../lib/rent.js';
import { PERSON_COLORS } from '../lib/playground.js';
import { rupees } from '../lib/format.js';

const SLIDERS = [
  { key: 'rent', label: 'Monthly rent', min: 8000, max: 120000, step: 500 },
  { key: 'people', label: 'Flatmates', min: 2, max: 6, step: 1 },
  { key: 'maid', label: 'Maid & cook', min: 0, max: 15000, step: 250 },
  { key: 'wifi', label: 'Wi-Fi', min: 0, max: 2500, step: 1 },
  { key: 'elec', label: 'Electricity', min: 0, max: 8000, step: 10 },
];

/** Flat rent calculator: drag the sliders, toggle the master-bedroom share. */
export default function RentCalculator() {
  const [values, setValues] = useState(DEFAULT_RENT);
  const result = computeRent(values);
  return (
    <section id="x-rent" className="y-sec y-tint">
      <div className="y-wrap">
        <div className="y-head">
          <p className="y-eye">For flatmates</p>
          <h2 className="y-h2">
            Rent, maid, Wi-Fi. <em>Sorted before the 1st.</em>
          </h2>
          <p className="y-lead">
            Drag the sliders. Bigger room? Give it more shares. Every rupee is accounted for, down
            to the last paisa.
          </p>
        </div>
        <div className="y-rent">
          <div className="y-card">
            {SLIDERS.map((s) => {
              const v = values[s.key];
              const pct = ((v - s.min) / (s.max - s.min)) * 100;
              return (
                <label key={s.key} className="y-sl">
                  <span>
                    {s.label}{' '}
                    <b>{s.key === 'people' ? `${v} people` : `₹${v.toLocaleString('en-IN')}`}</b>
                  </span>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={v}
                    onChange={(e) => setValues({ ...values, [s.key]: Number(e.target.value) })}
                    aria-label={s.label}
                    style={{ '--p': `${pct}%` }}
                  />
                </label>
              );
            })}
            <label className="y-tog">
              <input
                type="checkbox"
                checked={values.master}
                onChange={(e) => setValues({ ...values, master: e.target.checked })}
              />
              <i />
              <span>Master bedroom pays 1.3× rent share</span>
            </label>
          </div>

          <div className="y-card y-rentout">
            <div className="y-row y-between">
              <span className="y-mut">Flat 4B · this month</span>
              <b className="y-mono">{rupees(result.totalPaise)}</b>
            </div>
            <div className="y-stack">
              {result.mates.map((m, i) => (
                <i key={m.name} style={{ flex: m.totalPaise, background: PERSON_COLORS[i] }} />
              ))}
            </div>
            <div className="y-mates">
              {result.mates.map((m, i) => (
                <div key={m.name} className="y-mate">
                  <div className="h">
                    <i style={{ background: PERSON_COLORS[i] }}>{m.name[0]}</i>
                    {m.name}
                  </div>
                  <b>{rupees(m.totalPaise)}</b>
                  <small>
                    Rent {rupees(m.rentPaise)} · Bills {rupees(m.billsPaise)}
                  </small>
                  {m.master && <span className="tag">Master bedroom</span>}
                </div>
              ))}
            </div>
            <div className="y-note">
              <span>📅</span>
              <p>
                <b>1st of every month, 9:00 AM</b>
                <br />
                Splitzy sends <b>{result.requests}</b> prefilled UPI requests. Nobody has to ask.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { burstFrom, prefersReducedMotion, useSeenOnce } from '../lib/motion.js';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '../lib/toast.js';
import { FX_QUICK, SAMPLE_RATES, TRIP_BUDGET_PAISE, budgetLevel, toInr } from '../lib/lab.js';
import { rupees, signedRupees, wholeRupees } from '../lib/format.js';

const CURRENCIES = Object.keys(SAMPLE_RATES);
const GAUGE_COLOR = { ok: '#0F766E', warn: '#B45309', over: '#B42318' };

function budgetMessage(level, spentPaise) {
  if (level === 'over')
    return `🚨 Over budget by ${wholeRupees(spentPaise - TRIP_BUDGET_PAISE)}. Everyone has been told.`;
  if (level === 'warn')
    return `🔔 80% alert sent to the group · ${wholeRupees(TRIP_BUDGET_PAISE - spentPaise)} left`;
  return '✓ On track. Splitzy will nudge everyone at 80%.';
}

const JOINED = [
  ['R', '#B45309'],
  ['S', '#7c3aed'],
  ['K', '#db2777'],
];

const newInviteCode = () => Math.random().toString(36).slice(2, 8);

/** Feature playground bento: currency converter, budget gauge, invite link + QR, two-step settle. */
export default function FeatureLab() {
  const toast = useToast();
  const [fx, setFx] = useState({ amount: '42', currency: 'USD' });
  const [spentPaise, setSpentPaise] = useState(1440000);
  const [inviteCode, setInviteCode] = useState('goa27');
  const [settleStep, setSettleStep] = useState(0);
  const [joined, setJoined] = useState(0);
  const budgetRef = useRef(null);
  const inviteRef = useRef(null);
  const budgetTouched = useRef(false);
  const budgetSeen = useSeenOnce(budgetRef);
  const inviteSeen = useSeenOnce(inviteRef);

  // When the budget card appears, sweep spending up past the 80% alert (unless the visitor already moved it).
  useEffect(() => {
    if (!budgetSeen || prefersReducedMotion()) return undefined;
    let raf = 0;
    let v = 1440000;
    const tick = () => {
      if (budgetTouched.current) return;
      v = Math.min(v + 26000, 1980000);
      setSpentPaise(v);
      if (v < 1980000) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [budgetSeen]);

  // Friends pop in one by one once the invite card is seen.
  useEffect(() => {
    if (!inviteSeen) return undefined;
    if (prefersReducedMotion()) {
      setJoined(JOINED.length);
      return undefined;
    }
    const timers = JOINED.map((_, i) => setTimeout(() => setJoined(i + 1), 500 + i * 600));
    return () => timers.forEach(clearTimeout);
  }, [inviteSeen]);
  const inrPaise = toInr(fx.amount, fx.currency);
  const level = budgetLevel(spentPaise);
  const fill = Math.min(spentPaise / TRIP_BUDGET_PAISE, 1);
  const link = `splitzy.app/j/${inviteCode}`;

  function resetLink() {
    setInviteCode(newInviteCode());
    toast('Old link disabled. New link is live.');
  }

  function copyLink() {
    const url = `https://${link}`;
    const copy = navigator.clipboard?.writeText(url) ?? Promise.reject(new Error('no clipboard'));
    copy.then(
      () => toast('Invite link copied'),
      () => toast(url),
    );
  }

  function markPaid() {
    if (settleStep === 2) {
      setSettleStep(0);
      return;
    }
    setSettleStep(1);
    toast('Marked as paid. Balance stays until Akash confirms.');
  }

  return (
    <section id="x-lab" className="y-sec">
      <div className="y-wrap">
        <div className="y-head">
          <p className="y-eye">Feature playground</p>
          <h2 className="y-h2">
            Don’t read about it. <em>Play with it.</em>
          </h2>
        </div>

        <div className="y-bento">
          <div className="y-card y-b1">
            <div className="y-tagline">
              <span>💱</span>Multi-currency
            </div>
            <h3 className="y-h3">Spent abroad? Log it as-is.</h3>
            <div className="y-fx">
              <input
                type="number"
                value={fx.amount}
                onChange={(e) => setFx({ ...fx, amount: e.target.value })}
                min="0"
                step="0.01"
                aria-label="Amount"
              />
              <select
                value={fx.currency}
                onChange={(e) => setFx({ ...fx, currency: e.target.value })}
                aria-label="Currency"
              >
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="y-fxout">
              <span>≈</span>
              <b>{rupees(inrPaise)}</b>
            </div>
            <div className="y-row">
              {FX_QUICK.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  className="y-chipbtn"
                  onClick={() => setFx({ amount: q.amount, currency: q.currency })}
                >
                  {q.label}
                </button>
              ))}
            </div>
            <p className="y-mut y-sm">
              Sample rate · 1 {fx.currency} = ₹{SAMPLE_RATES[fx.currency].toFixed(2)} · stored as{' '}
              {inrPaise.toLocaleString('en-IN')} paise
            </p>
          </div>

          <div className="y-card y-b2">
            <div className="y-tagline">
              <span>🎯</span>Trip budget
            </div>
            <h3 className="y-h3">Budget alerts at 80% and 100%.</h3>
            <div className="y-gauge" ref={budgetRef}>
              <svg viewBox="0 0 200 120" aria-hidden="true">
                <path d="M20 110 A80 80 0 0 1 180 110" className="bg" />
                <path
                  d="M20 110 A80 80 0 0 1 180 110"
                  className="fg"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={100 * (1 - fill)}
                  style={{ stroke: GAUGE_COLOR[level] }}
                />
              </svg>
              <div>
                <b>{wholeRupees(spentPaise)}</b>
                <span>of {wholeRupees(TRIP_BUDGET_PAISE)}</span>
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="30000"
              step="100"
              value={spentPaise / 100}
              onChange={(e) => {
                budgetTouched.current = true;
                setSpentPaise(Number(e.target.value) * 100);
              }}
              aria-label="Amount spent"
              style={{ '--p': `${(spentPaise / 3000000) * 100}%` }}
            />
            <div className={`y-alert ${level === 'ok' ? '' : level}`} role="status">
              {budgetMessage(level, spentPaise)}
            </div>
          </div>

          <div className="y-card y-b3">
            <div className="y-tagline">
              <span>🔗</span>Invite by link
            </div>
            <h3 className="y-h3">One link. Friends join in a tap.</h3>
            <div className="y-inv">
              <div className="y-qr">
                <QRCodeSVG
                  value={`https://${link}`}
                  size={112}
                  fgColor="#161C26"
                  bgColor="#ffffff"
                  title="Invite QR code"
                />
              </div>
              <div>
                <code>{link}</code>
                <div className="y-row">
                  <button type="button" className="y-chipbtn" onClick={copyLink}>
                    Copy
                  </button>
                  <button type="button" className="y-chipbtn" onClick={resetLink}>
                    ↻ Reset link
                  </button>
                </div>
                <div className="y-joined" ref={inviteRef}>
                  {joined > 0 && <span style={{ marginRight: 12 }}>Joining:</span>}
                  {JOINED.slice(0, joined).map(([l, c]) => (
                    <i key={l} style={{ background: c }}>
                      {l}
                    </i>
                  ))}
                  {joined === JOINED.length && <span style={{ marginLeft: 6 }}>+3 joined</span>}
                </div>
              </div>
            </div>
            <p className="y-mut y-sm">
              Links expire in 7 days. Reset any time and the old one stops working instantly.
            </p>
          </div>

          <div className="y-card y-b4 y-dark">
            <div className="y-tagline">
              <span>✅</span>Two-step settle
            </div>
            <h3 className="y-h3">Balances move only when the money lands.</h3>
            <div className="y-flow">
              <div className={`y-fstep ${settleStep === 0 ? 'on' : 'done'}`}>
                <i>P</i>
                <div>
                  <b>Priya owes Akash</b>
                  <span>₹1,200.00</span>
                </div>
                <button type="button" className="y-btn" onClick={markPaid}>
                  {settleStep === 2 ? 'Run again' : 'I’ve paid'}
                </button>
              </div>
              <div
                className={`y-fstep ${settleStep === 1 ? 'on' : settleStep === 2 ? 'done' : ''}`}
              >
                <i style={{ background: '#2557D6' }}>A</i>
                <div>
                  <b>Akash, did ₹1,200 land?</b>
                  <span>
                    {settleStep === 0
                      ? 'Waiting for Priya…'
                      : settleStep === 1
                        ? 'Pending · not counted yet'
                        : 'Confirmed ✓'}
                  </span>
                </div>
                <button
                  type="button"
                  className="y-btn"
                  disabled={settleStep !== 1}
                  onClick={(e) => {
                    setSettleStep(2);
                    burstFrom(e.currentTarget, 18);
                  }}
                >
                  Confirm
                </button>
              </div>
            </div>
            <div className="y-row y-between">
              <span className="y-mut">Priya’s balance</span>
              <b className={`y-mono${settleStep === 2 ? ' ok' : ''}`}>
                {signedRupees(settleStep === 2 ? 0 : -120000)}
              </b>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion, useSeenOnce } from '../lib/motion.js';
import { CHAT_BAD, CHAT_GOOD, CHAT_MESSAGES, SPLITZY_ROWS } from '../data/content.js';

/** "The group chat vs Splitzy" toggle; it auto-flips once in view until clicked. */
export default function ChatVsSplitzy() {
  const [showSplitzy, setShowSplitzy] = useState(false);
  const [auto, setAuto] = useState(true);
  const ref = useRef(null);
  const seen = useSeenOnce(ref, 0.4);

  // Flip back and forth on its own until the visitor picks a side.
  useEffect(() => {
    if (!seen || !auto || prefersReducedMotion()) return undefined;
    const t = setInterval(() => setShowSplitzy((v) => !v), 4200);
    return () => clearInterval(t);
  }, [seen, auto]);

  const pick = (v) => {
    setAuto(false);
    setShowSplitzy(v);
  };
  const r = showSplitzy ? ' r' : '';
  return (
    <section id="x-vs" className="y-sec" ref={ref}>
      <div className="y-wrap">
        <div className="y-head">
          <p className="y-eye">Before and after</p>
          <h2 className="y-h2">
            The group chat <em>vs</em> Splitzy.
          </h2>
          <div className={`y-switch${r}`} role="group" aria-label="Compare">
            <button
              type="button"
              className={showSplitzy ? undefined : 'on'}
              aria-pressed={!showSplitzy}
              onClick={() => pick(false)}
            >
              😩 WhatsApp + spreadsheet
            </button>
            <button
              type="button"
              className={showSplitzy ? 'on' : undefined}
              aria-pressed={showSplitzy}
              onClick={() => pick(true)}
            >
              😌 Splitzy
            </button>
            <i />
          </div>
        </div>

        <div className={`y-vs${r}`}>
          <div className="y-vpane y-chat" aria-hidden={showSplitzy}>
            <div className="y-phone2">
              <p className="y-cht">
                Goa Gang 🌴 <small>6 members</small>
              </p>
              {CHAT_MESSAGES.map((m, i) => (
                <div key={i} className={`m ${m.side}`}>
                  {m.text}
                </div>
              ))}
            </div>
            <ul className="y-pts bad">
              {CHAT_BAD.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="y-vpane y-good" aria-hidden={!showSplitzy}>
            <div className="y-phone2 y-ok">
              <p className="y-cht">
                Goa Weekend <small>4 friends</small>
              </p>
              {SPLITZY_ROWS.map(([what, who]) => (
                <div key={what} className="y-okrow">
                  <span>{what}</span>
                  <b>{who}</b>
                </div>
              ))}
              <div className="y-okpay">
                Rahul → Akash <b>₹2,350</b>
                <button type="button" tabIndex={-1}>
                  Pay via UPI
                </button>
              </div>
              <div className="y-okdone">✓ Priya paid ₹3,650 · confirmed</div>
            </div>
            <ul className="y-pts good">
              {CHAT_GOOD.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

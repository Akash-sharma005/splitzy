import { Fragment, Suspense, lazy, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_CHIPS, TRUST_AVATARS } from '../data/content.js';
import { useOnScreen } from '../lib/motion.js';
import { canUse3D } from '../lib/webgl.js';
import ThreeBoundary from './ThreeBoundary.jsx';

// three.js is only downloaded when the device can show it.
const HeroScene = lazy(() => import('../three/HeroScene.jsx'));

const HEADLINE = ['Split', 'bills,', 'not', 'friendships.'];

/**
 * Dark aurora hero. On capable devices a 3D phone with orbiting ₹ coins loads in; the flat
 * phone shows until it is ready, and stays when 3D is off (reduced motion, no WebGL).
 */
export default function Hero({ user }) {
  const heroRef = useRef(null);
  const stageRef = useRef(null);
  const [use3D] = useState(canUse3D);
  const [ready, setReady] = useState(false);
  const onScreen = useOnScreen(heroRef);

  return (
    <section id="fx-hero" className="x-hero" ref={heroRef}>
      <div className="x-aurora" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="x-grid" aria-hidden="true" />
      {use3D && (
        <ThreeBoundary>
          <Suspense fallback={null}>
            <HeroScene
              heroRef={heroRef}
              stageRef={stageRef}
              active={onScreen}
              onReady={() => setReady(true)}
            />
          </Suspense>
        </ThreeBoundary>
      )}
      <div className="x-noise" aria-hidden="true" />

      <div className="x-hero-in">
        <div className="x-copy">
          <a href="#calculator" className="x-pill">
            <span className="x-live" />
            New · Two-step UPI settle-up <b>→</b>
          </a>
          <h1 className="x-h1" aria-label={HEADLINE.join(' ')}>
            {HEADLINE.map((word, i) => (
              <Fragment key={word}>
                <span className="w" aria-hidden="true">
                  <span className={i >= 2 ? 'x-grad' : undefined} style={{ '--i': i }}>
                    {word}
                  </span>
                </span>
                {i < HEADLINE.length - 1 && ' '}
              </Fragment>
            ))}
          </h1>
          <p className="x-sub">
            Shared rent, Goa road trips and Friday dinners, tracked to the exact paisa. Settle in
            one tap with prefilled UPI links and a two-step confirm.
          </p>
          <div className="x-ctas">
            <Link to={user ? '/dashboard' : '/signup'} className="x-btn x-btn-p rounded-full">
              <span>{user ? 'Open dashboard' : 'Get started — it’s free'}</span>
              <i>→</i>
            </Link>
            <a href="#x-story" className="x-btn x-btn-g rounded-full" data-cursor="Play the story">
              <span className="x-play">▶</span>
              <span>Watch a bill split</span>
            </a>
          </div>
          <div className="x-trust">
            <div className="x-av">
              {TRUST_AVATARS.map((a) => (
                <i key={a.letter} style={{ background: a.color }}>
                  {a.letter}
                </i>
              ))}
            </div>
            <p>
              <b>Flatmates, trips &amp; friends</b>
              <span>UPI · PhonePe · GPay · Paytm</span>
            </p>
          </div>
        </div>

        <div className="x-stage" aria-hidden="true" ref={stageRef}>
          {!ready && <PhoneMock />}
          {HERO_CHIPS.map((c) => (
            <div key={c.cls} className={`x-chip ${c.cls}`}>
              <b style={{ background: c.bg, color: c.fg }}>{c.icon}</b>
              <div>
                {c.title}
                <small>{c.sub}</small>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="x-scrollcue" aria-hidden="true">
        <span />
        Scroll
      </div>
    </section>
  );
}

function PhoneMock() {
  return (
    <div className="x-phone">
      <div className="x-phone-screen">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
            ✈ Goa Trip
          </span>
          <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant">
            4 friends
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-md border border-light-outline-variant/70 bg-light-surface-container-low p-gutter-md">
          <p className="font-body text-body-md text-light-on-surface-variant">Rahul owes you</p>
          <p className="font-headline text-headline-lg-mobile tabular-nums text-mint-jade">
            ₹1,200
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-md border border-light-outline-variant/70 bg-light-surface-container-low p-gutter-md">
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant">Trip budget</p>
            <p className="font-mono text-label-sm tabular-nums text-light-on-surface">
              ₹19,200 / ₹24,000
            </p>
          </div>
          <span className="rounded-full bg-saffron-soft px-2.5 py-1 font-label text-label-sm text-saffron-amber">
            80%
          </span>
        </div>
        <div className="rounded-full bg-light-primary py-2.5 text-center font-label text-label-sm text-light-on-primary">
          Settle up via UPI
        </div>
      </div>
    </div>
  );
}

import { Suspense, lazy, useRef, useState } from 'react';
import { STORY_PEOPLE, STORY_STEPS } from '../data/content.js';
import { prefersReducedMotion, useOnScreen, useScrollProgress } from '../lib/motion.js';
import { rupees } from '../lib/format.js';
import { OWED, storyState } from '../lib/story.js';
import { canUse3D } from '../lib/webgl.js';
import ThreeBoundary from './ThreeBoundary.jsx';

const StoryScene = lazy(() => import('../three/StoryScene.jsx'));

// Each person's label before and after they have settled.
const NOTES = [
  ['paid ₹3,600', 'received ₹2,400 ✓'],
  ['owes ₹1,200', 'paid ₹1,200 ✓'],
  ['owes ₹1,200', 'paid ₹1,200 ✓'],
];

/**
 * "Watch a bill split itself". With motion on, the section is tall and its content stays
 * pinned while scrolling plays the four steps. With reduced motion it is a normal section.
 */
export default function BillStory() {
  const ref = useRef(null);
  const [pinned] = useState(() => !prefersReducedMotion());
  const [use3D] = useState(() => pinned && canUse3D());
  const [ready, setReady] = useState(false);
  const tagEls = useRef([]);
  const onScreen = useOnScreen(ref);
  const p = useScrollProgress(ref, pinned);
  const { step, owedPaise, paid, done } = storyState(pinned ? p : 1);
  const tags = STORY_PEOPLE.map((person, i) => ({
    ...person,
    note: NOTES[i][paid[i] ? 1 : 0],
    ok: paid[i],
  }));

  return (
    <section
      id="x-story"
      ref={ref}
      className={pinned ? 'is-pinned' : undefined}
      aria-label="Watch a bill split itself"
    >
      <div className={`x-sticky${ready ? ' is-3d' : ''}`}>
        {use3D && (
          <ThreeBoundary>
            <Suspense fallback={null}>
              <StoryScene
                progress={p}
                tagEls={tagEls}
                active={onScreen}
                onReady={() => setReady(true)}
              />
            </Suspense>
          </ThreeBoundary>
        )}
        {use3D && ready && (
          <div className="x-tags3d" aria-hidden="true">
            {tags.map((tag, i) => (
              <div
                key={tag.name}
                className="x-tag"
                ref={(el) => {
                  tagEls.current[i] = el;
                }}
              >
                <i style={{ background: tag.color }}>{tag.letter}</i>
                <span>
                  {tag.name}
                  <small className={tag.ok ? 'ok' : undefined}>{tag.note}</small>
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="x-story-in">
          <div className="x-story-copy">
            <p className="x-eyebrow">{pinned ? 'Scroll to play' : 'How a bill settles'}</p>
            <h2 className="x-story-h">
              Watch a bill <em>split itself.</em>
            </h2>
            <ol className="x-steps">
              {STORY_STEPS.map((s, i) => (
                <li key={s.n} className={i === step ? 'on' : undefined}>
                  <b>{s.n}</b>
                  <div>
                    <strong>{s.title}</strong>
                    <span>{s.text}</span>
                  </div>
                </li>
              ))}
            </ol>
            <div className="x-meter">
              <span>Owed to Akash</span>
              <b className={owedPaise === 0 ? 'zero' : undefined}>{rupees(owedPaise)}</b>
              <i>
                <u style={{ transform: `scaleX(${owedPaise / OWED})` }} />
              </i>
            </div>
          </div>

          <div className="x-bill" data-step={step} aria-hidden="true">
            <div className="x-receipt">
              <h4>Toit Brewpub</h4>
              <p>
                <span>Indiranagar</span>
                <span>Table 7</span>
              </p>
              <p>
                <span>3 × craft beer</span>
                <span>₹1,350</span>
              </p>
              <p>
                <span>Pizza + wings</span>
                <span>₹1,640</span>
              </p>
              <p>
                <span>Tax + service</span>
                <span>₹610</span>
              </p>
              <p className="t">
                <span>Total</span>
                <span>₹3,600.00</span>
              </p>
              <p>
                <span>Paid by</span>
                <span>Akash</span>
              </p>
            </div>
            {tags.map((tag) => (
              <div key={tag.name} className="x-tag">
                <i style={{ background: tag.color }}>{tag.letter}</i>
                <span>
                  {tag.name}
                  <small className={tag.ok ? 'ok' : undefined}>{tag.note}</small>
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className={`x-done${done ? ' on' : ''}`} aria-hidden="true">
          Settled ✓
        </div>
      </div>
    </section>
  );
}

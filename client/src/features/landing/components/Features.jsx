import { FEATURES, STATS } from '../data/content.js';
import CountUp from './CountUp.jsx';

const LOG = ['Edited · Baga dinner', 'Restored · Scooter rent', 'Deleted · Duplicate chai'];
const INVITERS = [
  ['A', '#2557D6'],
  ['P', '#0F766E'],
  ['R', '#B45309'],
  ['S', '#7c3aed'],
];

/** Small looping overlay on each feature photo, like a GIF (pure CSS). */
function FeatureGif({ kind }) {
  switch (kind) {
    case 'qr':
      return (
        <div className="g-qr">
          <span className="qq" />
          <div>
            Scan &amp; pay<em>₹1,200.00</em>
          </div>
        </div>
      );
    case 'confirm':
      return (
        <div className="g-cf">
          <span>I’ve paid</span>
          <b className="ar" style={{ fontSize: 10 }}>
            →
          </b>
          <span className="ok">Confirmed ✓</span>
        </div>
      );
    case 'log':
      return (
        <div className="g-log">
          <div>
            {[...LOG, ...LOG].map((t, i) => (
              <p key={i}>
                <i />
                {t}
              </p>
            ))}
          </div>
        </div>
      );
    case 'budget':
      return (
        <div className="g-bud">
          <div className="lb">
            <span>Goa budget</span>
            <span className="al">Alert sent</span>
          </div>
          <div className="bar">
            <i />
          </div>
        </div>
      );
    case 'fx':
      return (
        <div className="g-fx">
          <div>
            <p>
              $42.00 <span>→ ₹3,528</span>
            </p>
            <p>
              €30.00 <span>→ ₹2,736</span>
            </p>
            <p>
              ฿900 <span>→ ₹2,214</span>
            </p>
          </div>
        </div>
      );
    case 'invite':
      return (
        <div className="g-inv">
          <span className="av">
            {INVITERS.map(([l, c]) => (
              <i key={l} style={{ background: c }}>
                {l}
              </i>
            ))}
          </span>
          <div>
            +3 joined
            <br />
            <code>splitzy.app/j/goa27</code>
          </div>
        </div>
      );
    default:
      return null;
  }
}

export default function Features() {
  return (
    <section
      id="features"
      className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg py-section-sm md:py-section-lg"
    >
      <div className="flex max-w-2xl flex-col gap-gutter-sm">
        <h2 className="font-headline text-display-lg-mobile text-balance text-light-on-surface md:text-display-lg">
          Everything built for Indian groups
        </h2>
        <p className="font-body text-body-lg text-pretty text-light-on-surface-variant">
          Six core capabilities designed around UPI, flatmates, and group travel.
        </p>
      </div>

      <div
        id="fx-feat"
        className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 lg:grid-cols-6"
      >
        {FEATURES.map((f) => (
          <article
            key={f.title}
            className="flex flex-col overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-low shadow-sm"
          >
            <div className="fx-im">
              <img
                src={f.img}
                alt=""
                width="640"
                height="320"
                className="h-40 w-full object-cover"
                loading="lazy"
              />
              <div className="fx-gif" aria-hidden="true">
                <FeatureGif kind={f.gif} />
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-1 p-gutter-md">
              <h3 className="font-headline text-title-lg text-light-on-surface">{f.title}</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">{f.text}</p>
            </div>
          </article>
        ))}
      </div>

      <div
        id="fx-stats"
        className="grid grid-cols-2 gap-gutter-md border-t border-light-outline-variant pt-gutter-lg lg:grid-cols-4"
      >
        {STATS.map((s) => (
          <div key={s.value} className="flex flex-col gap-1">
            <span className={`font-headline text-headline-lg-mobile tabular-nums ${s.cls}`}>
              <CountUp text={s.value} />
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant">{s.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

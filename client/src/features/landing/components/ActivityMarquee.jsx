import { MARQUEE } from '../data/content.js';

/** Two rows of example activity pills. They start scrolling in step 4. */
export default function ActivityMarquee() {
  const rows = [MARQUEE, [...MARQUEE].reverse()];
  return (
    <section className="fx-mq" aria-label="Live activity examples">
      {rows.map((items, r) => (
        <div key={r}>
          {[0, 1, 2].flatMap((copy) =>
            items.map(([text, tone]) => (
              <span
                key={`${copy}-${text}`}
                className={tone || undefined}
                aria-hidden={copy > 0 || undefined}
              >
                <i />
                {text}
              </span>
            )),
          )}
        </div>
      ))}
    </section>
  );
}

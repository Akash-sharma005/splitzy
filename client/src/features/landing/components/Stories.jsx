import { STORIES } from '../data/content.js';

// Example situations, not customer quotes (see data/content.js). Swap in real reviews later.
export default function Stories() {
  return (
    <section
      id="stories"
      className="border-y border-light-outline-variant bg-light-surface-container py-section-sm md:py-section-lg"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm uppercase tracking-wide text-light-primary">
            Made for real life
          </span>
          <h2 className="font-headline text-display-lg-mobile text-light-on-surface md:text-display-lg">
            Built for how India splits.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
          {STORIES.map((s) => (
            <article
              key={s.title}
              className="flex flex-col gap-gutter-md rounded-xl border border-light-outline-variant bg-light-surface-container-low p-gutter-xl shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="rounded-full bg-light-primary/10 px-3 py-1 font-label text-label-sm text-light-primary">
                  {s.tag}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {s.place}
                </span>
              </div>
              <h3 className="font-headline text-headline-md text-light-on-surface">{s.title}</h3>
              <p className="font-body text-body-lg text-pretty text-light-on-surface-variant">
                {s.text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

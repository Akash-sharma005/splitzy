import { JOURNAL } from '../data/content.js';

// PLACEHOLDER posts: there is no blog yet, so the cards don't link anywhere.
export default function Journal() {
  return (
    <section
      id="fx-jr"
      className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg py-section-sm md:py-section-lg"
    >
      <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wide text-light-primary">
            Journal
          </span>
          <h2 className="font-headline text-display-lg-mobile text-light-on-surface md:text-display-lg">
            From the Splitzy Journal
          </h2>
        </div>
        <a href="#top" className="font-label text-label-lg text-light-primary hover:underline">
          Back to top
        </a>
      </div>
      <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
        {JOURNAL.map((j) => (
          <article
            key={j.title}
            className="flex flex-col overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-low shadow-sm"
          >
            <img
              src={j.img}
              alt={j.alt}
              width="640"
              height="416"
              className="h-52 w-full object-cover"
              loading="lazy"
            />
            <div className="flex flex-col gap-gutter-sm p-gutter-lg">
              <span className="font-mono text-label-sm text-light-primary">{j.tag}</span>
              <h3 className="font-headline text-headline-md text-light-on-surface">{j.title}</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">{j.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

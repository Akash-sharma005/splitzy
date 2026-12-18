import { STORIES } from '../data/content.js';

// PLACEHOLDER testimonials until real ones exist (see data/content.js).
export default function Stories() {
  return (
    <section
      id="stories"
      className="border-y border-light-outline-variant bg-light-surface-container py-section-sm md:py-section-lg"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg">
        <h2 className="font-headline text-display-lg-mobile text-light-on-surface md:text-display-lg">
          Don’t take our word for it.
        </h2>
        <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
          {STORIES.map((s) => (
            <article
              key={s.name}
              className="flex flex-col justify-between gap-gutter-lg rounded-xl border border-light-outline-variant bg-light-surface-container-low p-gutter-xl shadow-sm"
            >
              <div className="flex flex-col gap-gutter-sm">
                <span
                  className="font-headline text-display-lg leading-none text-light-primary"
                  aria-hidden="true"
                >
                  “
                </span>
                <p className="font-body text-body-lg text-pretty text-light-on-surface">
                  {s.quote}
                </p>
              </div>
              <div className="flex items-center gap-gutter-md border-t border-light-outline-variant/60 pt-gutter-md">
                <img
                  src={s.img}
                  alt=""
                  width="96"
                  height="96"
                  className="h-12 w-12 rounded-full object-cover"
                  loading="lazy"
                />
                <div>
                  <p className="font-title text-title-md text-light-on-surface">{s.name}</p>
                  <p className="font-label text-label-sm text-light-on-surface-variant">{s.city}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

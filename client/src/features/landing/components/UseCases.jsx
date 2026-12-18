import { useState } from 'react';
import { USE_CASES } from '../data/content.js';

/** Dark "How Splitzy can help you" list. Hover, focus or tap a row to change the preview photo. */
export default function UseCases() {
  const [active, setActive] = useState('trips');
  const current = USE_CASES.find((u) => u.id === active) ?? USE_CASES[0];
  return (
    <section id="use-cases" className="bg-dark-surface py-section-lg text-dark-on-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm uppercase tracking-wide text-dark-primary">
            Use cases
          </span>
          <h2 className="font-headline text-display-lg-mobile text-dark-on-surface md:text-display-lg">
            How Splitzy can help you
          </h2>
        </div>
        <div className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
          <div className="flex flex-col divide-y divide-dark-outline-variant border-y border-dark-outline-variant lg:col-span-8">
            {USE_CASES.map((u) => (
              <button
                key={u.id}
                type="button"
                aria-pressed={u.id === current.id}
                onMouseEnter={() => setActive(u.id)}
                onFocus={() => setActive(u.id)}
                onClick={() => setActive(u.id)}
                className="group flex items-center justify-between gap-gutter-lg py-gutter-xl text-left"
              >
                <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-baseline">
                  <span className="font-headline text-display-lg-mobile text-dark-on-surface transition-colors group-hover:text-dark-primary md:text-display-xl">
                    {u.title}
                  </span>
                  <span className="max-w-sm font-body text-body-md text-dark-on-surface-variant">
                    {u.text}
                  </span>
                </div>
                <span
                  className={`shrink-0 text-headline-md group-hover:text-dark-primary ${u.id === current.id ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`}
                  aria-hidden="true"
                >
                  →
                </span>
              </button>
            ))}
          </div>
          <div className="lg:col-span-4">
            <div className="fx-prev rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-sm shadow-xl">
              <img
                key={current.id}
                src={current.img}
                alt={current.alt}
                width="640"
                height="640"
                className="h-80 w-full rounded-lg object-cover"
                loading="lazy"
              />
              <div className="flex items-center justify-between p-gutter-md">
                <span className="font-title text-title-md text-dark-on-surface">
                  {current.label}
                </span>
                <span className="font-mono text-label-sm text-dark-secondary">Live preview</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

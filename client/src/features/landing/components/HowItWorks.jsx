import { STEPS } from '../data/content.js';

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg py-section-sm md:py-section-lg"
    >
      <div className="flex max-w-2xl flex-col gap-gutter-sm">
        <h2 className="font-headline text-display-lg-mobile text-balance text-light-on-surface md:text-display-lg">
          This isn’t just splitting. It’s settling.
        </h2>
        <p className="font-body text-body-lg text-pretty text-light-on-surface-variant">
          Four deliberate steps from the first bill to a zeroed-out ledger.
        </p>
      </div>
      <div id="fx-chev" className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s) => (
          <div key={s.label} className="flex flex-col gap-gutter-md">
            <div className="chevron-clip relative h-52 overflow-hidden bg-light-surface-container shadow-sm">
              <img
                src={s.img}
                alt={s.alt}
                width="640"
                height="416"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-mono-md text-light-primary">{s.label}</span>
              <p className="font-body text-body-md text-light-on-surface-variant">{s.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

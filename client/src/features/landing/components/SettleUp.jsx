import { SETTLE_POINTS } from '../data/content.js';

export default function SettleUp() {
  return (
    <section
      id="fx-stl"
      className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-gutter-xl px-gutter-lg py-section-sm md:py-section-lg lg:grid-cols-12"
    >
      <div className="flex flex-col gap-gutter-lg pt-gutter-md lg:col-span-4">
        {SETTLE_POINTS.map((p) => (
          <div
            key={p.title}
            className="flex flex-col gap-1 border-t border-light-outline-variant pt-gutter-md"
          >
            <span className="font-title text-title-md text-light-on-surface">{p.title}</span>
            <p className="font-body text-body-md text-light-on-surface-variant">{p.text}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-gutter-xl lg:col-span-8">
        <h2 className="font-headline text-display-lg-mobile text-balance text-light-on-surface md:text-display-xl">
          Don’t chase friends. Settle up.
        </h2>
        <div className="relative overflow-hidden rounded-xl border border-light-outline-variant/60 shadow-lg">
          <img
            src="/images/landing/flat-living-room.svg"
            alt="Sunlit modern Indian flatmate apartment living room"
            width="1280"
            height="520"
            className="h-96 w-full object-cover md:h-[520px]"
            loading="lazy"
          />
          <div className="fx-note">
            <b>✓</b>
            <span>
              Priya paid you ₹1,200
              <small>UPI · Confirmed just now</small>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

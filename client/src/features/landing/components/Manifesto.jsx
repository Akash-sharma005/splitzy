export default function Manifesto() {
  return (
    <section className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg py-section-sm md:py-section-lg">
      <p className="max-w-5xl font-headline text-headline-lg-mobile leading-tight text-light-on-surface md:text-display-lg">
        <span className="text-light-on-surface-variant">
          Shared life in India runs on trust, chai, and last-minute plans.
        </span>{' '}
        We built Splitzy so every <span className="text-light-primary">shared rupee</span> is
        tracked in exact paise, settled over <span className="text-light-primary">direct UPI</span>,{' '}
        <span className="text-light-on-surface-variant">
          and confirmed without awkward reminders.
        </span>
      </p>
      <div className="fx-clip w-full overflow-hidden rounded-xl border border-light-outline-variant/60 shadow-lg">
        <img
          src="/images/landing/wordmark-dinner.svg"
          alt="Young Indian friends laughing over dinner at a warm sunlit bistro"
          width="1280"
          height="480"
          className="h-80 w-full object-cover md:h-[480px]"
          loading="lazy"
        />
      </div>
    </section>
  );
}

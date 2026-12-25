import { NAV_LINKS } from '../data/content.js';
import SplitzyLogo from './SplitzyLogo.jsx';

export default function LandingFooter() {
  return (
    <footer className="bg-dark-surface pb-gutter-xl pt-section-sm text-dark-on-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg">
        <div className="flex flex-col justify-between gap-gutter-lg border-b border-dark-outline-variant pb-gutter-xl md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <SplitzyLogo tone="dark" size={36} />
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Split bills, not friendships.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-lg">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="font-label text-label-lg text-dark-on-surface-variant hover:text-dark-on-surface"
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md font-body text-body-md text-dark-on-surface-variant">
          <p>
            © {new Date().getFullYear()} Splitzy. Made for flatmates, trips and friends in India.
          </p>
          <p className="flex gap-gutter-lg">
            <a href="/privacy" className="hover:text-dark-on-surface">
              Privacy policy
            </a>
            <a href="/terms" className="hover:text-dark-on-surface">
              Terms of use
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

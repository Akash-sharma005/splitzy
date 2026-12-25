import { useEffect } from 'react';
import { SplitzyMark } from '../landing/components/SplitzyLogo.jsx';
import { PRIVACY, TERMS } from './content.js';
import '../landing/landing.css';

const PAGES = { privacy: PRIVACY, terms: TERMS };

/** /privacy and /terms. Open to everyone, and linked from the bottom of the homepage. */
export default function LegalPage({ page }) {
  const { title, updated, intro, sections } = PAGES[page];
  useEffect(() => window.scrollTo(0, 0), [page]);
  return (
    <div className="landing-root min-h-svh">
      <title>{`${title} · Splitzy`}</title>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-gutter-lg py-gutter-lg">
        <a href="/" className="flex items-center gap-2 text-[20px] font-bold">
          <SplitzyMark size={32} />
          Splitzy
        </a>
        <a href="/" className="text-[15px] font-semibold text-[#2557d6] hover:underline">
          Back to home
        </a>
      </header>
      <main className="mx-auto max-w-3xl px-gutter-lg pt-gutter-xl pb-section-lg">
        <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em]">
          {title}
        </h1>
        <p className="mt-2 text-[14px] text-[#5c667a]">Last updated: {updated}</p>
        <p className="mt-6 text-[18px] leading-relaxed">{intro}</p>
        {sections.map((s) => (
          <section key={s.title} className="mt-10">
            <h2 className="font-display text-[25px] leading-[1.2] font-semibold">{s.title}</h2>
            <div className="mt-3 grid gap-3 text-[16px] leading-relaxed text-[#3d4657]">
              {s.text && <p>{s.text}</p>}
              {s.points && (
                <ul className="grid gap-2">
                  {s.points.map((point) => (
                    <li key={point} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#14b8a6]"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
              {s.after && <p>{s.after}</p>}
            </div>
          </section>
        ))}
      </main>
      <footer className="border-t border-[#e2e6ee] py-gutter-lg text-center text-[14px] text-[#5c667a]">
        <a href="/privacy" className="hover:underline">
          Privacy
        </a>
        <span className="mx-3">·</span>
        <a href="/terms" className="hover:underline">
          Terms
        </a>
      </footer>
    </div>
  );
}

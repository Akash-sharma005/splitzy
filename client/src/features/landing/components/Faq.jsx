import { useState } from 'react';
import { FAQS } from '../data/content.js';

/** FAQ using native <details>. Opening one closes the others. */
export default function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="x-faq" className="y-sec">
      <div className="y-wrap y-faqgrid">
        <div className="y-head">
          <p className="y-eye">Questions</p>
          <h2 className="y-h2">
            Good to <em>know.</em>
          </h2>
          <p className="y-lead">
            Still curious? The answers are short, like settling up should be.
          </p>
        </div>
        <div className="y-faq">
          {FAQS.map((f, i) => (
            <details
              key={f.q}
              open={open === i}
              onToggle={(e) => {
                if (e.currentTarget.open) setOpen(i);
                else if (open === i) setOpen(-1);
              }}
            >
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

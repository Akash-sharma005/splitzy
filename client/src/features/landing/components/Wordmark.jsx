// Giant SPLITZY with a photo showing through the letters, over a stacked 3D shadow.
const LAYERS = [
  [7.2, 10.4, 0.35, '#16368A'],
  [6.3, 9.1, 0.42, '#16368A'],
  [5.4, 7.8, 0.49, '#16368A'],
  [4.5, 6.5, 0.56, '#16368A'],
  [3.6, 5.2, 0.63, '#16368A'],
  [2.7, 3.9, 0.7, '#16368A'],
  [1.8, 2.6, 0.77, '#2557D6'],
  [0.9, 1.3, 0.84, '#2557D6'],
];

const TEXT = {
  x: 600,
  y: 188,
  textAnchor: 'middle',
  fontFamily: "'Fraunces Variable', Fraunces, serif",
  fontWeight: 700,
  fontSize: 228,
  letterSpacing: 10,
};

export default function Wordmark() {
  return (
    <section
      id="fx-wm"
      aria-label="Splitzy wordmark"
      className="w-full bg-light-surface py-section-sm md:py-section-lg"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-gutter-md px-gutter-lg">
        <svg
          viewBox="0 0 1200 220"
          className="block h-auto w-full overflow-visible"
          role="img"
          aria-label="SPLITZY wordmark filled with friends at dinner"
        >
          <defs>
            <pattern id="splitzy-trip-fill" patternUnits="userSpaceOnUse" width="1200" height="220">
              <image
                href="/images/landing/wordmark-dinner.svg"
                x="-400"
                y="-200"
                width="1700"
                height="960"
                preserveAspectRatio="xMidYMid slice"
              />
            </pattern>
          </defs>
          {LAYERS.map(([dx, dy, op, fill]) => (
            <text
              key={dx}
              {...TEXT}
              fill={fill}
              opacity={op}
              transform={`translate(${dx},${dy})`}
              aria-hidden="true"
            >
              SPLITZY
            </text>
          ))}
          <text {...TEXT} fill="url(#splitzy-trip-fill)">
            SPLITZY
          </text>
        </svg>
        <p className="font-label text-label-lg uppercase tracking-wide text-light-on-surface-variant">
          Settle in one tap
        </p>
      </div>
    </section>
  );
}

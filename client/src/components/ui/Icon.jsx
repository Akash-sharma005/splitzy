const PATHS = {
  dashboard: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  groups:
    'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 19c.4-3 2.6-5 5.5-5s5.1 2 5.5 5M16 11a2.6 2.6 0 1 0 0-5.2M16.5 14c2.6.2 4.5 2 5 5',
  friends: 'M12 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.5-3.6 3.3-6 7-6s6.5 2.4 7 6',
  activity: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4M12 8v4.5l3 1.8',
  insights: 'M4 19V9M10 19V5M16 19v-7M21 19H3',
  bell: 'M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20.5a2.2 2.2 0 0 0 4 0',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  rupee: 'M7 5h10M7 10h10M9 5c8 0 8 9 0 9l7 6',
  close: 'M6 6l12 12M18 6L6 18',
  next: 'M9 5l7 7-7 7',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  whatsapp:
    'M3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 8 19.3zM9 8.3c-.6 3 3.6 7 6.6 6.5l.5-1.7-2-1-1 .9c-1-.4-1.9-1.3-2.2-2.2l.9-1-.9-2z',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  logout: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  pen: 'M5 19l1-4L16 5l3 3L9 18z',
  archive: 'M4 5h16v4H4zM6 9v10h12V9M10 13h4',
  bin: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
  mail: 'M4 6h16v12H4zM4.5 7l7.5 6 7.5-6',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2',
  laptop: 'M5 6h14v10H5zM2.5 19h19',
  phone: 'M7.5 3h9v18h-9zM11 18h2',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z',
};

/** Line icons for the app pages. Decorative: put the meaning in text or an aria-label. */
export function Icon({ name, size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

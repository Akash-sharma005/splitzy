// Static homepage copy, taken from the approved design (Splitzy-Homepage-Final.html).
// Testimonials and journal posts are PLACEHOLDERS until real ones exist.

const IMG = '/images/landing';

export const NAV_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#use-cases', label: 'Use cases' },
  { href: '#features', label: 'Features' },
  { href: '#stories', label: 'Stories' },
];

export const HERO_CHIPS = [
  {
    cls: 'x-c1',
    icon: '✓',
    bg: '#E6F7F5',
    fg: '#0F766E',
    title: 'Priya paid ₹1,200',
    sub: 'UPI · Confirmed',
  },
  {
    cls: 'x-c2',
    icon: '₹',
    bg: '#FEF3C7',
    fg: '#B45309',
    title: 'Goa budget 80%',
    sub: '₹19,200 of ₹24,000',
  },
  {
    cls: 'x-c3',
    icon: '$',
    bg: '#EBF1FC',
    fg: '#2557D6',
    title: 'USD 42 → ₹3,528',
    sub: 'Today’s rate',
  },
];

export const TRUST_AVATARS = [
  { letter: 'A', color: '#2557D6' },
  { letter: 'P', color: '#0F766E' },
  { letter: 'R', color: '#B45309' },
  { letter: 'K', color: '#7c3aed' },
];

export const STORY_STEPS = [
  { n: '01', title: 'Add the bill', text: 'Toit Brewpub, ₹3,600, paid by Akash.' },
  { n: '02', title: 'Split it fairly', text: 'Three ways, to the exact paisa: ₹1,200.00 each.' },
  { n: '03', title: 'Settle over UPI', text: 'Priya and Rahul pay with a prefilled link.' },
  { n: '04', title: 'Everyone at ₹0', text: 'Akash confirms. Balances clear. Friendship intact.' },
];

export const STORY_PEOPLE = [
  { letter: 'A', name: 'Akash', note: 'paid ₹3,600', color: '#2557D6' },
  { letter: 'P', name: 'Priya', note: 'owes ₹1,200', color: '#0F766E' },
  { letter: 'R', name: 'Rahul', note: 'owes ₹1,200', color: '#B45309' },
];

export const STEPS = [
  {
    img: `${IMG}/step-add.webp`,
    alt: 'Add expenses in seconds',
    label: '01 Add',
    text: 'Log ₹ or foreign bills with receipt photos in seconds.',
  },
  {
    img: `${IMG}/step-split.svg`,
    alt: 'Split equally or by shares',
    label: '02 Split',
    text: 'Divide equally, by exact ₹, percentages, or custom shares.',
  },
  {
    img: `${IMG}/step-settle.svg`,
    alt: 'Settle via UPI',
    label: '03 Settle',
    text: 'Launch PhonePe, GPay, or Paytm with the exact amount prefilled.',
  },
  {
    img: `${IMG}/step-track.svg`,
    alt: 'Track trip budgets and history',
    label: '04 Track',
    text: 'Watch trip budgets and permanent edit logs stay crystal clear.',
  },
];

export const SETTLE_POINTS = [
  { title: 'Get clarity', text: 'See simplified balances across every group without mental math.' },
  {
    title: 'Move forward',
    text: 'Two-step confirmation ensures balances only clear when funds arrive.',
  },
];

export const USE_CASES = [
  {
    id: 'trips',
    title: 'Trips',
    text: 'Goa villas, Leh road trips, and multi-currency flights with budget alerts.',
    img: `${IMG}/trip-goa-beach.svg`,
    alt: 'Friends on a coastal trip',
    label: 'Trips · Goa & beyond',
  },
  {
    id: 'flatmates',
    title: 'Flatmates',
    text: 'Monthly rent, cook, maid, Wi-Fi, and groceries settled on the 1st.',
    img: `${IMG}/flat-living-room.svg`,
    alt: 'A shared flat living room',
    label: 'Flatmates · Rent & utilities',
  },
  {
    id: 'dinners',
    title: 'Dinners',
    text: 'Weekend brewery tabs and cafe runs split by exact items or shares.',
    img: `${IMG}/wordmark-dinner.svg`,
    alt: 'Friends at dinner',
    label: 'Dinners · Bangalore & beyond',
  },
];

// gif: which looping overlay sits on the card photo (see FeatureGif in Features.jsx)
export const FEATURES = [
  {
    img: `${IMG}/step-settle.svg`,
    title: 'UPI pay prefilled',
    text: 'Deep-link PhonePe, GPay, or Paytm with exact ₹ amount.',
    gif: 'qr',
  },
  {
    img: `${IMG}/feature-confirm.svg`,
    title: 'I’ve paid → Confirm',
    text: 'Balances clear only once the receiver taps Confirm.',
    gif: 'confirm',
  },
  {
    img: `${IMG}/feature-edit-history.svg`,
    title: 'Edit history',
    text: 'Permanent audit log of every edit, delete, and restore.',
    gif: 'log',
  },
  {
    img: `${IMG}/step-track.svg`,
    title: 'Trip budget',
    text: 'Automatic 80% and 100% spend alerts for groups.',
    gif: 'budget',
  },
  {
    img: `${IMG}/feature-multi-currency.svg`,
    title: 'Multi-currency',
    text: 'Log USD, EUR, or THB converted cleanly into INR.',
    gif: 'fx',
  },
  {
    img: `${IMG}/feature-invite.svg`,
    title: 'Invite by link',
    text: 'Expiring, resettable links to preview and join fast.',
    gif: 'invite',
  },
];

export const STATS = [
  { value: '₹0 fees', text: 'Zero payment gateway markup', cls: 'text-light-on-surface' },
  { value: '1 paise precision', text: 'Integer-paise ledger accuracy', cls: 'text-light-primary' },
  { value: '4 split modes', text: 'Equal, exact, percent, shares', cls: 'text-mint-jade' },
  { value: '2-step confirm', text: 'Verified by the receiver', cls: 'text-light-on-surface' },
];

// tone: '' green dot, 'a' amber, 'c' blue
export const MARQUEE = [
  ['Rahul paid ₹1,200 via UPI · Confirmed', ''],
  ['Goa Trip budget · 80% alert', 'a'],
  ['USD 42.00 → ₹3,528.00', 'c'],
  ['Flat 4B rent · ₹28,500 split 3 ways', 'c'],
  ['Priya joined “Manali 2027” by link', ''],
  ['Wi-Fi bill · ₹999 split 4 ways', 'c'],
  ['Coorg stay · ₹18,400 settled', ''],
];

// Example situations Splitzy is built for. Not customer quotes: there are no real reviews yet.
export const STORIES = [
  {
    tag: 'Flatmates',
    place: 'A 3BHK in Bengaluru',
    title: 'Rent, cook and power, settled on the 1st',
    text: 'Everyone gets one prefilled UPI request with their exact share. Nobody has to chase anyone in the WhatsApp group.',
  },
  {
    tag: 'Trip',
    place: 'Six friends in Goa',
    title: 'Always clear who has paid',
    text: 'Each payment shows as “I’ve paid” until the person receiving it confirms. Pending and settled never get mixed up.',
  },
  {
    tag: 'Abroad',
    place: 'A week in Thailand',
    title: 'Baht and rupees in one group',
    text: 'Log expenses in any currency. Splitzy converts them to rupees and keeps an edit history for every change.',
  },
];

// Planned guides. Shown as "Coming soon" until the articles exist.
export const JOURNAL = [
  {
    img: `${IMG}/trip-goa-beach.svg`,
    alt: 'Goa trip expense guide',
    tag: 'TRIP PLAYBOOK',
    title: 'How to run a 6-friend Goa trip without a single spreadsheet',
    text: 'Set a group budget, log scooter rentals on the spot, and settle once on Sunday night.',
  },
  {
    img: `${IMG}/flat-living-room.svg`,
    alt: 'Flatmate expense setup',
    tag: 'FLATMATES',
    title: 'Splitting rent, maid, and Wi-Fi fairly in a shared 3BHK',
    text: 'Use custom shares for master bedrooms and equal splits for shared utilities.',
  },
  {
    img: `${IMG}/journal-paise.svg`,
    alt: 'Why integer paise math matters',
    tag: 'ENGINEERING',
    title: 'Why Splitzy calculates every bill in integer paise',
    text: 'Zero rounding drift, immutable edit logs, and two-step UPI confirmation explained.',
  },
];

export const CHAT_MESSAGES = [
  { side: 'l', text: 'bro who paid for petrol??' },
  { side: 'r', text: 'me. ₹1,000. I’ll put it in the sheet' },
  { side: 'l', text: 'which sheet 😭' },
  { side: 'l', text: 'I think I already sent u 500?' },
  { side: 'r', text: 'that was for the villa na' },
  { side: 'l', text: 'ok I’ll send later' },
  { side: 'sys', text: 'Rahul left the group' },
];
export const CHAT_BAD = [
  '11 messages to settle one petrol bill',
  'Spreadsheet nobody updates',
  '“I’ll send later” → never',
  'Rounding errors, awkward reminders',
];
export const CHAT_GOOD = [
  'Every bill logged in seconds',
  'Fewest possible payments',
  'One-tap UPI, prefilled amount',
  'Exact to the paisa, always ₹0 total',
];
export const SPLITZY_ROWS = [
  ['⛽ Petrol', '₹1,000 · Sneha'],
  ['🏡 Villa', '₹12,000 · Akash'],
  ['🛵 Scooters', '₹2,400 · Rahul'],
];

export const FAQS = [
  {
    q: 'Does Splitzy hold or move my money?',
    a: 'No. Splitzy opens your UPI app (PhonePe, GPay or Paytm) with the amount prefilled. Money goes straight from your bank to your friend’s. We never touch it.',
  },
  {
    q: 'Why does it count in paise?',
    a: 'Every amount is stored as a whole number of paise, so ₹1,000 split three ways is ₹333.34 + ₹333.33 + ₹333.33. Nothing gets lost to rounding, and every group always adds up to exactly ₹0.',
  },
  {
    q: 'What if someone says they paid but didn’t?',
    a: 'Balances only change when the person receiving the money taps Confirm. “I’ve paid” just marks it as pending.',
  },
  {
    q: 'Can I add expenses in dollars or baht?',
    a: 'Yes. Log it in the currency you paid in, and Splitzy converts it to rupees at that day’s rate.',
  },
  {
    q: 'Do my friends need an account?',
    a: 'They join with one invite link. You can reset the link any time if it gets shared too widely.',
  },
  { q: 'Is it free?', a: 'Yes. No payment gateway, so there are no fees to pass on.' },
];

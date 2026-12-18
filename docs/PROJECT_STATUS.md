# Splitzy – Project status

This file tracks what has been built in Splitzy, step by step.
If the chat history or a laptop is ever lost, start here.

How to keep this file up to date is explained in `AGENTS.md`.
All code lives on one GitHub branch: `main`.

**Last updated:** 18 Dec 2026

---

## At a glance

| #   | Feature          | Status | Finished           |
| --- | ---------------- | ------ | ------------------ |
| 1   | Project scaffold | Done   | Before 17 Dec 2026 |
| 2   | Homepage         | Done   | 18 Dec 2026        |

## Working on now

Nothing right now.

## Next

1. The app shell for logged-in pages (Prompt 0 in the project brief).
2. Then groups, expenses, balances and settlements, in the order the brief gives.

---

## 1. Project scaffold

**Status:** Done

This is the starting code the project came with.

**What works**

- Sign up, log in and log out. Login is kept in a secure cookie.
- Changing your profile and password.
- The money maths: amounts are stored in paise, and bills split correctly
  (equal, exact amount, percent, shares).
- Working out the fewest payments to settle a group.
- UPI payment links.
- Live updates (Socket.io) are wired up.

**What is not built yet**

- Groups, expenses, balances, settlements, activity, notifications and insights.
  Their server routes exist but reply "not implemented" (error 501).
- The app pages after login are empty placeholders.

**Where the code is**

- `shared/` – money maths used by both the server and the app.
- `server/` – the API.
- `client/` – the React app.

**How to check**

- Run `npm test`.
- Run `npm run dev` and sign up at http://localhost:5173/signup.

---

## 2. Homepage

**Status:** Done · **Started:** 18 Dec 2026 · **Finished:** 18 Dec 2026

The public page at `/` that explains Splitzy, with live demos, motion and 3D.
It only loads on the homepage, so the app pages stay fast.

**Where the code is:** `client/src/features/landing/`

### Plan

- [x] Step 1 – Setup
- [x] Step 2 – Static page
- [x] Step 3 – Interactive demos
- [x] Step 4 – Motion
- [x] Step 5 – 3D
- [x] Step 6 – Polish
- [x] Extra – New logo

### Step log

**Plan agreed – 18 Dec 2026**

- Akash approved a 6-step plan.
- Code is written straight into Akash's folder.
- Akash checks each step before the next one starts.

**Step 1: Setup – 18 Dec 2026**

- Added Tailwind, only for the homepage, so login and signup look the same as before.
- Added the Splitzy colours and fonts (`client/src/styles/theme.css`).
- Added the homepage images (`client/public/images/landing/`).
- Moved the "fewest payments" maths into `shared/` so the homepage demos can use it.
- Checked: build, lint and all tests pass. Login and signup look unchanged.

**Step 2: Static page – 18 Dec 2026**

- Built all 20 sections of the page, without any clicking or animation yet.
- All the text lives in one file: `landing/data/content.js`.
- Checked: compared screenshots with the design, on desktop and mobile.

**Step 3: Interactive demos – 18 Dec 2026**

- Made the demos work: split calculator, "try it yourself" playground, rent calculator,
  feature playground, chat vs Splitzy switch and the FAQ.
- The demos use the same money maths as the app and never call the server.
- Checked: 21 tests for the demo maths, and clicked through every demo.

**Step 4: Motion – 18 Dec 2026**

- Added smooth scrolling, sections that fade in, the scroll progress bar and the
  "Watch a bill split itself" scroll story.
- People who turn on "reduce motion" on their device get a calm page with no animation.
- Main files: `components/MotionLayer.jsx`, `styles/motion.css`.
- Checked: scrolled through the whole page with a script, and with reduce motion on.

**Step 5: 3D – 18 Dec 2026**

- Hero: a 3D phone showing the app, with ₹ coins flying around it.
- Scroll story in 3D: the bill tears into coins, Priya and Rahul pay Akash, then "Settled".
- 3D only loads on devices that can handle it. Others get the flat version.
- Main folder: `landing/three/`.
- Checked: screenshots on desktop and mobile, no errors.

**Step 6: Polish – 18 Dec 2026**

- Custom mouse cursor with a ₹ trail, buttons that lean toward the mouse,
  cards that tilt, a short ₹ coin intro screen and stats that count up.
- Page title, description and share image for links.
- Keyboard support: you can Tab through everything and see where you are.
- Checked: Lighthouse scores accessibility 100 and SEO 100. 25 tests pass.

**Extra: New logo – 18 Dec 2026**

- Akash picked the "Split coin" logo (option 1 of 7): a coin cut in two, blue and teal.
- It is used in the top bar, the footer, the browser tab icon and the share image.
- Main file: `components/SplitzyLogo.jsx`. Use the same logo on the app pages later.

**Final check – 18 Dec 2026**

- No code changed. Ran every check: lint, formatting, tests (client 25, server 13,
  shared 26) and the build. All pass.
- Akash reviewed it and said it all looks good.

**Saved to GitHub – 18 Dec 2026**

- Akash approved committing and pushing.
- Committed the homepage work, this status file and `AGENTS.md`, then pushed to GitHub.
- `.env` and other secrets were left out (they are in `.gitignore`).

**Moved to one branch – 18 Dec 2026**

- Akash decided to keep everything on one branch: `main`.
- The homepage work was first pushed to `dev`. It was then merged into `main` and pushed.
- From now on, all work is committed and pushed to `main` only.

### Known gaps

- The testimonials and journal posts are sample content. They are marked
  `PLACEHOLDER` in the code.
- The library `@react-three/drei` is installed but not used. It can be removed.

### How to check

- Run `npm run dev` and open http://localhost:5173.
- Run `npm test -w client` for the demo maths tests.

---

<!--
Template for a new feature. Copy it, fill it in, add a row to "At a glance",
and list the feature under "Working on now" until it is done.

## N. Feature name

**Status:** In progress · **Started:** DD Mon YYYY

One or two short sentences on what this feature does for the user.

**Where the code is:** ...

### Plan

- [ ] Step 1 – ...
- [ ] Step 2 – ...

### Step log

**Step 1: ... – DD Mon YYYY**

- What was done, in plain words.
- Main files changed.
- Checked: how we know it works.

### Decisions

- Anything Akash decided, and why.

### Known gaps

- ...

### How to check

- ...
-->

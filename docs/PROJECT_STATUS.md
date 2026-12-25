# Splitzy – Project status

This file tracks what has been built in Splitzy, step by step.
If the chat history or a laptop is ever lost, start here.

How to keep this file up to date is explained in `AGENTS.md`.
All code lives on one GitHub branch: `main`.

**Last updated:** 25 Dec 2026

---

## At a glance

| #   | Feature          | Status | Finished           |
| --- | ---------------- | ------ | ------------------ |
| 1   | Project scaffold | Done   | Before 17 Dec 2026 |
| 2   | Homepage         | Done   | 18 Dec 2026        |
| 3   | Signup and login | Done   | 20 Dec 2026        |
| 4   | Emails with Amazon SES | Done | 24 Dec 2026 |
| 5   | Deploy (Vercel + Render) | Done | 20 Dec 2026 |
| 6   | App shell and dashboard | Done | 24 Dec 2026 |
| 7   | Groups and invite link | Done | 24 Dec 2026 |
| 8   | Expenses and who pays whom | Done | 24 Dec 2026 |
| 9   | Dashboard expenses, Friends and Activity | Done | 24 Dec 2026 |
| 10  | Settle up | In progress | – |
| 11  | Profile and settings | Done | 23 Dec 2026 |
| 12  | Insights | Done | 24 Dec 2026 |
| 13  | A different picture for each page | Done | 24 Dec 2026 |
| 14  | Manage groups | Done | 24 Dec 2026 |
| 15  | Reminders and budget alerts | Done | 24 Dec 2026 |
| 16  | Testing and security check | In progress | – |
| 17  | Email verification at signup | In progress | – |
| 18  | Database library update | In progress | – |
| 19  | Google login | Done | 25 Dec 2026 |
| 20  | GitHub page | Done | 25 Dec 2026 |

## Working on now

Features 1 to 9 and 11 to 15 are done: live, and tried on the live site on 24 Dec 2026 with test
accounts (see 16). What is still open:

- **10. Settle up:** Live and tested, except for a real ₹1 payment on a phone. Akash will try it.
- **15. Reminders and budget alerts:** The Monday email sends for the first time on 28 Dec 2026, if
  its two GitHub secrets are right.
- **16. Testing and security check:** Two rounds are live (24 Dec 2026). The third one, going through
  the app as a new user and with a bad connection, is described there.
- **17. Email verification at signup:** Live since 24 Dec 2026 (`5a32191`). One real signup on the
  live site still has to be tried.
- **18. Database library update:** Built and tested on a copy. Not pushed yet: waiting for Akash's yes.

## Next

1. Bill photos and other currencies (extras).
2. The rest of the app shell: a drop-down list on the bell.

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

**Hid the debug button – 19 Dec 2026**

- Akash saw a small round beach picture at the bottom left of the homepage.
- It is the TanStack Query debug button. It came with the scaffold and only shows
  on your own computer while developing, never on the live site.
- Akash asked to hide it on the homepage. It still shows on the app pages for debugging.
- Files: `client/src/app/devtoolsVisibility.js` (new), `client/src/app/providers.jsx`,
  `landing/pages/LandingPage.jsx`.
- Checked: lint, client tests (25) and build pass. With a script, the button is gone
  on `/` and still there on `/login`.
- Not committed yet.

**Removed the big SPLITZY word – 19 Dec 2026**

- Akash asked to remove the big "SPLITZY" word section with "Settle in one tap".
- It is taken off the page. The manifesto text and the food table picture stay.
- Files: `landing/pages/LandingPage.jsx`. The old `components/Wordmark.jsx` is no
  longer used and can be deleted.
- Checked: lint, formatting and build pass. A screenshot shows the bill story now
  goes straight into the manifesto, with no errors.
- Not committed yet.

**Fixed 8 issues from the design review – 19 Dec 2026**

- Plan: I reviewed the page on desktop and phone and listed 8 issues. Akash asked me to fix
  all of them.
- Last blue "Split the bill" box: on phones the coins are now small and sit in the corners,
  so they no longer cover the heading or the button.
- Bill story on phones: the receipt is bigger and placed lower. The receipt text was washed
  out on every screen (the lights were too bright on the paper), so it is readable now.
- Footer: removed the big SPLITZY word and added a short copyright line.
- Shorter page: removed the "Toit Brewpub" split calculator. It repeated the bill story and
  the settle-up card. The Goa playground, rent calculator and feature playground stay.
- Story balance: renamed it "Owed to Akash". It stays at ₹2,400 (Priya and Rahul's shares)
  and only goes down when Akash confirms each payment. Splitting the bill or sending a payment
  no longer changes it. Faded steps are easier to read.
- Made-up content: the testimonials with fake names and photos are now 3 example situations
  ("Built for how India splits"). The journal cards say "Coming soon".
- Navbar: see-through at the very top of the page, so it no longer hides the hero coins.
  It turns into dark glass once you scroll.
- "The group chat vs Splitzy" heading is now left-aligned like the others.
- Files: `BillStory.jsx`, `ChatVsSplitzy.jsx`, `Journal.jsx`, `LandingFooter.jsx`,
  `LandingNav.jsx`, `MotionLayer.jsx`, `Stories.jsx`, `data/content.js`, `lib/story.js`,
  `lib/lab.test.js`, `lib/pointer.js`, `pages/LandingPage.jsx`, `styles/motion.css`,
  `styles/sections.css`, `three/StoryScene.jsx` (all in `client/src/features/landing/`).
- Checked: lint, formatting, client tests (25) and build pass. Screenshots of the whole page
  on desktop (1440 wide) and phone (390 wide) look right.
- Not committed yet.

**Fixed the cut-off "t" in the hero – 19 Dec 2026**

- Akash saw the "t" in "not" looking cut in half in "Split bills, not friendships."
- Cause: italic letters lean past their box, and both the gradient colour and the
  rise animation's clip stop at the box edge.
- Fix: a little extra room on the right of those words (taken back with a negative margin,
  so spacing looks the same). Did the same for "Keep the friends." in the last blue box.
- Files: `styles/sections.css`, `styles/motion.css`.
- Checked: close-up screenshots at 1440, 1280 and phone width show the whole "t". Lint,
  formatting and build pass.
- Not committed yet.

**Deleted unused files – 19 Dec 2026**

- Akash asked to delete the files the homepage no longer uses.
- Deleted: `components/Wordmark.jsx`, `components/SplitCalculator.jsx`,
  `lib/calculator.js` (only the split calculator used it, with its 5 tests) and the
  3 `avatar-*.svg` images.
- Also fixed the hero's "New · Two-step UPI settle-up" pill. It pointed to the removed
  calculator, so it now scrolls to "Don't chase friends. Settle up.".
- Updated the image list in `client/public/images/landing/README.md`.
- Checked: lint, formatting, client tests (20, down from 25 after removing the calculator
  tests) and build pass. Nothing else refers to the deleted files.
- Not committed yet.

**Removed "USD 42 → ₹3,528" – 25 Dec 2026**

- Splitzy only works in rupees for now, so this example promised something it cannot do.
  Akash approved removing it.
- Removed the small card in the hero, the same line in the moving strip of examples, and the
  same card on the login and signup pages.
- Files: `landing/data/content.js`, `landing/styles/motion.css`, `landing/styles/sections.css`,
  `auth/components/BrandPanel.jsx`.
- Checked: lint, all tests and the build pass. Looked at the homepage and login page.

**Removed the other promises about currencies – 25 Dec 2026**

- Five more places on the homepage said Splitzy works with other currencies. It does not yet.
- Removed the "Multi-currency" card, the currency converter demo and the "Abroad" story, and
  moved the cards that are left so there are no empty gaps.
- Took "multi-currency" out of the trips text. The question about dollars and baht now says
  "Not yet, only rupees for now".
- The picture `feature-multi-currency.svg` is not used now. It is kept for when other
  currencies are built.
- Files: `data/content.js`, `components/FeatureLab.jsx`, `components/Features.jsx`,
  `components/Stories.jsx`, `lib/lab.js`, `lib/lab.test.js`, `styles/sections.css`,
  `styles/motion.css` (all in `client/src/features/landing/`).
- Checked: lint, tests and build pass (the 2 tests for the removed converter are gone).
  Looked at the page on desktop and phone sizes.
- Pushed to main on 25 Dec 2026, together with the code for Google login.

### Known gaps

- There are no real reviews yet, so the "Stories" section shows example situations.
  The journal guides are not written yet and show "Coming soon".
- The library `@react-three/drei` is installed but not used. It can be removed.

### How to check

- Run `npm run dev` and open http://localhost:5173.
- Run `npm test -w client` for the demo maths tests.

---

## 3. Signup and login

**Status:** Done · **Started:** 19 Dec 2026 · **Finished:** 20 Dec 2026

The real login, signup, forgot password, reset password and welcome pages from the
design, plus the few server pieces login still lacks. Prompt 1 in the brief.

**Full plan:** https://claude.ai/artifact/BhmRrfiY6VpDr4UKLazWB8

### What already works

- Server: signup, login, logout, log out everywhere, `/auth/me`, with tests.
- Login is kept in httpOnly cookies (15-minute access, 7-day refresh). Refresh tokens rotate.
- Passwords use bcrypt. Login and signup are rate limited.
- Every logged-in route checks the cookie. Every group route checks membership.
  Admin actions have their own check. Live updates use the same cookie.
- App: plain login and signup forms that work.

### Plan

- [x] Step 1 – New login and signup pages with 3D.
- [x] Step 2 – Forgot password, reset password and welcome pages, same style.
- [x] Step 3 – Server: forgot and reset password (hashed token, 30 minutes, single use,
      logs out all devices), UPI at signup, error texts, activity record, tests.
- [x] Step 4 – Fun touches (confetti, coin snap, meter faces, shake) and final check.

### Step log

**Plan written – 19 Dec 2026**

- Akash asked what to build next after the homepage. I first suggested the app shell.
- Akash chose signup and login first. Plan changed to this feature. The app shell comes next.
- Open questions, with the default used unless Akash says otherwise:
  - After login, people land on the current dashboard placeholder until the shell is built.
  - Reset emails are printed in the server log on the laptop; real sending needs SMTP in `.env`.
  - Keep the rate limit at 20 tries per 15 minutes, with a matching message.
  - No email verification or Google login for now.
  - Welcome "Create a group" goes to the Groups page until groups are built.
  - Password stays 8 to 128 characters; the strength meter only guides.
- No code changed. Not committed.

**Plan changed – 19 Dec 2026**

- Akash chose the full option (C) with all defaults.
- Akash found the old plain login and signup pages weird and asked for the pages first,
  with really good 3D. So the pages now come before the server work (new order above).
- Akash asked for my own 3D design, as good as the homepage, not a copy of the prototype.

**Step 1: New login and signup pages with 3D – 19 Dec 2026**

- Split screen. Left: a night-sky panel with the Splitzy logo as a real 3D metal coin cut in
  two (blue and teal). The halves breathe apart and back together, small ₹ coins orbit it,
  sparkles drift up, everything leans toward the mouse, and coins flip when you point at them.
  Switching to Sign up turns the coin and opens it wider.
- Also on the panel: "Split bills, not friendships." with words rising in, and glass
  notifications that take turns.
- Right: the form card with a sliding Log in / Sign up switch.
- Login: email, password with show/hide, "Forgot password?" (a temporary page until step 2).
  Wrong details show "Email or password is incorrect."
- Signup: name, email, password with a strength meter, optional UPI ID (checked as
  name@bank, saved right after the account is created). Errors show under each field.
- Phones: a short dark header with the logo instead of the 3D panel. With "reduce motion"
  on, or without 3D support, a still logo coin is shown.
- Safety: after login you only go back to Splitzy pages (`?redirect=`, was `?next=`).
- New libraries: `react-hook-form`, `zod`, `@hookform/resolvers` (forms and checks).
  Run `npm install` once.
- Main files: `client/src/features/auth/` (auth.css, components/, pages/, three/AuthScene.jsx,
  lib/), `client/src/app/router.jsx`, `client/src/main.jsx` (global styles load first).
- Checked: lint (0 errors), formatting, client tests (28, 8 new) and build pass.
  Screenshots on desktop (1440 and 1280 wide) and phone (390 wide). The homepage and the
  dashboard look exactly the same as before (pixel compare).
- Not committed yet.

**Fixed: app error after step 1 – 19 Dec 2026**

- Akash saw an error. Cause: the 3 new form libraries were in `package.json` but not
  installed on the Mac yet.
- Ran `npm install` on the Mac and restarted the dev server. Build and 28 tests pass,
  `/login` loads. No code changed.
- Lesson: when a step adds a library, run `npm install` on the Mac as part of that step.

**Step 2: Forgot, reset and welcome pages – 19 Dec 2026**

- Akash approved step 1 and asked to go on.
- Forgot password (`/forgot-password`): enter your email, then "Check your email" with a
  30-second resend timer. Same words whether or not the email has an account.
- Reset password (`/reset-password/:token`): new password with strength meter and confirm.
  Success says all other devices were logged out. An expired or used link shows
  "This link has expired" with "Send a new link". Works whether or not you are logged in.
- Welcome (`/welcome`, after signup): 3 steps with a progress bar. Hello with your first name,
  add your UPI ID (or skip), then "Start your first group": Create a group (goes to Groups
  for now), Join with an invite link (paste the link, opens the invite page), or Look around.
  Confetti at the last step. The 3D coin closes up ("settled") on these steps.
- After signup you now land on the welcome steps (unless a `?redirect=` link sent you).
- Forgot and reset call the server, which gets these endpoints in step 3. Until then those
  two forms show an error if you try them for real.
- Main files: `features/auth/pages/` (ForgotPasswordPage, ResetPasswordPage, WelcomePage),
  `components/Confetti.jsx`, `components/StatusIcon.jsx`, `lib/invite.js` (+ test),
  `api.js`, `hooks.js`, `app/router.jsx`. The temporary `ComingSoonPage.jsx` is no longer
  used (left in the folder; safe to delete).
- Checked: lint (0 errors), formatting, client tests (31, 3 new) and build pass. Clicked
  through every screen with a script (server replies faked): forgot, check email, reset,
  passwords don't match, updated, expired, all 3 welcome steps, join link, signup → welcome.
  Screenshots on desktop and phone.
- No new libraries. Not committed yet.

**Step 3: Server part, all pages now use the database – 19 Dec 2026**

- Akash approved step 2, connected the database (moving to MongoDB Atlas) and asked that
  signup, login and forgot password really work, and that user activity be visible in the
  database.
- Forgot password (`POST /api/v1/auth/forgot-password`): makes a random reset link that
  works once, for 30 minutes. Only a hash of it is stored on the user. Same answer whether
  or not the email has an account. Asking again replaces the old link.
- Email: sent through SMTP when `.env` has `SMTP_HOST`. Without it (on the laptop) the
  server log prints "Password reset link (dev only)" with the link to open by hand.
- Reset password (`POST /api/v1/auth/reset-password`): sets the new password, clears the
  link, and logs out every device. A used, expired or made-up link gives
  `RESET_TOKEN_INVALID`, which shows the "link expired" screen.
- Forgot and reset allow 5 tries per 15 minutes. Login and signup stay at 20, now with the
  message "Too many attempts. Please wait 15 minutes and try again."
- Wrong login now says "Email or password is incorrect."
- Signup takes the optional UPI ID directly (checked as name@bank). The app no longer
  saves it in a second call.
- Activity you can see in the database:
  - `users`: new `lastLoginAt` (last login or signup) and `lastActiveAt` (updated about
    every 15 minutes while someone has the app open).
  - New `authEvents` collection, one row per event: `signup`, `login`, `login_failed`,
    `logout`, `logout_all`, `password_reset_requested`, `password_reset`,
    `password_changed`. Each row has the user, email, time, IP address and browser.
    Rows are never edited or deleted. A failed login with an unknown email has no user,
    only the email.
  - Group history (expenses, settlements) will go in the existing `activityLogs`
    collection when groups are built.
- How to look: MongoDB Atlas → Browse Collections (or Compass) → `users` and `authEvents`.
- Main files: `server/src/modules/auth/` (auth.service.js, auth.controller.js,
  auth.routes.js, auth.validators.js, new authEvent.model.js, auth.test.js),
  `users/user.model.js`, `users/users.service.js` and `users.controller.js` (password
  change is recorded), `middleware/rateLimit.js`, `client/src/features/auth/hooks.js`.
- Checked: server tests (21, 9 new: UPI at signup, error text, activity record, forgot
  same answer, reset once + logs out all devices + new password works, expired link,
  short password, newer link replaces older), client tests (31), lint (0 errors),
  formatting, build.
- No new libraries. Restart the server once so it picks up the changes. Not committed yet.

**Auth pages polish: more "wow" on the form side – 19 Dec 2026**

- Akash approved step 3, but saw only a plain white form with no 3D panel (signup on
  localhost:5174) and asked for effects and animated pictures.
- Bug found: after visiting the homepage, its stylesheet stays loaded. Both stylesheets
  had their own Tailwind utilities, so the homepage's plain ones (like "hidden") won over the
  auth pages' wide-screen ones, which hid the 3D panel. Fix: `auth.css` and `landing.css` now
  both scan the auth and landing folders, so they make the same utilities in the same order.
  Checked: homepage → signup now shows the panel; the homepage is pixel-identical.
- Form side, new look:
  - Soft blue, teal and gold colour blobs drift slowly behind a faint dot grid, and a gentle
    light follows the mouse.
  - The form sits in a frosted-glass card with a slowly turning blue-teal-gold edge.
  - Two floating "live" chips beside the card on wide screens ("Rahul paid you ₹450",
    "Rent split 3 ways").
  - A small looping animated picture (like a GIF, but drawn in code so it stays sharp and
    light) at the top of each form: coins dropping into a wallet (log in), a bill splitting
    to three friends (sign up), a letter and paper plane (forgot), a key opening a padlock
    (reset). Status icons pop in with a soft ring.
  - Inputs lift and glow when focused; the main button has a slowly moving gradient.
  - With "reduce motion" on, everything is still.
- Files: `features/auth/auth.css`, `components/AuthLayout.jsx`, new `components/FormArt.jsx`,
  `components/StatusIcon.jsx`, the 4 pages, `features/landing/landing.css` (one line).
- Checked: lint (0 errors), formatting, client tests (31), build. Screenshots at 1440, 1280
  and phone width. No new libraries. Not committed yet.

**Step 4: Fun touches and final check – 19 Dec 2026**

- Akash asked for 4 more touches, now added (all off with "reduce motion"):
  - Account created: confetti bursts from the card and a big 🎉 "Account created!" shows
    for about 1.5 seconds before the welcome steps.
  - Login works: the 3D coin halves snap shut with a small "click" bounce, then the app moves
    on (about 1 second).
  - Password meter shows a face: 😬 weak, 🙂 okay or good, 💪 strong.
  - Wrong password: the card gives a short, gentle shake.
- Final check found and fixed:
  - Log out did not leave the page (the old user stayed on screen). The app cache was being
    cleared in a way that kept the old "me". Now logout and password reset show you as
    logged out and you land on the login page.
  - Live updates (Socket.io) could not reconnect after the 15-minute login cookie expired.
    Now the socket refreshes the cookie once and reconnects by itself (4 new tests).
  - On a slow computer the 3D coin's easing could overshoot and fly off. Now it never steps
    past its target.
- Full run-through with a real server and database (cloud copy): signup with UPI →
  welcome, server restart → socket reconnected after 1 refresh, logout, wrong password,
  login, forgot password → link from the server log → new password → same link refused →
  login with the new password. `authEvents` and `lastLoginAt` / `lastActiveAt` filled in.
- Files: `features/auth/` (auth.css, hooks.js, lib/authFx.js new, components/AuthLayout.jsx,
  LoginForm.jsx, SignupForm.jsx, StrengthMeter.jsx, Confetti.jsx, three/AuthScene.jsx),
  `lib/apiClient.js`, `lib/socket.js` (+ new socket.test.js), `app/providers.jsx`.
- Checked: client tests (35, 4 new), server tests (21), lint (0 errors), formatting, build.
- No new libraries. Not committed yet. Waiting for Akash's final review.

**Committed and pushed to main – 20 Dec 2026**

- Akash approved. Signup, login, forgot and reset password went to `main` in one commit,
  together with the Amazon SES emails (they share `auth.service.js`).

---

## 4. Emails with Amazon SES

**Status:** Done · **Started:** 20 Dec 2026 · **Finished:** 24 Dec 2026

Splitzy sends real emails (first the password reset link) through Amazon SES.
Settle-up reminders will use the same mailer later.

**Where the code is:** `server/src/config/mailer.js`, `server/src/lib/emails/`,
`server/scripts/send-test-email.js`.

### Plan

- [x] Step 1 – Akash sets up SES in the AWS console (guided, Akash did every click)
- [x] Step 2 – Add SES to the mailer, keep printing emails in the terminal when no keys are set
- [x] Step 3 – Nicer reset email (HTML + plain text) in Splitzy colours
- [x] Step 4 – Tests and a real test email to Akash's Gmail
- [ ] Step 5 – Ask AWS for production access, and verify a real domain (before real users)
- [ ] Step 6 – Reminder emails (send-reminders job and the Remind button), after groups and
      balances are built
- [x] Step 7 – Welcome email when someone signs up (short: greeting, one line, Open Splitzy
      button)

### Step log

**Step 1: AWS setup – 20 Dec 2026**

- SES is in Sydney (`ap-southeast-2`), because the free AWS plan blocks Mumbai.
- Sender: Akash's Gmail, verified in SES. SES is still in the sandbox, so it can only send
  to verified addresses (max 200 a day).
- IAM user `splitzy-ses-sender` with a send-only policy (`ses:SendEmail`, `ses:SendRawEmail`).
- Akash put the keys in `.env` directly. Keys are never shared in chat.

**Step 2: SES in the mailer – 20 Dec 2026**

- The mailer picks one way to send at start-up: SES if both AWS keys are set, else SMTP if
  `SMTP_HOST` is set, else it only prints the email in the terminal. Tests always print,
  never send.
- If sending fails, forgot-password still gives the same answer, so nobody can find out who
  has an account. The error is logged.
- New package `@aws-sdk/client-ses`. New settings in `.env.example`: `AWS_REGION`,
  `AWS_SES_ACCESS_KEY_ID`, `AWS_SES_SECRET_ACCESS_KEY`.
- Files: `server/src/config/mailer.js`, `server/src/config/env.js`,
  `server/src/modules/auth/auth.service.js`, `server/package.json`, `.env.example`.

**Step 3: Reset email design – 20 Dec 2026**

- Shared email frame in `server/src/lib/emails/layout.js`, reset email in
  `resetPasswordEmail.js`.
- Big blue "Choose a new password" button, plus the plain link as backup.
- User names are made safe before going into the HTML.

**Step 4: Checked – 20 Dec 2026**

- `npm test -w server`: all 24 tests pass (new `emails.test.js` included).
- Fixed the `MAIL_FROM` line in `.env` (it was duplicated and missing `< >`).
- `npm run email:test -w server -- <address>` sent a real email through SES (Sydney).

**Committed and pushed to main with the signup/login work – 20 Dec 2026**

**Step 7: Welcome email – 21 Dec 2026**

- New `server/src/lib/emails/welcomeEmail.js`: "Welcome to Splitzy, <first name>!", a short
  intro, 4 getting-started steps and an "Open Splitzy" button to `/dashboard`. The "Add your
  UPI ID" step only shows if the user skipped UPI at signup.
- `auth.service.js` `signup()` sends it without waiting. Signup never slows down or fails
  because of email; a failed send is only logged.
- Tests: 3 new tests in `emails.test.js` (all 6 email tests pass, lint and Prettier clean).
  Full server suite on the Mac: all 27 pass.
- `npm run email:test -w server -- <address> welcome` sent a real welcome email through SES.
- Preview picture shared with Akash.
- 21 Dec, Akash's feedback "don't mention so many things, user experience first": cut it
  down to a greeting ("Welcome, <first name>! 👋"), one line about Splitzy and the
  "Open Splitzy" button. The 4 steps and the UPI hint are gone.
- On the live site (Render) it only sends if the AWS keys are set on Render too, and while
  SES is in the sandbox only verified addresses get it.
- Committed and pushed to main – 21 Dec 2026

**Fix: welcome email not arriving on the live site – 21 Dec 2026**

- Live signups worked but Render logged neither "Email sent" nor an error, so the AWS call
  was most likely hanging.
- The SES client now gives up after 10 s (5 s to connect) and tries at most twice, so every
  send ends in "Email sent" or "Could not send…" in the logs.
- Also: the logs printed full login cookies (`set-cookie`) for every request. Those, and
  `Authorization` headers, are now hidden.
- Notifications: `GET /notifications` now returns the user's list (newest first) and unread
  count instead of a 501 error; mark one / mark all as read work too. 4 new tests.
- Committed and pushed to main – 21 Dec 2026

**Welcome email works on the live site – 21 Dec 2026**

- Akash confirmed the welcome email now arrives from the live site.

**Step 5: own domain and production access – 21 to 22 Dec 2026**

- `splitzy.space` is verified in Amazon SES (Sydney).
- 22 Dec: production access requested. AWS is reviewing it and says it can take up to 96 hours.
- 22 Dec: Akash changed `MAIL_FROM` on Render to `hello@splitzy.space`.
- Not tested yet. Akash will test it once AWS approves: use "Forgot password?" on the live
  site and check that the email comes from `hello@splitzy.space`.
- 22 Dec: welcome email button now says "Explore Splitzy" instead of "Open Splitzy" (Akash's wording).

### Decisions

- Akash chose their Gmail as the sender for now. Gmail sent through AWS may land in Spam;
  a verified domain fixes that.
- Sydney region because of the free plan.
- Claude never connects to AWS or changes AWS settings; Akash does the console work.

### Known gaps

- Sandbox: only verified recipients can get emails until AWS grants production access.
- Gmail sender may go to Spam.
- Reminder emails not built yet.

### How to check

- Restart the server (`npm run dev`); the log says `Email sending is on` with `mailMode: "ses"`.
- `npm run email:test -w server -- your-verified@gmail.com` sends a test email.
- Or use "Forgot password?" on the login page with your verified Gmail.
- Remove the AWS keys from `.env` and restart: the reset link is printed in the terminal instead.

---

## Database moved to MongoDB Atlas (Dec 19)

- Akash created a free Atlas cluster (`splitzy.xyodgua.mongodb.net`, database `splitzy`).
- `MONGO_URI` in `.env` now points to Atlas. The old local URI is kept as a commented
  backup line.
- Fixed the URI, which had wrapped onto two lines.
- Checked: the server log says "MongoDB connected", `/api/v1/health` shows db up, and a test
  signup (`atlas-test@splitzy.dev`) returned 201 and shows up in Atlas `users` and `sessions`.
- Atlas Network Access is `0.0.0.0/0` for testing. Restrict it to your own IP before going live.
- `.env` is never committed.

---

## 5. Deploy (Vercel + Render)

**Status:** Done · **Started:** 20 Dec 2026 · **Finished:** 20 Dec 2026

Put Splitzy online so it can be opened from any phone or laptop.

### Why two hosts

- Vercel is great for the React app (static files), but it cannot keep a server running
  all the time, and the Express API + Socket.io needs that.
- So the API runs on Render (free plan), and the app runs on Vercel.
- Vercel forwards `/api/*` and `/socket.io/*` to Render. To the browser everything comes
  from the Vercel address, so the login cookies keep working with no CORS changes.
- Live updates go over Socket.io long-polling through Vercel (Vercel cannot forward
  WebSockets). That is fine for now.

### Plan

- [x] Step 1 – Akash creates a free Render account (sign in with GitHub).
- [x] Step 2 – Create a Render Web Service from `Akash-sharma005/splitzy`, branch `main`.
  Build: `npm install`. Start: `npm start`. Health check: `/api/v1/health`.
- [x] Step 3 – Akash types the secrets into Render's Environment tab (never in the repo):
  `MONGO_URI`, new long `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` / `JOB_SECRET`,
  the SES keys, `MAIL_FROM`, `AWS_REGION`. Check `/api/v1/health` shows db up.
- [x] Step 4 – Add `client/vercel.json` that forwards `/api` and `/socket.io` to the
  Render address, and sends every other page to `index.html`. Make the socket client
  use polling in production. Akash checks, then we commit and push to `main`.
- [x] Step 5 – Akash creates a free Vercel account (GitHub) and imports the repo with
  Root Directory `client`, framework Vite.
- [x] Step 6 – Set `CLIENT_URL` on Render to the Vercel address (used in reset emails).
- [x] Step 7 – Test on the live site: sign up, log in, refresh, log out, forgot password.

### Step log

**Steps 1 to 3: server live on Render – 20 Dec 2026**

- Akash made Render and Vercel accounts (both signed in with GitHub).
- Render web service `splitzy-api`, Free plan, branch `main`, build `npm install`,
  start `npm start`. Address: https://splitzy-xhli.onrender.com
- 10 environment variables typed into Render only. The JWT and job secrets are new ones
  made by Render's Generate button, not the laptop ones.
- Checked: `https://splitzy-xhli.onrender.com/api/v1/health` shows server up and db up.

**Step 4: Vercel settings file – 20 Dec 2026**

- Added `client/vercel.json`: forwards `/api` and `/socket.io` to the Render address, and
  sends every other page to the React app.
- `client/src/lib/socket.js`: in production the live connection uses long-polling, because
  Vercel cannot forward WebSockets.
- Checked: `npm run build` works, Prettier and ESLint pass.

**Step 5: app live on Vercel – 20 Dec 2026**

- Vercel project in team `splitzy5`, only the `client` folder (Vite). No env vars.
- Address: https://splitzy-three-pi.vercel.app
- Checked: `/api/v1/health` through Vercel shows server and db up, and `/login` loads.
- Found: `/socket.io/` was not forwarded (Vercel returned the React page). Added a rule for
  the bare `/socket.io` path in `client/vercel.json`.

**Steps 6 and 7: address set and live test – 20 Dec 2026**

- `CLIENT_URL` on Render set to https://splitzy-three-pi.vercel.app (used in reset emails).
- Checked by Akash on the live site: sign up, refresh, log out, log in and forgot password
  all work.
- The `/socket.io` fix in `client/vercel.json` is written but not pushed yet (waiting for
  Akash's OK).

### Decisions

- Atlas Network Access stays `0.0.0.0/0`: Render's free plan has no fixed IP address.
  The strong Atlas password is what protects the database.

### Known gaps

- Render's free server sleeps after 15 minutes with no visits. The first request after
  that takes about a minute.
- Requests now pass through Vercel and Render, so the login rate limiter may see Vercel's
  address instead of each user's. Check and fix this after the first deploy.
- Live updates do not reach the server until the `/socket.io` fix is pushed.
- Akash bought `splitzy.space` on Porkbun. It is not connected yet, so the app still uses
  the free `splitzy-three-pi.vercel.app` address.
- Update: the domain is now connected in Vercel (20 Dec 2026), and its DNS is managed at
  Spaceship. The main address is https://www.splitzy.space. Still to confirm: `CLIENT_URL`
  on Render is changed to that address, so links in emails use it.

### How to check

- Open https://splitzy-three-pi.vercel.app/api/v1/health: it should show server and db up.
- Sign up and log in on https://splitzy-three-pi.vercel.app.
- Every push to `main` redeploys both Render (server) and Vercel (app) by itself.

---

## 6. App shell and dashboard

**Status:** Done · **Started:** 22 Dec 2026 · **Finished:** 24 Dec 2026

The frame around every page after login: menu, top bar and phone bottom bar.
It follows `Splitzy-App.html`. The dashboard is a new design Akash picked: floating 3D islands.

**Where the code is:** `client/src/components/` (menus and shared pieces),
`client/src/features/dashboard/`, `client/src/styles/app.css`.

### Plan

- [x] Step 1 – Colours, fonts and shared pieces (buttons, cards, pop-ups).
- [x] Step 2 – Left menu and top bar on a computer, bottom bar on a phone.
- [x] Step 3 – New page addresses under `/app`. Old links like `/dashboard` still work.
- [x] Extra – Dashboard with floating islands (moved forward because Akash asked for it).
- [ ] Step 4 – Notification list and small pop-up messages (log out is done).
- [x] Step 5 – Full test on computer and phone sizes.

### Decisions

- Phone: a small profile photo in the top bar opens your profile (Akash, 22 Dec 2026).
- Before groups exist, Search is hidden and "Add expense" says "Create a group first"
  (Akash, 22 Dec 2026).
- The dashboard must feel "wow", not plain, with "Create your first group" as the main
  button (Akash, 22 Dec 2026).

### Step log

**Dashboard designs to choose from – 22 Dec 2026**

- Akash asked to see pictures and discuss before any building.
- Two designs made as mockups, outside the app: A is a night sky with the 3D split coin,
  B is a bright 3D world with a Trip, a Flat and a Food island.
- No app code changed.

**Steps 1 to 3 and the dashboard – 22 Dec 2026**

- Akash picked design B (floating islands) and said to start.
- Shared pieces: button, card, badge, input, pop-up, icons, profile photo. The green starter
  colours are gone.
- Computer: left menu with a sliding highlight, bell, "Add expense" and a profile menu with
  Log out. Phone: bottom bar, and your photo in the top bar.
- Dashboard: 3D Trip, Flat and Food islands. They float, and rise when you point at them.
  Below are a balance scale and a "1/3" setup ring. Adding your UPI ID there really saves it.
- Phones or browsers without 3D, or with "reduce motion" on, see a still picture instead.
- "Add expense" says "Create a group first".
- Pages now live under `/app`. Old links (`/dashboard`, `/groups`, `/settings` and so on)
  still work. Pages not built yet show "Coming soon".
- Main files: `components/layout/`, `components/ui/`, `features/dashboard/`,
  `styles/app.css`, `app/router.jsx`. Nothing to install.
- Checked in a cloud copy with a real server and test database: old links, log in, log out,
  pop-ups, saving a UPI ID, phone and computer sizes, still picture. Client tests (42) and
  server tests (30) pass, lint has 0 errors, build works. Homepage, login and signup look
  the same as before.
- Akash then asked to test everything and put it on the live site.

**Step 5: full test – 22 Dec 2026**

- Tested the real production build with a separate test database, at computer (1360 px) and
  phone (390 px) sizes. It was not the real Atlas database.
- Passed: sign up (with its error messages), welcome steps, log in, wrong password, same
  email twice, forgot and reset password, log out, staying logged in after a refresh, saving
  a UPI ID, the pop-ups and every menu page.
- Nothing needed fixing. Client (42), shared (26) and server (30) tests pass.
- Not tested: a real iPhone or Android phone, and real emails.

**Homepage first – 22 Dec 2026**

- Akash tested on a phone and asked: anyone who opens a Splitzy link should see the homepage
  first, not the login page or the dashboard.
- Logged out: a dashboard link now opens the homepage. Before, it opened the login page.
- Already logged in: opening a shared login or signup link shows the homepage, with an
  "Open dashboard" button.
- After you sign up or log in yourself, you still go to the welcome steps or the dashboard.
- Password reset and group invite links still open their own page. Log out now ends on the
  homepage.
- Phones now show "Log in" in the homepage menu. It was hidden there before.
- Main files: `app/router.jsx`, `features/auth/lib/redirect.js`, `LandingNav.jsx`.
- Checked: 47 client tests, and all these links in a browser, logged in and logged out, on
  computer and phone sizes.

### Known gaps

- "Create your first group" opens a "Coming soon" page until groups are built.
- The balance shows ₹0.00 for everyone, because nobody can have a group yet. Connect it to
  real balances when those are built (`DashboardPage.jsx`).
- A logged-out person who opens a link to one page (say a group) goes to the dashboard after
  logging in, not back to that page. Look at this again when notification emails exist.
- Light colours only. Dark mode can be added later in `styles/app.css`.

### How to check

- Run `npm run dev`, log in at http://localhost:5173 and look at the dashboard.
- Make the window narrow to see the phone version.

---

## 7. Groups and invite link

**Status:** Done · **Started:** 22 Dec 2026 · **Finished:** 24 Dec 2026

Create a group, share its link, and see friends join. Expenses and balances come later.

### Plan

- [x] Step 1 – Server: create, list and open a group, the invite link, and joining. With tests.
- [x] Step 2 – "Create a group" and "Share the link" screens.
- [x] Step 3 – The page a friend sees. After signing up or logging in they land in the group.
- [x] Step 4 – Group page, groups list, and real group names on the dashboard islands.
- [x] Step 5 – Full test on computer and phone sizes, on a separate test database.

### Decisions

Akash picked the island design and said to build it (22 Dec 2026).

- Three types: Trip, Flat and Food. The brief only had Normal and Trip.
- Anyone in the group can share the link. Only an admin can turn it off or make a new one
  (Akash, 22 Dec 2026).
- A link works for 7 days. A group can have up to 50 people.
- The trip budget is optional and only for trips.

### Step log

**Designs – 22 Dec 2026**

- Akash asked for groups and the invite link, with pictures to discuss first.
- Each group gets its own 3D island. Each friend who joins stands on it.
- Made outside the app. No app code changed.

**Step 1: server – 22 Dec 2026**

- You can create a group, list your groups, open one, and get its invite link.
- A friend can preview the link and join. The preview shows first names only, never emails.
- Joining twice does nothing. A full group (50) or an old link gives a clear message.
- The others in the group get a notification when someone joins.
- The database keeps only a scrambled copy of the link, so nobody can read links from it.
- If `JWT_REFRESH_SECRET` is ever changed, old links stop and an admin makes a new one.
- Main files: `server/src/modules/groups/`, `shared/src/constants.js`.
- Checked: 45 server tests pass, 15 of them new, on a separate test database.

**Step 2: create and share screens – 22 Dec 2026**

- "Create a group": pick Trip, Flat or Food and type a name. The 3D island changes as you go,
  and the name shows on its board.
- "Share the link": WhatsApp, copy or QR code, with confetti after creating.
- They open from the dashboard buttons and islands, the setup card, "Add expense" and the
  welcome steps. The phone's Back button closes them.
- Without 3D, a still picture of the island is shown.
- Main files: `client/src/features/groups/`, `styles/app.css`.
- Checked: 54 app tests, and the whole flow in a real browser at computer, small laptop and
  phone sizes. Not tried on a real phone yet.

**Step 3: the page a friend sees – 22 Dec 2026**

- The link opens a page with the group's island, who invited you and who is in.
- New people tap Join, sign up, and land in the group. People with an account log in instead.
- An old, broken or turned-off link says "This link has expired". A full group says so.
- Opening a link never joins you by itself. You always have to tap Join.
- Main files: `JoinGroupPage.jsx`, `lib/pendingJoin.js`.

**Step 4: group pages and dashboard – 22 Dec 2026**

- Group page: the island with everyone on it, the member list and "Invite friends".
- If you are looking at the group when a friend joins, they drop onto the island and a small
  message says so.
- Groups page: a card for each group. Dashboard: your three newest groups are the islands.
- Admins can turn the link off or make a new one from "Invite friends".
- Added a simple notifications page, so the red number on the bell goes away once you look.
- The setup card disappears when all its steps are done.

**Step 5: full test – 22 Dec 2026**

- Checked in a real browser with several people at once, at computer and phone sizes, on a
  separate test database: sign up and join, log in and join, join twice, link turned off,
  a stranger opening the group, live join, no-3D version.
- A QR code was read back by a scanner and gave the right link.
- App (60), server (45) and shared (26) tests pass. Build works.
- Not tested: a real phone, and live updates on splitzy.space.

**Step 6: live, and a fix for live updates – 22 Dec 2026**

- Groups are live on splitzy.space (commits `173451e` and `4c59f8c`).
- Live updates failed there. Vercel sends the web page for `/socket.io/`, with the last slash,
  instead of asking the server.
- The app now calls `/socket.io` without the last slash, on the live site only.
- The `/socket.io` rule in `client/vercel.json` is still needed.
- Main file: `client/src/lib/socket.js`.
- Checked: the Socket.io client reaches the live server with this setting. Not yet checked
  with the new app on the live site.

**Step 7: spacing fixes – 25 Dec 2026**

- Akash saw "Rameshwaram" cut in two on its card, and "New group" far from the right edge.
- Group cards: the name now has its own line with the badge. Before, the text below it took its space.
- Every page after login now lines up with the top bar. Up to 1600 px it uses the full width. On
  wider screens the page and the top bar are centred together.
- Group page: the title gets smaller so a long word fits. On phones it goes under "Manage".
- Friends: a long "Pay … for (group)" button now takes two lines. It was cut off on phones.
- Main files: `styles/app.css`, `GroupCard.jsx`, `GroupDetailPage.jsx`, `lib/longestWord.js`.
- Checked on a copy with its own database: 11 pages at 8 widths, from 360 to 2560 px. App tests
  (110) pass, lint has 0 errors, build works.
- Pushed to main on 25 Dec 2026 with Akash's yes, together with the faster login (see 16, step 10).

### How the QR code works

- `ShareLink.jsx` gives the invite address to `QRCodeSVG` from the `qrcode.react` package,
  which draws it. The QR holds only the link, nothing else.
- The secret part of the link is made on the server in `groups.invite.js`.

### Known gaps

- Live updates on splitzy.space: the fix is in step 6. Not yet checked on the live site. Until
  it works there, refresh the page to see a new member.
- WhatsApp shows the normal Splitzy picture for every link, not the group's name.
- Renaming, leaving, archiving and deleting a group are not built yet.

### How to check

- Run `npm run dev`, create a group, copy the link, and open it in a private window.

## 8. Expenses and who pays whom

**Status:** Done · **Started:** 22 Dec 2026 · **Finished:** 24 Dec 2026

Add a shared expense to a group, split it, and see who pays whom.

**Where the code is:** `server/src/modules/expenses/`, `server/src/modules/balances/`,
`client/src/features/expenses/`.

### Plan

- [x] Step 1 – Server: add, list, open, edit, delete and restore expenses, and the balances.
- [x] Step 2 – "Add expense" pop-up and the split options.
- [x] Step 3 – Group page with balances and the list, and the page for one expense.
- [x] Step 4 – Real totals on the dashboard and the groups list.
- [x] Step 5 – Full test on computer and phone sizes, on a separate test database.

### Step log

**Step 1: server – 22 Dec 2026**

- Add, list, open, edit, delete and restore an expense now work. So does its history.
- The server works out every share itself. It never trusts totals sent by the app.
- Balances are worked out from the saved expenses each time, not stored. They always add up to ₹0.
- If two people edit the same expense, the second one is told, so nothing is overwritten.
- Main files: `expenses.service.js`, `balances.service.js`, `users.service.js`.
- Checked: 14 new tests. All 59 server tests pass.

**Step 2: "Add expense" pop-up – 22 Dec 2026**

- Type the amount and what it was for. The category is guessed from the words.
- Tap a face for who paid, and tap faces to leave people out.
- "Equal" opens the other ways to split: amounts, percent and shares.
- Main files: `ExpenseDialog.jsx`, `ExpenseForm.jsx`, `SplitEditor.jsx`, `lib/expenseForm.js`.

**Step 3: group page and one expense – 22 Dec 2026**

- The group page shows your balance, "Who pays whom" and the expenses by day.
- Tap an expense to see each share and its history. Delete has an "Undo".
- Main files: `GroupDetailPage.jsx`, `ExpenseList.jsx`, `ExpenseDetail.jsx`, `BalanceList.jsx`.

**Step 4: real totals – 22 Dec 2026**

- The dashboard scale and the groups page now show real money.
- Main files: `DashboardPage.jsx`, `GroupCard.jsx`.

**Step 5: full test – 22 Dec 2026**

- Checked in a real browser at computer, small laptop and phone sizes, on a separate test
  database: adding, all the main split screens, edit, two people editing at once, delete, undo,
  history, live updates to a second person, totals, no groups, one group and several groups.
- Fixed: on phones the plane flew behind the balance, more than four people looked like only
  four, and the save button was cut off on small laptops.
- App (79), server (59) and shared (26) tests pass. Build works.
- Not tested: a real phone, and the live site.
- Akash approved pushing it to main (22 Dec 2026).
- Removed `AddExpenseModal.jsx`, an empty file nothing used.

### How it works

- Money is kept in paise (₹1 = 100 paise), as whole numbers, so nothing is lost to rounding.
- ₹100 split by three is ₹33.34, ₹33.33 and ₹33.33. The spare paisa goes to the first person.
- Balance = what you paid minus your shares. Above zero you get money back, below zero you owe.
- "Who pays whom" matches the people who owe with the people who get money back, to keep the
  number of payments low (`simplifyDebts` in `shared/`).

### Decisions

- Akash approved the designs (22 Dec 2026). The person who paid holds the gold coin on the island.
- Left for later, to keep this part simple (Akash, 22 Dec 2026): bill photos, other currencies
  and paying by UPI.

- Any member can add an expense. Only the person who added it, or the group's admin, can edit or
  delete it.

### Known gaps

- You cannot settle up yet, so balances only change when expenses change.
- The trip budget shows how much is spent, but does not warn you yet.
- Bill photos, other currencies and paying by UPI are not built (see Decisions).

### How to check

- Run `npm run dev`, open a group and press "Add expense".
- Run `npm test`.

---

## 9. Dashboard expenses, Friends and Activity

**Status:** Done · **Started:** 22 Dec 2026 · **Finished:** 24 Dec 2026

See your newest expenses on the dashboard, who owes who for each friend, and everything that
happened in your groups. Akash asked for these three before settling up.

**Where the code is:** `client/src/features/friends/`, `client/src/features/activity/`,
`client/src/features/dashboard/`, and in `server/src/modules/`: `users`, `activity`, `expenses`
and `groups`.

### Plan

- [x] Designs – Akash approved all three (22 Dec 2026).
- [x] Step 1 – Server: recent expenses, friends, activity, and expenses between two people.
- [x] Step 2 – Dashboard with recent expenses.
- [x] Step 3 – Friends page and one friend.
- [x] Step 4 – Activity page.
- [x] Step 5 – Full test on computer and phone sizes, on a separate test database.

### Step log

**Step 1: server – 22 Dec 2026**

- `GET /expenses`: the newest expenses from all your groups.
- `GET /users/me/friends`: everyone you share a group with, and what is open between you, in
  total and per group.
- `GET /activity`: what happened in all your groups, 20 at a time. It can show only expenses or
  only people. `GET /groups/:id/activity` does the same for one group (no page uses it yet).
- `POST /direct/:friendId`: a hidden group for just two people. It is made the first time you add
  an expense with a friend, and only if you already share a group.
- Main files: `users.service.js`, `activity.service.js`, `expenses.service.js`,
  `groups.service.js`, `group.model.js`.
- Checked: 7 new tests in `users/friends.test.js`. All 66 server tests pass.

**Step 2: dashboard – 22 Dec 2026**

- The banner is shorter once you have a group, and each island shows your balance there.
- Below it are your five newest expenses, next to the balance scale. "Add" opens the pop-up.
- Main files: `DashboardPage.jsx`, `RecentExpenses.jsx`, `IslandHero.jsx`.

**Step 3: friends – 22 Dec 2026**

- Every friend stands on an island. Gold coins fly from who owes to who gets money back.
- Tap a friend to see the total, the amount per group and "Add expense with Priya".
- Expenses with one friend open as "You and Priya". Nobody else can be invited there.
- Main files: `FriendsPage.jsx`, `FriendDetail.jsx`, `FriendsScene.jsx`, `ExpenseDialog.jsx`.

**Step 4: activity – 22 Dec 2026**

- A small plane pulls the newest news on a banner. Below is the list by day, with a filter for
  All, Expenses and People. A changed amount shows the old and the new one.
- Main files: `ActivityPage.jsx`, `ActivityRow.jsx`, `PlaneScene.jsx`.

**Step 5: full test – 22 Dec 2026**

- Checked in a real browser at computer and phone sizes, on a separate test database: adding,
  changing and deleting an expense with one friend, totals changing live for the other person,
  filters, "Show more", Back and close buttons, a brand new account, and the version without 3D.
- Fixed while testing: expenses on the group page said "undefined" after the amount, and without
  3D the group names covered the heading.
- Also fixed: clouds were cut off at the edge of pop-ups.
- App (83), server (66) and shared (26) tests pass. Build works.
- Not tested: a real phone, and the live site.
- Akash approved pushing it to main (22 Dec 2026).

### How it works

- A friend's total adds up the same payments as "Who pays whom" in each group, so the numbers
  always match the group pages. Nothing extra is stored.
- Example: Priya owes you ₹1,300 in Goa Trip and you owe Priya ₹820 in Flat 302. The Friends
  page shows that Priya owes you ₹480.
- The activity list only gets new lines. Nobody can change or remove one.

### Decisions

- Akash approved building all three as designed (22 Dec 2026).
- An expense with one friend shows up on the dashboard, in Friends and in Activity, but not in
  the Groups list.

### Known gaps

- The Payments filter in Activity was added later, with settling up (section 10).
- Without 3D, the Activity banner is just the sky.

### How to check

- Run `npm run dev`, then open Dashboard, Friends and Activity.
- On Friends, tap someone, press "Add expense with ..." and see the total change.
- Run `npm test`.

---

## 10. Settle up

**Status:** In progress · **Started:** 22 Dec 2026

Pay a friend by UPI or in cash. The friend says "Yes, got it", and only then the balance clears.

**Where the code is:** `client/src/features/settlements/`, `server/src/modules/settlements/` and
`shared/src/upi.js`.

### Plan

- [x] Designs – Akash approved them (22 Dec 2026).
- [x] Step 1 – Server: pay, confirm, not received, take back.
- [x] Step 2 – Screens: pay, waiting, the "Did you get it?" card, all settled.
- [x] Step 3 – Payments in Activity and in the notifications.
- [x] Step 4 – Full test with two people on a separate test database.
- [ ] Step 5 – Try a real ₹1 payment on a phone.

### Step log

**Step 1: server – 22 Dec 2026**

- A payment starts as "waiting". Only the person who was paid can say yes or no, and only the
  payer can take it back. Tapping twice counts once.
- You can pay a part, but never more than you owe. Only one payment to the same person can wait
  at a time in a group. The database makes sure of that with a new index on `settlements`.
- The payment, its activity line and its notification are saved together or not at all.
- UPI links moved from the server to `shared/src/upi.js`, so the QR code always has the amount
  you typed.
- Fixed on the way: money between two friends stayed hidden if the only expense was deleted
  after paying for it.
- Main files: `settlements.service.js`, `settlement.model.js`, `activity.service.js`,
  `users.service.js`, `upi.js`.
- Checked: 12 new tests in `settlements.test.js` and 4 in `upi.test.js`.

**Step 2: screens – 22 Dec 2026**

- "Pay" is on your own rows in "Who pays whom", and in a friend's pop-up.
- Two islands and one gold coin show where the money is: with the payer, on a cloud while
  waiting, and on the other island when it arrived. Then a bridge joins the islands.
- On a computer you scan a QR code. On a phone you tap Google Pay, PhonePe or Paytm.
- "Did you get it?" shows on the dashboard and on the group page.
- Main files: `SettleDialog.jsx`, `ConfirmCard.jsx`, `SettleScene.jsx`, `BalanceList.jsx`,
  `FriendDetail.jsx`, `app.css`. The old unused `PayCard.jsx` and `UpiButtons.jsx` are removed.

**Step 3: activity and notifications – 22 Dec 2026**

- Activity has a Payments filter: who paid, who got it, who didn't, and what was taken back.
- The other person gets a notification, and open pages update by themselves.
- Main files: `words.js`, `ActivityRow.jsx`, `ActivityPage.jsx`, `NotificationsPage.jsx`,
  `socket.js`.

**Step 4: full test – 22 Dec 2026**

- Two people in real browsers, one on a computer and one at phone size: part payment, "Not yet",
  try again, cash, taking it back, answering twice, old links, and a friend without a UPI ID.
  Each step showed up live for the other person.
- The QR code was read back and had the right UPI ID and amount.
- App (84), server (76) and shared (30) tests pass. Build works.
- Not tested: a real UPI payment, a real phone, and the live site.
- Akash approved pushing it to main, including the new index in Atlas (22 Dec 2026).

### How it works

- Splitzy never touches the money. You pay in your own UPI app, then tap "I've paid".
- Balance = what you paid − your share + payments that others confirmed − payments you confirmed.
  Nothing extra is stored.

### Decisions

- Akash approved building it as designed (22 Dec 2026).
- The phone buttons open the app without an amount. Other developers report that Google Pay
  refuses links with an amount to a personal UPI ID. The ID is copied too, just in case.

### Known gaps

- No reminders yet.
- The person who got the money can't record a payment themselves yet.
- Paying one friend for several groups at once is not possible yet: it is one payment per group.

### How to check

- Run `npm run dev` and log in as two people in two browsers.
- Add an expense, press "Pay", then "I've paid". Press "Yes, got it" as the other person.
- Run `npm test`.

---

## 11. Profile and settings

**Status:** Done · **Started:** 22 Dec 2026 · **Finished:** 23 Dec 2026

Change your photo, name, UPI ID and password, and see where you are logged in.

**Where the code is:** `client/src/features/settings/`, `server/src/modules/users/` and
`server/src/modules/auth/`.

### Plan

- [x] Designs – Akash approved them (23 Dec 2026).
- [x] Step 1 – Server: photos, list of devices, password change.
- [x] Step 2 – Screens: your island, photo, UPI ID, name, password, devices.
- [x] Step 3 – Full test in browsers on a separate test database.
- [x] Step 4 – Push to main and try it on the live site.

### Step log

**Step 1: server – 23 Dec 2026**

- `PUT /users/me/photo` saves your photo, `DELETE /users/me/photo` removes it, and
  `GET /photos/:key` shows it. Photos are in a new `photos` collection, one per person.
- `GET /auth/sessions` lists the devices you are logged in on.
- Fixed: changing your password also logged out the device you were using. Now you stay
  logged in there, and only the other devices are logged out.
- A photo address can no longer be typed in through `PATCH /users/me`. It only comes from an upload.
- Main files: `photo.model.js`, `photos.service.js`, `users.service.js`, `deviceName.js`,
  `auth.service.js`, `upload.js`.
- Checked: 7 new tests in `profile.test.js`.

**Step 2: screens – 23 Dec 2026**

- `/app/profile` shows your own island: your photo in a frame, your UPI stand and your name.
- Each detail opens in a pop-up. What you type or pick shows on the island right away.
- You drag and zoom the photo in a circle. The app makes it small before sending it.
- Friends see your photo in groups, friends and activity. If a photo can't load, your first
  letter shows.
- Main files: `SettingsPage.jsx`, `PhotoEditor.jsx`, `PasswordForm.jsx`, `TextForm.jsx`,
  `Devices.jsx`, `ProfileScene.jsx`, `Avatar.jsx`, `app.css`.

**Step 3: full test – 23 Dec 2026**

- Three browsers: you on a computer, you at phone size, and a friend. Photo, name, UPI ID,
  wrong UPI ID, wrong password, new password, devices, removing the photo, log out everywhere.
- App (87) and server (83) tests pass. Build works.
- Not tested: a real phone and the live site.
- Akash approved pushing it to main, including the new `photos` collection in Atlas (23 Dec 2026).

**Step 4: live – 23 Dec 2026**

- Pushed to main (`0feea2f`) and live on www.splitzy.space.
- Akash tested it by hand and reported no problems.

### How it works

- The photo is cut to 320 × 320 in your browser, so it is only about 20 to 40 KB.
- Its address has a long random part that nobody can guess, and it changes with every new photo.
- The QR code on the island is only a drawing. The real one is made when a friend pays you.

### Decisions

- Akash chose to keep photos in our own database, not in Cloudinary (23 Dec 2026).
- No switches for email reminders and budget alerts yet, because those emails don't exist yet.
- No default currency yet: other currencies come later.

### Known gaps

- After a password change or "Log out everywhere", another open device can keep working for up to
  15 minutes, until its short login pass runs out.
- You can't change your email.

### How to check

- Run `npm run dev`, log in and open your profile from your photo or name.
- Add a photo, then look at a group you are in.
- Run `npm test`.

---

## 12. Insights

**Status:** Done · **Started:** 23 Dec 2026 · **Finished:** 24 Dec 2026

See where your money goes each month, and what each group has spent together.

**Where the code is:** `client/src/features/insights/` and `server/src/modules/insights/`.

### Plan

- [x] Designs – Akash approved them (23 Dec 2026).
- [x] Step 1 – Server: add up spending by month, category and group.
- [x] Step 2 – Insights page with the jars.
- [x] Step 3 – Insights tab inside a group.
- [x] Step 4 – Full test in browsers on a separate test database.
- [x] Step 5 – Push to main (24 Dec 2026).
- [ ] Step 6 – Try it on the live site and a real phone.

### Step log

**Designs – 23 Dec 2026**

- The first picture was a floating island. Akash said every page looked the same, so Insights got
  its own picture: a kitchen shelf in the evening with one glass jar per category.

**Step 1: server – 23 Dec 2026**

- `GET /users/me/insights?month=2026-12` gives my month: total, by day, by category, by group, and
  the days of the month before to compare with.
- `GET /users/me/insights/expenses?month=…&category=…` lists the expenses behind one category.
- `GET /groups/:groupId/insights` gives what a group spent, on what, when, and who paid.
- They only read expenses. Nothing new is stored in the database.
- Main files: `insights.service.js`, `insights.routes.js`, `insights.controller.js`.
- Checked: 7 new tests in `insights.test.js`.

**Step 2: Insights page – 23 Dec 2026**

- `/app/insights` shows the jars, your total, and how it compares with last month.
- Below: where it went, day by day, and by group. Tap a category to see its expenses.
- The arrows change the month. The month is in the address, so reload and Back work.
- Main files: `InsightsPage.jsx`, `JarScene.jsx`, `SpendLine.jsx`, `CategoryBars.jsx`, `months.js`,
  `chart.js`, `queryKeys.js`, `app.css`.

**Step 3: tab inside a group – 23 Dec 2026**

- A group with expenses now has two tabs: Expenses and Insights.
- Insights shows the trip budget left (amber from 80%, red when over), your share, who paid, where
  it went and day by day.
- Main files: `GroupInsights.jsx`, `GroupDetailPage.jsx`.

**Step 4: full test – 23 Dec 2026**

- Three people in browsers: totals, months, pop-up, a friend adding an expense while the page is
  open, over budget, wrong addresses, a person outside the group, phone sizes and no 3D.
- App (96), server (90) and shared (30) tests pass. Build works.
- Not tested: a real phone and the live site.

### How it works

- "You spent" is your share of each expense, not the full bill you paid.
- Paying a friend back is not spending, so it is not counted.
- Months and days follow the clock in India.
- The fullest jar is your biggest category. The other jars are filled in proportion.

### Decisions

- Bars instead of the ring chart from the brief, because they are easier to read on a phone. Akash
  approved the designs with bars.
- "Who paid" is only shown inside a group.

### Known gaps

- Budget alerts by email or notification don't exist yet. They come with reminders.
- Only groups you are in now are counted.

### How to check

- Run `npm run dev`, log in and open Insights. Try the arrows and tap a category.
- Open a group with expenses and choose the Insights tab.
- Run `npm test`.

---

## 13. A different picture for each page

**Status:** Done · **Started:** 23 Dec 2026 · **Finished:** 24 Dec 2026

Every page had the same floating islands. Now each page has its own place, colours and shape.

**Where the code is:** the `three/` folder of each feature, and `client/src/components/three/`.

### Plan

- [x] Designs – Akash approved them (23 Dec 2026).
- [x] Step 1 – Groups and friends.
- [x] Step 2 – Activity, settle up and profile.
- [x] Step 3 – Join it with Insights and test both together.
- [x] Step 4 – Push to main (24 Dec 2026).
- [ ] Step 5 – Try it on the live site and a real phone.

### Step log

**Step 1: groups and friends – 23 Dec 2026**

- A trip is a beach, a flat is a living room and food is a chai stall. The same place shows on the
  group page, its card, "Create a group", the invite page and "Add expense".
- Friends sit around one table. Coins move from whoever owes to whoever is owed.
- Main files: `places.js`, `GroupScene.jsx`, `GroupIsland.jsx`, `FriendsScene.jsx`.

**Step 2: activity, settle up and profile – 23 Dec 2026**

- Activity: a train carries the newest news on its wagons (`TrainScene.jsx`, was `PlaneScene.jsx`).
- Settle up: two phones and one coin. The coin waits between them until the other person says yes.
- Profile: a name badge. Its pop-ups show an instant photo, a UPI stand and a padlock.
- Main files: `TrainScene.jsx`, `SettleScene.jsx`, `ProfileScene.jsx`.

**Step 3: together with Insights – 23 Dec 2026**

- Merged by hand on top of the Insights code. Insights keeps its glass jars.
- Automatic checks pass: app 96, server 90, shared 30 tests; lint, formatting and build are fine.
- Browser test on the real server with a separate test database: sign up, invite, join, every page
  and pop-up, pay, "Yes, got it", and the balance is clear on both sides. The Insights browser
  test passes too.
- Every page fits on phones 390 and 320 wide, also when 3D is not available.
- Not tried yet: a real phone, and the live site.

### How it works

- `Sky` takes a `look`, which picks the backdrop in `app.css` ("one backdrop for each page's
  picture").
- `useWorld.js` builds a 3D scene once and frees its memory. `parts.js` has shared shapes.
- Without 3D, a still picture is shown: `public/images/groups/` and `public/images/scenes/`.
- Only the app's look changed. The server and the database did not.

### Decisions

- The dashboard keeps the floating islands, and it is the only page with them.
- A new feature gets its own picture. Don't reuse one that another page has.

### Known gaps

- Two groups of the same type share a picture.
- Not tested on a real phone or the live site.

### How to check

- Run `npm run dev`, log in and open each page from the menu.
- Open a trip, a flat and a food group, and tap "Pay" where you owe someone.
- Run `npm test`.

---

## 14. Manage groups

**Status:** Done · **Started:** 23 Dec 2026 · **Finished:** 24 Dec 2026

Every group has a Manage button: change its name and trip budget, look after the members, archive
it, leave it or delete it.

**Where the code is:** `client/src/features/groups/` (files starting with `Manage`) and
`server/src/modules/groups/`.

### Plan

- [x] Step 1 – Server: the rules, activity and notifications.
- [x] Step 2 – Screens and the picture.
- [x] Step 3 – Full test on computer and phone sizes.
- [x] Step 4 – Push to main (24 Dec 2026).
- [ ] Step 5 – Try it on the live site and a real phone.

### Step log

**Step 1: server – 23 Dec 2026**

- Rename, budget, archive, bring back, delete, leave, make admin and remove a member now work.
- Every change is written in the activity log. The people it matters to get a notification.
- Open pages update by themselves (new live event `group:updated`).
- Main files: `groups.service.js`, `manage.test.js`, `constants.js`.

**Step 2: screens and picture – 23 Dec 2026**

- The pop-up opens by address: `?manage`, then `=edit`, `members`, `archive`, `leave` or `delete`.
- Its own picture: a front door with the group's name on a board. The board goes into a box when
  you archive, you walk out with a suitcase when you leave, and the board drops when you delete.
- The Groups page gets Active and Archived tabs, only when you have an archived group.
- Main files: `ManageDialog.jsx`, `ManageForm.jsx`, `ManageMembers.jsx`, `ManageActions.jsx`,
  `DoorScene.jsx`, `manage.js`, `GroupsPage.jsx`, `GroupDetailPage.jsx`.

**Step 3: full test – 23 Dec 2026**

- Three people in browsers on the real server with a separate test database: rename, archive, pay
  while archived, bring back, make admin, remove, leave and delete.
- Every screen fits on phones 390 and 320 wide, also without 3D.
- App (103), server (102) and shared (30) tests pass. Build works.
- Not tested: a real phone and the live site.

### How it works

- Leave or remove: only at ₹0, and with no payment waiting for an answer.
- Delete: only when everyone is at ₹0. Nothing is erased from the database. All members are marked
  as "left" and the invite link is turned off, so nobody can open the group.
- A group always has an admin. If the only one leaves, whoever joined first takes over.
- No change to the database was needed.

### Decisions

- An archived group takes no new expenses or people, but friends can still pay each other back.
  Before this, archiving blocked payments, and money could get stuck.
- A pop-up instead of the settings page in the brief, like the other group screens.

### Known gaps

- Someone who was removed can join again while the invite link works. Turn the link off to stop it.
- An expense saved in the same second as someone leaves can still include them.
- There is no button to undo a delete.

### How to check

- Run `npm run dev`, open a group and tap Manage.
- Log in as a second person in a private window to see what a member who isn't an admin gets.
- Run `npm test`.

---

## 15. Reminders and budget alerts

**Status:** Done · **Started:** 23 Dec 2026 · **Finished:** 24 Dec 2026

Remind a friend who owes you, get one email a week about what you owe, and hear when a trip
is running out of budget.

**Where the code is:** `client/src/features/reminders/`, `server/src/modules/reminders/`

### Plan

- [x] Step 1 – Design: a pop-up with its own picture
- [x] Step 2 – Remind a friend
- [x] Step 3 – Budget alerts at 80% and 100%
- [x] Step 4 – Email reminders switch and the Monday email
- [x] Step 5 – Test on computer and phone sizes
- [x] Step 6 – Push to main (24 Dec 2026)
- [ ] Step 7 – Set up the Monday timer and try it on the live site

### Step log

**Step 1: Design – 23 Dec 2026**

- A red letter box in a lilac garden. The letter shows the friend's name and the amount, and
  flies into the box when you send it.
- Main files: `three/PostScene.jsx`, `components/RemindDialog.jsx`, `images/scenes/post.webp`.

**Step 2: Remind a friend – 23 Dec 2026**

- "Remind Rohit" is on the group page (Who pays whom) and in the friend's pop-up. The friend
  gets a note on the bell that opens Pay, and an email if they have reminder emails on.
- Checked: tests for who may remind whom, tapping twice, and a payment that is waiting.

**Step 3: Budget alerts – 23 Dec 2026**

- After an expense is saved, the trip's budget is checked. Everyone in the trip gets a note on
  the bell at 80% and at 100%.
- Checked: tests for one big expense, an edit, a delete and a changed budget.

**Step 4: Email reminders switch and the Monday email – 23 Dec 2026**

- The switch is on the profile page under Account.
- The Monday email lists everything you have owed for more than 3 days. The timer is
  `.github/workflows/jobs.yml`, Mondays at 9:00 AM India time.
- Checked: tests that everyone gets it once a week and that the switch works. No real email
  was sent.

**Step 5: Computer and phone – 23 Dec 2026**

- Three people in real browsers on a test database, at 1200, 390 and 320 pixels wide, with
  and without 3D.

**Together with Manage groups – 23 Dec 2026**

- Merged on top of section 14. A smaller trip budget can now also set off a budget alert.
- You can still remind a friend in an archived group. The Monday email leaves those groups out.
- Checked: all tests again, and the browser tests of both features on the merged app.

### How it works

- You can remind a friend once a day in each group, and only for money they owe you there.
  If they say they paid, you are asked to answer that first.
- Splitzy remembers what was already sent in the `jobRuns` collection, so nothing goes out
  twice. The server already had this collection planned; no new settings were added.
- Every reminder email has a link to turn them off.

### Decisions

- Akash chose the Monday email (23 Dec 2026).
- Akash did not want a new budget alerts setting in the database (23 Dec 2026). So there is no
  switch for them: everyone in a trip gets them.

### Known gaps

- Budget alerts are only on the bell, not by email.
- Not tested with real emails, on a real phone or on the live site.
- The timer needs two secrets in the GitHub repository: `APP_URL` and `JOB_SECRET` (the same
  value as on Render). Without them nothing is sent.

### How to check

- Open a group where a friend owes you and tap "Remind".
- Give a trip a small budget and add expenses until it passes 80%.
- Run `npm test`.

---

## 16. Testing and security check

**Status:** In progress · **Started:** 24 Dec 2026

Every feature was tested the way an attacker, or two people tapping at the same moment, would.
The attacks ran on a copy with its own database, never on the live site.

**Where the code is:** `server/src/test/` (the attack tests), and small fixes in most features.

### Plan

- [x] Step 1 – Attack the server: logins, groups, expenses, payments, photos, strange input
- [x] Step 2 – Fix what was found
- [x] Step 3 – Try the screens in real browsers on computer and phone sizes
- [x] Step 4 – Run all tests again
- [x] Step 5 – Push to main and check the limits on the live site
- [x] Step 6 – Try every feature on the live site, with test accounts
- [x] Step 7 – Second round: fix what was left, and look for more
- [x] Step 8 – Push the second round to main
- [x] Step 9 – Go through the app as a new user, and with a bad connection
- [x] Step 10 – Login and signup open at once while the server wakes up

### Step log

**Steps 1 and 2: Bugs found and fixed – 24 Dec 2026**

Logins

- The login limit read the address of the hosting company, so all visitors very likely shared
  one limit. Now it reads the visitor's own address. Only wrong passwords count, and there is
  also a limit for each account (`middleware/rateLimit.js`, `app.js`).
- A copied login kept working up to 15 minutes after logging out or changing the password. Now
  it stops at once, live updates too.
- A reset link from an old email still worked after changing the password.
- Two open tabs could log you out by themselves.
- Logging in as someone else in the same tab could show the last person's groups for a moment.
- `asha-work@yahoo.com` was saved as `asha@yahoo.com`, which can be another person.
- The time a login took told whether an email has an account.

Groups and money

- An admin could leave a group without any admin, and someone could get a two-person group with
  themself, by typing an id in capital letters.
- Leaving or deleting a group at the same moment as someone adds an expense could leave a person
  who is gone with a debt. Changes to a group's money now wait for each other (`holdGroup`).
- Deleting or changing an old expense could give someone who already settled up and left a new
  debt they can never pay. This is now refused, with a clear message.
- An expense in the year 0002 or 9999 could freeze the group's Insights for everybody.

Other

- Invisible names are refused. Website names inside a person's or group's name no longer become
  links in our emails.
- Broken addresses, very big requests and lists instead of numbers got "Something went wrong"
  (500). Now they get a proper "no".
- Extra browser protection for the site (`client/vercel.json`).

**Step 3: Screens – 24 Dec 2026**

- About 50 addresses, odd ones included, at 1200, 390 and 320 pixels wide: no crash and no empty page.
- Fixed: a very long name pushed phone pages sideways; a group you left stayed on the list for a
  moment; logging out without a connection looked like it worked, but didn't.

**Step 4: All tests – 24 Dec 2026**

- Server 150, app 106, shared 30. Also the browser tests of Manage groups and Reminders.

**Steps 5 and 6: Live – 24 Dec 2026**

- Pushed with Akash's yes (`fb04019`). Vercel and Render both run it.
- Every feature tried on www.splitzy.space with 4 test accounts: 117 of 117 checks pass. Two
  visitors each get their own request count.
- Some pages took more than 2 seconds to fill in, slowest the group's Insights tab and the
  category details in Insights.
- Left in the live database: 4 accounts (`success+spz…@simulator.amazonses.com`, Amazon's test
  mailbox) and their test groups "TEST Goa 2026", "TEST Flat" (deleted in the app) and one
  two-person group. Akash decides if they are removed.

**Step 7: Second round – 24 Dec 2026**

- **Saved twice:** when the internet dropped just after saving, saving again added the expense a
  second time. The app now picks the id of a new expense, group or payment itself (`lib/newId.js`)
  and sends the same one again, so the server knows it has it. If something was changed in between,
  it says what was already saved. No new field in the database. Tests: `server/src/test/again.test.js`.
- **Insights:** the page and its numbers are now asked for together, and the server asks the
  database fewer times in a row. With a slow connection on the copy (0.3 s per answer), a group's
  Insights came in 0.85 s instead of 1.35 s, and in 0.2 s instead of 0.8 s after a tap on the tab.
- **Same first name:** two friends called Rahul now show as "Rahul Sharma" and "Rahul Singh"
  (`client/src/lib/names.js`). Paying, reminding and two-person groups always show the whole name.
- **Photos:** a small file could say it is 60,000 pixels wide and use up the memory of friends'
  phones. Only pictures up to 1024 pixels are accepted now; the app sends 320.
- Also tried, nothing found: forms on other websites, hidden fields, the last place in a group taken
  twice, other people's notes, very long or deep text, Back after logging out.
- `server/src/test/money.test.js` does 150 random things with four people, three times. After every
  step the balances add up to ₹0, and nobody who left owes money. 18 more random runs found nothing.
- Together with section 17: server 189, app 108, shared 30, and the browser tests pass.

**Step 8: Live – 24 Dec 2026**

- Pushed to main (`5a32191`). Vercel and Render both ran it two minutes later. Only the new
  version, the server and the database were checked there: a full test needs a real signup code.

**Step 9: As a new user, and with a bad connection – 24 Dec 2026**

- Every button and link on every page and pop-up was pressed by a script, on a phone and a computer
  size, for a new person and for one with groups. No dead buttons, blank pages or script errors.
  Buttons that save, delete or log out are covered by the browser tests of each feature. Every form
  was also sent empty and with wrong answers.
- Found and fixed: with animations turned off (or data saver, or an old phone) there is no 3D, and
  Insights, Profile and their pop-ups showed an empty coloured box, and so did the pop-up of a
  friend. They now have a drawing (`JarStill.jsx`, `BadgeStill.jsx`) with your own jars and name. On
  the login page the logo covered some words. All pages were looked at that way.

A bad connection, found and fixed:

- **Looked logged out:** if the server didn't answer when you opened the app, you saw the homepage as
  if you were logged out. Now a page says that Splitzy can't be reached, with "Try again".
- **Really logged out:** the app renews your login every 15 minutes. If that answer got lost, the next
  try ended your login. The server now gives the same answer again for one minute
  (`auth.service.js`). An older login token still ends the login, and no database field is new.
- **Form gone:** without internet, saving waited silently. Now it says so at once, and what you typed
  stays there. The same for the payment pop-up when you come back from your UPI app.
- **Wrong words:** the dashboard asked for "your first group", and Notifications looked empty, when
  they had only failed to load. Both now say so and have "Try again".
- New: a line on top when you are offline, and a clear page when the app's files can't be loaded.
- A request that gets no answer for 75 seconds now stops with a message.

Tests now: server 191, app 109, shared 30, and the browser tests.

**Last round, on the new database library – 25 Dec 2026**

- On a separate copy with its own database. All browser tests again, on computer and phone sizes, plus:
  - 5,700 requests with junk in every field of every address.
  - 5,700 random steps with money (add, edit, delete, bring back, pay, answer), checked against
    separate sums. Every balance was right and every group added up to ₹0.
  - Signup codes, reset links, reminders and the Monday email, with a pretend mail server that kept
    the emails. Nothing was sent. Also when an email is refused, and when the timer fires three times.
- Found and fixed:
  - **Many logins at once made the app stand still for everyone:** 40 logins, and everybody waited
    more than 5 seconds. Passwords are now checked one at a time (`server/src/lib/passwords.js`), and
    when more than 20 wait, the next ones hear that Splitzy is busy.
  - **Made-up reset links** cost the server as much work as real ones. They are now refused first.
  - **Half an emoji** in the login or signup form gave "Something went wrong" (`app.js`).
  - **1% of a few paise:** someone whose share rounded to ₹0 fell out of the expense, and the next edit
    said that the percentages don't add up. They now stay in it.
- Checked: server 198 tests, app 109, shared 30.

**Step 10: Login and signup open at once – 25 Dec 2026**

- Akash saw a blank "Still loading" page on `/signup`. The free Render server sleeps when nobody uses
  it, and the page waited for it to say whether you are logged in.
- Now login, signup and forgot password show their form at once. The check runs behind it. Someone who
  is already logged in is still sent on, as soon as the server answers.
- Sending a form while the server is asleep waits for that check first, then sends. After 5 seconds the
  form says that Splitzy is waking up. If the server never answers, a message comes and what was typed stays.
- The invite page now also says why it takes long. It still has to wait: the group comes from the server.
- Main files: `router.jsx` (GuestRoute), `features/auth/hooks.js`, `features/auth/lib/firstCheck.js`.
- Checked on a copy with its own database and a server made to sleep for 8 seconds: the signup form
  came after 8.5 seconds before, and after 0.2 seconds now. 22 browser checks passed. App tests: 111.
- Pushed to main on 25 Dec 2026 with Akash's yes, together with the spacing fixes (see 7, step 7).

### Decisions

- Made while testing, Akash can change them: amounts of an old expense can't change when that
  gives a debt to someone who left. If it was wrong, invite them back first.

### Known gaps

- Someone who calls the Render server directly can hide their address. The limit for each account
  still stops them from guessing a password.
- If you close the form after the connection dropped, look at the list before adding it again: a new
  form counts as a new expense.
- The server itself still sleeps on the free plan, so the first login, signup, invite or app page after a
  quiet time can still take up to a minute.
- Someone removed from a group can come back with the old invite link, until an admin makes a new one.
- Not tested: real UPI payments, a real phone, a real signup with an emailed code.

### How to check

- Run `npm test`.
- After a push: log in on two devices, change the password on one, the other goes to the
  homepage by itself.

---

## 17. Email verification at signup

**Status:** In progress · **Started:** 24 Dec 2026

After the signup form you type a 6-digit code from your email. Only then is the account made, so
nobody can get an account with an email that isn't theirs.

**Where the code is:** `server/src/modules/auth/signup.service.js` and `pendingSignup.model.js`,
`client/src/features/auth/components/SignupCode.jsx`, and `server/src/config/mailer.js`.

### Plan

- [x] Step 1 – Server: signups that wait for a code, send again, limits
- [x] Step 2 – Screens: the code page, and logging in before the code was typed
- [x] Step 3 – Update the old email library
- [x] Step 4 – Test it on a copy
- [ ] Step 5 – Push to main and send a real code

### Step log

**Step 1: Server – 24 Dec 2026**

- The form saves a waiting signup, not an account. The right code makes the account and logs you
  in. A waiting signup deletes itself after a day.
- The code works for 30 minutes and 5 tries. "Resend code" sends the same code again, so a late
  first email still works. After 5 wrong tries, or when it is too old, you get a new code.
- One email address gets at most 10 codes an hour.
- Tests: `modules/auth/signup.test.js`. Other tests now sign up with `test/signup.js`.

**Step 2: Screens – 24 Dec 2026**

- The code page looks like "Check your email" of the reset password page. It survives a reload, says
  so when the email could not be sent, and has "Use a different email" (the form stays filled in).
- Logging in before typing the code opens the code page, also on another phone or computer.
- An invite link still brings you to the group afterwards.
- Fixed on the way: on phones, going to a field could move the whole card sideways (`auth.css`).

**Step 3: Email library – 24 Dec 2026**

- nodemailer 6 → 11, which fixes the known problems. The new version can't send with our Amazon
  package, so nodemailer now only writes the email and we hand it to Amazon ourselves, with the
  same request as before. Nothing changes in AWS or in the Render settings.

**Step 4: Tests – 24 Dec 2026**

- Server tests 166, app tests, and the signup screens in a real browser on computer and phone sizes.
- The Amazon part was tried with a pretend Amazon: a good answer, a "no" and no answer at all.

### How it works

- **Database:** one new collection, `pendingSignups`. Nothing changes in the existing ones.
- **Existing accounts** log in as before and are never asked for a code.
- **A code, not a link:** with a link, the owner of an email could tap "confirm" on an account a
  stranger made with their address. The code only works in the browser that filled in the form, or
  where someone logs in with that password.
- **Someone else used your email?** Just sign up. The first one who types their code gets it.

### Known gaps

- Accounts made before this were never checked.
- Someone who keeps asking for codes for your address can stop you from getting one, for up to an
  hour at a time.
- Without working email nobody new can sign up. The page says so, and Render's log has the reason.
- The security warnings about the MongoDB library are fixed in section 18.

### How to check

- Sign up with a new email: the code comes from hello@splitzy.space. Type it, and you are in.
- On your own computer without email keys, the code is printed in the terminal.

---

## 18. Database library update

**Status:** In progress · **Started:** 25 Dec 2026

The library that talks to the database (mongoose) had known security problems. It is now on the
new version, 9. Nothing changes on the screens.

**Where the code is:** `server/package.json`, `server/src/modules/expenses/expense.model.js`, and
one setting in the other files that update the database.

### Plan

- [x] Step 1 – Update mongoose 8 → 9 and fix what breaks
- [x] Step 2 – Test it on a copy, also with data saved by the old version
- [ ] Step 3 – Push to main and check the live site

### Step log

**Step 1: Update – 25 Dec 2026**

- mongoose 8.24 → 9.13. The small test database that `npm test` uses was updated too (10 → 12).
- Saving an expense would have stopped working: the check that the splits add up to the total was
  written in a way the new version doesn't accept. It is rewritten, and the rule is the same.
- An old setting (`new: true`) is now called `returnDocument: 'after'`. It does the same thing.
- Node must now be 20.19 or newer (`package.json` says so, for Render too). The GitHub checks use 22.
- `npm audit`: 4 critical warnings before, 0 now.

**Step 2: Tests – 25 Dec 2026**

- All server tests pass (195) and the shared ones (30). Four are new, in
  `server/src/test/models.test.js`: wrong splits are never saved, and the activity log can't be changed.
- Data made with the old version was opened with the new one: balances, expenses, payments and
  activity were exactly the same. Going back to the old version also works.
- The live database was not touched. Nothing in it has to change.

### Known gaps

- Not tried yet with the real database at Atlas. That happens at the push.

### How to check

- Run `npm install` once, then `npm test` and `npm audit`.
- After a push: add an expense on the live site, change it and delete it.

---

## 19. Google login

**Status:** Done · 25 Dec 2026

A "Continue with Google" button on the login and signup pages. One tap logs you in, or makes your
account the first time. No password and no emailed code.

**Where the code is:** `server/src/modules/auth/google.service.js` and `google.controller.js`,
`client/src/features/auth/components/GoogleButton.jsx`.

### Plan

- [x] Step 1 – Server: send people to Google, check the answer, log in or make the account
- [x] Step 2 – Screens: the button, clear messages, and "Password" on the profile page
- [x] Step 3 – Test it with a pretend Google
- [x] Step 4 – Push the code to main with the button hidden
- [x] Step 5 – Akash makes the Google key and puts it on Render
- [x] Step 6 – Try a real login on the live site
- [x] Step 7 – Privacy and terms pages, which Google wants before the app can be published
- [x] Step 8 – Akash clicks "Publish app" at Google, then show the button

### Step log

**Step 1: Server – 25 Dec 2026**

- The browser goes to Google, you pick an account, and Google sends it back with a one-time code.
  Our server swaps the code for your name and email. No Google script runs on our pages, so the
  strict browser rules in `vercel.json` did not have to change.
- New settings: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Without them the button says it is
  not ready yet, and everything else works as before.
- Tests: `server/src/modules/auth/google.test.js`.

**Step 2: Screens – 25 Dec 2026**

- "Continue with Google" is above the form on the login and signup pages. Invite links still bring
  you to the group afterwards.
- When it doesn't work, you come back to the form with a short message.
- Profile: someone without a password sees "Add" and can get an emailed link to choose one.

**Step 3: Tests – 25 Dec 2026**

- All server tests (212) and app tests (113) pass, and lint and the build.
- The screens were tried in Chrome, on computer and phone sizes, with a pretend Google and a
  test database. The real Google was not tried yet.

**Step 4: Pushed with the button hidden – 25 Dec 2026**

- Akash wanted the homepage fixes live now, and there is no Google key yet. So the button is
  hidden with `GOOGLE_ON = false` in `client/src/features/auth/lib/google.js`.
- Checked: without the key the server starts in production mode, login and signup show no Google
  button, and opening `/api/v1/auth/google` by hand gives a "not ready yet" message.
- To show the button: set both keys on Render, open `/api/v1/auth/google` on the live site and log
  in once, then set `GOOGLE_ON` to `true` and push.

**Steps 5 and 6: Google key and a real login – 25 Dec 2026**

- Akash saved the key on Render. The live site sends people to Google with the right address, and
  Akash got into Splitzy with a real Google login. The first try showed Google's page "400,
  malformed". Our request was checked and was fine, and the second try worked.

**Step 7: Privacy and terms – 25 Dec 2026**

- New pages `/privacy` and `/terms`, linked from the bottom of the homepage. The words are in
  `client/src/features/legal/content.js`. They were checked against what the code really saves.
- Akash approved the text, but wants no email address and no LinkedIn link on the pages. So the
  lines that told people to write to us are gone, and the page says that a whole account can't be
  deleted yet. Pushed to main with Akash's yes.

**Step 8: The button is on – 25 Dec 2026**

- Akash published the app at Google ("In production"), so everyone can use it.
- `GOOGLE_ON` is now `true`. The whole way was tried again with the pretend Google, on computer and
  phone sizes. Pushed to main.

### How it works

- **Database:** two new fields on a user, `googleId` and `hasPassword`. The password can now be
  empty. Existing accounts need no change. MongoDB makes one new index when the server starts.
- **Same email as an existing account:** you get that same account, and your password still works.
- **Accounts from before the emailed codes (24 Dec 2026):** nobody ever checked those emails. The
  first Google login removes the old password and logs out the other devices, in case a stranger
  made the account. If the password was reset by email before, it stays.
- **Google accounts with an address of another company (like Yahoo):** if that email already has a
  Splitzy account, you must use your password.

### Known gaps

- Google doesn't allow logins inside the browser of apps like LinkedIn or Instagram. The button
  says to open Chrome or Safari, or to use email.
- `CLIENT_URL` on Render must stay https://www.splitzy.space (checked 25 Dec 2026), or Google sends
  people to the wrong address.
- There is no button to delete an account, and the pages show no way to reach us. Google can ask for
  both when it checks the app. A delete button in the profile would solve the first.

### How to check

- Tap "Continue with Google" on the login page and pick your account. You are in.

---

## 20. GitHub page

**Status:** Done · 25 Dec 2026

The README is the first thing people see on GitHub. The old one was a list of rules for developers
and still said that most features were not built.

**Where it is:** `README.md`, pictures in `docs/images/`, developer rules in `docs/DEVELOPMENT.md`.

### Plan

- [x] Step 1 – Write a new README with pictures, and move the developer rules to their own file
- [x] Step 2 – Akash checks it, then push to main

### Step log

**Step 1: New README – 25 Dec 2026**

- It says what Splitzy is and does, how the money stays right, what it is built with and how to run
  it. The people in the pictures are made up, and so is the UPI ID in the QR code.
- The commands, structure and rules moved to `docs/DEVELOPMENT.md` without changes. `CLAUDE.md` and
  `AGENTS.md` now point there.
- The old command for a local database in Docker gave it an address that only works inside Docker.
  The new one uses `localhost`.
- Checked: every statement was compared with the code. The new database setting was tried with a real
  replica set, but not in Docker, which is not on this Mac.

**Step 2: Checked – 25 Dec 2026**

- Akash saw a picture of the page and said yes to putting it on main.

**Daily job switched off – 25 Dec 2026**

- The "Scheduled jobs" check on GitHub failed every morning, because it asked for exchange rates,
  which are not built yet. Akash said yes to switching off that daily run (`jobs.yml`).
- The Monday email keeps its time. When other currencies are built, the daily run has to come back.

### How to check

- Open the repository on GitHub and read the page.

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

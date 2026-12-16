# Splitzy

Split bills with friends and settle up over UPI. MERN modular monolith: one Express server serves the React build, the REST API (`/api/v1`) and Socket.io.

See [`docs/architecture.pdf`](docs/architecture.pdf) for the full design.

## Quick start

```bash
cp .env.example .env        # fill in MONGO_URI at minimum
npm install
npm run dev                 # API on :4000, app on http://localhost:5173
```

MongoDB must be a **replica set** (transactions). Easiest: a free MongoDB Atlas cluster. Locally:

```bash
docker run -d -p 27017:27017 --name splitzy-mongo mongo:7 --replSet rs0
docker exec splitzy-mongo mongosh --eval "rs.initiate()"
```

## Scripts

| Command                           | What it does                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`                     | Server (node --watch, :4000) + Vite (:5173, proxies /api and /socket.io)       |
| `npm test`                        | Jest: shared money maths + server unit/API tests (in-memory Mongo replica set) |
| `npm run lint` / `npm run format` | ESLint / Prettier for the whole repo                                           |
| `npm run build`                   | Build the React app into `client/dist`                                         |
| `npm start`                       | Production server (serves `client/dist` too)                                   |

## Structure

- `shared/` – code used by BOTH client and server: enums (`constants.js`), paise helpers (`money.js`), `splitCalculator.js`. Change enums here, never duplicate them.
- `server/src/modules/<feature>/` – each module has `*.routes.js → *.controller.js → *.service.js → *.model.js` (+ `*.validators.js`, tests next to code).
- `client/src/features/<feature>/` – `api.js` (HTTP), `hooks.js` (TanStack Query), `components/`, `pages/`.

## Rules (do not break)

- **Money is integer paise** everywhere: DB, API requests/responses, maths. Format only at display time (`formatPaise`).
- **Balances are calculated, never stored.** Only `confirmed` settlements count.
- `sum(splits.amountPaise) === amountPaise`, always. Use `calculateSplits` from `@splitzy/shared` on both sides.
- **Membership check on every `/groups/:groupId/*` route** – done centrally in `server/src/routes/index.js`. Never bypass it; non-members get 404.
- Controllers only handle HTTP. Business rules live in services. Models only talk to Mongo.
- Services throw `ApiError` (`server/src/lib/ApiError.js`); responses are `{ success, data }` / `{ success: false, error: { code, message, details } }`.
- Writes that must happen together (expense + activity log, settlement confirm + notification) use `withTransaction` from `config/db.js`.
- Save first, then emit: socket events only via `socket/emit.js`, only after a successful write. Event names live in `shared/src/constants.js` (`SOCKET_EVENTS`).
- Settlement confirm/reject: conditional update on `status: 'pending'` so double taps can't double-confirm.
- Expense edits use optimistic concurrency via `version`.
- Activity logs are append-only.
- Tokens are httpOnly cookies only; never put auth data in localStorage.
- Scheduled work goes through `POST /api/v1/jobs/*` (secret header) + `runOnce()` – no in-process timers.

## Conventions

- ESM everywhere, explicit `.js` extensions in server imports.
- Every route has express-validator rules via `validate([...])`.
- Unimplemented services throw `ApiError.notImplemented()` (HTTP 501) with a TODO describing the rules.

## Status

Scaffold. Implemented end to end: auth (signup/login/refresh/logout with httpOnly cookies), profile & password,
the membership guard, split maths, debt simplification, UPI links, and socket wiring.
Every other endpoint is routed and validated but returns `501 NOT_IMPLEMENTED`; look for `TODO` in `*.service.js`.

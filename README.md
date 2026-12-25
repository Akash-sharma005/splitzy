<p align="center">
  <img src="client/public/favicon.svg" width="64" alt="Splitzy logo" />
</p>

<h1 align="center">Splitzy</h1>

<p align="center">
  Split bills with flatmates and friends, and settle up over UPI.<br />
  <a href="https://www.splitzy.space"><b>www.splitzy.space</b></a>
</p>

![The Splitzy dashboard, with each group as a small floating island](docs/images/dashboard.webp)

Splitzy is a web app for sharing costs in a flat, on a trip or over dinner. You add what was spent,
it works out who owes whom, and you pay each other with the UPI app you already have. There is no
payment gateway in between: Splitzy never touches the money.

The live site runs on a free server that sleeps when nobody is using it, so the first login can take
up to a minute. After that it is quick.

## What it does

- **Groups** for a flat, a trip or food, joined through an invite link. Trips can have a budget.
- **Four ways to split:** equally, by exact amounts, by percent or by shares.
- **Who pays whom:** all the debts in a group are reduced to a short list of payments.
- **Settle up over UPI:** a QR code on a computer, or a link to GPay, PhonePe or Paytm on a phone.
  Cash works too.
- **Two-step payments:** one person says "I've paid", the other confirms it arrived.
- **Live updates:** an expense added on one phone shows up on the others without a refresh.
- **Reminders and alerts:** nudge a friend who owes you, and hear when a trip has used 80% and 100%
  of its budget.
- **Insights:** where your money went each month, by category and by day.
- **Login** with email and a 6-digit code, or with Google.

|                                                                       |                                                                              |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![A trip with its expenses and who pays whom](docs/images/group.webp) | ![Splitting ₹6,000 by shares](docs/images/split.webp)                        |
| ![Paying a friend with a UPI QR code](docs/images/pay.webp)           | ![Monthly spending, with a jar for each category](docs/images/insights.webp) |

The people and amounts in these pictures are made up.

## How the money stays right

**Whole paise only.** Amounts are stored and calculated as whole paise, never as decimals. When ₹10
is split between three people, the shares are ₹3.34, ₹3.33 and ₹3.33, so they add up to exactly ₹10.
The app and the server use the same code for this, so the preview you see is what gets saved.
([`splitCalculator.js`](shared/src/splitCalculator.js))

**Balances are never stored.** They are worked out from the expenses and the confirmed payments every
time, so they can't drift away from the history. In every group they add up to ₹0. One test does 150
random things in a group of four and checks this after each one.
([`money.test.js`](server/src/test/money.test.js))

**Fewer payments.** The person who owes the most pays the person who is owed the most, and this
repeats until everyone is at zero. A group of _n_ people needs at most _n − 1_ payments.
([`simplifyDebts.js`](shared/src/simplifyDebts.js))

**Only confirmed payments count.** Saying "I've paid" changes nothing until the other person confirms.
Confirming is a single database update that only works while the payment is still pending, so tapping
twice can't count it twice.

**Saving again doesn't add it twice.** If the internet drops right after you save, you can't know
whether it worked. The app picks the ID of a new expense itself and sends the same one again, so the
server can tell that it already has it.

**Two people, one expense.** Every edit says which version it started from. If someone else changed
the expense in the meantime, you are told instead of overwriting their change.

## Built with

- **App:** React 19, Vite, TanStack Query, React Router, Tailwind CSS, Three.js
- **Server:** Node.js, Express, Socket.io, MongoDB with Mongoose
- **Tests:** Jest, Supertest, Vitest and an in-memory MongoDB
- **Hosting:** Vercel, Render, MongoDB Atlas and Amazon SES for email

Logins are kept in httpOnly cookies. GitHub Actions runs the linter, the tests and the build on every
push.

## Run it on your computer

You need Node.js 20.19 or newer and a MongoDB **replica set**, because Splitzy uses transactions. A
free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster already is one. With Docker:

```bash
docker run -d -p 27017:27017 --name splitzy-mongo mongo:7 --replSet rs0
docker exec splitzy-mongo mongosh --eval "rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'localhost:27017' }] })"
```

Then:

```bash
git clone https://github.com/Akash-sharma005/splitzy.git
cd splitzy
cp .env.example .env    # set MONGO_URI if you use Atlas
npm install
npm run dev             # http://localhost:5173
```

You don't need any email keys: the signup code is printed in the terminal. Google login needs its own
keys, which are explained in `.env.example`.

| Command         | What it does                              |
| --------------- | ----------------------------------------- |
| `npm run dev`   | Starts the server and the app             |
| `npm test`      | Runs all tests, with a temporary database |
| `npm run lint`  | Checks the code with ESLint               |
| `npm run build` | Builds the app into `client/dist`         |
| `npm start`     | Runs the server in production mode        |

## Where things are

```
client/   the React app, one folder per feature
server/   the API and live updates, one folder per module
shared/   money maths and constants used by both
docs/     design document, development rules and progress log
```

The full design, with the database and every endpoint, is in
[`docs/architecture.pdf`](docs/architecture.pdf). The rules the code follows are in
[`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

## Not there yet

- Photos of bills
- Currencies other than rupees

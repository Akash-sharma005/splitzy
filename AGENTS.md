# Instructions for AI coding agents (Claude, etc.)

Read `docs/DEVELOPMENT.md` first. It has the commands, the folder structure and the rules that
must never be broken (money in paise, balances worked out not stored, and so on).
The full design is in `docs/architecture.pdf`.

## Keep the project status file up to date

`docs/PROJECT_STATUS.md` records what has been built, step by step. Someone with no
chat history (a new Claude session, or Akash on a new laptop) should be able to read it
and carry on.

**When to write in it**

1. **Before starting a feature:** add its section with the plan (the steps you will
   take). List it under "Working on now".
2. **After each step:** add a short entry to the step log: what was done, the main files
   changed, and how it was checked.
3. **If the plan changes:** say what changed and why.
4. **When the feature is finished:** mark it Done, fill in "Known gaps" and "How to
   check", and update "Next".

Small fixes go in as one line under the feature they belong to.
Update the file in the same piece of work as the code, before saying a step is done.

**How to write it**

- Short, simple sentences in plain English. Explain what was done and why, not how
  the code works inside.
- A few bullet points per step is enough. No long paragraphs, no packed tables.
- Write it so Akash can read it quickly and a future Claude session can understand it.
- Take your time. A clear, careful entry is better than a fast, crowded one.
- Use the template at the bottom of `docs/PROJECT_STATUS.md`.

## Working with Akash

- Build in small steps and let Akash check each step before starting the next.
- Do not commit or push unless Akash asks for it.
- Use **one branch only: `main`**. Commit and push all work to `main`. Do not create
  other branches (Akash's decision, 18 Dec 2026, so everything is easy to find).
- Never commit `.env` or other secrets.
- **No AI attribution in git.** Commit messages and pull requests must not mention
  Claude or any AI: no `Co-Authored-By` lines, no "Generated with" lines, no session
  links. Write commit messages as Akash would (Akash's decision, 18 Dec 2026).

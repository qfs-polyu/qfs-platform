# QFS Learning Platform

PolyU Quantitative Finance Society (founding) — an interactive platform for
learning quantitative finance from zero: reading markets, Python and pandas,
and factor research. All code runs in the browser.

**Everything a learner reads is bilingual (zh/en)**: the interface
(`messages/zh.json`, `messages/en.json`) and all content — coding lessons
(`src/content/lessons.ts` with the Chinese in `lessons-zh.ts`), quizzes,
assignments, the placement assessment, the research courses and the names on
the learning map (`src/content/curriculum.ts`). Learner-facing text is stored
as `{en, zh}` pairs (`LocalText`, `src/content/localText.ts`) and chosen with
`text(value, locale)`; program code stays identical in both languages and only
its comments are translated. Plan v2.4 §4.6 asked for English-only content;
that rule was dropped in December 2026 after pilot testers met English text on
the Chinese pages. `npm run test:language` fails while any learner-facing
sentence exists in only one language.

Write the Chinese for beginners in plain words: explain a term the first time
it appears, and keep the English name in brackets where learners will meet it
again in papers or software (for example 因子挖掘（Factor Mining）).

## Structure

```
src/app/[locale]/          Pages: home, learn/*, lab, demo, assignments, leaderboard, me, auth, admin, assessment
src/components/            Lesson runner, assignment center, trading and research views, progress
src/components/demo/       Interactive demos, each sentence in zh and en; the backtest lab (/learn/lab) is the first one
src/components/lab/        The page the backtest lab had before the demo took its place: kept on purpose, no longer shown
demo-site/                 The stand-alone demo site for sharing with developers (a workspace of this repository)
src/components/pyodide/    Python runtime on the page; the worker itself is public/pyodide-worker.js
src/content/               Lessons, quizzes, assignments, opening predictions, curriculum (single source of truth), each sentence in zh and en
src/lib/backtest.ts        Backtest engine: four execution timings, attribution, parameter table, split sample (pure functions)
src/lib/labDownloads.ts    The day-by-day ledger (CSV) and the Python script that recomputes it
src/lib/progress.ts        Level gates and track totals (pure functions)
src/lib/adminStats.ts     The admin dashboard's counts for every level, quiz, lesson and assignment, judged with the rules above (pure functions)
src/lib/nav.ts session.ts tracks.ts  Header links, the administrator rule and track names (pure functions and tables)
src/i18n/                  next-intl routing / request / navigation
messages/zh.json en.json   UI strings (two languages)
supabase/migrations/       Database changes, run in order in the Supabase SQL Editor
scripts/audit-*.mjs        Content audits behind `npm test`
.github/workflows/         Tests, lint and build; the backend keepalive check
```

Information architecture (plan v2.4 §2.1):

```
Home (top): learning map · my progress · placement assessment
├── Learning: Trading | Research | Coding   (three parallel tracks)
│   └── Backtest lab (/learn/lab)          (a real strategy on real prices; no sign-in needed)
├── Assignments & Practice
└── Leaderboard

Demos live apart, in demo-site/, and are shared with developers there.
The backtest lab (/learn/lab) is the first of them, told as a scroll story; /demo leads there.
```

## Backtest lab

`/learn/lab` runs one long-only double moving-average strategy on the real
daily prices of Tencent (`src/data/candles_0700.json`). It is told as a scroll
story (see Demos below): the reader guesses first, then watches the curve
change. Everything on the page is computed in the browser by
`src/lib/backtest.ts`. Four timings form a ladder: fill at the next open
(honest), at the next close (a textbook simplification), at the same open (a
hidden peek at the close) and at the same close (the obvious peek). The chapter
shows where each advantage over the honest timing comes from (crossing days and
the days after them, nowhere else), what the fees add up to, and what the best
pair of the first half of the data does on the second half; the reader can try
the other timings, the fee and any pair of the averages. Its last scene offers
two downloads, so that nobody has to take the page on trust: the day-by-day
ledger of the four timings as CSV, and a script that recomputes the chapter's
numbers with the Python standard library alone.

The page the lab had before the demo — the four timings side by side, every
pair of averages, the same two downloads — is still in `src/components/lab/`,
kept on purpose in case it is wanted again; no page shows it.

Every coding lesson opens with an ungraded prediction (`src/content/predictions.ts`):
one question, two or three choices, a short reply that nudges, then the explanation.

## Demos

A demo shows one idea of the platform the way Seeing Theory does: the text
scrolls on the left, the interactive on the right answers to it, and the page
changes colour from scene to scene. The first one tells one chapter of the
backtest lab (peeking, where the gap comes from, fees, picking parameters).

On a wide screen a demo turns by whole scenes: one wheel gesture, one swipe or
one key is one scene, however hard or soft it is, and the page never rests
between two. A gesture is told apart from the fading tail of a trackpad flick
(`src/components/demo/gestures.ts`), and the turn glides over 700 ms; a phone
keeps its free scroll, because its scenes are taller than the screen.

The demos are ordinary components of the platform, in `src/components/demo/`,
with every sentence in `messages/*.json` under `demo`, and every colour in
`src/components/demo/theme.ts`: the Maillard palette (cream, apricot, caramel,
coffee) is in use, and the palette of Seeing Theory is kept beside it, one
line away. The platform serves the first one as the backtest lab, at
`/learn/lab`, where it takes over the whole screen; `/demo` leads there.

**`demo-site/` is the place to share demos with developers.** It is a small
Next.js site, a workspace of this repository, that builds the demos straight
from the platform's own components, so nothing is copied. On its own it serves
only the demos: every other route is a 404, and the links to the platform
("Full lab", "Back to the home page") lead to `https://qfs-platform.vercel.app`.

```bash
npm install               # once, for the whole repository
npm run dev -w qfs-demo-site   # the demo site at http://localhost:3000
npm run build -w qfs-demo-site # its production build, served with npm run start -w qfs-demo-site
```

It is deployed on Vercel as a project of its own, `qfs-demos`, at
https://qfs-demos.vercel.app, with the root directory `demo-site`: Vercel
installs the repository's workspaces from the root and then builds that folder.
The project is connected to this repository, so every push to `main` deploys
it again. To add another demo, write it under `src/components/demo/`,
give it a page in `demo-site/src/app/[locale]/`, and add a way into it from
the front page.

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
```

## Python runtime

Learner code runs in a Web Worker (`public/pyodide-worker.js`) that loads
Pyodide with numpy and pandas from a CDN. A program may run for 30 seconds; an
endless loop is then stopped and the page stays responsive. When the runtime
fails to load, the page offers a retry.

## Tests

```bash
npm test                 # run every audit below
npm run lint
npm run test:lessons     # audit coding answers and worked examples
npm run test:assignments # execute all eight reference answers and every hidden test
npm run test:backtest    # audit the lab engine: hand-worked series, real series, a pandas reference, downloads
npm run test:research    # research answers, formulas and self-checks
npm run test:mistakes    # audit mistake derivation, mastery, and support thresholds
npm run test:progress    # audit level gates, the unlock order, and track totals
npm run test:admin       # audit the admin dashboard's counts for levels, quizzes, lessons and assignments
npm run test:assessment  # audit placement scoring and where the start button leads
npm run test:pyodide     # audit the runtime protocol, queue, timeouts and recovery
npm run test:nav         # audit who is an administrator and which header links appear
npm run test:scroll      # audit how a demo turns by whole scenes: one wheel gesture is one turn
npm run test:language    # every sentence a learner reads exists in Chinese and in English
```

The lesson audit loads the actual TypeScript course content, executes every
reference solution against its expected output, runs every worked example, and
checks Chinese translations, example-note locations, and Chinese/English
starter-code parity. A new step must have a corresponding entry in
`scripts/audit_lessons.py`.

The lesson, assignment and backtest audits need Python 3 with NumPy and pandas. Set the
`PYTHON` environment variable if the interpreter is not on `PATH`.

GitHub Actions runs the audits, the linter and a production build on pushes to
`main` and on pull requests.

## Database

Run every file in `supabase/migrations/` in order in the Supabase SQL Editor:

| File | Adds |
|---|---|
| `0001_lesson_progress.sql` | `lesson_progress`, one row per finished lesson |
| `0002_admin.sql` | The admin-only functions behind `/admin` |
| `0003_assignments_and_quizzes.sql` | `assignment_submissions` and `quiz_attempts` |
| `0004_school_email.sql` | Sign-ups limited to PolyU email addresses, in the database |
| `0005_admin_progress.sql` | The function behind the admin dashboard: each member's lessons, quiz attempts and assignment submissions |

Signed-in users read and write their own rows only (row level security).
Anonymous grading remains available without database writes.

The mistake notebook derives each question's failure count and latest mastery
state from those append-only records. A later correct answer marks the question
mastered, while a subsequent incorrect answer reopens it. Three failed attempts
on an unresolved question expose the email support entry. Research quiz
attempts are scoped to the active section so unanswered questions in other
sections are not counted as mistakes.

To make an administrator, run this in the Supabase SQL Editor with the member's
address:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = 'member@connect.polyu.hk';
```

The member then signs out and in again: the **管理端 / Admin** link in the
header and the page's own check read the role carried by the sign-in session.
Take the role back with `set raw_app_meta_data = raw_app_meta_data - 'role'`
on the same row.

## Operations

- **Backend keepalive.** Supabase's free plan pauses a project after about a
  week with little database activity. `backend-keepalive.yml` requests the
  backend every six hours; a failed run means the backend is unreachable. It
  also pushes an empty commit once the repository has been quiet for 45 days,
  because GitHub otherwise switches scheduled workflows off after 60.
- **A paused project** is restored from the Supabase dashboard: choose the
  organization, open the paused project, click **Resume project**. Its data
  and configuration come back with it.
- **Commit author.** Vercel deploys only commits authored by a team member.
  This repository commits as `QFS <qfs.polyu2026@gmail.com>`; keep that
  identity.

## Milestones

- **M0 — done (November 2026).** Page architecture and bilingual UI.
- **M1 — in progress.** Accounts, in-browser Python lessons, auto-graded
  assignments, mistake notebook, admin dashboard and level gates on the
  learning map. A statement describes the task in words and leaves the
  expression to the learner; each assignment has two or three variants and the
  grader picks one per learner. The gates: L0 needs 80% of the nine questions
  in the three Trading quizzes, L1 needs its five assignments (lessons 1–5)
  and L3 its three (lessons 6–8), each passed at least once. Still open: the
  first learner pilot.
- **M2 / M3** — simulated trading & leaderboard / auto-grading & showcase.

For education and research only. All trading is simulated on historical data;
nothing here constitutes investment advice, and no returns are promised.

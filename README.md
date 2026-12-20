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
src/app/[locale]/          Pages: home, learn/*, assignments, leaderboard, me, auth, admin, assessment
src/components/            Lesson runner, assignment center, trading and research views, progress
src/components/pyodide/    Python runtime on the page; the worker itself is public/pyodide-worker.js
src/content/               Lessons, quizzes, assignments, curriculum (single source of truth), each sentence in zh and en
src/lib/progress.ts        Level gates and track totals (pure functions)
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
├── Assignments & Practice
└── Leaderboard
```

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
npm run test:research    # research answers, formulas and self-checks
npm run test:mistakes    # audit mistake derivation, mastery, and support thresholds
npm run test:progress    # audit level gates, the unlock order, and track totals
npm run test:assessment  # audit placement scoring and where the start button leads
npm run test:pyodide     # audit the runtime protocol, queue, timeouts and recovery
npm run test:nav         # audit who is an administrator and which header links appear
npm run test:language    # every sentence a learner reads exists in Chinese and in English
```

The lesson audit loads the actual TypeScript course content, executes every
reference solution against its expected output, runs every worked example, and
checks Chinese translations, example-note locations, and Chinese/English
starter-code parity. A new step must have a corresponding entry in
`scripts/audit_lessons.py`.

The lesson and assignment audits need Python 3 with NumPy and pandas. Set the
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

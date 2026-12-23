# QFS demo site

The place where the QFS learning platform shares its demos with developers.
It is a small Next.js site and a workspace of the `qfs-platform` repository:
it does not contain the demos itself, it builds them from the platform's own
components in `../src/components/demo/`, so a demo here is always the one on
the platform.

- `/zh` and `/en` — the first demo: one chapter of the backtest lab, told as a
  scroll story in the style of Seeing Theory.
- Every other route is a 404. The links to the platform lead to
  `https://qfs-platform.vercel.app`.
- On the platform itself this demo is the backtest lab (`/learn/lab`).

## Run it

From the root of the repository, after `npm install`:

```bash
npm run dev -w qfs-demo-site
npm run build -w qfs-demo-site   # then: npm run start -w qfs-demo-site
```

## How it works

- `next.config.ts` sets the Turbopack root to the repository, so the platform's
  components can be imported, and `NEXT_PUBLIC_SITE_URL` to the platform, so
  the links out of a demo lead there.
- `src/app/globals.css` imports Tailwind, the demos' own stylesheet
  (`../src/components/demo/demo.css`) and tells Tailwind where the demos' class
  names live.
- `src/i18n/request.ts` hands the demos only the `demo` and `lab` messages.
- Dependencies are installed once, for the whole repository; this folder has
  no `node_modules` of its own, so that the platform's components and this
  site share one copy of every library.

## Deploy it

On Vercel it is the project `qfs-demos` (https://qfs-demos.vercel.app),
connected to the `qfs-polyu/qfs-platform` repository with the root directory
`demo-site` and the Next.js presets. Vercel installs the repository's
workspaces from the root lockfile and builds this folder; every push to the
`main` branch deploys it again.

## Add a demo

1. Write it under `src/components/demo/` of the platform, both languages in
   `messages/*.json`.
2. Give it a page under `src/app/[locale]/` here that renders it.
3. Link to it from the front page, so visitors can find it.

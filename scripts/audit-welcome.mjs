// Audits the intro (/welcome) and the black-gold hub (/): their shared copy,
// the numbers computed from the platform's own data, the first-visit gate and
// its fallback when the onboarding table does not exist yet.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Module, createRequire} from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ts = require('typescript');

// TypeScript sources run through Node's own module system: it already copes
// with files that import each other, which the curriculum does.
require.extensions['.ts'] = (mod, filename) => {
  const {outputText} = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, resolveJsonModule: true},
    fileName: filename
  });
  mod._compile(outputText, filename);
};
const nativeLoad = Module._load;
let stubs = {owner: '', map: {}};
Module._load = function (request, parent, isMain) {
  // a stand-in is offered only to the file being tested
  if (parent && path.resolve(parent.filename) === path.resolve(ROOT, stubs.owner)) {
    for (const [name, stub] of Object.entries(stubs.map)) if (request.endsWith(name)) return stub;
  }
  return nativeLoad.call(this, request, parent, isMain);
};

/** Loads a TypeScript file; `standIns` replaces some of what it imports. */
function loadTs(relPath, standIns = {}) {
  stubs = {owner: relPath, map: standIns};
  // the file is loaded afresh every time, so each stand-in reaches it
  delete require.cache[require.resolve(path.join(ROOT, relPath))];
  return require(path.join(ROOT, relPath));
}

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const git = (...args) => execFileSync('git', args, {cwd: ROOT, encoding: 'utf8'}).trim();
const CJK = /[\u3400-\u9fff]/;

let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed += 1;
};

/* ---------- 1. the copy, in both languages ---------- */
const zh = JSON.parse(read('messages/zh.json'));
const en = JSON.parse(read('messages/en.json'));
const leaves = (value, prefix = '') =>
  typeof value === 'string'
    ? [[prefix, value]]
    : Array.isArray(value)
      ? value.flatMap((item, i) => leaves(item, `${prefix}[${i}]`))
      : Object.entries(value).flatMap(([key, item]) => leaves(item, prefix ? `${prefix}.${key}` : key));

for (const ns of ['welcome', 'story', 'hub']) {
  const a = leaves(zh[ns] ?? {}).map(([k]) => k).sort();
  const b = leaves(en[ns] ?? {}).map(([k]) => k).sort();
  check(`messages.${ns}: the same keys in zh and en`, a.length > 0 && JSON.stringify(a) === JSON.stringify(b), `${a.length} strings`);
  check(`messages.${ns}: no empty string`, [...leaves(zh[ns] ?? {}), ...leaves(en[ns] ?? {})].every(([, v]) => v.trim().length > 0));
  check(`messages.${ns}: English copy holds no Chinese`, leaves(en[ns] ?? {}).every(([, v]) => !CJK.test(v)));
}

/* ---------- 2. the numbers come from the platform's own data ---------- */
const data = loadTs('src/lib/welcome-data.ts');
const story = data.getWelcomeData();
const closes = JSON.parse(read('src/data/candles_0700.json')).bars.map((bar) => bar.c);

check('the fee experiment covers 0 to 50 bp', story.fees.length === 51 && story.fees[0].bp === 0 && story.fees[50].bp === 50);
check(
  'a higher fee never leaves more money',
  story.fees.every((f, i) => i === 0 || (f.ret <= story.fees[i - 1].ret + 1e-12 && f.cost >= story.fees[i - 1].cost - 1e-12))
);
check('the fee at 50 bp is the run at 50 bp times the account', Math.abs(story.feeHkd50 - story.fees[50].cost * story.capital) < 1e-6, `HK$${Math.round(story.feeHkd50).toLocaleString('en-HK')}`);
check('the tape is the last 160 real closing prices', story.tape.length === 160 && JSON.stringify(story.tape) === JSON.stringify(closes.slice(-160)), story.tapeRange);
check('the hook holds: peeking at the close beats trading honestly', story.peek.total > story.honest.total, `${(story.peek.total * 100).toFixed(1)}% vs ${(story.honest.total * 100).toFixed(1)}%, ${story.changes} changes`);
check('both curves are drawn point by point', story.peek.points.length > 20 && story.honest.points.length === story.peek.points.length);
check('the in-sample and out-of-sample runs are computed', Number.isFinite(story.oos.is) && Number.isFinite(story.oos.oos));

const matrix = data.buildMatrix();
const {LEVELS, levelUnits} = loadTs('src/content/curriculum.ts');
const totalUnits = LEVELS.reduce((sum, level) => sum + levelUnits(level.id).length, 0);
check('the level × track matrix has a row per level and a column per track', matrix.length === LEVELS.length && matrix.every((row) => row.length === 3));
check('the matrix counts every unit of the curriculum exactly once', matrix.flat().reduce((a, b) => a + b, 0) === totalUnits, `${totalUnits} units`);
check('the matrix is derived, not typed in', JSON.stringify(matrix) !== JSON.stringify(LEVELS.map(() => [0, 0, 0])));

const zhLevels = data.buildLevelModel('zh');
const enLevels = data.buildLevelModel('en');
check('every level is named after the curriculum', zhLevels.length === LEVELS.length && zhLevels.every((level) => level.topic.length > 0 && level.gate.length > 0));
check('the level names follow the language', zhLevels.every((level, i) => CJK.test(level.topic) && !CJK.test(enLevels[i].topic)));
check('only the research levels run beside the ladder', zhLevels.map((level) => level.parallel).join() === [false, false, false, false, true, true].join());
check('every unit of every level leads to a real page', zhLevels.flatMap((level) => level.units).every((unit) => unit.href.startsWith('/learn/')));

/* ---------- 3. the first-visit gate ---------- */
const gate = loadTs('src/lib/onboarding.ts');
for (const bot of ['Googlebot', 'bingbot', 'Baiduspider', 'DuckDuckBot', 'Slackbot', 'Twitterbot', 'LinkedInBot', 'WhatsApp', 'facebookexternalhit']) {
  check(`a search bot is recognised: ${bot}`, gate.isSearchBot(`Mozilla/5.0 (compatible; ${bot}/2.1; +https://example.com/bot.html)`));
}
check('a person is not mistaken for a bot', !gate.isSearchBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'));
check('no user agent is not a bot', !gate.isSearchBot(''));
check('the cookie that remembers the intro has the name the home page reads', gate.INTRO_COOKIE === 'qfs_intro' && read('src/app/[locale]/page.tsx').includes("get(INTRO_COOKIE)"));

for (const code of ['42P01', 'PGRST205']) check(`a missing table is recognised by ${code}`, gate.isMissingTableError({code, message: 'could not find the table'}));
check('another kind of error is not a missing table', !gate.isMissingTableError({code: '23505', message: 'duplicate key'}));
check('no error is not a missing table', !gate.isMissingTableError(null));

const withClient = (client) => loadTs('src/lib/onboarding-server.ts', {'supabase/server': {createClient: async () => client}}).hasCompletedIntroServer();
const user = {id: 'u1'};
const row = (data, error) => ({from: () => ({select: () => ({eq: () => ({maybeSingle: async () => ({data, error})})})})});

check('the table is not there yet: the gate says "not seen" without an error', (await withClient({auth: {getUser: async () => ({data: {user}})}, ...row(null, {code: 'PGRST205', message: 'relation "public.user_onboarding" does not exist'})})) === false);
check('the database cannot be reached: the gate says "not seen" without an error', (await withClient({auth: {getUser: async () => {throw new Error('network');}}, from: () => {throw new Error('network');}})) === false);
check('a member who has not seen the intro is sent to it', (await withClient({auth: {getUser: async () => ({data: {user}})}, ...row(null, null)})) === false);
check('a member who finished the intro opens the hub', (await withClient({auth: {getUser: async () => ({data: {user}})}, ...row({intro_completed_at: '2026-01-01T00:00:00Z', intro_skipped: false}, null)})) === true);
check('a member who skipped the intro opens the hub', (await withClient({auth: {getUser: async () => ({data: {user}})}, ...row({intro_completed_at: null, intro_skipped: true}, null)})) === true);
check('a visitor who is not signed in is never looked up', (await withClient({auth: {getUser: async () => ({data: {user: null}})}, from: () => {throw new Error('must not be called');}})) === false);

// the browser side: the cookie and localStorage are written at once, the table is a bonus
const memory = new Map();
globalThis.window = {localStorage: {getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v))}};
globalThis.document = {cookie: ''};
const debugs = [];
const nativeDebug = console.debug;
console.debug = (...args) => debugs.push(args.map(String).join(' '));
const browserStub = {
  createClient: () => ({
    auth: {getSession: async () => ({data: {session: {user}}})},
    from: () => ({upsert: async () => ({error: {code: '42P01', message: 'relation does not exist'}})})
  })
};
const client = loadTs('src/lib/onboarding.ts', {'supabase/browser': browserStub});
client.markIntroDone({studyPath: 'coding'});
await new Promise((resolve) => setTimeout(resolve, 20));
const cookie = globalThis.document.cookie;
const hubPrefs = client.readHubPrefs();
const route = client.readStudyPath();
console.debug = nativeDebug;
delete globalThis.window;
delete globalThis.document;
check('marking the intro as seen writes the cookie at once', cookie.includes('qfs_intro=done') && cookie.includes('max-age=31536000'), cookie);
check('the route is remembered in the browser', String(memory.get('qfs_intro')) === 'done' && route === 'coding' && hubPrefs.mode === 'dark');
check('a missing table stays silent on the browser side', debugs.length === 0);

/* ---------- 4. the home page decides on the server, and nowhere else ---------- */
const page = read('src/app/[locale]/page.tsx');
check('the home page reads the request behind a Suspense boundary', page.includes('<Suspense') && page.includes('cookies()') && page.includes('headers()'));
check('?hub=1 opens the hub directly', page.includes("hub === '1'"));
check('a search bot is shown the hub, never the intro', page.includes('isSearchBot(') && page.includes('hasCompletedIntroServer()'));

/* ---------- 5. the rest of the site is untouched ---------- */
const unchanged = (file) => git('status', '--porcelain', '--', file) === '' && git('diff', 'HEAD', '--', file) === '';
for (const file of ['src/middleware.ts', 'src/lib/nav.ts', 'src/components/Header.tsx', 'src/components/Footer.tsx']) {
  check(`${file} is not touched`, unchanged(file));
}
const tracked = git('ls-files').split('\n');
for (const file of ['fix_audit.py', 'repair_final.py', 'repair_quotes2.py']) {
  check(`${file} stays out of the repository`, !tracked.includes(file));
}
const before = JSON.parse(git('show', 'HEAD:package.json'));
const after = JSON.parse(read('package.json'));
check('no dependency was added', JSON.stringify(before.dependencies) === JSON.stringify(after.dependencies) && JSON.stringify(before.devDependencies) === JSON.stringify(after.devDependencies));
check('test:welcome is part of npm test', after.scripts.test.includes('test:welcome') && after.scripts['test:welcome'] === 'node scripts/audit-welcome.mjs');
const heavy = ['three', 'gsap', 'framer-motion', 'howler', 'matter-js', '@react-three/fiber'];
const sources = ['src/components/welcome', 'src/components/hub', 'src/components/story', 'src/components/minerals', 'src/lib'];
const imported = sources.flatMap((dir) =>
  fs.readdirSync(path.join(ROOT, dir)).map((name) => path.join(dir, name)).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => read(f))
);
check('no heavy library was brought in', heavy.every((lib) => imported.every((source) => !source.includes(`'${lib}'`) && !source.includes(`"${lib}"`))));
check('the intro reuses the wheel gesture of the demo', read('src/components/welcome/WelcomeStory.tsx').includes('createWheelGestures('));
check('the hub shows the signed-in learner and their progress', read('src/components/hub/HubDashboard.tsx').includes('useLearningProgress(') && read('src/components/hub/HubDashboard.tsx').includes('useSession('));
check('only the hub and the intro get the full screen', read('src/components/SiteShell.tsx').includes("pathname === '/'") && read('src/components/SiteShell.tsx').includes("pathname === '/welcome'"));

/* ---------- 6. the look ---------- */
const css = read('src/styles/story-hub.css');
const lower = css.toLowerCase();
check('no pure yellow, no pure black', !lower.includes('#ffd700') && !lower.includes('#000000'));
const selectors = css.split('\n').map((line) => line.trim()).filter((line) => line.endsWith('{'));
const outside = selectors.filter((line) => !/^(\.qfs\b|@|from\b|to\b|\d+%)/.test(line));
check('every rule stays inside the story pages', outside.length === 0, outside.slice(0, 3).join(' | '));
check('the champagne rim is drawn with a masked gradient', /mask-composite:\s*exclude/.test(css) && css.includes('--gold-mid'));

/* ---------- 7. the migration ---------- */
const migration = read('supabase/migrations/0006_onboarding.sql');
check('the migration creates the table and locks it to its owner', /create table if not exists public\.user_onboarding/.test(migration) && /enable row level security/.test(migration) && /auth\.uid\(\) = user_id/.test(migration));
check('the migration keeps every preference the hub stores', ['intro_completed_at', 'study_path', 'hub_theme', 'sfx_enabled', 'cave_secrets', 'tape_best_streak'].every((column) => migration.includes(column)));

console.log(failed ? `\n${failed} check(s) failed` : '\nAll welcome and hub checks passed');
process.exit(failed ? 1 : 0);

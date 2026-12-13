import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = fileURLToPath(new URL('..', import.meta.url));

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const {outputText} = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

const {PyodideClient, RUN_TIMEOUT_MS, timeoutMessage} = require(path.join(root, 'src/components/pyodide/pyodideClient.ts'));

const CDN = 'https://cdn.example/pyodide/full/';
/** Long enough for every promised callback of one step to have run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

// ---- the worker script: speaks to the page in postMessage ---------------------
const workerSource = fs.readFileSync(path.join(root, 'public/pyodide-worker.js'), 'utf8');

/** A fresh copy of the worker script with a stand-in Pyodide behind it. */
function startWorker({run, scriptFails = false} = {}) {
  const state = {posted: [], scripts: [], packages: [], indexURLs: [], scriptFails};
  let print = () => {};
  let warn = () => {};
  const pyodide = {
    loadPackage: async (names) => { state.packages.push([...names]); },
    setStdout: ({batched}) => { print = batched; },
    setStderr: ({batched}) => { warn = batched; },
    runPythonAsync: async (code) => {
      await run?.({code, print: (line) => print(line), warn: (line) => warn(line)});
    },
  };
  // Real workers pass messages through a structured clone; the JSON round trip
  // stands in for it and gives the test plain objects of its own realm.
  const self = {postMessage: (message) => state.posted.push(JSON.parse(JSON.stringify(message)))};
  const context = {
    self,
    importScripts: (url) => {
      state.scripts.push(url);
      if (state.scriptFails) throw new Error('NetworkError: script unavailable');
    },
    loadPyodide: async ({indexURL}) => { state.indexURLs.push(indexURL); return pyodide; },
  };
  vm.createContext(context);
  vm.runInContext(workerSource, context);
  state.send = (message) => self.onmessage({data: message});
  return state;
}

/** The fields of a result message, with `error` present even when nothing was reported. */
const reported = ({type, id, stdout, error}) => ({type, id, stdout, error});

const loading = startWorker();
await loading.send({type: 'load', cdn: CDN});
assert.deepEqual(loading.posted, [{type: 'ready'}], 'loading announces that Python is ready');
assert.deepEqual(loading.scripts, [`${CDN}pyodide.js`], 'the runtime script comes from the address the page passed');
assert.deepEqual(loading.indexURLs, [CDN], 'Pyodide resolves its files from the same address');
assert.deepEqual(loading.packages, [['numpy', 'pandas']], 'numpy and pandas are loaded once with the runtime');

const printing = startWorker({
  run: async ({code, print, warn}) => {
    for (const word of code.split(' ')) (word.startsWith('warn:') ? warn : print)(word.replace(/^warn:/, ''));
  },
});
await printing.send({type: 'load', cdn: CDN});
await printing.send({type: 'run', id: 7, code: 'first second'});
assert.deepEqual(
  reported(printing.posted.at(-1)),
  {type: 'result', id: 7, stdout: 'first\nsecond', error: undefined},
  'a finished program reports its printed lines under its own id',
);
await printing.send({type: 'run', id: 8, code: 'only-this'});
assert.equal(printing.posted.at(-1).id, 8);
assert.equal(printing.posted.at(-1).stdout, 'only-this', 'output of an earlier run never leaks into a later one');

const warning = startWorker({run: async ({warn}) => warn('RuntimeWarning: overflow')});
await warning.send({type: 'load', cdn: CDN});
await warning.send({type: 'run', id: 1, code: 'x'});
assert.deepEqual(
  reported(warning.posted.at(-1)),
  {type: 'result', id: 1, stdout: '', error: 'RuntimeWarning: overflow'},
  'stderr is reported as the error text',
);

const failing = startWorker({
  run: async ({print, warn}) => { print('before'); warn('a warning'); throw new Error('ZeroDivisionError: division by zero'); },
});
await failing.send({type: 'load', cdn: CDN});
await failing.send({type: 'run', id: 2, code: 'x'});
assert.deepEqual(
  reported(failing.posted.at(-1)),
  {type: 'result', id: 2, stdout: 'before', error: 'ZeroDivisionError: division by zero'},
  'a raised error is reported with the output printed before it, ahead of warnings',
);

const unreachable = startWorker({scriptFails: true});
await unreachable.send({type: 'load', cdn: CDN});
assert.equal(unreachable.posted.at(-1).type, 'load-failed', 'a runtime that cannot be fetched reports the failure');
assert.match(unreachable.posted.at(-1).message, /script unavailable/, 'the failure carries the reason');
unreachable.scriptFails = false;
await unreachable.send({type: 'load', cdn: CDN});
assert.equal(unreachable.posted.at(-1).type, 'ready', 'a later load starts over and can succeed');

// ---- the client: the page side of the runtime ---------------------------------
/** A stand-in worker that records what it is told. It answers by itself, or waits
 *  for the test when `hold` is set. `loadFailures` loads fail before one succeeds. */
function fakeRuntime({hold = false, loadFailures = 0} = {}) {
  const created = [];
  let failures = loadFailures;
  const createWorker = () => {
    const worker = {
      received: [],
      terminated: false,
      onmessage: null,
      onerror: null,
      answerLoad() {
        if (failures > 0) {
          failures -= 1;
          worker.onmessage?.({data: {type: 'load-failed', message: 'fetch failed'}});
        } else {
          worker.onmessage?.({data: {type: 'ready'}});
        }
      },
      answerRun(id, result) {
        worker.onmessage?.({data: {type: 'result', id, ...result}});
      },
      postMessage(message) {
        worker.received.push(message);
        if (hold) return;
        queueMicrotask(() => {
          if (message.type === 'load') worker.answerLoad();
          if (message.type === 'run') worker.answerRun(message.id, {stdout: `ran ${message.code}`});
        });
      },
      terminate() { worker.terminated = true; },
    };
    created.push(worker);
    return worker;
  };
  return {created, createWorker};
}
const programsSent = (worker) => worker.received.filter((message) => message.type === 'run');

const quick = fakeRuntime();
const client = new PyodideClient(quick.createWorker, CDN);
assert.deepEqual(await client.run('print(1)'), {stdout: 'ran print(1)'}, 'a run returns the program output');
assert.deepEqual(
  quick.created[0].received.map((message) => message.type),
  ['load', 'run'],
  'the runtime is loaded before the first program is sent',
);
assert.equal(quick.created[0].received[0].cdn, CDN, 'the worker is told where the runtime lives');
assert.equal(quick.created[0].received[1].code, 'print(1)');
assert.deepEqual(await client.run('print(2)'), {stdout: 'ran print(2)'});
assert.equal(quick.created.length, 1, 'later runs reuse the loaded runtime');
assert.deepEqual(
  quick.created[0].received.map((message) => message.type),
  ['load', 'run', 'run'],
  'the runtime is loaded only once',
);

// ---- one program at a time ----------------------------------------------------
const queue = fakeRuntime({hold: true});
const oneAtATime = new PyodideClient(queue.createWorker, CDN);
const first = oneAtATime.run('first');
const second = oneAtATime.run('second');
await settle();
const orderly = queue.created[0];
orderly.answerLoad();
await settle();
assert.deepEqual(programsSent(orderly).map((message) => message.code), ['first'], 'a second program waits until the first has finished');
orderly.answerRun(programsSent(orderly)[0].id, {stdout: 'one'});
assert.deepEqual(await first, {stdout: 'one'});
await settle();
assert.deepEqual(programsSent(orderly).map((message) => message.code), ['first', 'second'], 'the waiting program is sent once the first has answered');
orderly.answerRun(programsSent(orderly)[1].id, {stdout: 'two'});
assert.deepEqual(await second, {stdout: 'two'});

// ---- a program that never ends is stopped -------------------------------------
const stuck = fakeRuntime({hold: true});
const patient = new PyodideClient(stuck.createWorker, CDN);
const endless = patient.run('while True: pass', 20);
await settle();
const blocked = stuck.created[0];
blocked.answerLoad();
await settle();
const outcome = await endless;
assert.equal(outcome.timedOut, true, 'a program past its time limit is reported as timed out');
assert.equal(outcome.error, timeoutMessage(20), 'the report names the limit');
assert.equal(outcome.stdout, '', 'a stopped program has no output to show');
assert.equal(blocked.terminated, true, 'the worker running the endless loop is terminated');
await settle();
assert.equal(stuck.created.length, 2, 'a fresh runtime starts loading right away, ready for the next attempt');

const next = patient.run('print(1)');
await settle();
assert.equal(stuck.created.length, 2, 'the next run uses the runtime that is already loading');
stuck.created[1].answerLoad();
await settle();
stuck.created[1].answerRun(programsSent(stuck.created[1])[0].id, {stdout: 'fine'});
assert.deepEqual(await next, {stdout: 'fine'}, 'programs keep running after a timeout');

assert.match(timeoutMessage(RUN_TIMEOUT_MS), /after 30 seconds$/, 'the default limit reads as a round number of seconds');
assert.ok(RUN_TIMEOUT_MS >= 10_000, 'the default limit leaves room for the first pandas import');

// ---- a runtime that cannot load ----------------------------------------------
const flaky = fakeRuntime({loadFailures: 1});
const unlucky = new PyodideClient(flaky.createWorker, CDN);
const failed = await unlucky.run('print(1)');
assert.deepEqual(
  {stdout: failed.stdout, reportsCause: /fetch failed/.test(failed.error ?? '')},
  {stdout: '', reportsCause: true},
  'the run reports why the runtime did not load',
);
assert.deepEqual(programsSent(flaky.created[0]), [], 'the program is not sent to a runtime that failed to load');
assert.equal(flaky.created[0].terminated, true, 'the failed worker is discarded');
assert.deepEqual(await unlucky.run('print(2)'), {stdout: 'ran print(2)'}, 'the next run loads the runtime again');
assert.equal(flaky.created.length, 2);

// ---- a worker that dies, and a reset from the page ---------------------------
const fragile = fakeRuntime({hold: true});
const mortal = new PyodideClient(fragile.createWorker, CDN);
const dying = mortal.run('print(1)');
await settle();
const crashed = fragile.created[0];
crashed.answerLoad();
await settle();
crashed.onerror({message: 'worker crashed'});
assert.match((await dying).error ?? '', /worker crashed/, 'a crashed worker fails the program it was running');
assert.equal(crashed.terminated, true, 'the crashed worker is discarded');

const abandoned = mortal.run('print(2)');
await settle();
const discarded = fragile.created[1];
discarded.answerLoad();
await settle();
mortal.reset();
assert.ok((await abandoned).error, 'a reset ends the program that was waiting');
assert.equal(discarded.terminated, true, 'a reset discards the worker');

const reborn = mortal.run('print(3)');
await settle();
fragile.created[2].answerLoad();
await settle();
fragile.created[2].answerRun(programsSent(fragile.created[2])[0].id, {stdout: 'again'});
assert.deepEqual(await reborn, {stdout: 'again'}, 'the next run after a reset starts a new worker');

// ---- a reset while the runtime is still loading -------------------------------
const slow = fakeRuntime({hold: true});
const impatient = new PyodideClient(slow.createWorker, CDN);
const early = impatient.run('print(1)');
await settle();
impatient.reset();
const earlyOutcome = await Promise.race([early, new Promise((resolve) => setTimeout(() => resolve('still waiting'), 200))]);
assert.notEqual(earlyOutcome, 'still waiting', 'a reset while loading ends the program instead of leaving it waiting');
assert.match(earlyOutcome.error ?? '', /restarted/, 'that program is told the runtime was restarted');
const late = impatient.run('print(2)');
await settle();
slow.created[1].answerLoad();
await settle();
slow.created[1].answerRun(programsSent(slow.created[1])[0].id, {stdout: 'later'});
assert.deepEqual(await late, {stdout: 'later'}, 'the next run after such a reset loads a fresh runtime');

console.log('Audited the Python runtime: worker protocol, one-at-a-time runs, timeouts, load failures and crashes');

/**
 * Page side of the Python runtime. A learner's code runs in a worker
 * (public/pyodide-worker.js), so a program that never ends cannot freeze the
 * page: it is stopped by discarding the worker, and the next run loads a new one.
 */

/** How long one program may run before it is stopped. */
export const RUN_TIMEOUT_MS = 30_000;

/** What a learner is told when a program passes that limit. */
export const timeoutMessage = (timeoutMs: number) =>
  `TimeoutError: the program was stopped after ${Math.round(timeoutMs / 1000)} seconds`;

export type RunResult = {stdout: string; error?: string; timedOut?: boolean};

type RuntimeMessage =
  | {type: 'ready'}
  | {type: 'load-failed'; message: string}
  | {type: 'result'; id: number; stdout: string; error?: string};

type PageMessage = {type: 'load'; cdn: string} | {type: 'run'; id: number; code: string};

/** The part of Worker the client relies on. */
export type WorkerPort = {
  postMessage(message: PageMessage): void;
  terminate(): void;
  onmessage: ((event: {data: RuntimeMessage}) => void) | null;
  onerror: ((event: {message?: string}) => void) | null;
};

type WaitingRun = {resolve: (result: RunResult) => void; timer: ReturnType<typeof setTimeout>};

/** A load ended because the runtime was reset, not because it failed. */
class RuntimeReset extends Error {}

export class PyodideClient {
  private worker: WorkerPort | null = null;
  private loading: Promise<void> | null = null;
  private pendingLoad: {resolve: () => void; reject: (error: Error) => void} | null = null;
  private ready = false;
  private nextId = 1;
  private waiting = new Map<number, WaitingRun>();
  /** Programs are handed over one at a time, so each gets its own output. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private createWorker: () => WorkerPort,
    private runtimeUrl: string
  ) {}

  /** Resolves once Python, numpy and pandas are loaded; rejects when they cannot be. */
  load(): Promise<void> {
    if (this.ready) return Promise.resolve();
    if (this.loading) return this.loading;
    const worker = this.createWorker();
    this.worker = worker;
    this.loading = new Promise<void>((resolve, reject) => {
      this.pendingLoad = {resolve, reject};
      worker.onmessage = ({data}) => {
        if (data.type === 'ready') {
          this.ready = true;
          this.pendingLoad = null;
          resolve();
        } else if (data.type === 'load-failed') {
          this.discard();
          reject(new Error(data.message));
        } else {
          this.finish(data);
        }
      };
      worker.onerror = ({message}) => {
        this.discard(`The Python runtime stopped unexpectedly: ${message ?? 'unknown error'}`);
        reject(new Error(message ?? 'the Python worker stopped'));
      };
      worker.postMessage({type: 'load', cdn: this.runtimeUrl});
    });
    return this.loading;
  }

  /** Runs one program. It always settles; `error` is set when something went wrong. */
  run(code: string, timeoutMs = RUN_TIMEOUT_MS): Promise<RunResult> {
    const result = this.queue.then(() => this.execute(code, timeoutMs));
    this.queue = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }

  /** Discards the runtime and ends any waiting program; the next run loads a new one. */
  reset(reason = 'The Python runtime was restarted.'): void {
    this.discard(reason);
    this.pendingLoad?.reject(new RuntimeReset(reason));
  }

  private discard(reason = 'The Python runtime was restarted.'): void {
    const worker = this.worker;
    this.worker = null;
    this.loading = null;
    this.ready = false;
    for (const run of this.waiting.values()) {
      clearTimeout(run.timer);
      run.resolve({stdout: '', error: reason});
    }
    this.waiting.clear();
    worker?.terminate();
  }

  private async execute(code: string, timeoutMs: number): Promise<RunResult> {
    try {
      await this.load();
    } catch (error) {
      if (error instanceof RuntimeReset) return {stdout: '', error: error.message};
      return {
        stdout: '',
        error: `The Python runtime could not load: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
    const worker = this.worker;
    if (!worker) return {stdout: '', error: 'The Python runtime was restarted.'};
    return new Promise<RunResult>((resolve) => {
      const id = this.nextId++;
      const stopped = timeoutMessage(timeoutMs);
      const timer = setTimeout(() => {
        this.waiting.delete(id);
        this.reset(stopped);
        resolve({stdout: '', error: stopped, timedOut: true});
        // A learner usually tries again soon: have a runtime ready by then.
        void this.load().catch(() => undefined);
      }, timeoutMs);
      this.waiting.set(id, {resolve, timer});
      worker.postMessage({type: 'run', id, code});
    });
  }

  private finish(message: Extract<RuntimeMessage, {type: 'result'}>) {
    const run = this.waiting.get(message.id);
    if (!run) return;
    clearTimeout(run.timer);
    this.waiting.delete(message.id);
    run.resolve({stdout: message.stdout, ...(message.error === undefined ? {} : {error: message.error})});
  }
}

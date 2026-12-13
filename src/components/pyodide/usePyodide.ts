'use client';

import {useCallback, useEffect, useState} from 'react';
import {PyodideClient, type RunResult, type WorkerPort} from './pyodideClient';

const PYODIDE_VERSION = '0.28.3';
const CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let client: PyodideClient | null = null;

/** One runtime per page. It outlives a lesson, so the next lesson starts warm. */
function getClient(): PyodideClient {
  if (!client) {
    client = new PyodideClient(() => new Worker('/pyodide-worker.js') as WorkerPort, CDN);
  }
  return client;
}

export type RuntimeState = 'loading' | 'ready' | 'error';

/**
 * Python for a lesson. Code runs in a worker, so the page stays responsive and
 * a program that never ends is stopped instead of freezing the tab.
 */
export function usePyodide() {
  const [state, setState] = useState<RuntimeState>('loading');
  // Bumped by `retry`, so a failed load can be started again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getClient().load().then(
      () => {
        if (!cancelled) setState('ready');
      },
      () => {
        if (!cancelled) setState('error');
      }
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const run = useCallback((code: string): Promise<RunResult> => getClient().run(code), []);

  /** Starts the runtime over; shown when it could not load. */
  const retry = useCallback(() => {
    getClient().reset();
    setState('loading');
    setAttempt((current) => current + 1);
  }, []);

  return {state, run, retry};
}

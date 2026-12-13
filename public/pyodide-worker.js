/* global self, importScripts, loadPyodide */
// Runs learner Python off the main thread. The page talks to this script with
// postMessage; src/components/pyodide/pyodideClient.ts is the other end.
let pyodide = null;
let runtimeUrl = '';
let stdout = '';
let stderr = '';

const describe = (error) => String(error && error.message ? error.message : error).trim();

async function load() {
  if (pyodide) return pyodide;
  importScripts(`${runtimeUrl}pyodide.js`);
  pyodide = await loadPyodide({indexURL: runtimeUrl});
  // Lessons from the fourth on need numpy and pandas; ~20MB more on the first
  // visit, cached after.
  await pyodide.loadPackage(['numpy', 'pandas']);
  pyodide.setStdout({batched: (line) => { stdout += line + '\n'; }});
  pyodide.setStderr({batched: (line) => { stderr += line + '\n'; }});
  return pyodide;
}

self.onmessage = async (event) => {
  const {type, id, cdn, code} = event.data;
  if (type === 'load') {
    runtimeUrl = cdn;
    try {
      await load();
      self.postMessage({type: 'ready'});
    } catch (error) {
      pyodide = null;
      self.postMessage({type: 'load-failed', message: describe(error)});
    }
    return;
  }
  if (type === 'run') {
    stdout = '';
    stderr = '';
    let failure;
    try {
      await (await load()).runPythonAsync(code);
    } catch (error) {
      failure = describe(error);
    }
    self.postMessage({
      type: 'result',
      id,
      stdout: stdout.trim(),
      error: failure || stderr.trim() || undefined,
    });
  }
};

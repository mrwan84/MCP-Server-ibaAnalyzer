import { spawn } from 'node:child_process';
import { resolveExePath, IbaError } from './paths.js';

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;

/**
 * Spawn ibaAnalyzer.exe, capture stdout/stderr, and resolve with the result
 * once the process exits.
 *
 * Args are passed as an array — never joined with a shell. The caller is
 * responsible for ensuring values inside switch arguments (after the colon)
 * are properly quoted, since spawn on Windows preserves those characters.
 */
export async function runCli(args, { timeoutMs = DEFAULT_TIMEOUT_MS, cwd } = {}) {
  const { exePath } = resolveExePath();
  const start = Date.now();

  return new Promise((resolveResult, reject) => {
    let child;
    try {
      child = spawn(exePath, args, {
        cwd,
        windowsHide: false,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      reject(new IbaError(`Failed to spawn ibaAnalyzer: ${err.message}`, 'SPAWN_FAILED'));
      return;
    }

    const stdoutChunks = [];
    const stderrChunks = [];
    let timedOut = false;
    const killTimer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill('SIGKILL');
      } catch {
        // ignore
      }
    }, timeoutMs);

    child.stdout?.on('data', (chunk) => stdoutChunks.push(chunk));
    child.stderr?.on('data', (chunk) => stderrChunks.push(chunk));

    child.on('error', (err) => {
      clearTimeout(killTimer);
      reject(new IbaError(`ibaAnalyzer process error: ${err.message}`, 'PROCESS_ERROR'));
    });

    child.on('close', (code) => {
      clearTimeout(killTimer);
      resolveResult({
        exitCode: code,
        timedOut,
        durationMs: Date.now() - start,
        stdout: Buffer.concat(stdoutChunks).toString('utf8'),
        stderr: Buffer.concat(stderrChunks).toString('utf8'),
        exePath,
      });
    });
  });
}

/**
 * Spawn ibaAnalyzer.exe in the background. Useful for interactive open or
 * the long-running /reuse, /autoreload, /loadnewfiles modes. The Node parent
 * does not stay attached, so the analyzer keeps running after the MCP tool
 * call returns.
 */
export function runDetached(args, { cwd } = {}) {
  const { exePath } = resolveExePath();
  const child = spawn(exePath, args, {
    cwd,
    detached: true,
    windowsHide: false,
    stdio: 'ignore',
  });
  child.unref();
  return { pid: child.pid, exePath };
}

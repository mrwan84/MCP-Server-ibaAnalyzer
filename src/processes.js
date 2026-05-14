import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { IbaError } from './paths.js';

const execFileAsync = promisify(execFile);
const IMAGE_NAME = 'ibaAnalyzer.exe';

export async function listRunningInstances() {
  try {
    const { stdout } = await execFileAsync('tasklist', [
      '/FI',
      `IMAGENAME eq ${IMAGE_NAME}`,
      '/FO',
      'CSV',
      '/NH',
    ]);
    const lines = stdout.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0 || lines[0].toLowerCase().startsWith('info:')) {
      return [];
    }
    return lines.map(parseTasklistLine).filter(Boolean);
  } catch (err) {
    throw new IbaError(`tasklist failed: ${err.message}`, 'TASKLIST_FAILED');
  }
}

function parseTasklistLine(line) {
  const fields = line.match(/"([^"]*)"/g);
  if (!fields || fields.length < 5) return null;
  const stripped = fields.map((f) => f.slice(1, -1));
  const [imageName, pidStr, sessionName, sessionNumber, memUsage] = stripped;
  const pid = Number.parseInt(pidStr, 10);
  if (!Number.isFinite(pid)) return null;
  return { imageName, pid, sessionName, sessionNumber, memUsage };
}

export async function killByPid(pid, { force = false } = {}) {
  const args = ['/PID', String(pid)];
  if (force) args.unshift('/F');
  try {
    const { stdout, stderr } = await execFileAsync('taskkill', args);
    return { pid, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    throw new IbaError(`taskkill failed for PID ${pid}: ${err.message}`, 'TASKKILL_FAILED');
  }
}

export async function killAll({ force = false } = {}) {
  const args = ['/IM', IMAGE_NAME];
  if (force) args.unshift('/F');
  try {
    const { stdout, stderr } = await execFileAsync('taskkill', args);
    return { stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    // Exit code 128 means no matching process — treat as benign.
    if (err.code === 128) {
      return { stdout: 'No running ibaAnalyzer.exe instances.', stderr: '' };
    }
    throw new IbaError(`taskkill failed: ${err.message}`, 'TASKKILL_FAILED');
  }
}

export async function readExeVersion(exePath) {
  const ps = `(Get-Item '${exePath.replace(/'/g, "''")}').VersionInfo | Select-Object FileVersion,ProductVersion,ProductName | ConvertTo-Json -Compress`;
  try {
    const { stdout } = await execFileAsync(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-Command', ps],
      { windowsHide: true },
    );
    return JSON.parse(stdout.trim());
  } catch (err) {
    return { error: err.message };
  }
}

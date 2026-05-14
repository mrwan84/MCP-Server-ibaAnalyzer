import { existsSync, statSync } from 'node:fs';
import { resolve, isAbsolute, extname } from 'node:path';

const DEFAULT_INSTALL_PATHS = [
  'C:\\Program Files\\iba\\ibaAnalyzer\\ibaAnalyzer.exe',
  'C:\\Program Files (x86)\\iba\\ibaAnalyzer\\ibaAnalyzer.exe',
];

export function resolveExePath() {
  const override = process.env.IBAANALYZER_EXE?.trim();
  if (override) {
    if (!existsSync(override)) {
      throw new IbaError(
        `IBAANALYZER_EXE is set to "${override}" but the file does not exist.`,
        'EXE_NOT_FOUND',
        'Set IBAANALYZER_EXE to a valid path or unset it to use auto-discovery.',
      );
    }
    return { exePath: override, autoDiscovered: false };
  }

  const programFiles = process.env['ProgramFiles']
    ? `${process.env['ProgramFiles']}\\iba\\ibaAnalyzer\\ibaAnalyzer.exe`
    : null;
  const programFilesX86 = process.env['ProgramFiles(x86)']
    ? `${process.env['ProgramFiles(x86)']}\\iba\\ibaAnalyzer\\ibaAnalyzer.exe`
    : null;

  const candidates = [programFiles, programFilesX86, ...DEFAULT_INSTALL_PATHS].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return { exePath: candidate, autoDiscovered: true };
    }
  }

  throw new IbaError(
    'ibaAnalyzer.exe not found in any standard location.',
    'EXE_NOT_FOUND',
    `Install ibaAnalyzer or set IBAANALYZER_EXE. Searched: ${candidates.join('; ')}`,
  );
}

export const DATA_EXTENSIONS = new Set(['.dat', '.hdq']);
export const ANALYSIS_EXTENSIONS = new Set(['.pdo']);
export const SQL_EXTENSIONS = new Set(['.sql']);
export const REPORT_EXTENSIONS = new Set(['.pdf', '.htm', '.html', '.rtf', '.tiff', '.tif', '.jpg', '.xls']);
export const EXTRACT_EXTENSIONS = new Set(['.dat', '.txt', '.csv', '.cfg', '.tdms', '.parquet', '.mat']);
export const FILE_TREE_EXTENSIONS = new Set(['.txt']);

export function assertAbsolutePath(label, value) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new IbaError(`${label} must be a non-empty string.`, 'INVALID_PATH');
  }
  if (!isAbsolute(value)) {
    throw new IbaError(`${label} must be an absolute path: "${value}"`, 'INVALID_PATH');
  }
  return resolve(value);
}

export function assertExtension(label, value, allowed) {
  const ext = extname(value).toLowerCase();
  if (!allowed.has(ext)) {
    throw new IbaError(
      `${label} has unsupported extension "${ext}". Allowed: ${[...allowed].join(', ')}`,
      'INVALID_EXTENSION',
    );
  }
  return ext;
}

export function assertExists(label, value) {
  if (!existsSync(value)) {
    throw new IbaError(`${label} does not exist: ${value}`, 'FILE_NOT_FOUND');
  }
  const stat = statSync(value);
  if (!stat.isFile()) {
    throw new IbaError(`${label} is not a regular file: ${value}`, 'NOT_A_FILE');
  }
}

export class IbaError extends Error {
  constructor(message, code, hint) {
    super(message);
    this.name = 'IbaError';
    this.code = code ?? 'IBA_ERROR';
    if (hint) this.hint = hint;
  }
}

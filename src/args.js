import {
  assertAbsolutePath,
  assertExtension,
  REPORT_EXTENSIONS,
  EXTRACT_EXTENSIONS,
  SQL_EXTENSIONS,
  FILE_TREE_EXTENSIONS,
  IbaError,
} from './paths.js';

export const LANGUAGE_SWITCHES = new Set([
  'english',
  'german',
  'french',
  'spanish',
  'russian',
  'chinese',
  'italian',
  'japanese',
]);

/**
 * Build the password-protected file token. The format is documented in
 * ibaAnalyzer manual Part 1 §3.3.2.2:
 *   "datfile|pw"           - data file with password
 *   "hdqfile|user|pw"      - HD query file with user-managed server
 *
 * The returned string includes the surrounding double quotes since the spawn
 * layer needs to pass it as one argv item on Windows.
 */
export function buildPasswordToken({ file, password, user }) {
  const path = assertAbsolutePath('file', file);
  if (typeof password !== 'string' || password.length === 0) {
    throw new IbaError('password must be a non-empty string.', 'INVALID_PASSWORD');
  }
  if (path.includes('|') || password.includes('|') || (user && user.includes('|'))) {
    throw new IbaError('file, password, and user must not contain the | character.', 'INVALID_TOKEN');
  }
  if (user !== undefined && user !== null) {
    if (typeof user !== 'string' || user.length === 0) {
      throw new IbaError('user must be a non-empty string when provided.', 'INVALID_USER');
    }
    return `${path}|${user}|${password}`;
  }
  return `${path}|${password}`;
}

/**
 * Switch-argument values that follow the colon must keep any spaces; we always
 * wrap in double quotes per the manual examples.
 */
function quote(value) {
  return `"${value}"`;
}

export function buildSqlArg({ sqlFile, sync }) {
  const path = assertAbsolutePath('sqlFile', sqlFile);
  assertExtension('sqlFile', path, SQL_EXTENSIONS);
  let arg = `/sql:${quote(path)}`;
  if (sync) {
    if (typeof sync !== 'string' || sync.length === 0) {
      throw new IbaError('sync must be a non-empty string when provided.', 'INVALID_SYNC');
    }
    arg += `;sync:${quote(sync)}`;
  }
  return arg;
}

export function buildTrendSqlArg({ sqlFile, sync, msec }) {
  const path = assertAbsolutePath('sqlFile', sqlFile);
  assertExtension('sqlFile', path, SQL_EXTENSIONS);
  let arg = `/trendsql:${quote(path)}`;
  if (sync) {
    arg += `;sync:${quote(sync)}`;
  }
  if (msec) {
    arg += ';msec';
  }
  return arg;
}

export function buildOverviewSqlArg({ sqlFile, sync, msec }) {
  const path = assertAbsolutePath('sqlFile', sqlFile);
  assertExtension('sqlFile', path, SQL_EXTENSIONS);
  let arg = `/overviewsql:${quote(path)}`;
  if (sync) {
    arg += `;sync:${quote(sync)}`;
  }
  if (msec) {
    arg += ';msec';
  }
  return arg;
}

export function buildExtractArg({ outputPath }) {
  if (outputPath === undefined || outputPath === null) {
    return '/extract';
  }
  const path = assertAbsolutePath('outputPath', outputPath);
  assertExtension('outputPath', path, EXTRACT_EXTENSIONS);
  return `/extract:${quote(path)}`;
}

export function buildReportArg({ outputPath }) {
  if (outputPath === undefined || outputPath === null) {
    return '/report';
  }
  const path = assertAbsolutePath('outputPath', outputPath);
  assertExtension('outputPath', path, REPORT_EXTENSIONS);
  return `/report:${quote(path)}`;
}

export function buildLanguageArg(language) {
  if (!LANGUAGE_SWITCHES.has(language)) {
    throw new IbaError(
      `language must be one of: ${[...LANGUAGE_SWITCHES].join(', ')}`,
      'INVALID_LANGUAGE',
    );
  }
  return `/${language}`;
}

export function buildDbPdoArg({ analysisName }) {
  if (typeof analysisName !== 'string' || analysisName.length === 0) {
    throw new IbaError('analysisName must be a non-empty string.', 'INVALID_ANALYSIS_NAME');
  }
  if (/["\s]/.test(analysisName)) {
    throw new IbaError('analysisName must not contain spaces or quotes.', 'INVALID_ANALYSIS_NAME');
  }
  return `/dbPDO:${analysisName}`;
}

export function buildFileTreeArg({ fileTreePath }) {
  const path = assertAbsolutePath('fileTreePath', fileTreePath);
  assertExtension('fileTreePath', path, FILE_TREE_EXTENSIONS);
  return `/filetree:${quote(path)}`;
}

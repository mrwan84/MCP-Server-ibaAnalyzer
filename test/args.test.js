import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSqlArg,
  buildTrendSqlArg,
  buildOverviewSqlArg,
  buildExtractArg,
  buildReportArg,
  buildLanguageArg,
  buildDbPdoArg,
  buildFileTreeArg,
  buildPasswordToken,
  LANGUAGE_SWITCHES,
} from '../src/args.js';
import { IbaError } from '../src/paths.js';

test('buildSqlArg quotes path and appends sync', () => {
  const arg = buildSqlArg({ sqlFile: 'C:\\iba\\merge.sql', sync: 'STRIP_ID' });
  assert.equal(arg, '/sql:"C:\\iba\\merge.sql";sync:"STRIP_ID"');
});

test('buildSqlArg without sync', () => {
  const arg = buildSqlArg({ sqlFile: 'C:\\iba\\merge.sql' });
  assert.equal(arg, '/sql:"C:\\iba\\merge.sql"');
});

test('buildSqlArg rejects relative paths', () => {
  assert.throws(() => buildSqlArg({ sqlFile: 'merge.sql' }), IbaError);
});

test('buildSqlArg rejects wrong extension', () => {
  assert.throws(() => buildSqlArg({ sqlFile: 'C:\\iba\\merge.pdo' }), IbaError);
});

test('buildTrendSqlArg with msec', () => {
  const arg = buildTrendSqlArg({ sqlFile: 'C:\\iba\\trend.sql', sync: 'SID', msec: true });
  assert.equal(arg, '/trendsql:"C:\\iba\\trend.sql";sync:"SID";msec');
});

test('buildOverviewSqlArg minimal', () => {
  const arg = buildOverviewSqlArg({ sqlFile: 'C:\\iba\\overview.sql' });
  assert.equal(arg, '/overviewsql:"C:\\iba\\overview.sql"');
});

test('buildExtractArg without output yields /extract', () => {
  assert.equal(buildExtractArg({}), '/extract');
});

test('buildExtractArg with .csv output', () => {
  const arg = buildExtractArg({ outputPath: 'C:\\tmp\\out.csv' });
  assert.equal(arg, '/extract:"C:\\tmp\\out.csv"');
});

test('buildExtractArg rejects unsupported extension', () => {
  assert.throws(() => buildExtractArg({ outputPath: 'C:\\tmp\\out.docx' }), IbaError);
});

test('buildReportArg without output yields /report', () => {
  assert.equal(buildReportArg({}), '/report');
});

test('buildReportArg with .pdf output', () => {
  const arg = buildReportArg({ outputPath: 'C:\\tmp\\rep.pdf' });
  assert.equal(arg, '/report:"C:\\tmp\\rep.pdf"');
});

test('buildLanguageArg validates whitelist', () => {
  for (const lang of LANGUAGE_SWITCHES) {
    assert.equal(buildLanguageArg(lang), `/${lang}`);
  }
  assert.throws(() => buildLanguageArg('klingon'), IbaError);
});

test('buildDbPdoArg accepts simple identifiers and rejects spaces/quotes', () => {
  assert.equal(buildDbPdoArg({ analysisName: 'AnalysesSpeed' }), '/dbPDO:AnalysesSpeed');
  assert.throws(() => buildDbPdoArg({ analysisName: 'has space' }), IbaError);
  assert.throws(() => buildDbPdoArg({ analysisName: 'has"quote' }), IbaError);
  assert.throws(() => buildDbPdoArg({ analysisName: '' }), IbaError);
});

test('buildFileTreeArg requires .txt extension', () => {
  const arg = buildFileTreeArg({ fileTreePath: 'C:\\iba\\MyFileTree.txt' });
  assert.equal(arg, '/filetree:"C:\\iba\\MyFileTree.txt"');
  assert.throws(() => buildFileTreeArg({ fileTreePath: 'C:\\iba\\tree.dat' }), IbaError);
});

test('buildPasswordToken for data file', () => {
  const token = buildPasswordToken({ file: 'C:\\iba\\d1.dat', password: 'sEcret' });
  assert.equal(token, 'C:\\iba\\d1.dat|sEcret');
});

test('buildPasswordToken with user for HD query', () => {
  const token = buildPasswordToken({
    file: 'C:\\iba\\q1.hdq',
    password: 'pw',
    user: 'alice',
  });
  assert.equal(token, 'C:\\iba\\q1.hdq|alice|pw');
});

test('buildPasswordToken rejects pipe in password', () => {
  assert.throws(
    () => buildPasswordToken({ file: 'C:\\iba\\d1.dat', password: 'has|pipe' }),
    IbaError,
  );
});

test('buildPasswordToken rejects empty password', () => {
  assert.throws(() => buildPasswordToken({ file: 'C:\\iba\\d1.dat', password: '' }), IbaError);
});

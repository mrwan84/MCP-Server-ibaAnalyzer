import { z } from 'zod';
import { runCli, runDetached } from '../ibaAnalyzer.js';
import {
  assertAbsolutePath,
  assertExtension,
  assertExists,
  ANALYSIS_EXTENSIONS,
} from '../paths.js';
import { buildSqlArg, buildTrendSqlArg, buildOverviewSqlArg, buildReportArg } from '../args.js';
import { jsonResult, safeHandler, TIMEOUT_FIELD } from './common.js';

function preparePdo(analysisFile) {
  const path = assertAbsolutePath('analysisFile', analysisFile);
  assertExtension('analysisFile', path, ANALYSIS_EXTENSIONS);
  assertExists('analysisFile', path);
  return path;
}

const optionalSync = z
  .string()
  .min(1)
  .optional()
  .describe('Optional sync field name passed as sync:"<field>" — see manual §3.3.2.4.6.');

export function register(server) {
  server.registerTool(
    'run_sql_query',
    {
      description:
        'Execute a SQL query via /sql:<file.sql>[;sync:<field>] against the database defined in the analysis file. ' +
        'Returns query results in the signal tree. Requires ibaAnalyzer-DB-Read license. ' +
        'Optionally chain an overview SQL or generate a report from the result.',
      inputSchema: {
        analysisFile: z.string().describe('Absolute path to a .pdo with a configured database connection.'),
        sqlFile: z.string().describe('Absolute path to a .sql file with the query.'),
        sync: optionalSync,
        overviewSqlFile: z
          .string()
          .optional()
          .describe('Optional second .sql file for an /overviewsql query in the same run.'),
        overviewSync: optionalSync,
        reportOutput: z
          .string()
          .optional()
          .describe('If set, also pass /report:<reportOutput> to render a report from the query result.'),
        detach: z.boolean().default(false).describe('Interactive use only; for /report runs leave at false.'),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({
      analysisFile,
      sqlFile,
      sync,
      overviewSqlFile,
      overviewSync,
      reportOutput,
      detach,
      timeoutMs,
    }) => {
      const pdo = preparePdo(analysisFile);
      const args = [pdo, buildSqlArg({ sqlFile, sync })];
      if (overviewSqlFile) {
        args.push(buildOverviewSqlArg({ sqlFile: overviewSqlFile, sync: overviewSync }));
      }
      if (reportOutput) {
        args.push(buildReportArg({ outputPath: reportOutput }));
      }
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );

  server.registerTool(
    'run_trend_sql_query',
    {
      description:
        'Execute a trend SQL query via /trendsql:<file.sql>[;sync:<field>;msec]. The SQL must produce a timestamp ' +
        'column plus at least one numeric column, with an ORDER BY on the timestamp. Requires ibaAnalyzer-DB-Read.',
      inputSchema: {
        analysisFile: z.string().describe('Absolute path to a .pdo with DB connection.'),
        sqlFile: z.string().describe('Absolute path to a .sql trend query file.'),
        sync: optionalSync,
        msec: z
          .boolean()
          .default(false)
          .describe('If true, append ;msec — first numeric column is treated as microsecond part of the timestamp.'),
        detach: z.boolean().default(false),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ analysisFile, sqlFile, sync, msec, detach, timeoutMs }) => {
      const pdo = preparePdo(analysisFile);
      const args = [pdo, buildTrendSqlArg({ sqlFile, sync, msec })];
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );

  server.registerTool(
    'run_overview_sql_query',
    {
      description:
        'Execute an overview SQL query via /overviewsql:<file.sql>. Results land in the Overview tab. ' +
        'Combinable with run_sql_query (use that tool with overviewSqlFile parameter instead for combined runs).',
      inputSchema: {
        analysisFile: z.string().describe('Absolute path to a .pdo with DB connection.'),
        sqlFile: z.string().describe('Absolute path to a .sql overview query file.'),
        sync: optionalSync,
        msec: z.boolean().default(false),
        detach: z.boolean().default(false),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ analysisFile, sqlFile, sync, msec, detach, timeoutMs }) => {
      const pdo = preparePdo(analysisFile);
      const args = [pdo, buildOverviewSqlArg({ sqlFile, sync, msec })];
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );
}

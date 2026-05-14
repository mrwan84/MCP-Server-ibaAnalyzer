import { z } from 'zod';
import { runCli } from '../ibaAnalyzer.js';
import {
  assertAbsolutePath,
  assertExtension,
  assertExists,
  DATA_EXTENSIONS,
  ANALYSIS_EXTENSIONS,
} from '../paths.js';
import { buildExtractArg } from '../args.js';
import { jsonResult, safeHandler, TIMEOUT_FIELD } from './common.js';

export function register(server) {
  server.registerTool(
    'extract_to_file',
    {
      description:
        'Run ibaAnalyzer with /extract:<file> to extract data into another file format (.dat, .txt, .csv, .cfg, ' +
        '.tdms, .parquet, .mat). Runs headless and exits. Requires the ibaDatCoordinator-File-Extract license.',
      inputSchema: {
        dataFiles: z.array(z.string()).min(1).describe('Absolute paths to .dat/.hdq input data files.'),
        analysisFile: z.string().describe('Absolute path to the .pdo defining the extraction.'),
        outputPath: z
          .string()
          .describe('Absolute output path. Extension determines format (.dat, .txt, .csv, .cfg, .tdms, .parquet, .mat).'),
        noMinMax: z.boolean().default(false),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ dataFiles, analysisFile, outputPath, noMinMax, timeoutMs }) => {
      const data = dataFiles.map((f) => {
        const p = assertAbsolutePath('dataFile', f);
        assertExtension('dataFile', p, DATA_EXTENSIONS);
        assertExists('dataFile', p);
        return p;
      });
      const pdo = assertAbsolutePath('analysisFile', analysisFile);
      assertExtension('analysisFile', pdo, ANALYSIS_EXTENSIONS);
      assertExists('analysisFile', pdo);

      const args = [...data, pdo, buildExtractArg({ outputPath })];
      if (noMinMax) args.push('/nominmax');
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ ...result, args });
    }),
  );

  server.registerTool(
    'extract_to_database',
    {
      description:
        'Run ibaAnalyzer with /extract (no filename) to push data into a database. The .pdo must already contain ' +
        'the database connection. Headless, auto-exits. Requires the ibaDatCoordinator-DB license.',
      inputSchema: {
        dataFiles: z.array(z.string()).min(1).describe('Absolute paths to .dat/.hdq input data files.'),
        analysisFile: z.string().describe('Absolute path to the .pdo with stored DB connection.'),
        noMinMax: z.boolean().default(false),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ dataFiles, analysisFile, noMinMax, timeoutMs }) => {
      const data = dataFiles.map((f) => {
        const p = assertAbsolutePath('dataFile', f);
        assertExtension('dataFile', p, DATA_EXTENSIONS);
        assertExists('dataFile', p);
        return p;
      });
      const pdo = assertAbsolutePath('analysisFile', analysisFile);
      assertExtension('analysisFile', pdo, ANALYSIS_EXTENSIONS);
      assertExists('analysisFile', pdo);

      const args = [...data, pdo, buildExtractArg({})];
      if (noMinMax) args.push('/nominmax');
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ ...result, args });
    }),
  );
}

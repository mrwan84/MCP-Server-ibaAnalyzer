import { z } from 'zod';
import { runCli } from '../ibaAnalyzer.js';
import {
  assertAbsolutePath,
  assertExtension,
  assertExists,
  DATA_EXTENSIONS,
  ANALYSIS_EXTENSIONS,
} from '../paths.js';
import { buildReportArg } from '../args.js';
import { jsonResult, safeHandler, TIMEOUT_FIELD } from './common.js';

export function register(server) {
  server.registerTool(
    'generate_report',
    {
      description:
        'Run ibaAnalyzer with /report (or /report:<file>) using the report generator defined in the analysis file. ' +
        'Without outputPath the report goes to the default printer; with outputPath it is written to disk. ' +
        'Supported outputs: .pdf, .htm/.html, .rtf, .tiff/.tif, .jpg, .xls.',
      inputSchema: {
        dataFiles: z.array(z.string()).min(1).describe('Absolute paths to .dat/.hdq input data files.'),
        analysisFile: z.string().describe('Absolute path to the .pdo defining the report layout.'),
        outputPath: z
          .string()
          .optional()
          .describe('Optional absolute output file. Extension determines format. Omit to print instead.'),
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

      const args = [...data, pdo, buildReportArg({ outputPath })];
      if (noMinMax) args.push('/nominmax');
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ ...result, args });
    }),
  );
}

import { z } from 'zod';
import { runCli } from '../ibaAnalyzer.js';
import {
  assertAbsolutePath,
  assertExtension,
  assertExists,
  DATA_EXTENSIONS,
  ANALYSIS_EXTENSIONS,
} from '../paths.js';
import { jsonResult, safeHandler, TIMEOUT_FIELD } from './common.js';

export function register(server) {
  server.registerTool(
    'print_analysis',
    {
      description:
        'Run ibaAnalyzer with /print to send the analysis output to the Windows default printer, then close. ' +
        'Combine with noMinMax to suppress the window min/max buttons during the brief startup.',
      inputSchema: {
        dataFiles: z.array(z.string()).min(1).describe('Absolute paths to .dat/.hdq data files.'),
        analysisFile: z.string().describe('Absolute path to a .pdo analysis file (defines the print layout).'),
        noMinMax: z.boolean().default(false).describe('Add /nominmax to hide min/max buttons.'),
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

      const args = [...data, pdo, '/print'];
      if (noMinMax) args.push('/nominmax');
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ ...result, args });
    }),
  );
}

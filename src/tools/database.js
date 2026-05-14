import { z } from 'zod';
import { runCli, runDetached } from '../ibaAnalyzer.js';
import { buildDbPdoArg } from '../args.js';
import { jsonResult, safeHandler, TIMEOUT_FIELD } from './common.js';

export function register(server) {
  server.registerTool(
    'load_analysis_from_db',
    {
      description:
        'Start ibaAnalyzer with /dbPDO:<name> to load an analysis (.pdo) stored in a database. The database ' +
        'connection must already be configured in ibaAnalyzer (File → Retrieve from database). No license required.',
      inputSchema: {
        analysisName: z
          .string()
          .min(1)
          .describe('Name of the analysis as stored in the database — no spaces or quotes.'),
        detach: z.boolean().default(true),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ analysisName, detach, timeoutMs }) => {
      const args = [buildDbPdoArg({ analysisName })];
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );
}

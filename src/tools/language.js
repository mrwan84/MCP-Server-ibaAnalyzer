import { z } from 'zod';
import { runDetached } from '../ibaAnalyzer.js';
import { buildLanguageArg, LANGUAGE_SWITCHES } from '../args.js';
import { jsonResult, safeHandler } from './common.js';

export function register(server) {
  server.registerTool(
    'start_with_language',
    {
      description:
        'Start ibaAnalyzer with one of the supported language switches (/english, /german, /french, /spanish, ' +
        '/russian, /chinese, /italian, /japanese). Always detached because the analyzer stays open.',
      inputSchema: {
        language: z
          .enum([...LANGUAGE_SWITCHES])
          .describe('Display language for the UI.'),
      },
    },
    safeHandler(async ({ language }) => {
      const args = [buildLanguageArg(language)];
      const { pid, exePath } = runDetached(args);
      return jsonResult({ mode: 'detached', pid, exePath, args });
    }),
  );

  server.registerTool(
    'start_no_minmax',
    {
      description:
        'Start ibaAnalyzer with /nominmax to hide the window minimize/maximize buttons. Mostly useful when ' +
        'embedding the analyzer in kiosk-style setups. Detached.',
      inputSchema: {},
    },
    safeHandler(async () => {
      const args = ['/nominmax'];
      const { pid, exePath } = runDetached(args);
      return jsonResult({ mode: 'detached', pid, exePath, args });
    }),
  );
}

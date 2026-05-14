import { z } from 'zod';
import { runCli, runDetached } from '../ibaAnalyzer.js';
import { assertAbsolutePath, assertExtension, assertExists, FILE_TREE_EXTENSIONS } from '../paths.js';
import { buildFileTreeArg } from '../args.js';
import { jsonResult, safeHandler, TIMEOUT_FIELD } from './common.js';

export function register(server) {
  server.registerTool(
    'load_file_tree',
    {
      description:
        'Start ibaAnalyzer with /filetree:<exported.txt> to load a previously exported signal/file tree. ' +
        'Allows opening several measurement files together (parallel or appended) without selecting them one by one.',
      inputSchema: {
        fileTreePath: z.string().describe('Absolute path to the exported file tree (.txt).'),
        detach: z.boolean().default(true),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ fileTreePath, detach, timeoutMs }) => {
      const path = assertAbsolutePath('fileTreePath', fileTreePath);
      assertExtension('fileTreePath', path, FILE_TREE_EXTENSIONS);
      assertExists('fileTreePath', path);
      const args = [buildFileTreeArg({ fileTreePath: path })];
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );
}

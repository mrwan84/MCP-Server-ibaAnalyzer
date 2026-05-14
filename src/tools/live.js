import { z } from 'zod';
import { runDetached } from '../ibaAnalyzer.js';
import {
  assertAbsolutePath,
  assertExtension,
  assertExists,
  DATA_EXTENSIONS,
  ANALYSIS_EXTENSIONS,
} from '../paths.js';
import { jsonResult, safeHandler } from './common.js';

function prepareData(files) {
  return files.map((f) => {
    const p = assertAbsolutePath('dataFile', f);
    assertExtension('dataFile', p, DATA_EXTENSIONS);
    assertExists('dataFile', p);
    return p;
  });
}

function preparePdo(pdo) {
  if (!pdo) return null;
  const p = assertAbsolutePath('analysisFile', pdo);
  assertExtension('analysisFile', p, ANALYSIS_EXTENSIONS);
  assertExists('analysisFile', p);
  return p;
}

export function register(server) {
  server.registerTool(
    'auto_reload_files',
    {
      description:
        'Start ibaAnalyzer with /autoreload so the topmost file is reloaded cyclically. Equivalent to the ' +
        '"Auto reload files" toolbar button. Always detached because the analyzer never exits.',
      inputSchema: {
        dataFiles: z.array(z.string()).min(1).describe('Absolute paths to data files; the first is reloaded cyclically.'),
        analysisFile: z.string().optional().describe('Optional absolute .pdo path.'),
      },
    },
    safeHandler(async ({ dataFiles, analysisFile }) => {
      const data = prepareData(dataFiles);
      const pdo = preparePdo(analysisFile);
      const args = [...data];
      if (pdo) args.push(pdo);
      args.push('/autoreload');
      const { pid, exePath } = runDetached(args);
      return jsonResult({ mode: 'detached', pid, exePath, args });
    }),
  );

  server.registerTool(
    'load_new_files',
    {
      description:
        'Start ibaAnalyzer with /loadnewfiles to watch a pre-configured directory and automatically load the data ' +
        'file currently being written by ibaPDA. Always detached.',
      inputSchema: {
        analysisFile: z.string().optional().describe('Optional absolute .pdo path that has the watched folder configured.'),
      },
    },
    safeHandler(async ({ analysisFile }) => {
      const pdo = preparePdo(analysisFile);
      const args = [];
      if (pdo) args.push(pdo);
      args.push('/loadnewfiles');
      const { pid, exePath } = runDetached(args);
      return jsonResult({ mode: 'detached', pid, exePath, args });
    }),
  );
}

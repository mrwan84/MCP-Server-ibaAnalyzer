import { z } from 'zod';
import { extname, resolve } from 'node:path';
import { existsSync, statSync, accessSync, constants as fsConstants } from 'node:fs';
import { resolveExePath } from '../paths.js';
import { listRunningInstances, killByPid, killAll, readExeVersion } from '../processes.js';
import { jsonResult, safeHandler } from './common.js';

const KNOWN_EXTENSIONS = new Set([
  '.dat',
  '.hdq',
  '.pdo',
  '.sql',
  '.txt',
  '.csv',
  '.cfg',
  '.tdms',
  '.parquet',
  '.mat',
  '.pdf',
  '.htm',
  '.html',
  '.rtf',
  '.tiff',
  '.tif',
  '.jpg',
  '.xls',
]);

export function register(server) {
  server.registerTool(
    'check_installation',
    {
      description:
        'Verify ibaAnalyzer is installed and report its location and version. Honors the IBAANALYZER_EXE env ' +
        'override or auto-discovers in C:\\Program Files\\iba\\ibaAnalyzer.',
      inputSchema: {},
    },
    safeHandler(async () => {
      const { exePath, autoDiscovered } = resolveExePath();
      const version = await readExeVersion(exePath);
      return jsonResult({ exePath, autoDiscovered, version });
    }),
  );

  server.registerTool(
    'list_running_instances',
    {
      description:
        'List currently running ibaAnalyzer.exe processes by querying tasklist. Returns PID, session, and memory ' +
        'usage per instance.',
      inputSchema: {},
    },
    safeHandler(async () => {
      const instances = await listRunningInstances();
      return jsonResult({ count: instances.length, instances });
    }),
  );

  server.registerTool(
    'stop_instances',
    {
      description:
        'Terminate ibaAnalyzer.exe processes. Pass an explicit list of PIDs (preferred) or set all:true to kill ' +
        'every running instance. force:true uses taskkill /F (no graceful shutdown).',
      inputSchema: {
        pids: z.array(z.number().int().positive()).optional(),
        all: z.boolean().default(false),
        force: z.boolean().default(false),
      },
    },
    safeHandler(async ({ pids, all, force }) => {
      if ((!pids || pids.length === 0) && !all) {
        return jsonResult({
          error: 'Specify either pids: [...] or all: true to confirm termination.',
          code: 'NO_TARGETS',
        });
      }
      const results = [];
      if (pids && pids.length > 0) {
        for (const pid of pids) {
          results.push(await killByPid(pid, { force }));
        }
      }
      if (all) {
        results.push(await killAll({ force }));
      }
      return jsonResult({ killed: results });
    }),
  );

  server.registerTool(
    'validate_files',
    {
      description:
        'Pre-flight check for one or more file paths intended for ibaAnalyzer. Verifies absolute path, file ' +
        'existence, readability, size, and that the extension is recognized. Does NOT spawn ibaAnalyzer.',
      inputSchema: {
        paths: z.array(z.string()).min(1).describe('Absolute file paths to validate.'),
      },
    },
    safeHandler(async ({ paths }) => {
      const results = paths.map((raw) => {
        const out = { input: raw };
        try {
          const resolved = resolve(raw);
          out.resolved = resolved;
          out.absolute = resolved === raw || raw === resolved;
          if (!existsSync(resolved)) {
            out.exists = false;
            return out;
          }
          out.exists = true;
          const stat = statSync(resolved);
          out.isFile = stat.isFile();
          out.size = stat.size;
          out.ext = extname(resolved).toLowerCase();
          out.knownExtension = KNOWN_EXTENSIONS.has(out.ext);
          try {
            accessSync(resolved, fsConstants.R_OK);
            out.readable = true;
          } catch {
            out.readable = false;
          }
        } catch (err) {
          out.error = err.message;
        }
        return out;
      });
      return jsonResult({ count: results.length, results });
    }),
  );
}

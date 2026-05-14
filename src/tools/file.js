import { z } from 'zod';
import { runCli, runDetached } from '../ibaAnalyzer.js';
import {
  assertAbsolutePath,
  assertExtension,
  assertExists,
  DATA_EXTENSIONS,
  ANALYSIS_EXTENSIONS,
  IbaError,
} from '../paths.js';
import { buildPasswordToken } from '../args.js';
import { jsonResult, safeHandler, TIMEOUT_FIELD } from './common.js';

const dataFilesSchema = z
  .array(z.string())
  .min(1)
  .describe('Absolute paths to one or more .dat or .hdq data files.');

const analysisFileSchema = z
  .string()
  .optional()
  .describe('Optional absolute path to a .pdo analysis file.');

function prepareDataFiles(files) {
  return files.map((file) => {
    const path = assertAbsolutePath('dataFile', file);
    assertExtension('dataFile', path, DATA_EXTENSIONS);
    assertExists('dataFile', path);
    return path;
  });
}

function prepareAnalysisFile(pdo) {
  if (!pdo) return null;
  const path = assertAbsolutePath('analysisFile', pdo);
  assertExtension('analysisFile', path, ANALYSIS_EXTENSIONS);
  assertExists('analysisFile', path);
  return path;
}

export function register(server) {
  server.registerTool(
    'open_analysis',
    {
      description:
        'Open ibaAnalyzer with one or more .dat/.hdq data files and an optional .pdo analysis file. ' +
        'ibaAnalyzer stays open for interactive use, so by default this tool detaches and returns the PID.',
      inputSchema: {
        dataFiles: dataFilesSchema,
        analysisFile: analysisFileSchema,
        detach: z.boolean().default(true).describe('If false, wait for the analyzer to exit (rare for plain open).'),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ dataFiles, analysisFile, detach, timeoutMs }) => {
      const args = [...prepareDataFiles(dataFiles)];
      const pdo = prepareAnalysisFile(analysisFile);
      if (pdo) args.push(pdo);
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );

  server.registerTool(
    'open_with_reuse',
    {
      description:
        'Open data files with the /reuse switch so a single ibaAnalyzer instance is updated instead of ' +
        'spawning a new window. Typically used for cyclic refresh by automation.',
      inputSchema: {
        dataFiles: dataFilesSchema,
        analysisFile: analysisFileSchema,
        detach: z.boolean().default(true),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ dataFiles, analysisFile, detach, timeoutMs }) => {
      const args = [...prepareDataFiles(dataFiles)];
      const pdo = prepareAnalysisFile(analysisFile);
      if (pdo) args.push(pdo);
      args.push('/reuse');
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );

  server.registerTool(
    'append_files',
    {
      description:
        'Open several data files with the /append switch so ibaAnalyzer shows them end-to-end on the X axis.',
      inputSchema: {
        dataFiles: dataFilesSchema.refine((arr) => arr.length >= 2, {
          message: 'append_files needs at least two data files.',
        }),
        analysisFile: analysisFileSchema,
        detach: z.boolean().default(true),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ dataFiles, analysisFile, detach, timeoutMs }) => {
      const args = [...prepareDataFiles(dataFiles)];
      const pdo = prepareAnalysisFile(analysisFile);
      if (pdo) args.push(pdo);
      args.push('/append');
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, args });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({ mode: 'waited', ...result, args });
    }),
  );

  server.registerTool(
    'open_password_protected',
    {
      description:
        'Open password-protected data files. Each entry needs a file path and password; HD query files (.hdq) ' +
        'with ibaHD-Server user management also accept a user name. Passwords are never returned, logged, or echoed.',
      inputSchema: {
        files: z
          .array(
            z.object({
              file: z.string().describe('Absolute path to the .dat or .hdq file.'),
              password: z.string().describe('Password protecting the file (treated as sensitive).'),
              user: z
                .string()
                .optional()
                .describe('Optional user name (only for .hdq files against ibaHD-Server with user management).'),
            }),
          )
          .min(1),
        analysisFile: analysisFileSchema,
        detach: z.boolean().default(true),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ files, analysisFile, detach, timeoutMs }) => {
      const tokens = files.map(({ file, password, user }) => {
        const path = assertAbsolutePath('file', file);
        assertExtension('file', path, DATA_EXTENSIONS);
        assertExists('file', path);
        if (user && !path.toLowerCase().endsWith('.hdq')) {
          throw new IbaError('user is only valid for .hdq files.', 'INVALID_USER_USAGE');
        }
        return buildPasswordToken({ file: path, password, user });
      });
      const args = [...tokens];
      const pdo = prepareAnalysisFile(analysisFile);
      if (pdo) args.push(pdo);

      // Build a safe response that never echoes passwords.
      const redactedTokens = files.map(({ file, user }) => ({
        file: assertAbsolutePath('file', file),
        user: user ?? null,
        passwordProvided: true,
      }));

      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, files: redactedTokens });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({
        mode: 'waited',
        exitCode: result.exitCode,
        timedOut: result.timedOut,
        durationMs: result.durationMs,
        exePath: result.exePath,
        // stdout/stderr could echo CLI args including passwords — drop them.
        files: redactedTokens,
      });
    }),
  );

  server.registerTool(
    'open_hd_query',
    {
      description:
        'Open an HD query file (.hdq) that references ibaHD-Server data. Optionally pass user/password for ' +
        'servers with user management active. The .hdq is passed in place of a .dat file.',
      inputSchema: {
        hdqFile: z.string().describe('Absolute path to a .hdq file.'),
        analysisFile: analysisFileSchema,
        user: z.string().optional(),
        password: z.string().optional(),
        detach: z.boolean().default(true),
        timeoutMs: TIMEOUT_FIELD,
      },
    },
    safeHandler(async ({ hdqFile, analysisFile, user, password, detach, timeoutMs }) => {
      const path = assertAbsolutePath('hdqFile', hdqFile);
      assertExtension('hdqFile', path, new Set(['.hdq']));
      assertExists('hdqFile', path);
      let arg = path;
      if (password) {
        arg = buildPasswordToken({ file: path, password, user });
      } else if (user) {
        throw new IbaError('user without password is not a valid combination.', 'INVALID_USER_USAGE');
      }
      const args = [arg];
      const pdo = prepareAnalysisFile(analysisFile);
      if (pdo) args.push(pdo);

      const redacted = { hdqFile: path, user: user ?? null, passwordProvided: Boolean(password) };
      if (detach) {
        const { pid, exePath } = runDetached(args);
        return jsonResult({ mode: 'detached', pid, exePath, ...redacted });
      }
      const result = await runCli(args, { timeoutMs });
      return jsonResult({
        mode: 'waited',
        exitCode: result.exitCode,
        timedOut: result.timedOut,
        durationMs: result.durationMs,
        ...redacted,
      });
    }),
  );
}

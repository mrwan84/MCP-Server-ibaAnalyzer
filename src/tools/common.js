import { z } from 'zod';
import { IbaError } from '../paths.js';

export const TIMEOUT_FIELD = z
  .number()
  .int()
  .positive()
  .max(60 * 60 * 1000)
  .optional()
  .describe('Maximum wait time in ms (default 600000 = 10 min). Tool kills the process on timeout.');

export function jsonResult(payload) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
  };
}

export function errorResult(err, { redactKeys = [] } = {}) {
  const payload = {
    error: err instanceof Error ? err.message : String(err),
    code: err?.code ?? 'UNKNOWN',
  };
  if (err?.hint) payload.hint = err.hint;
  for (const key of redactKeys) {
    if (key in payload) payload[key] = '[redacted]';
  }
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
    isError: true,
  };
}

/**
 * Wrap a handler so it always returns a CallToolResult instead of throwing.
 */
export function safeHandler(handler) {
  return async (args, extra) => {
    try {
      return await handler(args, extra);
    } catch (err) {
      if (err instanceof IbaError || err instanceof Error) {
        return errorResult(err);
      }
      return errorResult(new Error(String(err)));
    }
  };
}

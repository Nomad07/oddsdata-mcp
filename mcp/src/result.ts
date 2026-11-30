import type { CallToolResult } from '@modelcontextprotocol/server';
import { describeError, type ToolErrorInfo } from './errors.js';

/** Successful tool result: one JSON text block. */
export function ok(data: unknown): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(data) }] };
}

/** Failed tool result (`isError: true`) with a stable, machine-readable error object. */
export function fail(error: unknown, context?: Record<string, unknown>): CallToolResult {
  const info: ToolErrorInfo = describeError(error);
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify({ error: info, ...(context ? { context } : {}) }) }],
  };
}

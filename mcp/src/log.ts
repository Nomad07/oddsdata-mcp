/**
 * Logging helpers. stdout is reserved for MCP protocol messages, so every
 * diagnostic goes to stderr.
 */

function write(level: string, parts: unknown[]): void {
  const text = parts.map((p) => (typeof p === 'string' ? p : safeStringify(p))).join(' ');
  process.stderr.write(`[oddsdata] ${level}: ${text}\n`);
}

function safeStringify(value: unknown): string {
  if (value instanceof Error) return value.stack ?? value.message;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export const log = {
  info: (...parts: unknown[]) => write('info', parts),
  warn: (...parts: unknown[]) => write('warn', parts),
  error: (...parts: unknown[]) => write('error', parts),
};

/** Route accidental console output (ours or a dependency's) to stderr. */
export function redirectConsoleToStderr(): void {
  console.log = (...parts: unknown[]) => write('log', parts);
  console.info = (...parts: unknown[]) => write('info', parts);
  console.debug = (...parts: unknown[]) => write('debug', parts);
}

import {
  RateLimitError,
  RequestAbortedError,
  RequestRejectedError,
  TransportError,
  UnexpectedResponseError,
  UserInputError,
} from '@polymarket/client';
import { ZodError } from 'zod/v4';
import { log } from './log.js';

export type ToolErrorCode =
  | 'rate_limited'
  | 'invalid_input'
  | 'not_found'
  | 'unsupported_market'
  | 'upstream_error'
  | 'network_error'
  | 'aborted'
  | 'internal_error';

export interface ToolErrorInfo {
  code: ToolErrorCode;
  message: string;
  retryable: boolean;
  /** Seconds to wait before retrying, when Polymarket supplied one. */
  retryAfterSeconds?: number;
}

/** Thrown by our own code for conditions the SDK does not model (missing token, etc.). */
export class ToolInputError extends Error {
  constructor(
    message: string,
    readonly code: ToolErrorCode = 'invalid_input',
  ) {
    super(message);
    this.name = 'ToolInputError';
  }
}

const NOT_FOUND = /not found|404|no such|does not exist/i;

/** Drop upstream request URLs (e.g. "(https://...)") from SDK messages; they are noise for the model. */
const clean = (message: string): string => message.replace(/\s*\(https?:\/\/[^)]*\)/g, '').trim();
/**
 * The SDK's binary market model rejects markets whose outcome count is not 2. Observed with
 * @polymarket/client 0.20.1 on live legacy markets (get_market by id and by slug): an
 * UnexpectedResponseError whose message, and whose ZodError cause, contain
 * "Expected binary market outcomes, received <N>". Only that exact issue is classified as
 * unsupported; any other UnexpectedResponseError stays `upstream_error`. If a future SDK
 * version rewords this issue, such markets fall back to `upstream_error` (safe, not mislabelled).
 */
const BINARY_OUTCOMES_ISSUE = /Expected binary market outcomes, received \d+/;

/** True when an UnexpectedResponseError is the SDK refusing a non-binary (legacy multi-outcome) market. */
export function isUnsupportedMarketError(error: UnexpectedResponseError): boolean {
  if (BINARY_OUTCOMES_ISSUE.test(error.message)) return true;
  const cause: unknown = (error as { cause?: unknown }).cause;
  return cause instanceof Error && BINARY_OUTCOMES_ISSUE.test(cause.message);
}

/** Convert any thrown value into a stable error description for the model. */
export function describeError(error: unknown): ToolErrorInfo {
  if (error instanceof ToolInputError) {
    return { code: error.code, message: clean(error.message), retryable: false };
  }
  if (error instanceof ZodError) {
    return { code: 'invalid_input', message: error.issues.map((i) => i.message).join('; '), retryable: false };
  }
  if (error instanceof RateLimitError) {
    return {
      code: 'rate_limited',
      message: 'Polymarket rate limit reached. Try again shortly.',
      retryable: true,
      ...(error.retryAfter !== undefined ? { retryAfterSeconds: error.retryAfter } : {}),
    };
  }
  if (error instanceof UserInputError) {
    return { code: 'invalid_input', message: clean(error.message), retryable: false };
  }
  if (error instanceof UnexpectedResponseError) {
    if (isUnsupportedMarketError(error)) {
      return {
        code: 'unsupported_market',
        message:
          'This market type is not supported (legacy multi-outcome markets cannot be represented as a binary market). Look up the individual markets of its event instead.',
        retryable: false,
      };
    }
    return { code: 'upstream_error', message: clean(error.message), retryable: false };
  }
  if (error instanceof RequestRejectedError) {
    return {
      code: NOT_FOUND.test(error.message) ? 'not_found' : 'upstream_error',
      message: clean(error.message),
      retryable: false,
    };
  }
  if (error instanceof RequestAbortedError) {
    return { code: 'aborted', message: 'The request was cancelled.', retryable: true };
  }
  if (error instanceof TransportError) {
    return { code: 'network_error', message: clean(error.message), retryable: true };
  }
  log.error('Unhandled tool error', error);
  return { code: 'internal_error', message: 'An unexpected error occurred.', retryable: false };
}

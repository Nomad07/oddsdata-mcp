// Unit tests for src/errors.ts and src/result.ts (offline).
// SDK errors are built with `makeError` (prototype only, no constructor), so only the shapes the
// code reads are exercised. Where a case copies a real upstream message, the comment says so;
// everything else is synthetic and is NOT evidence of what Polymarket really returns.
// Usage: bun run build && node --test scripts/errors.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RateLimitError,
  RequestAbortedError,
  RequestRejectedError,
  TransportError,
  UnexpectedResponseError,
  UserInputError,
} from '@polymarket/client';
import { ZodError } from 'zod/v4';
import { describeError, isUnsupportedMarketError, ToolInputError } from '../dist/errors.js';
import { fail, ok } from '../dist/result.js';
import { makeError } from './fixtures.mjs';

// Copied from a live get_market call on a legacy 3-outcome market (SDK 0.20.1).
const OBSERVED_LEGACY_MESSAGE =
  'Received an incompatible API response.\nEndpoint: https://gamma-api.polymarket.com/markets/31023\n' +
  'This usually means the API response shape changed in a breaking way or the SDK is outdated.\n' +
  'Fix the following issues:\n- Expected binary market outcomes, received 3';

const unexpected = (message, cause) => makeError(UnexpectedResponseError, { message, ...(cause ? { cause } : {}) });

test('unsupported_market: the observed SDK message for a legacy multi-outcome market', () => {
  const info = describeError(unexpected(OBSERVED_LEGACY_MESSAGE));
  assert.equal(info.code, 'unsupported_market');
  assert.equal(info.retryable, false);
  assert.match(info.message, /not supported/);
});

test('unsupported_market: also recognised when only the ZodError cause carries the issue', () => {
  const cause = new Error('[{"code":"custom","message":"Expected binary market outcomes, received 5"}]');
  assert.equal(describeError(unexpected('Received an incompatible API response.', cause)).code, 'unsupported_market');
});

test('unsupported_market: any outcome count in the SDK issue is recognised', () => {
  for (const n of [0, 1, 3, 12]) {
    assert.equal(isUnsupportedMarketError(unexpected(`- Expected binary market outcomes, received ${n}`)), true, String(n));
  }
});

test('NOT unsupported_market: unrelated upstream errors that merely mention similar words', () => {
  const unrelated = [
    'Received an incompatible API response.\n- Expected array, received object at "tags" (legacy field)',
    'Received an incompatible API response.\n- Invalid input: binary flag must be boolean',
    'Received an incompatible API response.\n- multi-outcome grouping is missing',
    'Legacy endpoint returned an unexpected payload',
    'Expected binary market outcomes', // no "received <N>": not the observed issue
    'Expected binary market outcomes, received many',
  ];
  for (const message of unrelated) {
    const info = describeError(unexpected(message));
    assert.equal(info.code, 'upstream_error', message);
    assert.equal(isUnsupportedMarketError(unexpected(message)), false, message);
  }
});

test('NOT unsupported_market: other error classes with the observed wording keep their own classification', () => {
  const rejected = makeError(RequestRejectedError, { message: 'Expected binary market outcomes, received 3' });
  assert.equal(describeError(rejected).code, 'upstream_error');
});

test('upstream error messages have request URLs removed', () => {
  const info = describeError(unexpected('Bad shape (https://gamma-api.polymarket.com/markets/1) here'));
  assert.equal(info.code, 'upstream_error');
  assert.equal(info.message.includes('http'), false);
});

test('not_found vs upstream_error for rejected requests', () => {
  // Copied from live responses for an unknown id / slug.
  const missing = makeError(RequestRejectedError, { message: 'slug not found (https://gamma-api.polymarket.com/markets/slug/x)' });
  assert.deepEqual(describeError(missing), { code: 'not_found', message: 'slug not found', retryable: false });
  const serverError = makeError(RequestRejectedError, { message: 'upstream said no', status: 500 });
  assert.equal(describeError(serverError).code, 'upstream_error');
});

test('rate_limited: retryable, with retryAfterSeconds only when supplied (synthetic, not seen live)', () => {
  const withHint = describeError(makeError(RateLimitError, { message: 'slow down', retryAfter: 7 }));
  assert.deepEqual(withHint, {
    code: 'rate_limited',
    message: 'Polymarket rate limit reached. Try again shortly.',
    retryable: true,
    retryAfterSeconds: 7,
  });
  const withoutHint = describeError(makeError(RateLimitError, { message: 'slow down' }));
  assert.equal(withoutHint.retryable, true);
  assert.equal('retryAfterSeconds' in withoutHint, false);
});

test('other SDK errors map to stable codes', () => {
  assert.deepEqual(describeError(makeError(UserInputError, { message: 'bad id' })), {
    code: 'invalid_input',
    message: 'bad id',
    retryable: false,
  });
  assert.equal(describeError(makeError(RequestAbortedError, { message: 'x' })).code, 'aborted');
  assert.equal(describeError(makeError(RequestAbortedError, { message: 'x' })).retryable, true);
  assert.equal(describeError(makeError(TransportError, { message: 'socket hang up' })).code, 'network_error');
  assert.equal(describeError(makeError(TransportError, { message: 'socket hang up' })).retryable, true);
});

test('our own errors and validation errors', () => {
  assert.deepEqual(describeError(new ToolInputError('no token')), { code: 'invalid_input', message: 'no token', retryable: false });
  assert.equal(describeError(new ToolInputError('gone', 'not_found')).code, 'not_found');
  const zod = new ZodError([{ code: 'custom', message: 'first problem', path: [] }, { code: 'custom', message: 'second', path: [] }]);
  assert.deepEqual(describeError(zod), { code: 'invalid_input', message: 'first problem; second', retryable: false });
});

test('unknown errors are internal_error and do not leak their message', () => {
  const info = describeError(new Error('secret stack detail'));
  assert.deepEqual(info, { code: 'internal_error', message: 'An unexpected error occurred.', retryable: false });
  assert.equal(describeError('a string').code, 'internal_error');
});

test('result helpers: ok is one JSON text block, fail sets isError with error and context', () => {
  const success = ok({ a: 1 });
  assert.equal(success.isError, undefined);
  assert.equal(success.content.length, 1);
  assert.deepEqual(JSON.parse(success.content[0].text), { a: 1 });

  const failure = fail(new ToolInputError('nope'), { tool: 't' });
  assert.equal(failure.isError, true);
  assert.deepEqual(JSON.parse(failure.content[0].text), {
    error: { code: 'invalid_input', message: 'nope', retryable: false },
    context: { tool: 't' },
  });
  assert.equal('context' in JSON.parse(fail(new ToolInputError('nope')).content[0].text), false);
});

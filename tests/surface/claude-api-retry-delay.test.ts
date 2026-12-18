// Card T0-QUOTA-HEADER-DELAY (issue 1104): a claude-api quota hold takes its delay from `retry-after-ms`, else `retry-after`
// in seconds, from a terminal 429 or 529 and from an error event of a 200 event stream. No test calls the network: the SDK
// client has `maxRetries` 0 and a fetch of the test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import { ClaudeApiProvider, type ClaudeMessagesClient } from '../../src/providers/claude-api.ts';
import { detectQuotaHold } from '../../src/core/parse-guard.ts';
import type { CompletionRequest } from '../../src/providers/types.ts';

const REQUEST: CompletionRequest = { role: 'planner', system: 'sys', prompt: 'plan it', effort: 'low' };
type Row = [Record<string, string>, 'quota' | 'error', number | undefined];

const sse = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
/** A 200 event stream: message_start, a text block with the delta `partial`, then an error event of `type`. */
const stream = (type: string) => [
  sse('message_start', { type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }),
  sse('content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }),
  sse('content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'partial' } }),
  sse('error', { type: 'error', error: { type, message: 'x' } }),
].join('');

/** One provider call whose one fetch answers `status` and `headers`: a JSON error body, or for 200 the event stream of `type`. */
async function call(status: number, headers: Record<string, string>, type = 'api_error') {
  let fetches = 0;
  const fetch = async (): Promise<Response> => {
    fetches += 1;
    return status === 200
      ? new Response(stream(type), { status, headers: { 'content-type': 'text/event-stream', ...headers } })
      : new Response(JSON.stringify({ type: 'error', error: { type, message: 'x' } }), { status, headers: { 'content-type': 'application/json', ...headers } });
  };
  const client = new Anthropic({ apiKey: 'test-key', maxRetries: 0, fetch: fetch as typeof globalThis.fetch }) as ClaudeMessagesClient;
  const r = await new ClaudeApiProvider({ client }).complete(REQUEST);
  assert.equal(fetches, 1, 'one fetch, no SDK retry');
  return { outcome: r.outcome, retryAfterMs: r.retryAfterMs, text: r.text };
}

const BOTH = { 'retry-after-ms': '2500', 'retry-after': '3' };
const TERMINAL: Array<[number, ...Row]> = [
  [429, { 'retry-after-ms': '2500' }, 'quota', 2500],
  [429, BOTH, 'quota', 2500],
  [529, { 'retry-after-ms': '1500', 'retry-after': '3' }, 'quota', 1500],
  [429, { 'retry-after': '3' }, 'quota', 3000],
  [529, { 'retry-after': '3' }, 'quota', 3000],
  ...['soon', '0', '-5', 'Infinity'].map((ms): [number, ...Row] => [429, { 'retry-after-ms': ms, 'retry-after': '3' }, 'quota', 3000]),
  [429, { 'retry-after': 'Infinity' }, 'quota', undefined],
  [429, { 'retry-after-ms': 'soon', 'retry-after': 'later' }, 'quota', undefined],
  [429, {}, 'quota', undefined],
  [500, BOTH, 'error', undefined],
];
for (const [status, headers, outcome, retryAfterMs] of TERMINAL) {
  test(`T0-QUOTA-HEADER-DELAY acceptance 1: a terminal ${status} with headers ${JSON.stringify(headers)} gives ${outcome}, delay ${retryAfterMs}, no text [R1] [R2] [R4] [R5]`, async () => {
    assert.deepEqual(await call(status, headers), { outcome, retryAfterMs, text: '' });
  });
}

const STREAMED: Array<[string, ...Row]> = [
  ['overloaded_error', { 'retry-after': '3' }, 'quota', 3000],
  ['overloaded_error', BOTH, 'quota', 2500],
  ['rate_limit_error', { 'retry-after-ms': '2500' }, 'quota', 2500],
  ['overloaded_error', {}, 'quota', undefined],
  ['api_error', BOTH, 'error', undefined],
];
for (const [type, headers, outcome, retryAfterMs] of STREAMED) {
  test(`T0-QUOTA-HEADER-DELAY acceptance 2: a 200 stream with text and then a ${type} event, headers ${JSON.stringify(headers)}, gives ${outcome}, delay ${retryAfterMs}, no text [R2] [R3] [R4] [R5]`, async () => {
    assert.deepEqual(await call(200, headers, type), { outcome, retryAfterMs, text: '' });
  });
}

test('T0-QUOTA-HEADER-DELAY acceptance 3: with no status a word-rule hold keeps the caller delay before a text delay, and no hold has no delay [R3] [R4]', () => {
  assert.deepEqual(detectQuotaHold('{"type":"overloaded_error"}', undefined, 3000), { hold: true, via: 'text', evidence: 'overloaded', retryAfterMs: 3000 });
  assert.equal(detectQuotaHold('rate limit, retry after 5', undefined, 3000).retryAfterMs, 3000);
  assert.equal(detectQuotaHold('rate limit, retry after 5').retryAfterMs, 5000);
  assert.deepEqual(detectQuotaHold('{"type":"api_error"}', undefined, 3000), { hold: false, via: 'text' });
  assert.equal(detectQuotaHold('x', 500, 3000).retryAfterMs, undefined);
});

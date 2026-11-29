// Card T0-CLAUDE-API-DEADLINE (issue 631): each claude-api call ends at one deadline, the request's timeoutMs or 1800000 ms.
// No test calls the network or waits on a real timer: the SDK client gets a fetch of the test, and the clock rows mock setTimeout.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import { ClaudeApiProvider, type ClaudeMessagesClient } from '../../src/providers/claude-api.ts';
import type { CompletionRequest, CompletionResult } from '../../src/providers/types.ts';

const REQUEST: CompletionRequest = { role: 'planner', system: 'sys', prompt: 'plan it', effort: 'xhigh' };
const RESULT_KEYS = ['durationMs', 'error', 'invocationId', 'model', 'outcome', 'provider', 'text'];
const REFUSED = 'timeoutMs is not an integer from 1 to 2147483647';

/** One answer of the fake fetch: a status with headers, a fetch that never answers, or a 200 event stream that never ends. */
type Step = { status: number; headers: Record<string, string> } | 'never' | 'stall';

const SSE_PREFIX = [
  'event: message_start',
  'data: {"type":"message_start","message":{"id":"msg_1","type":"message","role":"assistant","model":"claude-opus-5-5","content":[],"stop_reason":null,"stop_sequence":null,"usage":{"input_tokens":1,"output_tokens":1}}}',
  '',
  'event: content_block_start',
  'data: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}',
  '',
  'event: content_block_delta',
  'data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"partial"}}',
  '',
  '',
].join('\n');

const aborted = () => new DOMException('aborted', 'AbortError');

/**
 * An SDK client whose fetch answers the steps in order and records the signal of each call. A call beyond the steps is
 * recorded and rejected, so a row that counts the calls fails instead of waiting.
 */
function transport(steps: Step[], options: { timeout?: number; maxRetries?: number } = {}) {
  const signals: AbortSignal[] = [];
  const fetch = async (_url: unknown, init?: RequestInit): Promise<Response> => {
    const signal = init?.signal as AbortSignal;
    const step = steps[signals.length];
    signals.push(signal);
    if (step === undefined) throw new Error(`fetch call ${signals.length} beyond the ${steps.length} the row expects`);
    if (typeof step === 'object') {
      return new Response('{"type":"error","error":{"type":"api_error","message":"x"}}', { status: step.status, headers: step.headers });
    }
    if (step === 'never') return new Promise<Response>((_resolve, reject) => signal.addEventListener('abort', () => reject(aborted())));
    const body = new ReadableStream<Uint8Array>({
      start: (c) => {
        c.enqueue(new TextEncoder().encode(SSE_PREFIX));
        signal.addEventListener('abort', () => c.error(aborted()));
      },
    });
    return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  const sdk = new Anthropic({ apiKey: 'test-key', fetch: fetch as typeof globalThis.fetch, ...options });
  return { signals, client: sdk as ClaudeMessagesClient };
}

const flush = async () => {
  for (let i = 0; i < 25; i += 1) await new Promise((r) => setImmediate(r));
};

/** Starts the call under the mock clock; `at(ms)` advances the clock to `ms` and answers the result, undefined while pending. */
async function clocked(client: ClaudeMessagesClient, request: CompletionRequest, body: (at: (ms: number) => Promise<CompletionResult | undefined>) => Promise<void>) {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    let result: CompletionResult | undefined;
    let now = 0;
    void new ClaudeApiProvider({ client }).complete(request).then((r) => { result = r; });
    await flush();
    await body(async (ms) => {
      mock.timers.tick(ms - now);
      now = ms;
      await flush();
      return result;
    });
  } finally {
    mock.timers.reset();
  }
}

/** The error result of R1: the fields of main's error result and no other. */
function assertErrorResult(r: CompletionResult | undefined, error: string) {
  assert.notEqual(r, undefined, 'the call has resolved');
  assert.deepEqual(Object.keys(r!).sort(), RESULT_KEYS);
  assert.equal(typeof r!.invocationId, 'string');
  assert.equal(typeof r!.durationMs, 'number');
  assert.deepEqual(
    { provider: r!.provider, model: r!.model, text: r!.text, outcome: r!.outcome, error: r!.error },
    { provider: 'claude-api', model: 'claude-opus-5-5', text: '', outcome: 'error', error },
  );
}

const PAST_RETRY_WAIT = 3_700_000;

const STATES: { name: string; steps: Step[]; calls: number; abortedCall?: number; secondAt?: number }[] = [
  { name: 'a: the first attempt waits for its response headers', steps: ['never'], calls: 1, abortedCall: 0 },
  { name: 'b: the SDK waits 3600 s between two attempts', steps: [{ status: 500, headers: { 'retry-after': '3600' } }, 'never'], calls: 1 },
  { name: 'c: a second attempt, started at 2000 ms, waits for its headers', steps: [{ status: 500, headers: { 'retry-after-ms': '2000' } }, 'never'], calls: 2, abortedCall: 1, secondAt: 2000 },
  { name: 'd: the response body is streamed, with text before it stalls', steps: ['stall'], calls: 1, abortedCall: 0 },
];

for (const s of STATES) {
  test(`T0-CLAUDE-API-DEADLINE acceptance 1(${s.name}): pending at 4999 ms, an error result at 5000 ms, no fetch call follows [R1] [R3]`, async () => {
    const t = transport(s.steps);
    await clocked(t.client, { ...REQUEST, timeoutMs: 5000 }, async (at) => {
      if (s.secondAt !== undefined) {
        assert.equal(await at(s.secondAt), undefined, `pending at ${s.secondAt} ms`);
        assert.equal(t.signals.length, 2, `the second fetch is seen at ${s.secondAt} ms`);
      }
      assert.equal(await at(4999), undefined, 'pending at 4999 ms');
      assertErrorResult(await at(5000), 'timeout after 5000 ms');
      assert.equal(t.signals.length, s.calls, 'no fetch call follows at 5000 ms');
      if (s.abortedCall !== undefined) assert.equal(t.signals[s.abortedCall]!.aborted, true, 'the signal of the pending fetch is aborted');
      await at(PAST_RETRY_WAIT);
      assert.equal(t.signals.length, s.calls, 'no fetch call follows after the SDK wait of 3600 s');
    });
  });
}

test('T0-CLAUDE-API-DEADLINE acceptance 1: a messages client whose finalMessage rejects at once when the signal aborts still gives the timeout result at 5000 ms [R1]', async () => {
  const apiError = Anthropic.APIError.generate(500, { type: 'error', error: { type: 'api_error', message: 'aborted' } }, 'aborted', new Headers());
  const stream = (_params: unknown, options: { signal: AbortSignal }) => ({
    finalMessage: () => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(apiError))),
  });
  await clocked({ messages: { stream } } as unknown as ClaudeMessagesClient, { ...REQUEST, timeoutMs: 5000 }, async (at) => {
    assert.equal(await at(4999), undefined, 'pending at 4999 ms');
    assertErrorResult(await at(5000), 'timeout after 5000 ms');
  });
});

test('T0-CLAUDE-API-DEADLINE acceptance 2: with no timeoutMs the call is pending at 1799999 ms and an error result at 1800000 ms [R1]', async () => {
  const t = transport(['stall']);
  await clocked(t.client, REQUEST, async (at) => {
    assert.equal(await at(1_799_999), undefined, 'pending at 1799999 ms');
    assertErrorResult(await at(1_800_000), 'timeout after 1800000 ms');
  });
});

test('T0-CLAUDE-API-DEADLINE acceptance 2: with timeoutMs 1 the call is an error result at 1 ms [R1]', async () => {
  const t = transport(['stall']);
  await clocked(t.client, { ...REQUEST, timeoutMs: 1 }, async (at) => {
    assertErrorResult(await at(1), 'timeout after 1 ms');
  });
});

/** A messages client that records each `stream` call and answers, throws an SDK error, or rejects `finalMessage` with one. */
function countingClient(behaviour: 'answer' | 'throw' | 'reject' = 'answer') {
  const calls: { params: unknown; options: { signal?: AbortSignal } | undefined }[] = [];
  const apiError = Anthropic.APIError.generate(500, { type: 'error', error: { type: 'api_error', message: 'boom' } }, 'boom', new Headers());
  const stream = (params: unknown, options?: { signal?: AbortSignal }) => {
    calls.push({ params, options });
    if (behaviour === 'throw') throw apiError;
    return {
      finalMessage: async () => {
        if (behaviour === 'reject') throw apiError;
        return { model: 'claude-opus-5-5', content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 } };
      },
    };
  };
  return { calls, client: { messages: { stream } } as unknown as ClaudeMessagesClient };
}

const REFUSED_VALUES: [string, unknown][] = [
  ['-1', -1], ['0', 0], ['1.5', 1.5], ['NaN', Number.NaN], ['2147483648', 2147483648], ['Infinity', Number.POSITIVE_INFINITY], ["'300'", '300'], ['null', null],
];

for (const [label, value] of REFUSED_VALUES) {
  test(`T0-CLAUDE-API-DEADLINE acceptance 3: timeoutMs ${label} is refused before any request [R2]`, async () => {
    const c = countingClient();
    const r = await new ClaudeApiProvider({ client: c.client }).complete({ ...REQUEST, timeoutMs: value as number });
    assert.equal(c.calls.length, 0, 'stream is called 0 times');
    assertErrorResult(r, REFUSED);
  });
}

const ACCEPTED: [string, number | undefined][] = [['1', 1], ['2147483647', 2147483647], ['an explicit undefined', undefined]];

for (const [label, value] of ACCEPTED) {
  test(`T0-CLAUDE-API-DEADLINE acceptance 4: timeoutMs ${label} gives one stream call with the request of main and the outcome ok [R2] [R3]`, async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const c = countingClient();
      const r = await new ClaudeApiProvider({ client: c.client }).complete({ ...REQUEST, timeoutMs: value });
      assert.equal(c.calls.length, 1);
      assert.equal(r.outcome, 'ok');
      assert.deepEqual(c.calls[0]!.params, {
        model: 'claude-opus-5-5',
        max_tokens: 64000,
        system: 'sys',
        thinking: { type: 'adaptive', display: 'omitted' },
        output_config: { effort: 'xhigh' },
        messages: [{ role: 'user', content: 'plan it' }],
      });
    } finally {
      mock.timers.reset();
    }
  });
}

const ENDINGS: ['answer' | 'throw' | 'reject', string, CompletionResult['outcome']][] = [
  ['answer', 'a call that ended with an answer', 'ok'],
  ['throw', 'a call whose stream call threw an SDK error', 'error'],
  ['reject', 'a call whose finalMessage rejected with an SDK error', 'error'],
];

for (const [behaviour, label, outcome] of ENDINGS) {
  test(`T0-CLAUDE-API-DEADLINE acceptance 5: after ${label}, 1800000 ms later the signal given to stream is not aborted [R3]`, async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const c = countingClient(behaviour);
      const r = await new ClaudeApiProvider({ client: c.client }).complete(REQUEST);
      assert.equal(r.outcome, outcome);
      mock.timers.tick(1_800_000);
      await flush();
      assert.equal(c.calls[0]!.options?.signal?.aborted, false, 'the signal of the second argument of stream is not aborted');
    } finally {
      mock.timers.reset();
    }
  });
}

test('T0-CLAUDE-API-DEADLINE kept behaviour: an attempt the SDK gives up on its own timeout before the deadline ends as on main, and its signal stays unaborted [R3]', async () => {
  const t = transport(['never'], { timeout: 1000, maxRetries: 0 });
  const passed: ({ signal?: AbortSignal } | undefined)[] = [];
  const client = {
    messages: {
      stream: (params: unknown, options?: { signal?: AbortSignal }) => {
        passed.push(options);
        return t.client.messages.stream(params as never, options as never);
      },
    },
  } as unknown as ClaudeMessagesClient;
  await clocked(client, { ...REQUEST, timeoutMs: 5000 }, async (at) => {
    // The result main returns for this request (a run on main at 9085a64b): the SDK error path, with retryAfterMs undefined.
    const r = await at(1000);
    assert.notEqual(r, undefined, 'the call has resolved at the SDK timeout');
    assert.deepEqual(Object.keys(r!).sort(), [...RESULT_KEYS, 'retryAfterMs'].sort());
    assert.deepEqual(
      { provider: r!.provider, model: r!.model, text: r!.text, outcome: r!.outcome, error: r!.error, retryAfterMs: r!.retryAfterMs },
      { provider: 'claude-api', model: 'claude-opus-5-5', text: '', outcome: 'error', error: 'api: Request timed out.', retryAfterMs: undefined },
    );
    assert.equal(t.signals.length, 1, 'one fetch call, no retry');
    await at(6000);
    assert.equal(passed[0]?.signal?.aborted, false, 'the signal given to stream is not aborted when the deadline time passes');
  });
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detectQuotaHold } from '../../src/core/parse-guard.ts';
import { addMs } from '../../src/core/types.ts';

const DAY_MS = 86_400_000;
const AT = '2026-12-10T00:00:00.000Z';

test('acceptance 1: a delay above one day read from text is left out, and the hold stays', () => {
  for (const text of ['rate limit, retry-after: 100000000000', 'rate limit, retry-after: 10000000000000', `rate limit, retry after ${'9'.repeat(400)} seconds`, 'rate limit, retry after 86401', 'rate limit, retry after 1441 minutes', 'rate limit, retry after 86400001 ms']) {
    assert.deepEqual(detectQuotaHold(text), { hold: true, via: 'text', evidence: 'rate limit' }, text);
  }
});

test('acceptance 2: a delay from zero to one day is taken as on main', () => {
  assert.equal(detectQuotaHold('rate limit, retry after 86400').retryAfterMs, DAY_MS);
  assert.equal(detectQuotaHold('rate limit, retry after 1440 minutes').retryAfterMs, DAY_MS);
  assert.equal(detectQuotaHold('rate limit, retry after 86400000 ms').retryAfterMs, DAY_MS);
  assert.equal(detectQuotaHold('rate limit, retry after 30').retryAfterMs, 30_000);
  assert.equal(detectQuotaHold('rate limit, retry after 0').retryAfterMs, 0);
  assert.equal(detectQuotaHold('rate limit').retryAfterMs, undefined);
});

test('acceptance 3: every delay read from generated text is within one day and can be added to a timestamp', () => {
  let seed = 20261210;
  const rnd = (n: number) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor((seed / 4294967296) * n); };
  const units = ['', ' s', ' seconds', ' ms', ' milliseconds', ' m', ' min', ' minutes', 'ms', 'm'];
  const seps = [': ', ' ', '=', ':'];
  let taken = 0;
  let left = 0;
  for (let i = 0; i < 20_000; i += 1) {
    let digits = '';
    for (let n = 1 + rnd(24); n > 0; n -= 1) digits += String(rnd(10));
    const text = `rate limit, retry${rnd(2) ? '-' : ' '}after${seps[rnd(seps.length)]}${digits}${units[rnd(units.length)]}`;
    const signal = detectQuotaHold(text);
    assert.equal(signal.hold, true, text);
    if (signal.retryAfterMs === undefined) { left += 1; continue; }
    taken += 1;
    assert.ok(Number.isSafeInteger(signal.retryAfterMs) && signal.retryAfterMs >= 0 && signal.retryAfterMs <= DAY_MS, text);
    assert.doesNotThrow(() => addMs(AT, signal.retryAfterMs!), text);
  }
  assert.ok(taken > 1000 && left > 1000, `${taken} taken, ${left} left out`);
});

test('acceptance 4: a structured hold passes the delay of its caller as on main', () => {
  assert.deepEqual(detectQuotaHold('retry after 5 seconds', 429, 30_000), { hold: true, via: 'structured', evidence: 'status 429', retryAfterMs: 30_000 });
  assert.deepEqual(detectQuotaHold('x', 529, 2 * DAY_MS), { hold: true, via: 'structured', evidence: 'status 529', retryAfterMs: 2 * DAY_MS });
});

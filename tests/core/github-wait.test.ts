import { test } from 'node:test';
import assert from 'node:assert/strict';
import { githubRetry } from '../../src/core/limit-reset.ts';
import type { GhProbe } from '../../src/probes/gh.ts';

type Seen = ReturnType<GhProbe['account']>;
const NOW = '2026-12-29T11:16:32.000Z', DEADLINE = '2026-12-29T14:00:00.000Z';
const RESET = '1798543472'; // 2026-12-29T11:24:32Z
/** The instant for a lookup that a limit stopped, as `GhProbe.account` returns it, in the headers' short names. */
const until = (limit: Seen['limit'], h: { retry?: string; reset?: string; left?: string; date?: string }, count = 1, now = NOW): string | undefined => {
  const named = { 'retry-after': h.retry, 'x-ratelimit-reset': h.reset, 'x-ratelimit-remaining': h.left, date: h.date };
  const headers = Object.fromEntries(Object.entries(named).filter((e): e is [string, string] => e[1] !== undefined));
  return githubRetry({ limit, http: { status: 403, headers } }, { now, deadline: DEADLINE, count })?.until;
};
const day = (time: string): string => `2026-12-29T${time}.000Z`, http = (time: string): string => `Tue, 29 Dec 2026 ${time} GMT`;
const MINUTE_LATER = day('11:17:33');

test('acceptance 1: the retry instant is one second after the latest time that GitHub gave, or after the fallback [R1]', () => {
  const rows: [string, Parameters<typeof until>[1], string][] = [
    ['the reset alone', { reset: RESET, left: '0' }, day('11:24:33')],
    ['skew: the server clock is 2 minutes behind, so the reset is 10 minutes away', { reset: RESET, date: http('11:14:32') }, day('11:26:33')],
    ['skew: the server clock is 2 minutes ahead, and the absolute reset is later', { reset: RESET, date: http('11:18:32') }, day('11:24:33')],
    ['skew: the reset has passed here but not on the server', { reset: '1798542932', date: http('11:10:32') }, day('11:21:33')],
    ['both hints, Retry-After later', { retry: '900', reset: RESET }, day('11:31:33')],
    ['both hints, reset later', { retry: '120', reset: RESET }, day('11:24:33')],
    ['Retry-After as a date', { retry: http('11:20:32') }, day('11:20:33')],
    ['Retry-After as a date, with skew', { retry: http('11:20:32'), date: http('11:14:32') }, day('11:22:33')],
    ['a short valid hint has no floor on the first wait', { retry: '5' }, day('11:16:38')],
    ['bad: words, a sign', { retry: 'soon', reset: '-1798543472' }, MINUTE_LATER],
    ['bad: text that Date.parse reads as a later year', { retry: 'x 2099', reset: '1798543472 s' }, MINUTE_LATER],
    ['bad: one hint and the server date; the good hint counts', { retry: '9e9', reset: RESET, date: 'x 2000' }, day('11:24:33')],
    ['stale: both hints have passed', { retry: http('11:00:00'), reset: '1798542000' }, MINUTE_LATER],
    ['zero', { retry: '0', reset: '0' }, MINUTE_LATER],
    ['huge: no date can hold it', { retry: '999999999999999', reset: '999999999999999' }, MINUTE_LATER],
    ['huge beside a good hint', { retry: '120', reset: '8640000000000' }, day('11:18:33')],
    ['the last reset that a date can hold', { reset: '8639999999999' }, '+275760-09-13T00:00:00.000Z'],
    ['nine days are not shortened', { retry: '777600' }, '2027-01-07T11:16:33.000Z'],
  ];
  for (const [name, headers, expected] of rows) assert.equal(until('primary', headers), expected, name);
});

test('acceptance 1: waits of 61, 121 and 241 seconds without a time, a floor on repeats, and no fourth retry [R1]', () => {
  const at = (count: number, now = NOW) => githubRetry({ limit: 'unspecified' }, { now, deadline: DEADLINE, count })?.until;
  assert.deepEqual([1, 2, 3, 4, 0, 1.5].map((n) => at(n)), [day('11:17:33'), day('11:18:33'), day('11:20:33'), undefined, undefined, undefined]);
  assert.equal(until('primary', { retry: '5' }, 2), day('11:18:33'), 'the floor is later than the hint');
  assert.equal(until('primary', { retry: '600' }, 3), day('11:26:33'), 'the hint is later than the floor');
  assert.equal(until('primary', { retry: '600' }, 4), undefined, 'a valid hint gives no fourth retry');
  assert.equal(until(undefined, { retry: '600' }), undefined, 'a lookup that no limit stopped');
  assert.equal(at(1, 'bad'), undefined, 'an unreadable clock');
});

test('acceptance 2: a secondary limit with requests left ignores the reset; every other valid bound holds, also past the deadline [R2]', () => {
  assert.equal(until('secondary', { reset: RESET, left: '4896' }), MINUTE_LATER);
  assert.equal(until('secondary', { reset: RESET, left: '4896', date: http('11:14:32') }), MINUTE_LATER, 'also as a distance from the server date');
  assert.equal(until('secondary', { retry: '120', reset: RESET, left: '1' }), day('11:18:33'));
  for (const left of ['0', undefined]) {
    assert.equal(until('secondary', { retry: '120', reset: RESET, left }), day('11:24:33'), `reset later, remaining ${left}`);
    assert.equal(until('secondary', { retry: '900', reset: RESET, left }), day('11:31:33'), `Retry-After later, remaining ${left}`);
  }
  for (const limit of ['primary', 'unspecified'] as const) assert.equal(until(limit, { reset: RESET, left: '4896' }), day('11:24:33'), limit);
  const seen: Seen = { limit: 'primary', http: { status: 403, headers: { 'x-ratelimit-reset': RESET } } };
  assert.deepEqual(githubRetry(seen, { now: NOW, deadline: day('11:20:00'), count: 1 }), { until: day('11:24:33'), deadline: day('11:20:00') });
});

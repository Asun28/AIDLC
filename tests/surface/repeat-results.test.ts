// bench/outcome/repeat-results.ts counts a read as redundant only when the last earlier output of the same input is complete and equal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { repeatResults, type CallEvent, type RepeatEvent, type ResultEvent } from '../../bench/outcome/repeat-results.ts';

const A = 'a'.repeat(100);
const call = (id: string, over: Partial<CallEvent> = {}): CallEvent => ({ type: 'call', id, session: 's', stream: 'm', cwd: 'd', tool: 'Read', input: 'f', ...over });
const result = (id: string, output = A, over: Partial<ResultEvent> = {}): ResultEvent => ({ type: 'result', id, status: 'success', truncated: false, output, ...over });
const read = (id: string, output = A, over: Partial<CallEvent> = {}): RepeatEvent[] => [call(id, over), result(id, output)];
const others = (n: number, over: Partial<CallEvent> = {}) => Array.from({ length: n }, (_, i) => read(`o${i}`, '', { tool: 'Bash', input: `${i}`, effect: 'none', ...over })).flat();
const bytes = (...events: RepeatEvent[][]) => repeatResults(events.flat()).redundantBytes;

test('only the latest completed output can match', () => {
  for (const tool of ['Read', 'Grep', 'Glob']) {
    const run = (...outputs: string[]) => { const t = repeatResults(outputs.flatMap((output, i) => read(`${i}`, output, { tool }))); return [t.redundantReads, t.redundantBytes]; };
    assert.deepEqual([run(A, A, 'b'), run(A, 'b', A), run(A, A, A)], [[1, 100], [0, 0], [2, 200]], tool);
  }
  assert.equal(bytes(read('1', A, { tool: 'Bash', effect: 'none' }), read('2', A, { tool: 'Bash', effect: 'none' })), 0);
  // Calls 1 and 2 overlap and the output of 1 comes last. Call 3 repeats only what both returned.
  for (const [one, two, expected] of [[A, 'b', 0], ['b', A, 0], [A, A, 100]] as const) assert.equal(bytes([call('1'), call('2'), result('2', two), result('1', one)], read('3')), expected);
  // Call 2 is still open when call 3 starts, so call 3 has no match, also not in call 1. Call 2 itself can match call 1.
  assert.deepEqual(['b', A].map((two) => bytes(read('1'), [call('2'), call('3'), result('2', two), result('3')])), [0, 100]);
});

test('distance twenty is inclusive and mutation invalidates outstanding reads', () => {
  assert.deepEqual([bytes(read('1'), others(19), read('2')), bytes(read('1'), others(20), read('2'))], [100, 0]);
  assert.equal(bytes(read('1'), others(20, { stream: 'n' }), read('2')), 100);
  for (const over of [{ session: 't' }, { stream: 'n' }, { cwd: 'e' }, { input: 'g' }, { tool: 'Grep' }, { effect: 'write' as const }]) assert.equal(bytes(read('1'), read('2', A, over)), 0, JSON.stringify(over));
  assert.equal(bytes([call('1'), call('2'), result('1'), result('2')]), 0);
  for (const effect of ['write', undefined] as const) {
    const w = (over: Partial<CallEvent> = {}) => [call('w', { tool: 'Tool', input: 'other', effect, ...over }), result('w', '', { status: 'error' })];
    for (const over of [{}, { session: 't' }, { stream: 'n' }, { cwd: 'e' }]) assert.equal(bytes(read('1'), w(over), read('2')), 0, JSON.stringify(over));
    assert.equal(bytes([call('1')], w(), [result('1')], read('2')), 0);
    assert.equal(bytes(read('1'), [call('2')], w(), [result('2')]), 0);
    assert.equal(bytes([w()[0]!], read('1'), read('2')), 0);
    assert.equal(bytes(w(), read('1'), read('2'), w().map((event) => ({ ...event, id: 'v' }))), 100);
  }
  assert.equal(bytes(read('1'), read('2'), [result('1')]), 100, 'a copy does not move the end of its call');
});

test('poll evidence and incomplete pairs stay separate', () => {
  const polls = Array.from({ length: 5 }, (_, i) => [call(`${i}`), result(`${i}`, A, { wait: 'ci' })]).flat();
  const none = { calls: 0, ambiguousIds: 0, retries: 0, errors: 0, missing: 0, truncated: 0, polls: 0, redundantReads: 0, redundantBytes: 0 };
  assert.deepEqual(repeatResults([...polls, ...polls, ...read('r')]), { ...none, calls: 6, polls: 5 });
  assert.deepEqual(repeatResults([...read('1'), call('p', { tool: 'Bash' }), result('p', A, { wait: 'ci' }), ...read('2')]), { ...none, calls: 3, polls: 1 });
  assert.deepEqual(repeatResults([...read('1'), call('2'), result('2', A, { status: 'error', truncated: true }), ...read('3'), ...read('4')]), { ...none, calls: 4, errors: 1, retries: 1, redundantReads: 1, redundantBytes: 100 });
  assert.deepEqual(repeatResults([...read('1'), call('2'), result('2', A, { truncated: true, wait: 'ci' }), ...read('3'), call('4'), ...read('5')]), { ...none, calls: 5, truncated: 1, missing: 1 });
  const [g, bash] = [call('x', { input: 'g' }), (id: string) => call(id, { tool: 'Bash' })];
  assert.deepEqual(repeatResults([bash('1'), bash('2'), result('2'), result('1', A, { status: 'error' }), bash('3')]), { ...none, calls: 3, errors: 1, missing: 1, retries: 1 });
  for (const events of [[result('2', A, { status: 'error' }), result('1'), bash('3')], [result('1', A, { status: 'error' })]]) assert.equal(repeatResults([bash('1'), bash('2'), ...events]).retries, 0, 'a retry follows the call that ended last, not one that started last or is still open');
  for (const [calls, ...events] of [[2, result('x')], [3, g, result('x'), result('x', 'b')], [4, g, { ...g, session: 't' }, result('x')], [3, result('x'), g], [4, g, { ...g, session: 't' }]] as [number, ...RepeatEvent[]][]) {
    assert.deepEqual(repeatResults([...read('1'), ...events, ...read('2')]), { ...none, calls, ambiguousIds: 1 }, JSON.stringify(events));
  }
  assert.equal(bytes(read('1'), [call('2'), result('x'), result('2')]), 0);
  assert.deepEqual([bytes([result('x')], read('1'), read('2')), bytes(read('1'), read('2'), [result('x')]), bytes([g, result('x'), result('x', 'b')], read('1'), read('2')), bytes([result('x'), g], read('1'), read('2'))], [100, 0, 0, 0]);
  assert.deepEqual(repeatResults([call('1'), result('1', A, { status: 'error' }), ...read('2'), result('2', 'b')]), { ...none, calls: 2, errors: 1, ambiguousIds: 1 });
});

test('non-ASCII reads count bytes without leaking payloads', () => {
  const total = repeatResults([...read('1', 'é漢😀'), ...read('2', 'é漢😀')]);
  assert.deepEqual([total.redundantReads, total.redundantBytes], [1, 9]);
  assert.ok(Object.values(total).every((value) => typeof value === 'number'));
});

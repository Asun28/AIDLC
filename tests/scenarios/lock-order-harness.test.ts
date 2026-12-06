// Card T0-LOCK-ORDER-HARNESS (issue 550): a test that imports the harness fails when it nests a ranked lock inside a lock of a later rank.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'NODE_TEST_CONTEXT'));
const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', path.join('tests', 'scenarios', 'lock-order-harness.child.ts')], { cwd: ROOT, env, encoding: 'utf8', timeout: 300_000 });
const tap = `${run.stdout}${run.stderr}`;
/** The result line of child test `n` and the TAP text up to the next result line. */
function child(n: number): { ok: boolean; text: string } {
  const lines = tap.split(/\r?\n/);
  const at = lines.findIndex((l) => new RegExp(`^(not )?ok \\d+ - ${n} `).test(l));
  assert.ok(at >= 0, `child test ${n} ran\n${tap}`);
  const end = lines.findIndex((l, i) => i > at && /^(not )?ok \d+ - /.test(l));
  return { ok: lines[at]!.startsWith('ok'), text: lines.slice(at, end < 0 ? undefined : end).join('\n') };
}
/** Child test `n` is `not ok` on the harness message that names the attempted card run rank inside the held journal rank. */
function misordered(n: number): void {
  const r = child(n);
  assert.equal(r.ok, false, `child test ${n} fails\n${tap}`);
  assert.match(r.text, /the card run lock \S+ was attempted inside the journal lock \S+/, `child test ${n} names both ranks\n${tap}`);
}
const passes = (n: number): void => assert.equal(child(n).ok, true, `child test ${n} passes\n${tap}`);

test('acceptance 1: a card-run lock attempted inside a journal section fails its test, naming both ranks [R1] [R2]', () => misordered(1));

test('acceptance 2: the same two locks in order pass in the next test, so the record was cleared [R1] [R2]', () => passes(2));

test('acceptance 3: an unranked lock and a lock of the same rank pass; an unranked section between two ranks does not hide the later one [R1] [R3]', () => {
  passes(3);
  misordered(4);
});

test('acceptance 4: asAnotherProcess judges its body only against the sections the body opened [R4]', () => {
  passes(5);
  misordered(6);
});

test('acceptance 5: after the body of asAnotherProcess throws or returns, a later lock is judged against the caller\'s sections [R5]', () => {
  misordered(7);
  misordered(8);
});

// Card T0-ATTEMPT-ARTIFACT-FILES (issue 1392): the review proof and PR summary files of card attempts, in temporary storage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { EvidenceStore } from '../../src/audit/manifest.ts';
import { type AttemptArtifactId, readAttemptArtifact, writeAttemptArtifact } from '../../src/state/attempt-artifacts.ts';
import { tmpDir } from './helpers.ts';

const LIMITS = [['review-proof', 4096], ['pr-summary', 6000]] as const, NOW = '2026-12-21T00:00:00.000Z', PROOF = '| 1 | tests/a.test.ts | pass |\r\nnaïve — 證據 🧪\r\n';
const at = (attempt: string, role: AttemptArtifactId['role'] = 'review-proof'): AttemptArtifactId => ({ goalId: 'g-1', cardId: 'T0-X', attempt, role });

test('T0-ATTEMPT-ARTIFACT-FILES acceptance 1: each attempt and role gets its own file, written once with its bytes and outside the goal manifest [R1] [R2] [R3]', () => {
  const dir = tmpDir(), proof = writeAttemptArtifact(dir, at('a1'), PROOF, 'd1', NOW);
  const others = [writeAttemptArtifact(dir, at('a1', 'pr-summary'), '### What\nfix\n', 'd1', NOW), writeAttemptArtifact(dir, at('a2'), 'repair', 'd2', NOW)];
  assert.deepEqual(proof, { id: 'attempt-a1-review-proof', kind: 'artifact', path: 'g-1/attempts/T0-X/a1/review-proof.md', sha256: '2b602a4a5a50e2637ed715f8621d47a06f3b2ff309fe7a2b0af9565b250ccc25', candidateDigest: 'd1', createdAt: NOW });
  assert.deepEqual(others.map((r) => r.path), ['g-1/attempts/T0-X/a1/pr-summary.md', 'g-1/attempts/T0-X/a2/review-proof.md']);
  assert.throws(() => writeAttemptArtifact(dir, at('a1'), 'overwrite', 'd2', NOW), /written once/);
  const real = { lstatSync: fs.lstatSync, writeSync: fs.writeSync, rmSync: fs.rmSync }, put = (name: keyof typeof real, fn: unknown) => { (fs as unknown as Record<string, unknown>)[name] = fn; syncBuiltinESMExports(); };
  try { // a failed lookup is not absence (R3); a short write, even with a failed cleanup, leaves no final file, so a retry can write it (R1)
    put('lstatSync', () => { throw Object.assign(new Error('EIO: lookup failed'), { code: 'EIO' }); }); assert.throws(() => writeAttemptArtifact(dir, at('a1'), 'overwrite', 'd2', NOW), /EIO/);
    put('lstatSync', real.lstatSync); put('writeSync', () => 1); assert.throws(() => writeAttemptArtifact(dir, at('a3'), 'abc', 'd3', NOW), /short write/); assert.deepEqual(readdirSync(path.join(dir, 'g-1', 'attempts', 'T0-X', 'a3')), []);
    put('rmSync', () => { throw new Error('EBUSY: cleanup failed'); }); assert.throws(() => writeAttemptArtifact(dir, at('a3'), 'abc', 'd3', NOW), /EBUSY/); put('writeSync', real.writeSync);
    assert.equal(readFileSync(path.join(dir, writeAttemptArtifact(dir, at('a3'), 'abc', 'd3', NOW).path!)).toString('utf8'), 'abc'); // a published write never runs the cleanup
  } finally { put('lstatSync', real.lstatSync); put('writeSync', real.writeSync); put('rmSync', real.rmSync); }
  for (const [ref, text] of [[proof, PROOF], [others[0]!, '### What\nfix\n'], [others[1]!, 'repair']] as const) assert.ok(readFileSync(path.join(dir, ref.path!)).equals(Buffer.from(text)), ref.path);
  assert.equal(new EvidenceStore(dir, 'g-1').read(), undefined);
});

test('T0-ATTEMPT-ARTIFACT-FILES acceptance 2: a write refuses blank, oversized or ill-formed text, a blank candidate and an identity that is not plain, and writes nothing [R4]', () => {
  const dir = path.join(tmpDir(), 'evidence'); // a goal id `..` that is not refused stays in the temporary directory
  for (const [role, n] of LIMITS) writeAttemptArtifact(dir, at('a1', role), 'x'.repeat(n), 'd1', NOW);
  const bad: [AttemptArtifactId, string, string][] = [[at('a2'), ' \r\n\t', 'd1'], [at('a2'), 'x'.repeat(4097), 'd1'], [at('a2', 'pr-summary'), 'x'.repeat(6001), 'd1'], [at('a2'), 'a\uD800', 'd1'], [at('a2'), 'x', ' '],
    [at('../a2'), 'x', 'd1'], [{ ...at('a2'), goalId: '..' }, 'x', 'd1'], [{ ...at('a2'), cardId: 'x/..' }, 'x', 'd1'], [at('a2', '../r' as AttemptArtifactId['role']), 'x', 'd1']];
  for (const [id, text, candidate] of bad) assert.throws(() => writeAttemptArtifact(dir, id, text, candidate, NOW), /refused/, JSON.stringify([id, text.slice(0, 9), candidate]));
  assert.deepEqual(readdirSync(path.join(dir, 'g-1', 'attempts', 'T0-X')), ['a1']);
  for (const [role, n] of LIMITS) assert.equal(readFileSync(path.join(dir, 'g-1', 'attempts', 'T0-X', 'a1', `${role}.md`), 'utf8'), 'x'.repeat(n));
});

test('T0-ATTEMPT-ARTIFACT-READ acceptance 1: a read returns the text of each attempt for its own identity, role, candidate, reference and bytes, and refuses any other [R1] [R2] [R3]', () => {
  const dir = tmpDir(), ref = writeAttemptArtifact(dir, at('a1'), PROOF, 'd1', NOW), later = writeAttemptArtifact(dir, at('a2'), 'repair', 'd2', NOW);
  assert.deepEqual([readAttemptArtifact(dir, at('a1'), 'd1', ref), readAttemptArtifact(dir, at('a2'), 'd2', later)], [PROOF, 'repair']);
  const refused = (id: AttemptArtifactId, candidate: string, r: typeof ref, why: RegExp | { code: string }) => assert.throws(() => readAttemptArtifact(dir, id, candidate, r), why);
  for (const [id, candidate] of [[at('a1', 'pr-summary'), 'd1'], [at('a2'), 'd1'], [at('a1'), 'd2']] as const) refused(id, candidate, ref, /is not the/);
  for (const bad of [{ id: 'x' }, { kind: 'other' as const }, { path: 'x' }, { candidateDigest: 'd2' }]) refused(at('a1'), 'd1', { ...ref, ...bad }, /is not the/);
  writeFileSync(path.join(dir, ref.path!), PROOF.replaceAll('\r\n', '\n'));
  refused(at('a1'), 'd1', ref, /bytes/);
  rmSync(path.join(dir, ref.path!));
  refused(at('a1'), 'd1', ref, { code: 'ENOENT' });
});

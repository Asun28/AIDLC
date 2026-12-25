// Card T0-VERDICT-BINDING-LOOP (issue 560): the R3 classification of the card runner for each binding of a verdict.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { makeFixture, writeCard } from './_harness.ts';

const S = { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: ['stale verdict branch T0-OTHER'], stale: true };
const PASS = { verdict: 'pass', reasons: [], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'pass', reasons: [] } } };

/**
 * One R3 call of card T0-RB at candidate sha-1: `binding` is the reviewer's, or the retained envelope's when `retained` (the reviewer then passes unbound).
 * Gives the classification and the `sha` of the verdict document: as published, and after `next` found a published one with an empty `sha`.
 */
async function reviewed(binding: Record<string, string>, retained = false) {
  const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-r3'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  try {
    writeCard(fx, { id: 'T0-RB', title: 'T0-RB scenario', allowPaths: ['src/rb.ts'] });
    const goal = fx.controller.createGoal({ text: 'implement T0-RB', source: 'card', ref: 'T0-RB', affectedSurfaces: [] }, { cards: ['T0-RB'] });
    fx.controller.next(goal.id);
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: ['T0-RB'] } });
    const card = fx.card('T0-RB'), g = () => fx.goal(goal.id), dir = path.join(fx.repo.mainRoot, '.review');
    const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: scriptedRunner({ 'git diff --name-only': { stdout: 'src/rb.ts\u0000' }, 'git diff': { stdout: 'diff --git a/src/rb.ts b/src/rb.ts\n+export const rb = 1;\n' }, 'fake-r3': { stdout: `${JSON.stringify(retained ? PASS : { ...PASS, ...binding })}\n` } }) });
    let run = runner.recordAttempt(g(), card, runner.next(g(), card, fx.controller.ensureCardRun(g(), 'T0-RB')).run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    runner.next(g(), card, run);
    if (retained) {
      // Written as enum-once.test.ts writes a retained R3 result: a pending reservation and its complete envelope.
      mkdirSync(dir, { recursive: true });
      run = fx.store.updateCardRun(goal.id, 'T0-RB', (c) => ({ ...c!, review: { ...c!.review, invocations: [...c!.review.invocations.filter((i) => i.outcome !== 'pending'), { invocationId: 'r3:T0-RB.r3.x', candidateDigest: 'sha-1', candidateSha: 'sha-1', base: 'main', policyVersion: fx.config.reviewPolicyVersion, reviewer: 'fake-r3', requestedAt: fx.now(), outcome: 'pending' as const }] } }));
      writeFileSync(path.join(dir, 'T0-RB.r3.x.result.json'), JSON.stringify({ invocationId: 'r3:T0-RB.r3.x', candidateSha: 'sha-1', candidateDigest: 'sha-1', key: 'k', seen: {}, at: fx.now(), outcome: 'pass', runStatus: 'success', reasons: [], advisory: [], verdict: { ...PASS, ...binding }, durationMs: 1, receiptSha256: 'x' }));
    } else run = fx.store.getCardRun(goal.id, 'T0-RB')!;
    const file = path.join(dir, 'T0-RB.json');
    const sha = () => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { sha?: string }).sha ?? null : undefined);
    const { classified, run: decided } = await runner.formalReview(g(), card, run);
    const published = sha();
    if (published !== undefined) writeFileSync(file, JSON.stringify({ ...PASS, sha: '' }));
    runner.next(g(), card, decided);
    return { classified, shas: [published, sha()] };
  } finally { fx.cleanup(); }
}

test('T0-VERDICT-BINDING-LOOP acceptance 1: formalReview classifies each binding of an R3 verdict as the Loop rows say [R1]', async () => {
  const rows: Array<[string, Record<string, string>, boolean, unknown]> = [
    ['passes, no binding', {}, false, { outcome: 'pass', mergeBlocking: false, runStatus: 'success', reasons: [], stale: false }],
    ['passes, sha-0', { sha: 'sha-0' }, false, { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'success', reasons: ['stale verdict sha'], stale: true }],
    ['passes, T0-OTHER', { branch: 'T0-OTHER' }, false, S],
    ['passes, sha-0 and T0-OTHER', { sha: 'sha-0', branch: 'T0-OTHER' }, false, { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'success', reasons: ['stale verdict sha'], stale: true }],
    ['retained pass, sha-0 and T0-OTHER', { sha: 'sha-0', branch: 'T0-OTHER' }, true, { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'success', reasons: ['stale verdict sha'], stale: true }],
    ['retained pass, sha-1 and T0-OTHER', { sha: 'sha-1', branch: 'T0-OTHER' }, true, S],
    // Guard sweep: an unbound retained verdict takes the reservation's card and the run status success.
    ['retained pass, no binding', {}, true, { outcome: 'pass', mergeBlocking: false, runStatus: 'success', reasons: [], stale: false }],
  ];
  for (const [row, binding, retained, expected] of rows) assert.deepStrictEqual((await reviewed(binding, retained)).classified, expected, row);
});

test('T0-EMPTY-VERDICT-SHA acceptance 2: a pass with an empty sha publishes the sha of the candidate, fresh, retained and repaired, and a pass for another commit publishes nothing [R1] [R2] [R3]', async () => {
  for (const retained of [false, true]) {
    const empty = await reviewed({ sha: '' }, retained);
    assert.deepStrictEqual([empty.classified.outcome, empty.shas], ['pass', ['sha-1', 'sha-1']], `retained ${retained}`);
    const other = await reviewed({ sha: 'sha-0' }, retained);
    assert.deepStrictEqual([other.classified.reasons, other.shas], [['stale verdict sha'], [undefined, undefined]], `retained ${retained}`);
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, candidateShaFor, InjectedShipPath } from './_harness.ts';
import { addMs } from '../../src/core/types.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';

const TRANSIENT = '[CI-GATE-LOG] actions/runs/12345/job/456\nError: read ECONNRESET while fetching artifact\n[CI-GATE-RED] [{"name":"build","conclusion":"failure"}]\n[CI-GATE-STEP] {"check":"build","job":"456","step":{"number":1,"name":"Set up job","conclusion":"failure"}}';
const FILE = 'src/t1-rq.ts';
const PASS = JSON.stringify({ verdict: 'pass', reasons: [], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'pass', reasons: [] } } }) + '\n';

test('acceptance 3: a ship requeued after goal extend is admitted under the new deadline and merges [R4]', () => {
  const fx = makeFixture();
  try {
    const ship = new InjectedShipPath(['ci-red', 'merged'], TRANSIENT);
    writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
    const goal = goalForCards(fx, ['T1-HELLO']);
    const runner = fx.runner(ship);
    const card = fx.card('T1-HELLO');
    let r = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-HELLO'));
    r = runner.next(fx.goal(goal.id), card, r.run);
    r = runner.next(fx.goal(goal.id), card, runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: candidateShaFor('T1-HELLO') }));
    assert.equal(r.directive.kind, 'ship', r.directive.narration);
    const d1 = r.run.deadline;
    runner.ciReconcile(fx.goal(goal.id), card, r.run, '12345', () => ({ status: 'completed', conclusion: 'success', attempt: 2 }));
    const d2 = addMs(d1, 2 * 3_600_000);
    fx.controller.extendDeadline(goal.id, 'lead', d2, 'the ship remains');
    fx.advance(Date.parse(d1) - Date.parse(fx.now()) + 60_000);
    r = runner.next(fx.goal(goal.id), card, fx.store.getCardRun(goal.id, 'T1-HELLO')!);
    assert.equal(r.directive.kind, 'close', `${r.directive.kind}: ${r.directive.narration}`);
    assert.deepEqual(fx.queue.list().map((q) => [q.state, q.deadline]), [['completed', d2]]);
  } finally {
    fx.cleanup();
  }
});

test('acceptance 4: an R3 retry after goal extend is admitted under the new deadline and passes [R4]', async () => {
  const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  try {
    const outs = ['not json\n', PASS];
    const script = scriptedRunner({
      'git diff --name-only': { stdout: `${FILE}\u0000` },
      'git diff': { stdout: `diff --git a/${FILE} b/${FILE}\n+export const x = 1;\n` },
      'fake-r3': () => ({ stdout: outs.shift()! }),
    });
    const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: script });
    writeCard(fx, { id: 'T1-RQ', title: 'requeue', allowPaths: [FILE] });
    const goal = goalForCards(fx, ['T1-RQ']);
    const card = fx.card('T1-RQ');
    const g = () => fx.goal(goal.id);
    const persisted = () => fx.store.getCardRun(goal.id, 'T1-RQ')!;
    let r = runner.next(g(), card, fx.controller.ensureCardRun(g(), 'T1-RQ'));
    r = runner.next(g(), card, runner.recordAttempt(g(), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' }));
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    assert.equal((await runner.formalReview(g(), card, persisted())).classified.outcome, 'no-verdict');
    const d1 = persisted().deadline;
    const d2 = addMs(d1, 2 * 3_600_000);
    fx.controller.extendDeadline(goal.id, 'lead', d2, 'the review remains');
    fx.advance(Date.parse(d1) - Date.parse(fx.now()) + 60_000);
    assert.equal((await runner.formalReview(g(), card, persisted())).classified.outcome, 'pass');
    assert.deepEqual(fx.queue.list().map((q) => [q.state, q.deadline]), [['completed', d2]]);
  } finally {
    fx.cleanup();
  }
});

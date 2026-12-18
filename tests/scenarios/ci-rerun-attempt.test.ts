// Card T0-CI-RERUN-ATTEMPT (issue 1117): a CI rerun records the attempt GitHub reports for its run and settles once, on a later attempt.
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { candidateShaFor, goalForCards, InjectedShipPath, makeFixture, writeCard } from './_harness.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { Journal } from '../../src/state/journal.ts';

const TRANSIENT = '[CI-GATE-LOG] actions/runs/123/job/456\n[CI-GATE-RED] [{"name":"build","conclusion":"failure"}]\n[CI-GATE-STEP] {"check":"build","job":"456","step":{"number":1,"name":"Set up job","conclusion":"failure"}}';
const CODE_DEFECT = '[CI-GATE-RED] job failed: https://github.com/o/r/actions/runs/123 ... AssertionError: expected 2 to equal 3';
type View = { databaseId: number; attempt: number; status: string; conclusion: string | null; headSha: string };

/** Card T1-RERUN: its first ship ends with `text` while GitHub reports run 123 at attempt `seen`; a view defaults to attempt `n` failed. */
function rig(t: TestContext, n: number, seen: unknown = n, text = TRANSIENT) {
  const fx = makeFixture({ config: { repository: 'o/r' } });
  t.after(() => fx.cleanup());
  writeCard(fx, { id: 'T1-RERUN', title: 'ci rerun attempt' });
  const goalId = goalForCards(fx, ['T1-RERUN']).id;
  const [card, g] = [fx.card('T1-RERUN'), () => fx.goal(goalId)];
  const ship = new InjectedShipPath(['ci-red', 'merged'], text);
  const views: string[] = [];
  let ghView: object | undefined;
  const gh = scriptedRunner({ 'gh run view 123 --repo o/r --json': () => (views.push('123'), seen === 'unreadable' ? { exitCode: 1 } : { stdout: JSON.stringify(ghView ?? { databaseId: 123, attempt: seen }) }) });
  // A new runner for every call reads only what the state directory holds: each call is a restart.
  const runner = () => new CardRunner({ ...fx.deps, shipPath: ship, runner: gh });
  const run = () => fx.store.getCardRun(goalId, 'T1-RERUN')!;
  const next = () => runner().next(g(), card, run());
  const r = runner().next(g(), card, fx.controller.ensureCardRun(g(), 'T1-RERUN'));
  runner().recordAttempt(g(), card, runner().next(g(), card, r.run).run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: candidateShaFor('T1-RERUN') });
  const shipped = next();
  const settle = (lookup?: () => View) => runner().ciReconcile(g(), card, run(), '123', lookup).state;
  const reconcile = (view: Partial<View>) => settle(() => ({ databaseId: 123, status: 'completed', conclusion: 'failure', headSha: run().candidate!.sha, attempt: n, ...view }));
  const reconcileGh = (view: object) => ((ghView = view), settle());
  const reruns = () => run().ci.reruns.map((x) => [x.runId, x.attempt, x.outcome]);
  return { fx, goalId, ship, views, run, next, settle, reconcile, reconcileGh, reruns, shipped };
}

for (const seen of [0, '2', 'unreadable']) {
  test(`acceptance 5: gh run view of run 123 gives ${seen === 'unreadable' ? 'exit 1' : `attempt ${JSON.stringify(seen)}`}, so the rerun is recorded from attempt 1 [R1]`, (t) => {
    assert.deepEqual(rig(t, 1, seen).reruns(), [['123', 1, 'requested']]);
  });
}

test('acceptance 6: a CI code defect records no rerun and reads no run attempt [R1]', (t) => {
  const r = rig(t, 1, 1, CODE_DEFECT);
  assert.deepEqual([r.shipped.directive.kind, r.reruns(), r.views.length], ['build', [], 0], r.shipped.directive.narration);
});

for (const n of [1, 2]) {
  test(`acceptance 1: run 123 at attempt ${n} records one rerun from attempt ${n} [R1]`, (t) => {
    const r = rig(t, n);
    assert.deepEqual([r.shipped.directive.kind, r.reruns(), r.ship.requests.length], ['ship', [['123', n, 'requested']], 1], r.shipped.directive.narration);
  });

  const stale: Array<[string, Partial<View>]> = [
    [`attempt ${n} failed, still the latest`, {}],
    [`attempt ${n + 1} of run 999`, { databaseId: 999, attempt: n + 1, conclusion: 'success' }],
    [`attempt ${n + 1} on another head`, { headSha: 'e'.repeat(40), attempt: n + 1, conclusion: 'success' }],
  ];
  for (const [what, view] of stale) {
    test(`acceptance 2: ${what} settles nothing, and card next waits on ci-rerun with no second ship [R2] [R3]`, (t) => {
      const r = rig(t, n);
      const before = r.run();
      assert.deepEqual([r.reconcile(view), r.run()], ['SHIP', before], 'the rerun stays requested and nothing is written');
      const out = r.next();
      assert.deepEqual([out.directive.kind === 'wait' && out.directive.on, r.ship.requests.length], ['ci-rerun', 1], out.directive.narration);
    });
  }

  test(`acceptance 3: attempt ${n + 1} queued then green settles the rerun once; attempt ${n + 1} red settles it as failure [R2] [R4]`, (t) => {
    const r = rig(t, n);
    assert.deepEqual([r.reconcile({ attempt: n + 1, status: 'queued', conclusion: null }), r.reruns()], ['WAIT', [['123', n, 'queued']]]);
    assert.deepEqual([r.reconcile({ attempt: n + 1, conclusion: 'success' }), r.reconcile({ attempt: n + 2 }), r.reruns()], ['SHIP', 'SHIP', [['123', n, 'success']]]);
    r.next();
    assert.equal(r.ship.requests.length, 2);
    const red = rig(t, n);
    assert.deepEqual([red.reconcile({ attempt: n + 1 }), red.reruns()], ['BUILD', [['123', n, 'failure']]]);
  });

  test(`acceptance 4: attempt ${n + 2} green seen first settles the rerun, the event naming both attempts; an earlier candidate's rerun settles as before [R2] [R5] [R6]`, (t) => {
    const r = rig(t, n);
    assert.deepEqual([r.reconcile({ attempt: n + 2, conclusion: 'success' }), r.reruns()], ['SHIP', [['123', n, 'success']]]);
    assert.deepEqual(r.fx.events(r.goalId).filter((e) => e.type === 'OPERATION_RECONCILED').map((e) => [e.data['attempt'], e.data['sourceAttempt']]), [[n + 2, n]]);
    const earlier = rig(t, n);
    earlier.fx.store.saveCardRun({ ...earlier.run(), ci: { reruns: earlier.run().ci.reruns.map((x) => ({ ...x, candidate: 'earlier' })) } });
    assert.deepEqual([earlier.reconcile({}), earlier.reruns()], ['BUILD', [['123', n, 'failure']]]);
  });

  for (const omit of ['databaseId', 'headSha', 'nothing']) {
    test(`R3 decision 1 F1: gh shows attempt ${n + 1} green with ${omit} left out, which ${omit === 'nothing' ? 'settles the rerun' : 'settles nothing'} [R2] [R3]`, (t) => {
      const r = rig(t, n);
      const full = { databaseId: 123, headSha: r.run().candidate!.sha, attempt: n + 1, status: 'completed', conclusion: 'success' };
      const view = Object.fromEntries(Object.entries(full).filter(([k]) => k !== omit));
      assert.deepEqual([r.reconcileGh(view), r.reruns()], ['SHIP', [['123', n, omit === 'nothing' ? 'success' : 'requested']]]);
    });
  }

  test(`R3 decision 1 F2: of two reconciles of attempt ${n + 1}, the one whose save is refused appends no event [R4] [R5]`, (t) => {
    const r = rig(t, n);
    const red = { databaseId: 123, headSha: r.run().candidate!.sha, attempt: n + 1, status: 'completed', conclusion: 'failure' };
    assert.throws(() => r.settle(() => (r.reconcile({ attempt: n + 1, conclusion: 'success' }), red)), /changed since it was read/);
    assert.deepEqual([r.reruns(), r.fx.events(r.goalId).filter((e) => e.type === 'OPERATION_RECONCILED').map((e) => e.data['outcome'])], [[['123', n, 'success']], ['success']]);
  });

  test(`R3 decision 2 F3: an event append that fails after the settling save stays owed, and a later reconcile appends it once [R4] [R5]`, (t) => {
    const r = rig(t, n);
    const original = Journal.prototype.append;
    const append = t.mock.method(Journal.prototype, 'append', function (this: Journal, e: Parameters<Journal['append']>[0]) {
      if (e.type === 'OPERATION_RECONCILED') throw new Error('EIO: injected');
      return original.call(this, e);
    });
    assert.throws(() => r.reconcile({ attempt: n + 1, conclusion: 'success' }), /EIO: injected/);
    append.mock.restore();
    assert.deepEqual([r.reconcile({ attempt: n + 1, conclusion: 'success' }), r.reconcile({ attempt: n + 1, conclusion: 'success' }), r.reruns()], ['SHIP', 'SHIP', [['123', n, 'success']]]);
    assert.deepEqual(r.fx.events(r.goalId).filter((e) => e.type === 'OPERATION_RECONCILED').map((e) => [e.data['outcome'], e.data['attempt'], e.data['sourceAttempt']]), [['success', n + 1, n]]);
  });
}

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { makeFixture, writeCard, goalForCards, candidateShaFor, actorA, T0, type Fixture } from './_harness.ts';
import type { ShipOutcomeClass, ShipPath, ShipRequest, ShipResult } from '../../src/delivery/ship.ts';
import { FencedError } from '../../src/coordination/lease.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import type { CardRun, OperationRecord, Verdict } from '../../src/core/types.ts';

// Card T0-SHIP-CI-WAIT-RESUME: card next on a CI WAIT calls resumeCi on the retained PR through ship's checks, with no review step.
const CARD = 'T1-A';
// Every file under `dir` with its content: a record added, removed or changed shows as a difference.
const files = (dir: string): Record<string, string> =>
  existsSync(dir) ? Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => [path.relative(dir, path.join(e.parentPath, e.name)), readFileSync(path.join(e.parentPath, e.name), 'utf8')])) : {};
const scripted = (outcome: ShipOutcomeClass): ShipResult => ({ outcome, receipt: { command: 'scripted', args: [], cwd: '', exitCode: outcome === 'merged' ? 0 : 1, signal: null, timedOut: false, stdout: outcome === 'merged' ? '[SAGA-DONE] merged' : outcome, stderr: '', startedAt: T0, finishedAt: T0, durationMs: 0, outputSha256: '' }, sentinels: [], detail: `scripted ${outcome}` });
type Rig = { fx: Fixture; goalId: string; ship: ShipPath; calls: Array<[string, ShipRequest, number?]>; script: { result: ShipOutcomeClass | Error; verdict?: Verdict }; earlier: OperationRecord; ciWait?: CardRun['ciWait'] };
/** In a new fixture: a card built to a ready candidate, an earlier ship that recorded an R3 pass and failed its merge, then a `ciWait` for PR 42 unless `wait` is false. */
function withResume(wait: boolean, body: (rig: Rig) => void): void {
  const fx = makeFixture({ actor: actorA });
  try {
    writeCard(fx, { id: CARD, title: 'a' });
    const goalId = goalForCards(fx, [CARD]).id;
    const calls: Rig['calls'] = [];
    const script: Rig['script'] = { result: 'merge-failed', verdict: { verdict: 'pass', reasons: [], sha: candidateShaFor(CARD) } };
    // A scripted Error is thrown as it is (assert.fail throws an Error argument unchanged).
    const answer = (): ShipResult => (script.result instanceof Error ? assert.fail(script.result) : scripted(script.result));
    const ship: ShipPath = { name: 'recording', ship: (req) => (calls.push(['ship', req]), answer()), resumeCi: (req, pr) => (calls.push(['resumeCi', req, pr]), answer()), readVerdict: () => (script.verdict ? { verdict: script.verdict } : {}), readMergeToken: () => undefined };
    const runner = fx.runner(ship);
    const r = runner.next(fx.goal(goalId), fx.card(CARD), runner.next(fx.goal(goalId), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goalId), CARD)).run);
    const built = runner.recordAttempt(fx.goal(goalId), fx.card(CARD), r.run, { outcome: 'success', dodReceipt: `dod:${CARD}`, redReceipt: `red:${CARD}`, candidateSha: candidateShaFor(CARD) });
    runner.next(fx.goal(goalId), fx.card(CARD), built);
    const [earlier] = fx.ops.list({ cardId: CARD });
    assert.deepEqual([calls.map((c) => c[0]), earlier?.status, fx.store.getCardRun(goalId, CARD)!.review.invocations.map((i) => i.outcome)], [['ship'], 'failed', ['pass']], 'an earlier ship with a failed merge operation and an R3 pass');
    calls.length = 0;
    const ciWait = wait ? { pr: 42, candidateSha: built.candidate!.sha, candidateDigest: built.candidate!.digest, base: 'main', ownerGeneration: built.ownerGeneration! } : undefined;
    fx.store.saveCardRun({ ...fx.store.getCardRun(goalId, CARD)!, state: 'BUILD', stop: undefined, blocker: undefined, ...(ciWait ? { ciWait } : {}) });
    body({ fx, goalId, ship, calls, script, earlier: earlier!, ciWait });
  } finally {
    setActorForTests(actorA);
    fx.cleanup();
  }
}

const stored = (rig: Rig) => rig.fx.store.getCardRun(rig.goalId, CARD)!;
const fresh = (rig: Rig) => rig.fx.ops.list({ cardId: CARD }).filter((o) => o.id !== rig.earlier.id);
/** One card next with `result` scripted; unless `ship` is set, the review ledger and the review queue records are those before the call (R4). */
function cardNext(rig: Rig, result: ShipOutcomeClass | Error, ship = false): { directive?: ReturnType<ReturnType<Fixture['runner']>['next']>['directive']; error?: unknown } {
  rig.script.result = result;
  const before = [stored(rig).review, files(rig.fx.paths.reviewQueue)];
  const out = ((): ReturnType<typeof cardNext> => { try { return { directive: rig.fx.runner(rig.ship).next(rig.fx.goal(rig.goalId), rig.fx.card(CARD), stored(rig)).directive }; } catch (error) { return { error }; } })();
  if (!ship) assert.deepEqual([stored(rig).review, files(rig.fx.paths.reviewQueue)], before, 'the review ledger and the review queue records are unchanged');
  return out;
}

test('acceptance 2: merged: one resumeCi call on PR 42, directive close, no ciWait, one new ci and merge operation, one CARD_STATE BUILD to CLOSE [R2] [R3] [R4] [R6] [R7] [R9]', () => withResume(true, (rig) => {
  const start = rig.fx.events(rig.goalId).length;
  const { directive } = cardNext(rig, 'merged');
  assert.deepEqual([directive?.kind, rig.calls, stored(rig).ciWait, rig.fx.events(rig.goalId).slice(start).filter((e) => e.type === 'CARD_STATE').map((e) => [e.data['from'], e.data['to']])], ['close', [['resumeCi', { cardId: CARD, base: 'main', mode: 'remote', candidateSha: candidateShaFor(CARD), mergeBy: stored(rig).deadline }, 42]], undefined, [['BUILD', 'CLOSE']]], directive?.narration);
  assert.deepEqual([fresh(rig).map((o) => [o.kind, o.effects, o.status]), rig.fx.ops.get(rig.earlier.id)], [[['merge', ['ci', 'merge'], 'succeeded']], rig.earlier], 'one new ci and merge operation; the earlier one unchanged');
}));

for (const [outcome, verdict] of [['review-blocked', { verdict: 'block', reasons: ['[defect] x'], sha: candidateShaFor(CARD) }], ['review-no-verdict', undefined]] as const) {
  test(`acceptance 3: ${outcome} with the verdict file ${verdict ? 'a block' : 'removed'}: STOP review naming it, the operation failed, ciWait kept [R4] [R5]`, () => withResume(true, (rig) => {
    rig.script.verdict = verdict && { ...verdict, reasons: [...verdict.reasons] };
    const { directive } = cardNext(rig, outcome);
    const stop = directive?.kind === 'stop' ? directive.stop : undefined;
    assert.deepEqual([stop?.reason, stop?.detail.includes(outcome), stored(rig).state, stored(rig).ciWait, fresh(rig).map((o) => o.status)], ['review', true, 'STOP', rig.ciWait, ['failed']], stop?.detail ?? directive?.narration);
  }));
}

test('acceptance 4: ci-timeout gives the state, stop reason and operation status of a ship, with ciWait kept [R4] [R6] [R7]', () => {
  const outcome = (rig: Rig) => [stored(rig).state, stored(rig).stop?.reason, fresh(rig).map((o) => o.status)];
  let twin: unknown[] = [];
  withResume(false, (rig) => (cardNext(rig, 'ci-timeout', true), (twin = [rig.calls.map((c) => c[0]), ...outcome(rig)])));
  withResume(true, (rig) => (cardNext(rig, 'ci-timeout'), assert.deepEqual([twin, rig.calls.map((c) => c[0]), ...outcome(rig), stored(rig).ciWait], [[['ship'], ...twin.slice(1)], ['resumeCi'], ...twin.slice(1), rig.ciWait])));
});

test('acceptance 5: a fence that throws FencedError once stores STOP ownership, with no new operation and no call [R1] [R2] [R4]', () => withResume(true, (rig) => {
  const real = rig.fx.leases.fence.bind(rig.fx.leases);
  let armed = true;
  rig.fx.leases.fence = ((...args: Parameters<typeof real>) => (armed ? ((armed = false), assert.fail(new FencedError(args[0], args[1], 'taken over'))) : real(...args))) as typeof real;
  cardNext(rig, 'merged');
  assert.deepEqual([stored(rig).state, stored(rig).stop?.reason, fresh(rig), rig.calls, armed], ['STOP', 'ownership', [], [], false]);
}));

test('acceptance 6: an unissued merge intent of the same card, target, digest and generation is reused, with no second intent [R2] [R4]', () => withResume(true, (rig) => {
  const seeded = rig.fx.ops.recordIntent({ kind: 'merge', goalId: rig.goalId, cardId: CARD, target: 'main', candidateDigest: rig.ciWait!.candidateDigest, ownerGeneration: rig.ciWait!.ownerGeneration, timeoutMs: 60_000, effects: ['ci', 'merge'] }, T0);
  cardNext(rig, 'merged');
  assert.deepEqual([rig.calls.map((c) => c[0]), fresh(rig).map((o) => [o.id, o.status])], [['resumeCi'], [[seeded.id, 'succeeded']]]);
}));

test('acceptance 7: a resumeCi that throws is rethrown, its operation UNKNOWN with the result journaled, ciWait kept [R4] [R8]', () => withResume(true, (rig) => {
  const thrown = new Error('resume threw');
  const { error } = cardNext(rig, thrown);
  const [op] = fresh(rig);
  assert.deepEqual([error, op?.status, rig.fx.events(rig.goalId).filter((e) => e.type === 'OPERATION_RESULT' && e.data['operationId'] === op?.id).map((e) => [e.data['status'], e.data['outcome']]), stored(rig).ciWait], [thrown, 'UNKNOWN', [['UNKNOWN', 'ship-threw']], rig.ciWait]);
}));

// Card T0-SHIP-CI-WAIT-RESULTS: a resume result other than ci-timeout or a review refusal removes ciWait and stores what a ship of it stores.
const CODE_DEFECT = '[CI-GATE-RED] job failed: https://github.com/o/r/actions/runs/777 ... AssertionError: expected 2 to equal 3';
const TRANSIENT = '[CI-GATE-LOG] actions/runs/12345/job/456\nError: read ECONNRESET while fetching artifact\n[CI-GATE-RED] [{"name":"build","conclusion":"failure"}]\n[CI-GATE-STEP] {"check":"build","job":"456","step":{"number":1,"name":"Set up job","conclusion":"failure"}}';
const shipped = (outcome: ShipOutcomeClass, extra: Partial<ShipResult> = {}, stdout?: string): ShipResult => {
  const result = scripted(outcome);
  return { ...result, ...extra, receipt: { ...result.receipt, stdout: stdout ?? result.receipt.stdout } };
};
type Side = { directive: ReturnType<ReturnType<Fixture['runner']>['next']>['directive']; ciWait: unknown; mergeVerified?: boolean; status: string[]; record: unknown; events: unknown };
/**
 * `result` from a ship of the twin fixture (no `ciWait`) and from a resume on PR 42, with the same goal id (randomUUID counts from 1
 * in each fixture). The record and the new events (the twin's REVIEW_REQUESTED and REVIEW_ADMITTED left out) are normalised:
 * `updatedAt` and `ciWait` dropped, operation ids and owed-event keys (and the ids and fields that embed them) and the temporary
 * path replaced. `github`: shipPath github, no merge token, and a `gh pr view 42` that fails.
 */
function twinOf(t: TestContext, result: ShipResult, github: boolean): { twin: Side; resume: Side } {
  let n = 0;
  t.mock.method(crypto, 'randomUUID', () => `${(++n).toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`);
  syncBuiltinESMExports();
  const side = (wait: boolean): Side => {
    n = 0;
    let out: Side | undefined;
    withResume(wait, (rig) => {
      const start = rig.fx.events(rig.goalId).length;
      rig.ship.ship = (req) => (rig.calls.push(['ship', req]), result);
      rig.ship.resumeCi = (req, pr) => (rig.calls.push(['resumeCi', req, pr]), result);
      if (github) mkdirSync(stored(rig).worktree!, { recursive: true });
      const runner = github ? new CardRunner({ ...rig.fx.deps, config: { ...rig.fx.config, shipPath: 'github', repository: 'o/r' }, shipPath: rig.ship, runner: scriptedRunner({ 'gh pr view 42': { exitCode: 1, stderr: 'HTTP 502' } }) }) : rig.fx.runner(rig.ship);
      const directive = runner.next(rig.fx.goal(rig.goalId), rig.fx.card(CARD), stored(rig)).directive;
      const tmp = JSON.stringify(rig.fx.tmp).slice(1, -1);
      const norm = (value: unknown): unknown => JSON.parse(JSON.stringify(value, (k, v: unknown) => (k === 'updatedAt' || k === 'ciWait' ? undefined : v)).split(tmp).join('<tmp>').replace(/op-\d{14}-[0-9a-f]{8}/g, '<op>').replace(/[0-9a-f]{8}-0000-4000-8000-0{12}/g, '<key>'));
      const events = rig.fx.events(rig.goalId).slice(start).filter((e) => e.type !== 'REVIEW_REQUESTED' && e.type !== 'REVIEW_ADMITTED');
      assert.deepEqual(rig.calls.map((c) => c[0]), [wait ? 'resumeCi' : 'ship']);
      out = { directive, ciWait: stored(rig).ciWait, mergeVerified: stored(rig).mergeVerified, status: fresh(rig).map((o) => o.status), record: norm(stored(rig)), events: norm(events.map((e) => [e.type, e.data])) };
    });
    return out!;
  };
  try {
    return { twin: side(false), resume: side(true) };
  } finally {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  }
}

for (const [row, result, github, ciClass] of [
  ['effect-unknown', shipped('effect-unknown'), false, undefined],
  ['merge-unconfirmed under shipPath github, no merge token and a PR view that fails', shipped('merge-unconfirmed', { prNumber: 42 }), true, undefined],
  ['ci-red of class code-defect', shipped('ci-red', {}, CODE_DEFECT), false, 'code-defect'],
  ['ci-red of class transient', shipped('ci-red', {}, TRANSIENT), false, 'transient'],
] as const) {
  test(`acceptance 1: ${row}: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]`, (t) => {
    const { twin, resume } = twinOf(t, result, github);
    const classOf = (side: Side) => (side.events as Array<[string, Record<string, unknown>]>).find(([type]) => type === 'CI_CLASSIFIED')?.[1]['class'];
    assert.deepEqual([classOf(twin), resume.ciWait, resume.status, resume.record, resume.events], [ciClass, undefined, twin.status, twin.record, twin.events]);
  });
}

test('acceptance 2: merge-unconfirmed on the github path: directive wait on merge-verify, mergeVerified false, the operation UNKNOWN [R2]', (t) => {
  const { resume } = twinOf(t, shipped('merge-unconfirmed', { prNumber: 42 }), true);
  assert.deepEqual([resume.directive.kind, resume.directive.kind === 'wait' && resume.directive.on.startsWith('merge-verify:'), resume.mergeVerified, resume.status], ['wait', true, false, ['UNKNOWN']], resume.directive.narration);
});

test('acceptance 4 (guard sweep G1): only a resume removes ciWait; a ship result keeps one bound to another candidate [R1]', () => withResume(true, (rig) => {
  const stale = { ...rig.ciWait!, candidateSha: 'sha-other' };
  rig.fx.store.saveCardRun({ ...stored(rig), ciWait: stale });
  cardNext(rig, 'effect-unknown', true);
  assert.deepEqual([rig.calls.map((c) => c[0]), stored(rig).state, stored(rig).ciWait], [['ship'], 'WAIT', stale]);
}));

test('acceptance 3: pr-failed (the retained PR refused): STOP, the operation failed, no ciWait [R1]', () => withResume(true, (rig) => {
  const { directive } = cardNext(rig, 'pr-failed');
  assert.deepEqual([directive?.kind, stored(rig).state, fresh(rig).map((o) => o.status), stored(rig).ciWait], ['stop', 'STOP', ['failed'], undefined], directive?.narration);
}));

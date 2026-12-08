import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, candidateShaFor, actorA, T0 } from './_harness.ts';
import type { ShipOutcomeClass, ShipPath, ShipRequest, ShipResult } from '../../src/delivery/ship.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import { selectCardState } from '../../src/core/card-machine.ts';

// Card T0-SHIP-CI-WAIT-EXTEND (issue 934): a CI WAIT stopped for time keeps its checkpoint; `aidlc goal extend` re-admits the
// run, and the next `card next` resumes the wait on the same PR through `resumeCi`, with no new ship. The stop names that path.
const CARD = 'T1-A';
const result = (outcome: ShipOutcomeClass): ShipResult => ({ outcome, receipt: { command: 'scripted', args: [], cwd: '', exitCode: outcome === 'merged' ? 0 : 1, signal: null, timedOut: false, stdout: outcome === 'merged' ? '[SAGA-DONE] merged' : outcome, stderr: '', startedAt: T0, finishedAt: T0, durationMs: 0, outputSha256: '' }, sentinels: [], detail: `scripted ${outcome}` });

const NEXT_42 = 'hand off with PR 42 and its CI wait; an extension must be explicit and recorded (aidlc goal extend), then `aidlc card next` resumes the checks of PR 42 with no new push';
const base = { deadline: T0, now: T0, unknownOperations: [], prepared: true, mergeVerified: false, closureComplete: false, reviewBlockPending: false, reviewExhausted: false, buildIncomplete: false, candidateReady: true, ownershipCurrent: true };

test('the deadline stop of a CI WAIT names goal extend and its PR; without a CI wait the next action is unchanged [R4] [R5]', () => {
  assert.deepEqual([selectCardState({ ...base, ciWait: 42 }).stop?.nextAction, selectCardState(base).stop?.nextAction], [NEXT_42, 'hand off with the existing branch/PR and evidence; an extension must be explicit and recorded']);
});

test('a CI WAIT stopped for time resumes on its PR after goal extend [R1] [R2] [R3]', () => {
  const fx = makeFixture({ actor: actorA });
  try {
    writeCard(fx, { id: CARD, title: 'a' });
    const goalId = goalForCards(fx, [CARD]).id;
    const calls: Array<[string, ShipRequest, number?]> = [];
    let outcome: ShipOutcomeClass = 'merge-failed';
    const ship: ShipPath = { name: 'recording', ship: (req) => (calls.push(['ship', req]), result(outcome)), resumeCi: (req, pr) => (calls.push(['resumeCi', req, pr]), result(outcome)), readVerdict: () => ({ verdict: { verdict: 'pass', reasons: [], sha: candidateShaFor(CARD) } }), readMergeToken: () => undefined };
    const next = () => fx.runner(ship).next(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!).directive;
    const runner = fx.runner(ship);
    const r = runner.next(fx.goal(goalId), fx.card(CARD), runner.next(fx.goal(goalId), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goalId), CARD)).run);
    const built = runner.recordAttempt(fx.goal(goalId), fx.card(CARD), r.run, { outcome: 'success', dodReceipt: `dod:${CARD}`, redReceipt: `red:${CARD}`, candidateSha: candidateShaFor(CARD) });
    runner.next(fx.goal(goalId), fx.card(CARD), built);
    const ciWait = { pr: 42, candidateSha: built.candidate!.sha, candidateDigest: built.candidate!.digest, base: 'main', ownerGeneration: built.ownerGeneration! };
    fx.store.saveCardRun({ ...fx.store.getCardRun(goalId, CARD)!, state: 'BUILD', stop: undefined, blocker: undefined, ciWait });
    calls.length = 0;
    fx.clock.now = new Date(Date.parse(fx.store.getCardRun(goalId, CARD)!.deadline) + 1000).toISOString();
    const stopped = next();
    const stop = fx.store.getCardRun(goalId, CARD)!.stop;
    assert.deepEqual([stopped?.kind, stop?.reason, stop?.nextAction, fx.store.getCardRun(goalId, CARD)!.ciWait, calls.length], ['stop', 'time', NEXT_42, ciWait, 0], 'R1 R4: STOP/time naming goal extend and PR 42, ciWait kept, no ship or resumeCi call');
    const until = new Date(Date.parse(fx.clock.now) + 3_600_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
    fx.controller.extendDeadline(goalId, 'owner', until, 'CI turned green');
    const readmitted = fx.store.getCardRun(goalId, CARD)!;
    assert.deepEqual([readmitted.state, readmitted.stop, readmitted.deadline, readmitted.ciWait], ['BUILD', undefined, until, ciWait], 'R2: re-admitted with the new deadline and the checkpoint');
    outcome = 'merged';
    const closed = next();
    assert.deepEqual([closed?.kind, calls.map(([kind, req, pr]) => [kind, pr, req.mergeBy]), fx.store.getCardRun(goalId, CARD)!.ciWait], ['close', [['resumeCi', 42, until]], undefined], 'R3: one resumeCi on PR 42 bounded by the new deadline, no ship, CLOSE');
  } finally {
    setActorForTests(actorA);
    fx.cleanup();
  }
});

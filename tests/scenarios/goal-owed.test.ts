// Card T1-GOAL-OWED (issue 300): a goal write and its event survive a failure of either, and the recovery leaves each event once.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import fs, { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, driveCardToDone, actorB, type Fixture } from './_harness.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { verifyAudit } from '../../src/audit/verifier.ts';
import { DEFAULT_LEASE_TTL_MS } from '../../src/coordination/lease.ts';
import { makeStop } from '../../src/core/stop.ts';
import { HOUR_MS, MAX_INTEGRATION_REPAIR_CYCLES, MAX_PLANNING_INVOCATIONS, ReleaseAttempt, type Goal } from '../../src/core/types.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { GoalController } from '../../src/loop/controller.ts';
import type { ReportInput } from '../../src/loop/directive.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import { GoalStore } from '../../src/state/goal-store.ts';

const CARD = 'T1-A';
const LATER = '2026-12-31T00:00:00.000Z';

/**
 * The calls of one command on one goal, in order: `record 1`, `append GOAL_STATE 1` and so on, the number counting the calls of that
 * name. The call named `fail` throws before it takes effect.
 */
const watch: { goal?: string; journal?: string; calls: string[]; fail?: string } = { calls: [] };
/** Another command: `run` is called once, right after the next read of the file `at`. */
const overlap: { at?: string; run?: () => void } = {};
const real = { append: fs.appendFileSync, rename: fs.renameSync, read: fs.readFileSync };
function called(name: string): void {
  const call = `${name} ${watch.calls.filter((c) => c.startsWith(`${name} `)).length + 1}`;
  watch.calls.push(call);
  if (call === watch.fail) throw Object.assign(new Error('EIO: injected'), { code: 'EIO' });
}
before(() => {
  const target = fs as unknown as Record<string, unknown>;
  target['appendFileSync'] = (...args: Parameters<typeof fs.appendFileSync>) => {
    if (watch.journal && path.resolve(String(args[0])) === watch.journal) called(`append ${(JSON.parse(String(args[1])) as { type: string }).type}`);
    return real.append(...args);
  };
  target['renameSync'] = (from: fs.PathLike, to: fs.PathLike) => {
    if (watch.goal && path.resolve(String(to)) === watch.goal) called('record');
    return real.rename(from, to);
  };
  target['readFileSync'] = (...args: Parameters<typeof fs.readFileSync>) => {
    const out = real.read(...args);
    if (overlap.at && typeof args[0] === 'string' && path.resolve(args[0]) === path.resolve(overlap.at)) {
      overlap.at = undefined;
      overlap.run!();
    }
    return out;
  };
  syncBuiltinESMExports();
});
after(() => {
  Object.assign(fs, { appendFileSync: real.append, renameSync: real.rename, readFileSync: real.read });
  syncBuiltinESMExports();
  setActorForTests(undefined);
});

const journalFile = (fx: Fixture, id: string) => path.resolve(fx.paths.journal, `${id}.jsonl`);
/** Runs `act` with the call `fail` failing, and returns its calls and its error. */
function watched(fx: Fixture, id: string, act: () => void, fail?: string): { calls: string[]; error?: Error } {
  Object.assign(watch, { goal: path.resolve(fx.store.goalFile(id)), journal: journalFile(fx, id), calls: [], fail });
  try {
    act();
    return { calls: watch.calls };
  } catch (err) {
    return { calls: watch.calls, error: err as Error };
  } finally {
    Object.assign(watch, { goal: undefined, journal: undefined, fail: undefined });
  }
}

const report = (fx: Fixture, id: string, result: ReportInput['result'], data: Record<string, unknown> = {}, extra: Partial<ReportInput> = {}) => void fx.controller.report({ goalId: id, generation: 0, result, data, ...extra });
const cancel = (fx: Fixture, id: string) => report(fx, id, 'cancel', { detail: 'stopped by the user' });
const resume = (fx: Fixture, id: string) => report(fx, id, 'resume', { reason: 'the owner continues' });
const extend = (fx: Fixture, id: string) => void fx.controller.extendDeadline(id, 'the owner', LATER, 'more time');
const next = (fx: Fixture, id: string) => void fx.controller.next(id);

/** A one-card goal in RUN. */
function running(fx: Fixture, options: Parameters<typeof goalForCards>[2] = {}): Goal {
  writeCard(fx, { id: CARD, title: 'a', allowPaths: ['src/a.ts'] });
  return goalForCards(fx, [CARD], options);
}
const at = (state: Goal['state']) => (fx: Fixture) => fx.store.saveGoal({ ...running(fx), state });
function cancelled(fx: Fixture): Goal {
  const g = running(fx);
  cancel(fx, g.id);
  return fx.goal(g.id);
}
function stoppedForTime(fx: Fixture): Goal {
  const g = running(fx);
  fx.advance(4 * HOUR_MS);
  assert.equal(fx.controller.next(g.id).kind, 'stop');
  return fx.goal(g.id);
}
/** In `state`, with its card closed. */
const closed = (state: Goal['state']) => (fx: Fixture) => {
  const g = running(fx);
  driveCardToDone(fx, g.id, CARD);
  return fx.store.saveGoal({ ...fx.goal(g.id), state, ...(state === 'CLOSE' ? { stages: { ...g.stages, development: 'pass' as const } } : {}) });
};
const planning = (fx: Fixture) => fx.controller.createGoal({ text: 'build the hello feature', source: 'natural-language', affectedSurfaces: [], explicitSize: 'T1' });
function withRun(fx: Fixture): Goal {
  const g = running(fx);
  fx.controller.ensureCardRun(g, CARD);
  return g;
}
/** In WAIT, with a card in BUILD whose deadline an extension moves. */
function waiting(fx: Fixture): Goal {
  const g = withRun(fx);
  fx.store.updateCardRun(g.id, CARD, (r) => ({ ...r!, state: 'BUILD' }));
  return fx.store.saveGoal({ ...fx.goal(g.id), state: 'WAIT' });
}
/** In DELIVER, with a release attempt. */
function delivering(fx: Fixture): Goal {
  const g = running(fx, { target: 'staging' });
  fx.store.saveRelease(ReleaseAttempt.parse({ id: `rel-${g.id}-1`, goalId: g.id, generation: 0, target: 'staging', state: 'PREPARE', startedAt: fx.now(), deadline: LATER, updatedAt: fx.now() }));
  return fx.store.saveGoal({ ...fx.goal(g.id), state: 'DELIVER', stages: { ...g.stages, development: 'pass' } });
}
/** Stopped for time by a card that is stopped for time, inside the goal deadline (the case of deadline.test.ts:230). */
function stoppedByCard(fx: Fixture): Goal {
  const g = running(fx);
  const run = fx.controller.ensureCardRun(g, CARD);
  fx.store.saveCardRun({ ...run, state: 'STOP', stop: makeStop('time', 'card deadline passed', 'extend the deadline', { at: fx.now(), global: false }) });
  assert.equal(fx.controller.next(g.id).kind, 'stop');
  return fx.goal(g.id);
}

/** The goal record and the goal events, without what differs between two fixtures (ids, the repository path, real times) and without the marks of a recovery. */
function view(fx: Fixture, id: string): unknown {
  const { updatedAt: _u, repository: _r, ...record } = fx.goal(id);
  const events = fx.events(id).filter((e) => /^(GOAL_|PLAN_)/.test(e.type) || ['CARDS_PROJECTED', 'AUTHORIZATION_GRANTED'].includes(e.type) || (e.type === 'NOTE' && e.data['extension']));
  const ops = fx.ops.list({ goalId: id }).map((o) => o.id);
  let text = JSON.stringify({ record, events: events.map(({ type, generation, data: { eventKey: _k, completed: _c, ...data } }) => [type, generation, data]) }).replaceAll(id, 'G').replaceAll(fx.repo.key, 'R').replace(/-r(\d+)-[0-9a-f]{4}"/g, '-r$1"');
  for (const op of ops) text = text.replaceAll(op, 'OP');
  return JSON.parse(text);
}
/** The chain of the goal journal and what `aidlc audit verify` counts after a terminal disposition; no two events carry one key. */
function assertSound(fx: Fixture, id: string, where: string): void {
  const journal = fx.journal(id);
  assert.deepEqual(journal.verify().problems, [], where);
  assert.deepEqual(verifyAudit({ goalId: id, journal, operations: fx.ops, now: fx.now() }).findings.filter((f) => ['WORK_AFTER_TERMINAL', 'JOURNAL_CHAIN'].includes(f.code)), [], where);
  const keys = journal.readAll().map((e) => e.data['eventKey']).filter(Boolean);
  assert.equal(new Set(keys).size, keys.length, `${where}: an event key twice`);
}

type Act = (fx: Fixture, id: string) => void;
/** `faults`: each call of the command that can fail, with its recovery: `next`, or `again` for the same command. */
type Row = [name: string, setup: (fx: Fixture) => Goal, act: Act, faults: Record<string, 'next' | 'again'>];

/** Fails each call of each row in turn, and compares the recovered goal with a twin whose command did not fail, followed by `aidlc next` when that is the recovery (R4). */
function checkRows(rows: Row[]): void {
  for (const [name, setup, act, faults] of rows) {
    const twin = makeFixture();
    try {
      const whole = setup(twin);
      const { calls, error } = watched(twin, whole.id, () => act(twin, whole.id));
      assert.equal(error, undefined, name);
      const again = view(twin, whole.id);
      next(twin, whole.id);
      const expected = { again, next: view(twin, whole.id) };
      for (const [fail, recovery] of Object.entries(faults)) {
        const where = `${name}, ${fail} fails, ${recovery}`;
        const fx = makeFixture();
        try {
          const { id } = setup(fx);
          assert.match(watched(fx, id, () => act(fx, id), fail).error?.message ?? 'no error', /EIO: injected/, where);
          assertSound(fx, id, `${where}: before the recovery`);
          if (recovery === 'again') act(fx, id);
          else next(fx, id);
          assert.deepEqual(view(fx, id), expected[recovery], where);
          assertSound(fx, id, where);
          // The goal goes on: a card it admits is dispatched, and nothing is appended twice later.
          if (!fx.goal(id).terminal && fx.controller.next(id).kind === 'run-card') {
            fx.controller.ensureCardRun(fx.goal(id), CARD);
            assert.equal(fx.events(id).at(-1)!.type, 'CARD_DISPATCHED', where);
          }
          const events = fx.events(id).length;
          next(fx, id);
          assert.equal(fx.events(id).length, events, `${where}: a further next appends nothing`);
          assertSound(fx, id, `${where}: after a dispatch`);
        } finally {
          fx.cleanup();
        }
      }
      assert.deepEqual([...calls].sort(), Object.keys(faults).sort(), `${name}: every call is failed`);
    } finally {
      setActorForTests(undefined);
      twin.cleanup();
    }
  }
}

const STOPPED = { 'record 1': 'again', 'append GOAL_STOPPED 1': 'next' } as const;

test('T1-GOAL-OWED acceptance 1 and 2: an owner act survives a failure of its event or of its record, and the recovery leaves each event once [R1] [R2] [R3] [R4] [R5]', () => {
  checkRows([
    ['a cancellation', running, cancel, STOPPED],
    ['an extension of a running goal', running, extend, { 'record 1': 'again', 'append NOTE 1': 'next' }],
    ['an extension of a goal in WAIT whose card is merged', closed('WAIT'), extend, { 'record 1': 'again', 'append NOTE 1': 'next' }],
    ['an extension that moves a card deadline', waiting, extend, { 'record 1': 'again', 'append NOTE 1': 'next', 'append NOTE 2': 'next' }],
    ['an extension of a time stop', stoppedForTime, extend, { 'append NOTE 1': 'again', 'append GOAL_STATE 1': 'again', 'record 1': 'again' }],
    ['a resume', cancelled, resume, { 'append GOAL_TAKEOVER 1': 'again', 'record 1': 'again', 'record 2': 'next', 'append GOAL_STATE 1': 'next' }],
    ['a resume that carries a revision', cancelled, (fx, id) => report(fx, id, 'resume', { reason: 'again', text: 'print hello twice', cards: [CARD] }), { 'append GOAL_TAKEOVER 1': 'again', 'append GOAL_REVISED 1': 'again', 'record 1': 'again', 'record 2': 'next', 'append GOAL_STATE 1': 'next' }],
    ['a resume whose derived stop follows', stoppedByCard, resume, { 'append GOAL_TAKEOVER 1': 'again', 'record 1': 'again', 'record 2': 'next', 'append GOAL_STATE 1': 'next', 'record 3': 'next', 'append GOAL_STOPPED 1': 'next' }],
    ['a revision', running, (fx, id) => report(fx, id, 'revision', { text: 'print hello twice' }), { 'record 1': 'again', 'append GOAL_REVISED 1': 'next' }],
    ['an approval', running, (fx, id) => report(fx, id, 'approved', { kind: 'development', by: 'a lead' }), { 'record 1': 'again', 'append AUTHORIZATION_GRANTED 1': 'next' }],
    ['a rejection', at('CARDS'), (fx, id) => report(fx, id, 'rejected', { detail: 'no' }), STOPPED],
  ]);
});

test('T1-GOAL-OWED acceptance 1 and 2: each result of aidlc report survives the same failures [R1] [R3] [R4] [R5]', () => {
  const release: Act = (fx, id) => report(fx, id, 'release-result', {}, { attemptId: `rel-${id}-1` });
  const deliveringAt = (fields: Partial<ReleaseAttempt>) => (fx: Fixture): Goal => {
    const g = delivering(fx);
    fx.store.saveRelease(ReleaseAttempt.parse({ ...fx.store.getRelease(`rel-${g.id}-1`)!, ...fields }));
    return g;
  };
  const arcFailed: Act = (fx, id) => report(fx, id, 'arc-failed', { repairCards: ['T1-FIX'], detail: 'the flow fails' });
  const repairable = (fx: Fixture) => {
    writeCard(fx, { id: 'T1-FIX', title: 'fix', allowPaths: ['src/fix.ts'] });
    return at('VERIFY_ARC')(fx);
  };
  checkRows([
    ['intent-accepted', planning, (fx, id) => report(fx, id, 'intent-accepted', { by: 'the owner' }), { 'record 1': 'again', 'append PLAN_ACCEPTED 1': 'next' }],
    ['plan-produced', planning, (fx, id) => report(fx, id, 'plan-produced', { planRef: 'plans/a.md' }), { 'record 1': 'again', 'append PLAN_INVOKED 1': 'next' }],
    ['plan-failed', planning, (fx, id) => report(fx, id, 'plan-failed', { detail: 'no' }), { 'record 1': 'again', 'append PLAN_INVOKED 1': 'next' }],
    ['cards-projected', at('PLAN'), (fx, id) => report(fx, id, 'cards-projected', { cards: [CARD] }), { 'record 1': 'again', 'append CARDS_PROJECTED 1': 'next', 'record 2': 'next', 'append GOAL_STATE 1': 'next' }],
    ['card-result', withRun, (fx, id) => report(fx, id, 'card-result', { state: 'BUILD' }, { cardId: CARD }), { 'record 1': 'again', 'append CARD_RESULT 1': 'next', 'record 2': 'next' }],
    ['arc-verified', closed('VERIFY_ARC'), (fx, id) => report(fx, id, 'arc-verified', { evidence: 'the flow runs' }), { 'record 1': 'again', 'append GOAL_STATE 1': 'next', 'record 2': 'next', 'append GOAL_DONE 1': 'next' }],
    ['arc-failed, a repair left', repairable, arcFailed, { 'record 1': 'again', 'append GOAL_STATE 1': 'next', 'record 2': 'next', 'append GOAL_STATE 2': 'next' }],
    ['arc-failed, no repair left', (fx) => fx.store.saveGoal({ ...running(fx), state: 'VERIFY_ARC', counters: { planningInvocations: 0, integrationRepairCycles: MAX_INTEGRATION_REPAIR_CYCLES } }), arcFailed, STOPPED],
    ['release-result, the goal goes on', deliveringAt({ state: 'STAGE' }), release, { 'record 1': 'again', 'append RELEASE_STATE 1': 'next' }],
    ['release-result, the release stopped', deliveringAt({ state: 'STOP' }), release, { ...STOPPED, 'append RELEASE_STATE 1': 'next' }],
    ['release-result, the release recovered', deliveringAt({ state: 'DONE', disposition: 'recovered' }), release, { ...STOPPED, 'append RELEASE_STATE 1': 'next' }],
  ]);
});

test('T1-GOAL-OWED acceptance 1 and 2: each derived write of aidlc next survives the same failures, and aidlc next recovers it [R1] [R3] [R4] [R5]', () => {
  const stop = { 'record 1': 'next', 'append GOAL_STOPPED 1': 'next' } as const;
  const state = { 'record 1': 'next', 'append GOAL_STATE 1': 'next' } as const;
  const done = { 'record 1': 'next', 'append GOAL_DONE 1': 'next' } as const;
  checkRows([
    ['CARDS to RUN', at('CARDS'), next, state],
    ['RUN to WAIT', (fx) => {
      const g = withRun(fx);
      fx.store.updateCardRun(g.id, CARD, (r) => ({ ...r!, state: 'SHIP' }));
      return g;
    }, next, { 'record 1': 'next' }],
    ['WAIT to RUN', at('WAIT'), next, { 'record 1': 'next' }],
    ['RUN to VERIFY_ARC', closed('RUN'), next, state],
    ['WAIT to VERIFY_ARC', closed('WAIT'), next, { ...state, 'record 2': 'next', 'append GOAL_STATE 2': 'next' }],
    ['DELIVER to CLOSE', (fx) => {
      const g = running(fx, { target: 'staging' });
      driveCardToDone(fx, g.id, CARD);
      fx.store.saveRelease(ReleaseAttempt.parse({ id: `rel-${g.id}-1`, goalId: g.id, generation: 0, target: 'staging', state: 'DONE', disposition: 'delivered', startedAt: fx.now(), deadline: LATER, updatedAt: fx.now() }));
      return fx.store.saveGoal({ ...fx.goal(g.id), state: 'DELIVER', stages: { ...g.stages, development: 'pass' } });
    }, next, { ...done, 'record 2': 'next' }],
    ['CLOSE to DONE', closed('CLOSE'), next, done],
    ['CLOSE to DONE under an expired lease of another session', (fx) => {
      const g = closed('CLOSE')(fx);
      fx.advance(DEFAULT_LEASE_TTL_MS + 1000);
      setActorForTests(actorB);
      return g;
    }, next, { ...done, 'append NOTE 1': 'next', 'append GOAL_TAKEOVER 1': 'next' }],
    ['the time stop', (fx) => {
      const g = running(fx);
      fx.advance(4 * HOUR_MS);
      return g;
    }, next, stop],
    ['the reconciliation stop', (fx) => {
      const g = running(fx);
      const op = fx.ops.recordIntent({ goalId: g.id, kind: 'merge', target: 'main', ownerGeneration: 0, timeoutMs: HOUR_MS }, fx.now());
      fx.ops.markIssued(op.id, undefined, fx.now());
      fx.advance(4 * HOUR_MS);
      return g;
    }, next, stop],
    ['the planning stop', (fx) => fx.store.saveGoal({ ...planning(fx), counters: { planningInvocations: MAX_PLANNING_INVOCATIONS, integrationRepairCycles: 0 } }), next, stop],
    ['the stop of an empty ready set', (fx) => {
      writeCard(fx, { id: 'T1-OPEN', title: 'open', allowPaths: ['src/open.ts'] });
      writeCard(fx, { id: CARD, title: 'a', dependsOn: ['T1-OPEN'], allowPaths: ['src/a.ts'] });
      const g = fx.controller.createGoal({ text: `implement ${CARD}`, source: 'card', ref: CARD, affectedSurfaces: [], explicitSize: 'T0' }, { cards: [CARD] });
      return fx.store.saveGoal({ ...g, state: 'RUN' });
    }, next, stop],
  ]);
});

test('T1-GOAL-OWED acceptance 1: a resume that landed, whose derived stop was not written, is recovered by aidlc next with one generation step and one GOAL_TAKEOVER [R4]', () => {
  for (const fail of ['record 2', 'append GOAL_STOPPED 1']) {
    const fx = makeFixture();
    try {
      const { id } = stoppedByCard(fx);
      assert.ok(watched(fx, id, () => resume(fx, id), fail).error, fail);
      assert.equal(fx.controller.next(id).kind, 'stop', fail);
      assert.deepEqual([fx.goal(id).generation, fx.goal(id).stop?.reason, fx.events(id).filter((e) => e.type === 'GOAL_TAKEOVER').length, fx.events(id).filter((e) => e.type === 'GOAL_STOPPED').length], [1, 'time', 1, 2], fail);
    } finally {
      fx.cleanup();
    }
  }
});

test('T1-GOAL-OWED acceptance 1: the next goal command that writes the goal appends an owed event once, marked completed, before its own [R3]', () => {
  const rows: Array<[name: string, setup: (fx: Fixture) => Goal, first: Act, owed: string, then: Act, own: string[]]> = [
    ['a resume after a cancellation', running, cancel, 'GOAL_STOPPED', resume, ['GOAL_TAKEOVER', 'GOAL_STATE']],
    ['an extension after a time stop', (fx) => {
      const g = running(fx);
      fx.advance(4 * HOUR_MS);
      return g;
    }, next, 'GOAL_STOPPED', extend, ['NOTE', 'GOAL_STATE']],
    ['an approval after a revision', running, (fx, id) => report(fx, id, 'revision', { text: 'print hello twice' }), 'GOAL_REVISED', (fx, id) => report(fx, id, 'approved', { kind: 'development' }), ['AUTHORIZATION_GRANTED']],
    ['an extension after an extension', running, extend, 'NOTE', (fx, id) => void fx.controller.extendDeadline(id, 'the owner', '2027-01-31T00:00:00.000Z', 'more'), ['NOTE']],
  ];
  for (const [name, setup, first, owed, then, own] of rows) {
    const fx = makeFixture();
    try {
      const { id } = setup(fx);
      assert.ok(watched(fx, id, () => first(fx, id), `append ${owed} 1`).error, name);
      const held = fx.events(id).length;
      then(fx, id);
      const added = fx.events(id).slice(held);
      assert.deepEqual(added.map((e) => [e.type, e.data['completed']]), [[owed, true], ...own.map((type) => [type, undefined])], name);
      assertSound(fx, id, name);
    } finally {
      fx.cleanup();
    }
  }
});

test('T1-GOAL-OWED acceptance 1: a ruling and a continuation append an owed GOAL_STOPPED before their own events [R2] [R3]', async () => {
  for (const act of ['ruling', 'continuation'] as const) {
    const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
    try {
      const { id } = running(fx);
      const card = fx.card(CARD);
      const reasons = ['[spec] 6 tests @ src/a.ts:1: no RED -> add one'];
      // Decision 2 re-raises the disputed F1, so R3 stops the card.
      const verdicts = [reasons, ['[spec] 6 tests @ src/a.ts:1: still no RED (re:F1) -> add one']].map((r) => JSON.stringify({ verdict: 'block', reasons: r, axes: { spec: { verdict: 'block', reasons: r }, standards: { verdict: 'pass', reasons: [] } } }) + '\n');
      const script = scriptedRunner({ 'git diff --name-only': () => ({ stdout: 'src/a.ts\u0000' }), 'git diff': () => ({ stdout: 'diff --git a/src/a.ts b/src/a.ts\n+export const x = 1;\n' }), 'fake-r3': () => ({ stdout: verdicts.shift()! }) });
      const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: script });
      const run = () => fx.store.getCardRun(id, CARD)!;
      let r = runner.next(fx.goal(id), card, fx.controller.ensureCardRun(fx.goal(id), CARD));
      for (const n of [1, 2]) {
        r = runner.next(fx.goal(id), card, runner.recordAttempt(fx.goal(id), card, r.run, { outcome: 'success', dodReceipt: `dod:${n}`, redReceipt: 'red:1', candidateSha: `sha-${n}` }));
        if (n === 2) runner.disputeFinding(fx.goal(id), card, run(), 'F1', 'the row exists');
        r = runner.next(fx.goal(id), card, (await runner.formalReview(fx.goal(id), card, run())).run);
      }
      assert.deepEqual([run().state, run().stop?.reason], ['STOP', 'review']);
      assert.ok(watched(fx, id, () => next(fx, id), 'append GOAL_STOPPED 1').error, act);
      assert.deepEqual([fx.goal(id).state, fx.events(id).some((e) => e.type === 'GOAL_STOPPED')], ['STOP', false], act);
      const held = fx.events(id).length;
      if (act === 'ruling') fx.controller.ruleFinding(runner, id, card, 'F1', { decision: 'rejected', by: 'the owner', reason: 'the row exists' });
      else fx.controller.continueCard(runner, id, card, { by: 'the owner', reason: 'one more decision' });
      const added = fx.events(id).slice(held);
      assert.deepEqual([added[0]!.type, added[0]!.data['completed'], added.filter((e) => e.type === 'GOAL_STOPPED').length], ['GOAL_STOPPED', true, 1], act);
      assert.deepEqual([fx.goal(id).state, added.filter((e) => e.type === 'GOAL_STATE').map((e) => e.data['to'])], ['CARDS', ['CARDS']], act);
      assertSound(fx, id, act);
    } finally {
      fx.cleanup();
    }
  }
});

test('T1-GOAL-OWED acceptance 1: a failed extension keeps the event of the card run it moved, and the recovery journals no second one [R4]', () => {
  for (const [fail, recover] of [['record 1', extend], ['append NOTE 1', next]] as const) {
    const fx = makeFixture();
    try {
      const { id } = waiting(fx);
      assert.ok(watched(fx, id, () => extend(fx, id), fail).error, fail);
      recover(fx, id);
      assert.deepEqual([fx.events(id).filter((e) => e.data['cardDeadline']).length, fx.events(id).filter((e) => e.data['extension']).length, fx.goal(id).deadlines.extensions.length], [1, 1, 1], fail);
      assert.equal(fx.store.getCardRun(id, CARD)!.deadline, LATER, fail);
    } finally {
      fx.cleanup();
    }
  }
});

test('T0-EXTEND-DURABLE-INTENT acceptance 3: an extension whose goal write fails journals no card NOTE, and the next extension journals one, from the first deadline, after its own NOTE [R3] [R6]', () => {
  const fx = makeFixture();
  try {
    const { id } = waiting(fx);
    const first = fx.store.getCardRun(id, CARD)!.deadline;
    assert.ok(watched(fx, id, () => extend(fx, id), 'record 1').error, 'record 1');
    assert.deepEqual(fx.events(id).filter((e) => e.data['cardDeadline']), [], 'no card NOTE before the goal write');
    const to = '2027-01-31T00:00:00.000Z';
    fx.controller.extendDeadline(id, 'the owner', to, 'more time again');
    const events = fx.events(id);
    const notes = events.filter((e) => e.data['cardDeadline']);
    assert.deepEqual(notes.map((e) => e.data['cardDeadline']), [{ from: first, to, by: 'the owner' }]);
    const own = events.findIndex((e) => (e.data['extension'] as { newDeadline?: string } | undefined)?.newDeadline === to);
    assert.ok(own >= 0 && events.indexOf(notes[0]!) > own, 'after the extension NOTE');
  } finally {
    fx.cleanup();
  }
});

test('T0-EXTEND-DURABLE-INTENT acceptance 4: a re-admission whose goal write fails leaves the move, and the later extensions journal one card NOTE, after the first GOAL_STATE STOP to CARDS [R2] [R4] [R6]', () => {
  const fx = makeFixture();
  try {
    const g = withRun(fx);
    fx.store.updateCardRun(g.id, CARD, (r) => ({ ...r!, state: 'BUILD' }));
    fx.advance(4 * HOUR_MS);
    fx.controller.next(g.id);
    assert.deepEqual([fx.goal(g.id).stop?.reason, fx.store.getCardRun(g.id, CARD)!.state], ['time', 'BUILD'], 'the goal stops for time; the run stays in BUILD');
    const [d1, d2, d3] = ['2027-01-10T00:00:00.000Z', '2027-01-20T00:00:00.000Z', '2027-01-31T00:00:00.000Z'];
    assert.ok(watched(fx, g.id, () => fx.controller.extendDeadline(g.id, 'the owner', d3, 'more time'), 'record 1').error, 'record 1');
    fx.controller.extendDeadline(g.id, 'the owner', d1, 'more time');
    fx.controller.extendDeadline(g.id, 'the owner', d2, 'more time');
    const events = fx.events(g.id);
    const notes = events.filter((e) => e.data['cardDeadline'] && e.cardId === CARD);
    assert.equal(notes.length, 1, 'one card NOTE');
    const admitted = events.findIndex((e) => e.type === 'GOAL_STATE' && e.data['from'] === 'STOP' && e.data['to'] === 'CARDS');
    assert.ok(admitted >= 0 && events.indexOf(notes[0]!) > admitted, 'after the first GOAL_STATE STOP to CARDS');
    assertSound(fx, g.id, 're-admission');
  } finally {
    fx.cleanup();
  }
});

test('T0-EXTEND-DURABLE-INTENT R3 decision 1 F1: an extension that fails on its own NOTE after its goal write journals its card NOTEs inside the goal lock, so a concurrent extension journals the move no second time [R2] [R6]', () => {
  const fx = makeFixture();
  try {
    const { id } = waiting(fx);
    const first = fx.store.getCardRun(id, CARD)!.deadline;
    assert.ok(watched(fx, id, () => extend(fx, id), 'record 1').error, 'record 1 leaves a move to LATER unjournaled');
    const [d1, d2] = ['2026-12-10T00:00:00.000Z', '2026-12-20T00:00:00.000Z'];
    /** Extension B to D2, run once, right after extension A leaves the goal lock. */
    let ran = false;
    class OverlapStore extends GoalStore {
      override updateGoal(...args: Parameters<GoalStore['updateGoal']>): Goal {
        try {
          return super.updateGoal(...args);
        } finally {
          if (!ran) {
            ran = true;
            fx.controller.extendDeadline(id, 'the owner', d2, 'more time');
          }
        }
      }
    }
    const a = new GoalController({ paths: fx.paths, repo: fx.repo, config: fx.config, store: new OverlapStore(fx.paths), leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, cards: fx.registry });
    assert.ok(watched(fx, id, () => a.extendDeadline(id, 'the owner', d1, 'more time'), 'append NOTE 1').error, 'A fails on its extension NOTE');
    assert.ok(ran, 'B ran after A left the goal lock');
    assert.deepEqual(fx.events(id).filter((e) => e.data['cardDeadline']).map((e) => e.data['cardDeadline']), [{ from: first, to: LATER, by: 'the owner' }], 'one NOTE for the move to LATER');
    assertSound(fx, id, 'overlap');
  } finally {
    fx.cleanup();
  }
});

test('T1-GOAL-OWED acceptance 1: a report that is refused leaves an owed event to the command that recovers it [R3]', () => {
  const fx = makeFixture();
  try {
    const { id } = running(fx);
    assert.ok(watched(fx, id, () => cancel(fx, id), 'append GOAL_STOPPED 1').error);
    const held = readFileSync(journalFile(fx, id), 'utf8');
    assert.throws(() => cancel(fx, id), /is terminal/);
    assert.equal(readFileSync(journalFile(fx, id), 'utf8'), held);
  } finally {
    fx.cleanup();
  }
});

test('T1-GOAL-OWED acceptance 1: aidlc next appends an owed event under the goal lock, so two of them append it once, and a held lock refuses it [R3] [R4]', () => {
  const fx = makeFixture();
  try {
    const { id } = running(fx);
    assert.ok(watched(fx, id, () => cancel(fx, id), 'append GOAL_STOPPED 1').error);
    const lock = `${fx.store.goalFile(id)}.lock`;
    writeFileSync(lock, `pid=${process.pid} at=${fx.now()} nonce=00000000`);
    const impatient = new GoalController({ paths: fx.paths, repo: fx.repo, config: fx.config, store: new GoalStore(fx.paths, { lockTimeoutMs: 30 }), leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, cards: fx.registry });
    const held = readFileSync(journalFile(fx, id), 'utf8');
    assert.throws(() => impatient.next(id), /locked by another writer/);
    assert.equal(readFileSync(journalFile(fx, id), 'utf8'), held);
    rmSync(lock);
    const record = readFileSync(fx.store.goalFile(id), 'utf8');
    // Another `next` lands right after the first one reads the journal.
    let landed = 0;
    Object.assign(overlap, { at: journalFile(fx, id), run: () => { next(fx, id); landed = fx.events(id).filter((e) => e.type === 'GOAL_STOPPED').length; } });
    assert.equal(fx.controller.next(id).kind, 'stop');
    assert.equal(landed, 1, 'the other next appended it');
    assert.equal(fx.events(id).filter((e) => e.type === 'GOAL_STOPPED').length, 1);
    assert.equal(readFileSync(fx.store.goalFile(id), 'utf8'), record, 'the record is not written again');
  } finally {
    overlap.at = undefined;
    fx.cleanup();
  }
});

test('T1-GOAL-OWED acceptance 1: a resume given again after it failed is compared with the stop it lifts, not with an earlier one [R2]', () => {
  const fx = makeFixture();
  try {
    const { id } = cancelled(fx);
    // The same extension input lifts two time stops: the second one journals its events too.
    resume(fx, id);
    const lift = () => void fx.controller.extendDeadline(id, 'the owner', LATER, 'more time');
    for (const n of [1, 2]) {
      fx.advance(4 * HOUR_MS);
      const g = fx.goal(id);
      fx.store.saveGoal({ ...g, deadlines: { ...g.deadlines, extensions: [] } });
      assert.equal(fx.controller.next(id).kind, 'stop');
      assert.equal(fx.goal(id).stop?.reason, 'time');
      lift();
      const readmissions = fx.events(id).filter((e) => e.type === 'GOAL_STATE' && e.data['from'] === 'STOP').length;
      assert.deepEqual([fx.goal(id).state, readmissions, fx.events(id).filter((e) => e.type === 'NOTE' && e.data['extension']).length], ['CARDS', n, n]);
      assertSound(fx, id, `lift ${n}`);
    }
    // After a DONE, whose generation a resume continues twice.
    const dn = makeFixture();
    try {
      const g = closed('CLOSE')(dn);
      assert.equal(dn.controller.next(g.id).kind, 'done');
      // A DONE goal resumes only with a revision (T0-DONE-GOAL-TERMINAL R2, R5).
      const revise = () => report(dn, g.id, 'resume', { reason: 'the owner continues', text: 'implement T1-A again', cards: [CARD] });
      assert.ok(watched(dn, g.id, revise, 'record 1').error);
      revise();
      assert.deepEqual([dn.goal(g.id).generation, dn.events(g.id).filter((e) => e.type === 'GOAL_TAKEOVER' && e.data['linkedFrom']).length], [1, 1]);
    } finally {
      dn.cleanup();
    }
  } finally {
    fx.cleanup();
  }
});

test('T1-GOAL-OWED acceptance 1: a resume given with another reason after one that failed is journaled as the one that landed [R2]', () => {
  const fx = makeFixture();
  try {
    const { id } = cancelled(fx);
    assert.ok(watched(fx, id, () => resume(fx, id), 'record 1').error);
    report(fx, id, 'resume', { reason: 'another reason' });
    assert.deepEqual(fx.events(id).filter((e) => e.type === 'GOAL_TAKEOVER').map((e) => e.data['reason']), ['the owner continues', 'another reason']);
  } finally {
    fx.cleanup();
  }
});

test('T1-GOAL-OWED acceptance 1: aidlc goal cancel exits non-zero when its append fails, and aidlc next completes it [R4]', async () => {
  const fx = makeFixture();
  try {
    const { id } = running(fx);
    const env = { ...process.env, AIDLC_STATE_DIR: fx.paths.root };
    const cli = (...args: string[]) => runCliInProcess(args, { cwd: fx.tmp, env });
    Object.assign(watch, { journal: journalFile(fx, id), calls: [], fail: 'append GOAL_STOPPED 1' });
    const failed = await cli('goal', 'cancel', id);
    Object.assign(watch, { journal: undefined, fail: undefined });
    assert.notEqual(failed.status, 0, failed.stdout);
    assert.match(failed.stderr, /EIO: injected/);
    const recovered = await cli('next', '--goal', id);
    assert.equal(recovered.status, 0, recovered.stderr);
    assert.deepEqual(fx.events(id).filter((e) => e.type === 'GOAL_STOPPED').map((e) => e.data['completed']), [true]);
  } finally {
    Object.assign(watch, { journal: undefined, fail: undefined });
    fx.cleanup();
  }
});

test('T1-GOAL-OWED acceptance 3: a record stored with no journalOwed, as main writes it, is read and written, and the first write over it appends only its own events [R1]', () => {
  const fx = makeFixture();
  try {
    const { id } = running(fx);
    const file = fx.store.goalFile(id);
    const { journalOwed: _o, ...stored } = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
    writeFileSync(file, JSON.stringify(stored));
    const held = fx.events(id).length;
    assert.equal(fx.controller.next(id).kind, 'run-card');
    assert.equal(fx.events(id).length, held, 'nothing is owed');
    cancel(fx, id);
    assert.deepEqual(fx.events(id).slice(held).map((e) => e.type), ['GOAL_STOPPED']);
    assert.deepEqual((JSON.parse(readFileSync(file, 'utf8')) as { journalOwed: Array<{ type: string }> }).journalOwed.map((o) => o.type), ['GOAL_STOPPED']);
  } finally {
    fx.cleanup();
  }
});

// Card T0-EXTEND-CARD-NOTE-RECOVERY (issue 880, card 2): the goal write of an extension owes each `cardDeadline` NOTE.
const CARD_B = 'T1-B';
/** In WAIT, with two cards in BUILD whose deadlines an extension moves. */
function waitingTwo(fx: Fixture): Goal {
  writeCard(fx, { id: CARD, title: 'a', allowPaths: ['src/a.ts'] });
  writeCard(fx, { id: CARD_B, title: 'b', allowPaths: ['src/b.ts'] });
  const g = goalForCards(fx, [CARD, CARD_B]);
  for (const card of [CARD, CARD_B]) {
    fx.controller.ensureCardRun(fx.goal(g.id), card);
    fx.store.updateCardRun(g.id, card, (r) => ({ ...r!, state: 'BUILD' }));
  }
  return fx.store.saveGoal({ ...fx.goal(g.id), state: 'WAIT' });
}
/** A one-card goal stopped for time whose run is saved in BUILD. */
function stoppedWithRun(fx: Fixture): Goal {
  const g = withRun(fx);
  fx.store.updateCardRun(g.id, CARD, (r) => ({ ...r!, state: 'BUILD' }));
  fx.advance(4 * HOUR_MS);
  assert.equal(fx.controller.next(g.id).kind, 'stop');
  assert.deepEqual([fx.goal(g.id).stop?.reason, fx.store.getCardRun(g.id, CARD)!.state], ['time', 'BUILD']);
  return fx.goal(g.id);
}
/** The extension and card-deadline NOTEs of the goal journal, in order. */
const extensionNotes = (fx: Fixture, id: string) => fx.events(id).filter((e) => e.type === 'NOTE' && (e.data['extension'] || e.data['cardDeadline']));
/** A process that ends at the call `fail`: from that call on every append to the goal journal fails, so no `finally` append lands. */
function ended(fx: Fixture, id: string, act: () => void, fail: string): { calls: string[]; error?: Error } {
  const watcher = fs.appendFileSync;
  const journal = journalFile(fx, id);
  let dead = false;
  (fs as unknown as Record<string, unknown>)['appendFileSync'] = (...args: Parameters<typeof fs.appendFileSync>) => {
    if (dead && path.resolve(String(args[0])) === journal) throw Object.assign(new Error('EIO: process ended'), { code: 'EIO' });
    try {
      return watcher(...args);
    } catch (err) {
      dead = true;
      throw err;
    }
  };
  syncBuiltinESMExports();
  try {
    return watched(fx, id, act, fail);
  } finally {
    (fs as unknown as Record<string, unknown>)['appendFileSync'] = watcher;
    syncBuiltinESMExports();
  }
}
/** The journal after the recovery: the extension NOTE, then one `cardDeadline` NOTE per run in `journalOwed` order, each from its first deadline. */
function assertRecovered(fx: Fixture, id: string, first: Map<string, string>, where: string): void {
  const notes = extensionNotes(fx, id);
  const owed = fx.goal(id).journalOwed ?? [];
  assert.deepEqual(notes.map((e) => e.data['eventKey']), owed.map((o) => o.key), `${where}: the NOTEs in journalOwed order`);
  assert.deepEqual(notes.map((e) => [e.cardId ?? null, e.data['extension'] ? 'extension' : e.data['cardDeadline']]), [
    [null, 'extension'],
    ...owed.slice(1).map((o) => [o.cardId, { from: first.get(o.cardId!), to: LATER, by: 'the owner' }]),
  ], `${where}: the extension NOTE, then one card NOTE per run from its first deadline`);
  assert.deepEqual(owed.slice(1).map((o) => o.cardId).sort(), [CARD, CARD_B], `${where}: one card NOTE per run`);
  assertSound(fx, id, where);
}

test('T0-EXTEND-CARD-NOTE-RECOVERY acceptance 1: an extension whose goal write owes its card NOTEs, recovered after each failure [R1] [R2] [R3]', async (t) => {
  const twin = makeFixture();
  try {
    const { id } = waitingTwo(twin);
    assert.deepEqual(watched(twin, id, () => extend(twin, id)), { calls: ['record 1', 'append NOTE 1', 'append NOTE 2', 'append NOTE 3'] }, 'fault-free calls');
  } finally {
    twin.cleanup();
  }
  for (const [fail, recover] of [['record 1', extend], ['append NOTE 1', next], ['append NOTE 2', next], ['append NOTE 3', next]] as const) {
    await t.test(`${fail} fails, then ${recover === extend ? 'extend' : 'next'}`, () => {
      const fx = makeFixture();
      try {
        const { id } = waitingTwo(fx);
        const first = new Map([CARD, CARD_B].map((c) => [c, fx.store.getCardRun(id, c)!.deadline]));
        assert.match(watched(fx, id, () => extend(fx, id), fail).error?.message ?? 'no error', /EIO: injected/, fail);
        recover(fx, id);
        assertRecovered(fx, id, first, fail);
        const events = fx.events(id).length;
        next(fx, id);
        assert.equal(fx.events(id).length, events, `${fail}: one more next appends nothing`);
      } finally {
        fx.cleanup();
      }
    });
  }
});

test('T0-EXTEND-CARD-NOTE-RECOVERY acceptance 2: an extension whose process ends after its goal write, recovered by aidlc next in a new controller [R1] [R3]', async (t) => {
  for (const fail of ['append NOTE 1', 'append NOTE 2', 'append NOTE 3']) {
    await t.test(`the process ends at ${fail}`, () => {
      const fx = makeFixture();
      try {
        const { id } = waitingTwo(fx);
        const first = new Map([CARD, CARD_B].map((c) => [c, fx.store.getCardRun(id, c)!.deadline]));
        assert.match(ended(fx, id, () => extend(fx, id), fail).error?.message ?? 'no error', /EIO: (injected|process ended)/, fail);
        const fresh = new GoalController({ paths: fx.paths, repo: fx.repo, config: fx.config, store: new GoalStore(fx.paths), leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, cards: fx.registry });
        fresh.next(id);
        assertRecovered(fx, id, first, fail);
        const events = fx.events(id).length;
        fresh.next(id);
        assert.equal(fx.events(id).length, events, `${fail}: the second next appends nothing`);
      } finally {
        fx.cleanup();
      }
    });
  }
});

test('T0-EXTEND-CARD-NOTE-RECOVERY acceptance 3: a re-admission whose card NOTE append fails, recovered by aidlc next after the GOAL_STATE [R1] [R3]', () => {
  const twin = makeFixture();
  try {
    const { id } = stoppedWithRun(twin);
    assert.deepEqual(watched(twin, id, () => extend(twin, id)), { calls: ['append NOTE 1', 'append GOAL_STATE 1', 'record 1', 'append NOTE 2'] }, 'fault-free calls');
  } finally {
    twin.cleanup();
  }
  const fx = makeFixture();
  try {
    const { id } = stoppedWithRun(fx);
    assert.match(watched(fx, id, () => extend(fx, id), 'append NOTE 2').error?.message ?? 'no error', /EIO: injected/);
    next(fx, id);
    const events = fx.events(id);
    const notes = events.filter((e) => e.data['cardDeadline']);
    assert.deepEqual(notes.map((e) => [e.cardId, e.data['completed']]), [[CARD, true]], 'one card NOTE, completed');
    const admitted = events.findIndex((e) => e.type === 'GOAL_STATE' && e.data['from'] === 'STOP' && e.data['to'] === 'CARDS');
    assert.ok(admitted >= 0 && events.indexOf(notes[0]!) > admitted, 'after the GOAL_STATE');
    assertSound(fx, id, 're-admission');
  } finally {
    fx.cleanup();
  }
});
// Card T0-RELEASE-EXTEND-GUARDS (issue 540 part c, issue 880): what an extension leaves as it is among the release attempts of a goal.
/** A release attempt of goal `g` in PREPARE at the goal deadline, with the fields of `extra`. */
const release = (fx: Fixture, g: Goal, id: string, extra: Partial<ReleaseAttempt> = {}) =>
  fx.store.saveRelease(ReleaseAttempt.parse({ id, goalId: g.id, generation: g.generation, target: 'staging', state: 'PREPARE', startedAt: fx.now(), deadline: g.deadlines.goalDeadline, updatedAt: fx.now(), ...extra }));
/** The deadline NOTEs of the goal journal, in order, and each shown as `extension`, the card id, or the release move. */
const deadlineNotes = (fx: Fixture, id: string) => fx.events(id).filter((e) => e.type === 'NOTE' && (e.data['extension'] || e.data['cardDeadline'] || e.data['releaseDeadline']));
const shown = (fx: Fixture, id: string) => deadlineNotes(fx, id).map((e) => e.data['releaseDeadline'] ?? e.cardId ?? 'extension');
/** The `waiting` goal with one authorization, one ledger record and six attempts that an extension to `LATER` leaves as they are. */
function guarded(fx: Fixture) {
  const g = waiting(fx);
  fx.ops.recordIntent({ kind: 'deploy', goalId: g.id, releaseAttempt: 'rel-1', target: 'staging', candidateDigest: 'dg-1', ownerGeneration: 0, timeoutMs: 60_000, effects: ['deploy'] }, fx.now());
  const ledger = () => Object.fromEntries(fs.readdirSync(fx.paths.operations).map((f) => [f, readFileSync(path.join(fx.paths.operations, f), 'utf8')]));
  const kept = [
    release(fx, g, 'rel-done', { state: 'DONE', disposition: 'delivered' }),
    release(fx, g, 'rel-stop', { state: 'STOP', stop: makeStop('time', 'admission deadline reached', 'extend', { at: fx.now(), global: false }) }),
    release(fx, g, 'rel-gen', { generation: g.generation + 1 }),
    release(fx, { ...g, id: 'g-other' }, 'rel-other'),
    release(fx, g, 'rel-equal', { deadline: LATER }),
    release(fx, g, 'rel-later', { deadline: '2027-01-01T00:00:00.000Z' }),
  ];
  assert.deepEqual([Object.keys(ledger()).length, g.authorizations.length], [1, 1], 'one ledger record and one authorization');
  return { g, kept, ledger, bytes: ledger() };
}
/** Each attempt of `kept` equals its earlier record, and the authorizations and the ledger bytes are unchanged. */
function assertKept(fx: Fixture, { g, kept, ledger, bytes }: ReturnType<typeof guarded>): void {
  for (const r of kept) assert.deepEqual(fx.store.getRelease(r.id), r, `${r.id} is unchanged`);
  assert.deepEqual([fx.goal(g.id).authorizations, ledger()], [g.authorizations, bytes], 'the authorizations and the ledger are unchanged');
}

test('T0-RELEASE-EXTEND-GUARDS acceptance 1: an extension leaves a DONE, a STOP, another generation, another goal, an equal and a later attempt, the authorizations and the ledger as they are, and journals no release NOTE [R1] [R2] [R3] [R4] [R5]', () => {
  const fx = makeFixture();
  try {
    const arranged = guarded(fx);
    extend(fx, arranged.g.id);
    assertKept(fx, arranged);
    assert.deepEqual(shown(fx, arranged.g.id), ['extension', CARD]);
  } finally {
    fx.cleanup();
  }
});

// Card T0-RELEASE-DEADLINE-EXTEND (issue 540 part c, issue 880): an extension also moves each release attempt of the current
// generation that is neither DONE nor STOP and whose deadline is earlier, stores the move, and its goal write owes the NOTE.
const moved = (attemptId: string, from: string, to = LATER) => ({ attemptId, from, to, by: 'the owner' });

test('T0-RELEASE-DEADLINE-EXTEND acceptance 1: each eligible attempt takes the new deadline and stores its move, every other attempt, the authorizations and the ledger stay, one NOTE per move after the card NOTE [R1] [R2] [R3] [R4] [R5] [R9] [R10] [R12]', () => {
  const fx = makeFixture();
  try {
    const arranged = guarded(fx);
    const { g } = arranged;
    const old = g.deadlines.goalDeadline;
    const movable = [release(fx, g, 'rel-1'), release(fx, g, 'rel-2', { state: 'OBSERVE', environment: 'staging', operations: ['op-1'] })];
    extend(fx, g.id);
    for (const r of movable) assert.deepEqual({ ...fx.store.getRelease(r.id)!, updatedAt: r.updatedAt }, { ...r, deadline: LATER, deadlineMove: { key: `${g.id}:${r.id}:deadline:${LATER}`, from: old, to: LATER, by: 'the owner' } }, r.id);
    assertKept(fx, arranged);
    assert.deepEqual(shown(fx, g.id), ['extension', CARD, moved('rel-1', old), moved('rel-2', old)]);
  } finally {
    fx.cleanup();
  }
});

test('T0-RELEASE-DEADLINE-EXTEND acceptance 2: an extension, a re-admission included, that fails at a write or an append, or whose process ends at an append, is recovered with one NOTE per move [R6] [R8] [R9] [R10] [R11] [R12] [R13]', async (t) => {
  /** `waiting`, or `stoppedWithRun` for a re-admission, with two attempts in PREPARE at the goal deadline. */
  const arrange = (fx: Fixture, readmit: boolean) => {
    const g = readmit ? stoppedWithRun(fx) : waiting(fx);
    for (const id of ['rel-1', 'rel-2']) release(fx, g, id);
    return g;
  };
  await t.test('fault-free calls', () => {
    for (const [readmit, calls] of [[false, ['record 1', 'append NOTE 1', 'append NOTE 2', 'append NOTE 3', 'append NOTE 4']], [true, ['append NOTE 1', 'append GOAL_STATE 1', 'record 1', 'append NOTE 2', 'append NOTE 3', 'append NOTE 4']]] as const) {
      const twin = makeFixture();
      try {
        const g = arrange(twin, readmit);
        assert.deepEqual(watched(twin, g.id, () => extend(twin, g.id)).calls, calls, readmit ? 're-admission' : 'extension');
      } finally {
        twin.cleanup();
      }
    }
  });
  const rows = [['save rel-2', watched, false], ['record 1', watched, false], ...[1, 2, 3, 4].flatMap((n) => [[`append NOTE ${n}`, watched, false], [`append NOTE ${n}`, ended, false]] as const), ['append NOTE 3', watched, true], ['append NOTE 3', ended, true]] as const;
  for (const [fail, run, readmit] of rows) {
    await t.test(`${readmit ? 're-admission, ' : ''}${fail} ${run === ended ? 'ends the process, then cancel' : 'fails'}`, (s) => {
      const fx = makeFixture();
      try {
        const g = arrange(fx, readmit);
        if (fail === 'save rel-2') s.mock.method(fx.store, 'saveRelease').mock.mockImplementationOnce(() => assert.fail('EIO: injected'), 1);
        assert.match(run(fx, g.id, () => extend(fx, g.id), fail).error?.message ?? 'no error', /EIO/, fail);
        s.mock.restoreAll();
        const owed = fail.startsWith('append') ? fx.goal(g.id).journalOwed : undefined;
        const fresh = new GoalController({ ...fx.deps, store: new GoalStore(fx.paths), cards: fx.registry });
        if (!owed) fresh.extendDeadline(g.id, 'the owner', LATER, 'more time');
        else if (run === ended) fresh.report({ goalId: g.id, generation: g.generation, result: 'cancel', data: { detail: 'stopped by the user' } });
        else fresh.next(g.id);
        const notes = deadlineNotes(fx, g.id);
        assert.deepEqual(notes.filter((e) => e.data['eventKey']).map((e) => e.data['eventKey']), (owed ?? fx.goal(g.id).journalOwed!).map((o) => o.key), 'the owed NOTEs in journalOwed order');
        assert.deepEqual(shown(fx, g.id), ['extension', CARD, moved('rel-1', g.deadlines.goalDeadline), moved('rel-2', g.deadlines.goalDeadline)]);
        assert.deepEqual(notes.map((e) => e.data['completed'] === true), [1, 2, 3, 4].map((n) => Boolean(owed) && n >= Number(fail.slice(-1))), 'the recovered NOTEs are marked completed');
        assertSound(fx, g.id, fail);
        const events = fx.events(g.id).length;
        fresh.next(g.id);
        assert.equal(fx.events(g.id).length, events, 'one more next appends nothing');
      } finally {
        fx.cleanup();
      }
    });
  }
});

test('T0-RELEASE-DEADLINE-EXTEND acceptance 3: later extensions journal each unjournaled move once, from its first deadline, whatever the state and generation of its attempt [R6] [R7] [R8] [R9] [R11]', (t) => {
  const fx = makeFixture();
  try {
    const g = fx.store.saveGoal({ ...waiting(fx), generation: 1 });
    const [first, d1, d2] = [g.deadlines.goalDeadline, '2026-12-20T00:00:00.000Z', '2027-01-31T00:00:00.000Z'];
    const older = release(fx, g, 'rel-0', { generation: 0, deadline: d1, deadlineMove: { key: `${g.id}:rel-0:deadline:${d1}`, from: first, to: d1, by: 'the owner' } });
    for (const id of ['rel-1', 'rel-2', 'rel-3']) release(fx, g, id);
    t.mock.method(fx.store, 'saveRelease').mock.mockImplementationOnce(() => assert.fail('EIO: injected'), 2);
    assert.throws(() => fx.controller.extendDeadline(g.id, 'the owner', d1, 'more time'), /EIO: injected/);
    t.mock.restoreAll();
    assert.deepEqual(shown(fx, g.id), [], 'no NOTE before the goal write');
    fx.store.saveRelease({ ...fx.store.getRelease('rel-2')!, state: 'DONE', disposition: 'delivered' });
    extend(fx, g.id);
    fx.controller.extendDeadline(g.id, 'the owner', d2, 'more time');
    const twice = [moved('rel-1', LATER, d2), moved('rel-3', LATER, d2)];
    assert.deepEqual(shown(fx, g.id), ['extension', CARD, moved('rel-0', first, d1), moved('rel-1', first), moved('rel-2', first, d1), moved('rel-3', first), 'extension', CARD, ...twice]);
    const ofOlder = deadlineNotes(fx, g.id).filter((e) => (e.data['releaseDeadline'] as { attemptId: string } | undefined)?.attemptId === 'rel-0');
    assert.deepEqual([fx.store.getRelease('rel-0'), ofOlder.map((e) => e.generation)], [older, [0]], 'the older attempt keeps its record, and its one NOTE its generation');
    assertSound(fx, g.id, 'later extensions');
  } finally {
    fx.cleanup();
  }
});

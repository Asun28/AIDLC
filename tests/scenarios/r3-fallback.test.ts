import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, POLICY_READ, waitReasons, writeCard } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { scriptedRunner, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { reviewerEnv } from '../../src/review/pre-review.ts';
import { RECONCILE_GRACE_MS, addMs, type CardRun, type ReviewInvocation, type Verdict } from '../../src/core/types.ts';
import { changelogSince010 } from '../infra/changelog.ts';
import { stableStringify } from '../../src/state/store.ts';
import { createHash } from 'node:crypto';

const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const BLOCK = '{"verdict":"block","reasons":["[spec] 6 tests @ src/t0-fb.ts:1: no RED -> add a failing test"],"axes":{"spec":{"verdict":"block","reasons":["tests"]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const HOLD_60 = '429 Too Many Requests, retry after 60 seconds\n';
const HOLD_120 = '429 Too Many Requests, retry after 120 seconds\n';
/** A held reviewer reports the hold on stderr and exits non-zero; any other answer is its stdout (card T0-QUOTA-FALSE-HOLD). */
const answer = (out: string): Partial<ExecReceipt> => (out === HOLD_60 || out === HOLD_120 ? { stderr: out, exitCode: 1 } : { stdout: out });

/** The fallback formal reviewer the scenarios configure. */
const FALLBACK = { command: ['fake-b', '{instructions}'], reviewer: 'backup', timeoutMs: 1000, shell: false, maxDiffBytes: 300_000 };

/**
 * A ship path whose verdict read also returns the raw text of the canonical document the command reviewer published, as
 * the scaffold and GitHub ship paths do, so the raw document's reviewer clause is exercised. The file is set once known.
 */
class RawShipPath extends DryRunShipPath {
  rawFile?: string;
  override readVerdict(): { verdict?: Verdict; raw?: string } {
    const v = super.readVerdict();
    return { ...v, raw: this.rawFile && existsSync(this.rawFile) ? readFileSync(this.rawFile, 'utf8') : undefined };
  }
}

/** A card at the R3 review directive with a primary (`fake-p`) and a fallback (`fake-b`) formal reviewer, each fed from its own queue. */
async function atReview(withFallback = true, opts: { gateRequired?: boolean; shipVerdict?: Verdict; formalReview?: Record<string, unknown>; fallback?: Record<string, unknown>; diff?: string; script?: Record<string, Partial<ExecReceipt> | ((args: string[]) => Partial<ExecReceipt>)>; allowPaths?: string[]; lockTimeoutMs?: number } = {}) {
  const fx = makeFixture({
    config: {
      gateRequired: opts.gateRequired ?? true,
      preReview: { command: ['fake-r2'], reviewer: 'fake-r2', rounds: 3, timeoutMs: 1000, onExhausted: 'stop', shell: false },
      formalReview: { command: ['fake-p', '--schema', '{schema}', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false, ...opts.formalReview, ...(withFallback ? { fallback: { ...FALLBACK, ...opts.fallback } } : {}) },
    },
  });
  const primary: string[] = [];
  const backup: string[] = [];
  const calls: string[] = [];
  /** The argv each reviewer received, one entry per run. */
  const argv: { primary: string[][]; backup: string[][] } = { primary: [], backup: [] };
  /** Runs inside the primary reviewer, before it answers. */
  const hooks: { onPrimary?: () => void; onBackup?: () => void } = {};
  const script = scriptedRunner({
    // Keys of a scenario come first: the runner answers the first key the command starts with.
    ...opts.script,
    // A numstat of any range says 0 lines: the effort level must come from the diff the reviewer receives.
    'git diff --numstat': { stdout: '0\t0\tsrc/t0-fb.ts\n' },
    'git diff --name-only': { stdout: 'src/t0-fb.ts\u0000' },
    'git diff': { stdout: opts.diff ?? 'diff --git a/src/t0-fb.ts b/src/t0-fb.ts\n+export const fb = 1;\n' },
    'fake-r2': () => ({ stdout: PASS }),
    'fake-p': (args) => {
      calls.push('primary');
      argv.primary.push(args);
      hooks.onPrimary?.();
      return answer(primary.shift() ?? PASS);
    },
    'fake-b': (args) => {
      calls.push('backup');
      hooks.onBackup?.();
      argv.backup.push(args);
      return answer(backup.shift() ?? PASS);
    },
  });
  /** The environment of every reviewer spawn, in order (card T0-REVIEWER-UTF8). */
  const spawnEnv: Array<[string, NodeJS.ProcessEnv | undefined]> = [];
  const recording: SyncRunner = (command, args, options) => {
    if (command.startsWith('fake-')) spawnEnv.push([command, options?.env]);
    return script(command, args, options);
  };
  const ship = new RawShipPath(['merged', 'merged', 'merged', 'merged'], opts.shipVerdict);
  // `lockTimeoutMs` for a runner whose call the test expects to be refused with LOCKED (issue 605).
  const store = opts.lockTimeoutMs === undefined ? fx.store : new GoalStore(fx.paths, { lockTimeoutMs: opts.lockTimeoutMs });
  const makeRunner = (config = fx.config, repo = fx.repo) => new CardRunner({ paths: fx.paths, repo, config, store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: ship, now: fx.now, runner: recording });
  const runner = makeRunner();
  /** Open a card of its own goal and bring it to the review directive; every card reviews the same stubbed diff. */
  const open = async (id: string, sha: string) => {
    writeCard(fx, { id, title: 'formal review fallback', allowPaths: opts.allowPaths ?? ['src/t0-fb.ts'] });
    const goal = fx.controller.createGoal({ text: `implement ${id}`, source: 'card', ref: id, affectedSurfaces: [] }, { cards: [id] });
    fx.controller.next(goal.id);
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: [id] } });
    const card = fx.card(id);
    let r = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), id));
    const run = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: sha });
    r = runner.next(fx.goal(goal.id), card, run);
    assert.equal(r.directive.kind, 'pre-review', r.directive.narration);
    r = runner.next(fx.goal(goal.id), card, (await runner.preReview(fx.goal(goal.id), card, r.run)).run);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    return { card, goalId: goal.id, g: () => fx.goal(goal.id), run: r.run };
  };
  const a = await open('T0-FB', 'sha-1');
  return { fx, runner, makeRunner, ship, open, card: a.card, goalId: a.goalId, g: a.g, primary, backup, calls, argv, hooks, run: a.run, spawnEnv };
}

function reviewerOf(d: { kind: string; reviewer?: string }): string | undefined {
  return d.kind === 'review' ? d.reviewer : undefined;
}

test('a primary quota hold dispatches the fallback instead of WAIT; its pass is published under the fallback name and ships [R2] [R5]', async () => {
  const { fx, runner, card, g, primary, calls, run, goalId, spawnEnv } = await atReview();
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    assert.equal(f.classified.outcome, 'quota-hold');
    let r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    assert.equal(reviewerOf(r.directive), 'backup');
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(calls, ['primary', 'backup']);
    // Card T0-REVIEWER-UTF8: the R3 primary and the R3 fallback run with the reviewer environment.
    assert.deepEqual(spawnEnv.filter(([command]) => command !== 'fake-r2'), [['fake-p', reviewerEnv()], ['fake-b', reviewerEnv()]]);
    assert.equal(f.run.review.substantiveDecisions, 1);
    assert.equal(f.run.review.invocations.at(-1)?.reviewer, 'backup');
    assert.ok(f.verdictRef && existsSync(f.verdictRef));
    const canonical = JSON.parse(readFileSync(path.join(path.dirname(f.verdictRef), `${card.id}.json`), 'utf8')) as { reviewer: string; verdict: string };
    assert.equal(canonical.reviewer, 'backup');
    assert.equal(canonical.verdict, 'pass');
    const decided = fx.events(goalId).filter((e) => e.type === 'REVIEW_DECIDED').map((e) => (e.data as { reviewer: string }).reviewer);
    assert.deepEqual(decided, ['primary', 'backup']);
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'close', r.directive.narration);
    assert.equal(r.run.review.substantiveDecisions, 1, 'the ship-path re-read of the fallback decision is not a second decision');
    assert.equal(fx.ops.list({ goalId, kind: 'merge' }).length, 1);
  } finally {
    fx.cleanup();
  }
});

test('both reviewers held is WAIT until the earlier hold clears, then the reviewer whose hold cleared runs [R3]', async () => {
  const { fx, runner, card, g, primary, backup, calls, run, goalId } = await atReview();
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    let r = runner.next(g(), card, f.run);
    assert.equal(reviewerOf(r.directive), 'backup');
    backup.push(HOLD_120);
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'quota-hold');
    let start = fx.events(goalId).length;
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'wait', r.directive.narration);
    if (r.directive.kind === 'wait') {
      assert.equal(r.directive.on, 'review-quota');
      assert.ok(r.directive.pollSeconds <= 60, `polls at the earlier hold, got ${r.directive.pollSeconds}s`);
    }
    assert.deepEqual(waitReasons(fx.events(goalId).slice(start), card.id), [], 'a run already stored as WAIT appends no CARD_STATE');
    fx.store.saveCardRun({ ...fx.store.getCardRun(goalId, card.id)!, state: 'SHIP' });
    start = fx.events(goalId).length;
    r = runner.next(g(), card, fx.store.getCardRun(goalId, card.id)!);
    assert.deepEqual(waitReasons(fx.events(goalId).slice(start), card.id), ['review-quota'], 'from SHIP the CARD_STATE to WAIT carries the directive on');
    await assert.rejects(() => runner.formalReview(g(), card, r.run), /quota hold/);
    fx.advance(61_000);
    r = runner.next(g(), card, r.run);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    assert.equal(reviewerOf(r.directive), 'primary');
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(calls, ['primary', 'backup', 'primary']);
    assert.equal(f.run.review.substantiveDecisions, 1);
  } finally {
    fx.cleanup();
  }
});

test('the primary runs again once its hold expires; without a fallback a primary hold is still WAIT [R4]', async () => {
  const a = await atReview();
  try {
    a.primary.push(HOLD_60);
    const f = await a.runner.formalReview(a.g(), a.card, a.run);
    a.fx.advance(61_000);
    const r = a.runner.next(a.g(), a.card, f.run);
    assert.equal(reviewerOf(r.directive), 'primary');
    const p = await a.runner.formalReview(a.g(), a.card, r.run);
    assert.equal(p.classified.outcome, 'pass');
    assert.deepEqual(a.calls, ['primary', 'primary'], 'the fallback never replaces a primary that is not on hold');
  } finally {
    a.fx.cleanup();
  }
  const b = await atReview(false);
  try {
    b.primary.push(HOLD_60);
    const f = await b.runner.formalReview(b.g(), b.card, b.run);
    const r = b.runner.next(b.g(), b.card, f.run);
    assert.equal(r.directive.kind, 'wait');
    if (r.directive.kind === 'wait') assert.equal(r.directive.on, 'review-quota');
  } finally {
    b.fx.cleanup();
  }
});

test('the R3 ledger is shared across reviewers: the primary re-raising the fallback block\'s disputed finding stops the card [R5] [T1-EFF-R3-PROGRESS] [T0-R3-STOP-DISPUTED]', async () => {
  const { fx, runner, card, g, primary, backup, calls, run } = await atReview();
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    let r = runner.next(g(), card, f.run);
    backup.push(BLOCK);
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'block-defect');
    assert.equal(f.run.review.substantiveDecisions, 1);
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    let repaired: CardRun = runner.recordAttempt(g(), card, r.run, { outcome: 'success', dodReceipt: 'dod:2', redReceipt: 'red:1', candidateSha: 'sha-2' });
    r = runner.next(g(), card, repaired);
    assert.equal(r.directive.kind, 'pre-review', r.directive.narration);
    repaired = (await runner.preReview(g(), card, r.run)).run;
    repaired = runner.disputeFinding(g(), card, repaired, 'F1', 'the RED is the failing test of this card');
    fx.advance(61_000);
    r = runner.next(g(), card, repaired);
    assert.equal(reviewerOf(r.directive), 'primary');
    primary.push(BLOCK.replace('src/t0-fb.ts:1: no RED', 'src/t0-fb.ts:2: still no RED (re:F1)'));
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.run.review.substantiveDecisions, 2);
    assert.deepEqual(calls, ['primary', 'backup', 'primary']);
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'stop', r.directive.narration);
    if (r.directive.kind === 'stop') assert.equal(r.directive.stop.reason, 'review');
  } finally {
    fx.cleanup();
  }
});

test('a fallback no-verdict takes the single shared retry on the fallback while the primary stays held, and never switches back early [R2] [R5]', async () => {
  const { fx, runner, card, g, primary, backup, calls, run } = await atReview();
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    let r = runner.next(g(), card, f.run);
    backup.push('nonsense\n');
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'no-verdict');
    assert.equal(f.run.review.substantiveDecisions, 0);
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    assert.equal(reviewerOf(r.directive), 'backup', 'a no-verdict never switches reviewer; the primary is still held');
    backup.push('nonsense again\n');
    f = await runner.formalReview(g(), card, r.run);
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'stop', 'the second no-verdict spends the one retry, whichever reviewer ran');
    if (r.directive.kind === 'stop') assert.equal(r.directive.stop.reason, 'review');
    assert.deepEqual(calls, ['primary', 'backup', 'backup']);
  } finally {
    fx.cleanup();
  }
});

test("a repaired candidate while the primary is still held goes to the fallback: the hold is the reviewer's, not the candidate's [R2] [R6]", async () => {
  const { fx, runner, card, g, primary, backup, calls, run } = await atReview();
  try {
    primary.push(HOLD_120);
    let f = await runner.formalReview(g(), card, run);
    let r = runner.next(g(), card, f.run);
    backup.push(BLOCK);
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'block-defect');
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    const repaired = runner.recordAttempt(g(), card, r.run, { outcome: 'success', dodReceipt: 'dod:2', redReceipt: 'red:1', candidateSha: 'sha-2' });
    r = runner.next(g(), card, repaired);
    assert.equal(r.directive.kind, 'pre-review', r.directive.narration);
    r = runner.next(g(), card, (await runner.preReview(g(), card, r.run)).run);
    // No clock advance: the primary is still held for the repaired candidate too.
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    assert.equal(reviewerOf(r.directive), 'backup');
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(calls, ['primary', 'backup', 'backup']);
    assert.equal(f.run.review.substantiveDecisions, 2);
  } finally {
    fx.cleanup();
  }
});

test("both held with the fallback's hold the earlier one: WAIT until it clears, then the fallback runs [R3]", async () => {
  const { fx, runner, card, g, primary, backup, calls, run } = await atReview();
  try {
    primary.push(HOLD_120);
    let f = await runner.formalReview(g(), card, run);
    let r = runner.next(g(), card, f.run);
    backup.push(HOLD_60);
    f = await runner.formalReview(g(), card, r.run);
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'wait', r.directive.narration);
    if (r.directive.kind === 'wait') assert.ok(r.directive.pollSeconds <= 60, 'polls at the earlier hold, got ' + r.directive.pollSeconds + 's');
    fx.advance(61_000);
    r = runner.next(g(), card, r.run);
    assert.equal(reviewerOf(r.directive), 'backup');
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(calls, ['primary', 'backup', 'backup']);
  } finally {
    fx.cleanup();
  }
});

const SHIP_PASS: Verdict = { verdict: 'pass', reasons: [], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'pass', reasons: [] } }, branch: 'T0-FB', run_status: 'success' };
const ADVISORY_BLOCK = '{"verdict":"block","reasons":["[standards] 16 hygiene @ src/t0-fb.ts:1: naming -> rename"],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"block","reasons":["[standards] 16 hygiene @ src/t0-fb.ts:1: naming -> rename"]}}}\n';

for (const c of [
  { name: 'a fallback pass', gateRequired: true, out: PASS, outcome: 'pass' },
  { name: 'a fallback advisory block', gateRequired: false, out: ADVISORY_BLOCK, outcome: 'block-advisory' },
]) {
  test('the ship path re-reading ' + c.name + ' records no second decision [R5]', async () => {
    const { fx, runner, ship, card, g, primary, backup, run, goalId } = await atReview(true, { gateRequired: c.gateRequired, shipVerdict: SHIP_PASS });
    try {
      primary.push(HOLD_60);
      let f = await runner.formalReview(g(), card, run);
      const r0 = runner.next(g(), card, f.run);
      assert.equal(reviewerOf(r0.directive), 'backup');
      backup.push(c.out);
      f = await runner.formalReview(g(), card, r0.run);
      assert.equal(f.classified.outcome, c.outcome);
      assert.ok(f.verdictRef);
      ship.rawFile = path.join(path.dirname(f.verdictRef), `${card.id}.json`);
      assert.equal((JSON.parse(readFileSync(ship.rawFile, 'utf8')) as { reviewer: string }).reviewer, 'backup', 'the raw document names the fallback');
      const decidedBefore = fx.events(goalId).filter((e) => e.type === 'REVIEW_DECIDED').length;
      const r = runner.next(g(), card, f.run);
      assert.equal(r.directive.kind, 'close', r.directive.narration);
      assert.equal(r.run.review.invocations.filter((i) => i.invocationId.startsWith('ship:')).length, 0, 'the re-read is the same artifact');
      assert.equal(r.run.review.substantiveDecisions, 1);
      assert.equal(fx.events(goalId).filter((e) => e.type === 'REVIEW_DECIDED').length, decidedBefore);
    } finally {
      fx.cleanup();
    }
  });
}

test('a request left in the goal pool before the fallback was configured is admitted from that pool [R6]', async () => {
  const { fx, makeRunner, card, g, primary, calls, run } = await atReview(false);
  try {
    const before = makeRunner();
    primary.push('nonsense\n');
    const f = await before.formalReview(g(), card, run);
    assert.equal(f.classified.outcome, 'no-verdict');
    const after = makeRunner({ ...fx.config, formalReview: { ...fx.config.formalReview, fallback: FALLBACK } });
    const r = after.next(g(), card, f.run);
    assert.equal(reviewerOf(r.directive), 'primary');
    const p = await after.formalReview(g(), card, r.run);
    assert.equal(p.classified.outcome, 'pass');
    assert.deepEqual(calls, ['primary', 'primary']);
  } finally {
    fx.cleanup();
  }
});

test('dispatching the fallback cancels the card\'s held primary request, so another card\'s primary review is admitted once the hold passes [R7]', async () => {
  const { fx, runner, open, card, g, primary, calls, run } = await atReview();
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    const r = runner.next(g(), card, f.run);
    assert.equal(reviewerOf(r.directive), 'backup');
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'pass');
    const held = fx.queue.list().filter((q) => q.reviewer === 'primary' && q.requesters.every((x) => x.endsWith(':T0-FB')));
    assert.ok(held.length > 0 && held.every((q) => q.state === 'cancelled'), 'card A left no primary request to admit: ' + held.map((q) => q.state).join(','));
    fx.advance(61_000);
    const b = await open('T0-FB2', 'sha-b');
    const rb = runner.next(b.g(), b.card, b.run);
    assert.equal(reviewerOf(rb.directive), 'primary', "card B's own ledger holds no hold");
    const fb = await runner.formalReview(b.g(), b.card, rb.run);
    assert.equal(fb.classified.outcome, 'pass');
    assert.deepEqual(calls, ['primary', 'backup', 'primary']);
  } finally {
    fx.cleanup();
  }
});

test('a failure cancelling the other reviewer\'s request never fails the admitted review: it is journaled and the review runs [R7]', async () => {
  const { fx, runner, card, g, primary, calls, run, goalId } = await atReview();
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    const r = runner.next(g(), card, f.run);
    const cancel = fx.queue.cancel.bind(fx.queue);
    fx.queue.cancel = (key: string, reason: string, now?: string) => {
      if (key.endsWith('|primary')) throw new Error('queue store unavailable');
      return cancel(key, reason, now);
    };
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(calls, ['primary', 'backup']);
    const failed = fx.events(goalId).filter((e) => e.type === 'NOTE' && (e.data as { reviewRequestCancelFailed?: string }).reviewRequestCancelFailed);
    assert.equal(failed.length, 1, 'the failed cancellation is journaled');
  } finally {
    fx.cleanup();
  }
});

test('T0-SMALL-ISSUES-1608-1614 acceptance 1: a missing canonical document is repaired from the last R3 decision when a ship result under the reviewer name came after it, and not when the two differ [R1]', async () => {
  const between: Array<[Partial<ReviewInvocation> | undefined, boolean]> = [[undefined, true], [{ candidateDigest: 'another candidate' }, true], [{ outcome: 'no-verdict' }, true], [{ outcome: 'block' }, false], [{ reviewer: 'former' }, true]];
  for (const [other, repaired] of between) {
    const { fx, runner, card, g, run } = await atReview(false);
    try {
      const f = await runner.formalReview(g(), card, run);
      const canonical = path.join(path.dirname(f.verdictRef!), `${card.id}.json`);
      rmSync(canonical);
      const decided = f.run.review.invocations.at(-1)!;
      writeFileSync(path.join(path.dirname(canonical), `${decided.invocationId.slice('r3:'.length)}x.json`), other?.outcome === 'block' ? BLOCK : PASS);
      // The 'former' row has no ship result: the pass of the configured reviewer is still the last decision and stays the source [R2].
      const later = [...(other ? [{ ...decided, invocationId: `${decided.invocationId}x`, ...other }] : []), ...(other?.reviewer ? [] : [{ ...decided, invocationId: 'ship:op-1' }])];
      runner.next(g(), card, fx.store.updateCardRun(g().id, card.id, (current) => ({ ...current!, review: { ...current!.review, invocations: [...current!.review.invocations, ...later] } })));
      const published = existsSync(canonical) ? (JSON.parse(readFileSync(canonical, 'utf8')) as { invocationId: string }).invocationId : undefined;
      assert.equal(published, repaired ? decided.invocationId : undefined, JSON.stringify(other));
    } finally {
      fx.cleanup();
    }
  }
});

for (const [outcome, mergeBlocking, repaired] of [['block', true, false], ['block', undefined, false], ['block', false, true], ['pass', undefined, true]] as Array<[ReviewInvocation['outcome'], boolean | undefined, boolean]>) {
  test(`T0-REPAIR-BLOCKING-BLOCK acceptance 1: an R3 ${outcome} with mergeBlocking ${mergeBlocking}, ${outcome === 'block' ? 'before an advisory ship block' : 'itself the last decision'}, is ${repaired ? '' : 'not '}published [R1] [R2]`, async () => {
    const { fx, runner, card, g, run } = await atReview(false);
    try {
      const f = await runner.formalReview(g(), card, run);
      const canonical = path.join(path.dirname(f.verdictRef!), `${card.id}.json`);
      rmSync(canonical);
      const decided: ReviewInvocation = { ...f.run.review.invocations.at(-1)!, invocationId: 'r3:later', outcome, mergeBlocking };
      writeFileSync(path.join(path.dirname(canonical), 'later.json'), outcome === 'block' ? BLOCK : PASS);
      const ship = outcome === 'block' ? [{ ...decided, invocationId: 'ship:op-1', mergeBlocking: false }] : [];
      runner.next(g(), card, fx.store.updateCardRun(g().id, card.id, (current) => ({ ...current!, review: { ...current!.review, invocations: [...current!.review.invocations, decided, ...ship] } })));
      const published = existsSync(canonical) ? (JSON.parse(readFileSync(canonical, 'utf8')) as { invocationId: string }).invocationId : undefined;
      assert.equal(published, repaired ? 'r3:later' : undefined);
    } finally {
      fx.cleanup();
    }
  });
}

test('a missing canonical document of a fallback pass is repaired under the fallback name before the ship [R5]', async () => {
  const { fx, runner, card, g, primary, run } = await atReview();
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    const r = runner.next(g(), card, f.run);
    f = await runner.formalReview(g(), card, r.run);
    assert.ok(f.verdictRef);
    const canonical = path.join(path.dirname(f.verdictRef), `${card.id}.json`);
    rmSync(canonical);
    const shipped = runner.next(g(), card, f.run);
    assert.equal(shipped.directive.kind, 'close', shipped.directive.narration);
    assert.equal((JSON.parse(readFileSync(canonical, 'utf8')) as { reviewer: string }).reviewer, 'backup');
  } finally {
    fx.cleanup();
  }
});

/** A primary that carries `--effort {effort}`, high from 3 changed lines or a change under src/core. */
const EFFORT_PRIMARY = { command: ['fake-p', '--effort', '{effort}', '{instructions}'], effort: { default: 'medium', high: { minChangedLines: 3, paths: ['src/core/**'] } } };
/** Two changed lines in one hunk: below the threshold. */
const SMALL_DIFF = 'diff --git a/src/t0-fb.ts b/src/t0-fb.ts\n--- a/src/t0-fb.ts\n+++ b/src/t0-fb.ts\n@@ -1 +1 @@\n-export const fb = 0;\n+export const fb = 1;\n';
/** Three changed lines, one of them an added line reading `+++x`: at the threshold. */
const THRESHOLD_DIFF = 'diff --git a/src/t0-fb.ts b/src/t0-fb.ts\n--- a/src/t0-fb.ts\n+++ b/src/t0-fb.ts\n@@ -1 +1,2 @@\n-export const fb = 0;\n+export const fb = 1;\n+++x\n';

test('a small candidate runs a primary carrying {effort} at medium, and the invocation records medium [T1-OPUS55-R3 R2] [R3]', async () => {
  const { fx, runner, card, g, argv, run } = await atReview(false, { formalReview: EFFORT_PRIMARY, diff: SMALL_DIFF });
  try {
    const f = await runner.formalReview(g(), card, run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(argv.primary[0]!.slice(0, 2), ['--effort', 'medium']);
    assert.equal(f.run.review.invocations.at(-1)?.effort, 'medium');
  } finally {
    fx.cleanup();
  }
});

test('a candidate whose added plus deleted lines in the pinned diff the reviewer receives reach the threshold runs at high, whatever numstat says, and the invocation records high [T1-OPUS55-R3 R2] [R3]', async () => {
  const { fx, runner, card, g, argv, run } = await atReview(false, { formalReview: EFFORT_PRIMARY, diff: THRESHOLD_DIFF });
  try {
    const f = await runner.formalReview(g(), card, run);
    assert.deepEqual(argv.primary[0]!.slice(0, 2), ['--effort', 'high']);
    assert.equal(f.run.review.invocations.at(-1)?.effort, 'high');
  } finally {
    fx.cleanup();
  }
});

test('an argv without {effort} is passed unchanged and the invocation records no effort, even with a policy [T1-OPUS55-R3 R3]', async () => {
  const { fx, runner, card, g, argv, run } = await atReview(false, { formalReview: { effort: { default: 'max' } }, diff: THRESHOLD_DIFF });
  try {
    const f = await runner.formalReview(g(), card, run);
    assert.equal(f.classified.outcome, 'pass');
    assert.equal(argv.primary[0]!.length, 3);
    assert.equal(argv.primary[0]![0], '--schema');
    assert.ok(!argv.primary[0]!.includes('max'));
    assert.equal('effort' in f.run.review.invocations.at(-1)!, false);
  } finally {
    fx.cleanup();
  }
});

test("a fallback dispatch expands {effort} with the fallback's own policy [T1-OPUS55-R3 R2] [R3]", async () => {
  const { fx, runner, card, g, primary, argv, run } = await atReview(true, { formalReview: EFFORT_PRIMARY, fallback: { command: ['fake-b', '--effort', '{effort}', '{instructions}'], effort: { default: 'xhigh' } } });
  try {
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    assert.equal(f.classified.outcome, 'quota-hold');
    const r = runner.next(g(), card, f.run);
    assert.equal(reviewerOf(r.directive), 'backup');
    f = await runner.formalReview(g(), card, r.run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(argv.backup[0]!.slice(0, 2), ['--effort', 'xhigh']);
    assert.equal(f.run.review.invocations.at(-1)?.reviewer, 'backup');
    assert.equal(f.run.review.invocations.at(-1)?.effort, 'xhigh');
  } finally {
    fx.cleanup();
  }
});

/** The `.review` directory a formal review of the run writes to: the card worktree when it exists, else the main checkout. */
function reviewDirOf(fx: { repo: { mainRoot: string } }, run: CardRun): string {
  return path.join(run.worktree && existsSync(run.worktree) ? run.worktree : fx.repo.mainRoot, '.review');
}

/** Dispatch the primary while a live writer holds the card-run lock at commit time: the result is retained, the reservation stays. */
async function retainedHigh() {
  const s = await atReview(false, { formalReview: EFFORT_PRIMARY, diff: THRESHOLD_DIFF, lockTimeoutMs: 30 });
  const lock = `${s.fx.store.cardFile(s.goalId, s.card.id)}.lock`;
  // The caller cleans the fixture once it has the result; a failure here cleans it (and the lock) before it propagates.
  let handedOver = false;
  try {
    s.hooks.onPrimary = () => writeFileSync(lock, `pid=${process.pid} at=now nonce=held`, 'utf8');
    await assert.rejects(() => s.runner.formalReview(s.g(), s.card, s.run), /locked/i);
    s.hooks.onPrimary = undefined;
    const persisted = s.fx.store.getCardRun(s.goalId, s.card.id)!;
    const pending = persisted.review.invocations.find((i) => i.outcome === 'pending');
    assert.equal(pending?.effort, 'high', 'the reservation records the level');
    handedOver = true;
    return { ...s, persisted, stem: pending!.invocationId.slice(3) };
  } finally {
    rmSync(lock, { force: true });
    if (!handedOver) s.fx.cleanup();
  }
}

test('a result retained from its envelope is committed with the effort its reservation recorded [T1-OPUS55-R3 R3]', async () => {
  const { fx, runner, card, g, calls, persisted } = await retainedHigh();
  try {
    const f = await runner.formalReview(g(), card, persisted);
    assert.deepEqual(calls, ['primary'], 'committed from the envelope, not run again');
    assert.equal(f.run.review.invocations.at(-1)?.outcome, 'pass');
    assert.equal(f.run.review.invocations.at(-1)?.effort, 'high');
    assert.equal(f.run.review.invocations.at(-1)?.timeoutMs, 1_000, 'and with the timeout its reservation recorded (T0-R3-RECONCILE-TIMEOUT)');
  } finally {
    fx.cleanup();
  }
});

test('a reservation with no envelope past the timeout and the grace is charged as a no-verdict with the effort it recorded [T1-OPUS55-R3 R3]', async () => {
  const { fx, runner, card, g, calls, persisted, stem } = await retainedHigh();
  try {
    const dir = reviewDirOf(fx, persisted);
    rmSync(path.join(dir, `${stem}.result.json`), { force: true });
    rmSync(path.join(dir, `${stem}.log`), { force: true });
    fx.advance(1000 + RECONCILE_GRACE_MS + 1);
    const f = await runner.formalReview(g(), card, persisted);
    assert.deepEqual(calls, ['primary'], 'charged, not run again');
    assert.equal(f.run.review.invocations.at(-1)?.outcome, 'no-verdict');
    assert.equal(f.run.review.invocations.at(-1)?.effort, 'high');
  } finally {
    fx.cleanup();
  }
});

/** The three unusable envelopes of T0-R3-FILES-PUBLISH acceptance 2, each written over the retained `<stem>.result.json`. */
const UNUSABLE_ENVELOPES: { name: string; spoil: (file: string) => void }[] = [
  { name: 'holds not json (the parse throws)', spoil: (file) => writeFileSync(file, 'not json', 'utf8') },
  { name: 'is a directory (the read throws)', spoil: (file) => { rmSync(file, { force: true }); mkdirSync(file); } },
  { name: 'names another invocation', spoil: (file) => writeFileSync(file, JSON.stringify({ ...(JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>), invocationId: 'r3:someone-else' }), 'utf8') },
];

for (const c of UNUSABLE_ENVELOPES) {
  test(`T0-R3-FILES-PUBLISH acceptance 2: a retained envelope that ${c.name}, no log, past the timeout and the grace, is charged as a no-verdict with effort high and no reviewer run [R3] [R5]`, async () => {
    const { fx, runner, card, g, calls, persisted, stem } = await retainedHigh();
    try {
      const dir = reviewDirOf(fx, persisted);
      c.spoil(path.join(dir, `${stem}.result.json`));
      rmSync(path.join(dir, `${stem}.log`), { force: true });
      fx.advance(1000 + RECONCILE_GRACE_MS + 1);
      const f = await runner.formalReview(g(), card, persisted);
      assert.deepEqual(calls, ['primary'], 'charged, not run again');
      assert.equal(f.run.review.invocations.at(-1)?.outcome, 'no-verdict');
      assert.equal(f.run.review.invocations.at(-1)?.effort, 'high');
    } finally {
      fx.cleanup();
    }
  });
}

/** Three changed lines of a file git treats as binary (NUL bytes), shown as text: at the threshold. */
const NUL_THRESHOLD_DIFF = 'diff --git a/src/t0-fb.ts b/src/t0-fb.ts\n--- a/src/t0-fb.ts\n+++ b/src/t0-fb.ts\n@@ -1 +1,2 @@\n-a\u0000b\n+a\u0000c\n+d\n';

test('in a git repository the level is counted from the pinned candidate range, never from HEAD, NUL-byte hunks included [T1-OPUS55-R3-2 acceptance 8] [R2] [R5]', async () => {
  const { fx, makeRunner, card, g, argv, run } = await atReview(false, {
    formalReview: EFFORT_PRIMARY,
    script: {
      ...POLICY_READ,
      'git rev-parse': { stdout: 'sha-1\n' },
      'git status': { stdout: '' },
      'git diff --text main...sha-1': { stdout: NUL_THRESHOLD_DIFF },
      'git diff --text main...HEAD': { stdout: SMALL_DIFF },
    },
  });
  try {
    const f = await makeRunner(fx.config, { ...fx.repo, isGit: true }).formalReview(g(), card, run);
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(argv.primary[0]!.slice(0, 2), ['--effort', 'high']);
    assert.equal(f.run.review.invocations.at(-1)?.effort, 'high');
  } finally {
    fx.cleanup();
  }
});

/**
 * A two-line candidate renaming `source` to src/t0-fb.ts, its diff headers as git writes them (a non-ASCII name C-quoted with
 * octal escapes). The scripted git lists it as git does: with rename detection by the destination only, with --no-renames by
 * the source and the destination.
 */
const RENAMES_OUT_OF_CORE = [
  { name: 'a file out of src/core/** [T1-OPUS55-R3-2 acceptance 9] [R6]', source: 'src/core/old.ts', headers: 'diff --git a/src/core/old.ts b/src/t0-fb.ts\nsimilarity index 95%\nrename from src/core/old.ts', glob: 'src/core/**' },
  { name: 'a non-ASCII file out of the single-segment glob src/core/*.ts [T1-RENAME-PATHS acceptance 3] [R3]', source: 'src/core/é.ts', headers: 'diff --git "a/src/core/\\303\\251.ts" b/src/t0-fb.ts\nsimilarity index 95%\nrename from "src/core/\\303\\251.ts"', glob: 'src/core/*.ts' },
];

for (const { name, source, headers, glob } of RENAMES_OUT_OF_CORE) {
  test(`a candidate that renames ${name} under the threshold runs at high: the changed paths name the rename source`, async () => {
    const renamed = `${headers}\nrename to src/t0-fb.ts\n@@ -1 +1 @@\n-a\n+b\n`;
    const script = { 'git diff --name-only -z': (args: string[]) => ({ stdout: args.includes('--no-renames') ? `${source}\u0000src/t0-fb.ts\u0000` : 'src/t0-fb.ts\u0000' }) };
    const effort = { default: 'medium', high: { minChangedLines: 3, paths: [glob] } };
    const { fx, runner, card, g, argv, run } = await atReview(false, { formalReview: { ...EFFORT_PRIMARY, effort }, diff: renamed, script, allowPaths: ['src/t0-fb.ts', source] });
    try {
      const f = await runner.formalReview(g(), card, run);
      assert.deepEqual(argv.primary[0]!.slice(0, 2), ['--effort', 'high']);
      assert.equal(f.run.review.invocations.at(-1)?.effort, 'high');
    } finally {
      fx.cleanup();
    }
  });
}

/** The Codex primary form: `{effort}` inside a longer argument. */
const EMBEDDED_PRIMARY = { ...EFFORT_PRIMARY, command: ['fake-p', '-c', 'model_reasoning_effort={effort}', '{instructions}'] };

for (const [diff, level] of [[THRESHOLD_DIFF, 'high'], [SMALL_DIFF, 'medium']] as const) {
  test(`an argv carrying {effort} inside a longer argument receives model_reasoning_effort=${level} and records ${level} [T1-OPUS55-R3-2 acceptance 3] [R2] [R3]`, async () => {
    const { fx, runner, card, g, argv, run } = await atReview(false, { formalReview: EMBEDDED_PRIMARY, diff });
    try {
      const f = await runner.formalReview(g(), card, run);
      assert.deepEqual(argv.primary[0]!.slice(0, 2), ['-c', `model_reasoning_effort=${level}`]);
      assert.equal(f.run.review.invocations.at(-1)?.effort, level);
    } finally {
      fx.cleanup();
    }
  });
}

test('a small candidate whose changed path matches high.paths runs at high without a rename [T1-OPUS55-R3-3 acceptance 11] [R2]', async () => {
  const { fx, runner, card, g, argv, run } = await atReview(false, { formalReview: { ...EFFORT_PRIMARY, effort: { default: 'medium', high: { minChangedLines: 500, paths: ['src/t0-fb.ts'] } } }, diff: SMALL_DIFF });
  try {
    const f = await runner.formalReview(g(), card, run);
    assert.deepEqual(argv.primary[0]!.slice(0, 2), ['--effort', 'high']);
    assert.equal(f.run.review.invocations.at(-1)?.effort, 'high');
  } finally {
    fx.cleanup();
  }
});

test('T0-BASE-SYNC-HOLD-NARRATION acceptance 2: both formal reviewers held are narrated as a hold of both, and a held primary without a fallback as its own', async () => {
  const both = await atReview();
  try {
    both.primary.push(HOLD_120);
    let f = await both.runner.formalReview(both.g(), both.card, both.run);
    let r = both.runner.next(both.g(), both.card, f.run);
    both.backup.push(HOLD_60);
    f = await both.runner.formalReview(both.g(), both.card, r.run);
    r = both.runner.next(both.g(), both.card, f.run);
    assert.equal(r.directive.kind, 'wait', r.directive.narration);
    if (r.directive.kind === 'wait') assert.ok(r.directive.narration.startsWith('Formal reviewers primary and fallback backup both reported a quota/rate limit'), r.directive.narration);
  } finally {
    both.fx.cleanup();
  }
  const alone = await atReview(false);
  try {
    alone.primary.push(HOLD_60);
    const f = await alone.runner.formalReview(alone.g(), alone.card, alone.run);
    const r = alone.runner.next(alone.g(), alone.card, f.run);
    assert.equal(r.directive.kind, 'wait', r.directive.narration);
    if (r.directive.kind === 'wait') assert.ok(r.directive.narration.startsWith('Formal reviewer primary reported a quota/rate limit'), r.directive.narration);
  } finally {
    alone.fx.cleanup();
  }
});

// T0-R3-RECONCILE-TIMEOUT (issue #96): a pending R3 decision is reconciled against the timeout recorded on its reservation.

const TEN_MIN = 600_000;
/** The base-sync reviewer the reconciliation scenarios configure, with a 600 s timeout of its own. */
const BASE_SYNC = { command: ['fake-s', '{instructions}'], reviewer: 'base-sync', timeoutMs: TEN_MIN, shell: false };

/** The pending reservation of the card and its retained `.reservation.json`, read while the reviewer runs. */
function readReservation(s: Awaited<ReturnType<typeof atReview>>): { stored?: number; file?: number } {
  const run = s.fx.store.getCardRun(s.goalId, s.card.id)!;
  const pending = run.review.invocations.find((i) => i.outcome === 'pending')!;
  const file = path.join(reviewDirOf(s.fx, run), `${pending.invocationId.slice(3)}.reservation.json`);
  const retained = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { timeoutMs?: number; reservation?: { timeoutMs?: number } }) : undefined;
  return { stored: pending.timeoutMs, file: retained?.timeoutMs ?? retained?.reservation?.timeoutMs };
}

test('T0-R3-RECONCILE-TIMEOUT acceptance 1: a primary and a fallback dispatch each record their own timeout on the pending reservation and its retained file, and the decided invocation keeps it [R1]', async () => {
  const s = await atReview(true, { fallback: { timeoutMs: TEN_MIN } });
  try {
    const seen: Array<{ reviewer: string; stored?: number; file?: number }> = [];
    s.hooks.onPrimary = () => seen.push({ reviewer: 'primary', ...readReservation(s) });
    s.hooks.onBackup = () => seen.push({ reviewer: 'backup', ...readReservation(s) });
    s.primary.push(HOLD_60);
    const held = await s.runner.formalReview(s.g(), s.card, s.run);
    assert.equal(held.run.review.invocations.at(-1)?.outcome, 'quota-hold');
    assert.equal(held.run.review.invocations.at(-1)?.timeoutMs, 1_000, 'the decided primary invocation keeps the primary timeout');
    const passed = await s.runner.formalReview(s.g(), s.card, held.run);
    assert.equal(passed.run.review.invocations.at(-1)?.reviewer, 'backup');
    assert.equal(passed.run.review.invocations.at(-1)?.timeoutMs, TEN_MIN, 'the decided fallback invocation keeps the fallback timeout');
    assert.deepEqual(seen, [{ reviewer: 'primary', stored: 1_000, file: 1_000 }, { reviewer: 'backup', stored: TEN_MIN, file: TEN_MIN }], 'recorded on the reservation while each reviewer runs');
  } finally {
    s.fx.cleanup();
  }
});

/** A pending formal invocation of `reviewer` with no envelope, no log and no failure marker, dispatched now. */
function injectPendingDecision(s: Awaited<ReturnType<typeof atReview>>, reviewer: string, timeoutMs: number | undefined, baseSync = false): string {
  const invocationId = `r3:${s.card.id}.r3.1.${baseSync ? 'bbbbbbbb' : reviewer === 'primary' ? 'aaaaaaaa' : 'cccccccc'}`;
  s.fx.store.updateCardRun(s.goalId, s.card.id, (current) => {
    const latest = current!;
    const pending: ReviewInvocation = { invocationId, candidateDigest: latest.candidate!.digest, candidateSha: latest.candidate!.sha, base: s.fx.config.base, policyVersion: s.fx.config.reviewPolicyVersion, reviewer, requestedAt: s.fx.now(), outcome: 'pending', ...(timeoutMs ? { timeoutMs } : {}), ...(baseSync ? { baseSync: true } : {}) };
    return { ...latest, review: { ...latest.review, invocations: [...latest.review.invocations, pending] } };
  });
  return invocationId;
}

/**
 * The pending decision checked at both edges through `runner`: at an age of exactly `timeoutMs` plus the grace it is in
 * flight (`review r3` refuses, no reviewer runs); 1 ms later it is charged as a no-verdict without running a reviewer.
 */
async function assertReconciledAt(s: Awaited<ReturnType<typeof atReview>>, runner: CardRunner, invocationId: string, timeoutMs: number): Promise<void> {
  const reserved = s.fx.store.getCardRun(s.goalId, s.card.id)!.review.invocations.find((i) => i.invocationId === invocationId)!;
  const requestedAt = reserved.requestedAt;
  const recorded = reserved.timeoutMs;
  s.fx.advance(Date.parse(requestedAt) + timeoutMs + RECONCILE_GRACE_MS - Date.parse(s.fx.now()));
  await assert.rejects(runner.formalReview(s.g(), s.card, s.fx.store.getCardRun(s.goalId, s.card.id)!), /a formal review of this card is in flight/, 'at the timeout and the grace the decision is in flight');
  assert.equal(s.fx.store.getCardRun(s.goalId, s.card.id)!.review.invocations.find((i) => i.invocationId === invocationId)?.outcome, 'pending');
  s.fx.advance(1);
  const charged = await runner.formalReview(s.g(), s.card, s.fx.store.getCardRun(s.goalId, s.card.id)!);
  const decided = charged.run.review.invocations.find((i) => i.invocationId === invocationId);
  assert.equal(decided?.outcome, 'no-verdict', '1 ms past it the decision is charged');
  assert.equal(decided?.timeoutMs, recorded, 'the charged decision keeps the timeout its reservation recorded, or none');
  assert.deepEqual(s.calls, [], 'no reviewer runs, in flight or charged');
}

for (const kind of ['fallback', 'base-sync'] as const) {
  const reviewer = kind === 'fallback' ? 'backup' : 'base-sync';
  const changes: Array<[string, Record<string, unknown>]> = [
    ['renamed', kind === 'fallback' ? { fallback: { ...FALLBACK, reviewer: 'backup-renamed', timeoutMs: TEN_MIN } } : { baseSync: { ...BASE_SYNC, reviewer: 'base-sync-renamed' } }],
    ['removed', kind === 'fallback' ? { fallback: undefined } : { baseSync: undefined }],
    ['given 1 s timeouts', { timeoutMs: 1_000, fallback: { ...FALLBACK, timeoutMs: 1_000 }, ...(kind === 'base-sync' ? { baseSync: { ...BASE_SYNC, timeoutMs: 1_000 } } : {}) }],
  ];
  for (const [change, formal] of changes) {
    test(`T0-R3-RECONCILE-TIMEOUT acceptance 2: a pending ${kind} decision with a recorded 600 s timeout is in flight until 600 s and the grace and charged 1 ms later when the ${kind} reviewer is ${change} while it runs [R2]`, async () => {
      const s = await atReview(true, { fallback: { timeoutMs: TEN_MIN }, formalReview: kind === 'base-sync' ? { baseSync: BASE_SYNC } : {} });
      try {
        const invocationId = injectPendingDecision(s, reviewer, TEN_MIN, kind === 'base-sync');
        const changed = s.makeRunner({ ...s.fx.config, formalReview: { ...s.fx.config.formalReview, ...formal } } as typeof s.fx.config);
        await assertReconciledAt(s, changed, invocationId, TEN_MIN);
      } finally {
        s.fx.cleanup();
      }
    });
  }
}

test('T0-R3-RECONCILE-TIMEOUT acceptance 3: a pending primary decision with no recorded timeout is reconciled against the live timeout, as before [R2]', async () => {
  const s = await atReview(true, { fallback: { timeoutMs: TEN_MIN } });
  try {
    const invocationId = injectPendingDecision(s, 'primary', undefined);
    await assertReconciledAt(s, s.runner, invocationId, 1_000);
  } finally {
    s.fx.cleanup();
  }
});

test('T0-R3-RECONCILE-TIMEOUT acceptance 4: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the recorded timeout [R3]', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
  const sentence = 'The timeout of that reconciliation is the one the reservation records, the timeout of the reviewer the decision was dispatched to (card T0-R3-RECONCILE-TIMEOUT, issue #96): renaming or removing `formalReview.fallback` or `formalReview.baseSync`, or changing a `timeoutMs`, while a decision runs never shortens or lengthens it, and a reservation written before the field is reconciled against the live timeout of the reviewer it names.';
  assert.ok(read('docs', 'OPERATIONS.md').includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
  const changelog = read('CHANGELOG.md');
  const unreleased = changelogSince010(changelog);
  const entry = '- R3 reconcile timeout, card T0-R3-RECONCILE-TIMEOUT (issue #96): a formal reservation records the timeout of the reviewer it is dispatched to, and a pending decision with no result is reconciled against that recorded timeout, so a configuration change while it runs (the fallback or the base-sync reviewer renamed or removed, a timeout changed) no longer charges it early; a reservation written before the field is reconciled as before.';
  assert.ok(unreleased.includes(entry), `CHANGELOG.md Unreleased states: ${entry}`);
});

test('T0-R3-RECONCILE-TIMEOUT acceptance 3: a pending fallback decision with no recorded timeout is reconciled against the live timeout of the fallback it names, as before [R2]', async () => {
  const s = await atReview(true, { fallback: { timeoutMs: TEN_MIN } });
  try {
    const invocationId = injectPendingDecision(s, 'backup', undefined);
    await assertReconciledAt(s, s.runner, invocationId, TEN_MIN);
  } finally {
    s.fx.cleanup();
  }
});

test('T0-SHIP-QUOTA-RESET (issue 54): a formal-review quota wait names the later reset the reviewer pool already keeps', async () => {
  const { fx, runner, card, g, primary, hooks, run } = await atReview(false);
  try {
    const later = addMs(fx.now(), 90_000);
    hooks.onPrimary = () => {
      const pool = g().reviewPool;
      const other = fx.queue.enqueue({ pool, repository: 'Asun28/other', candidateDigest: 'other-1', base: 'main', policyVersion: 'p', reviewer: 'primary', requester: 'other', deadline: addMs(fx.now(), 3_600_000), now: fx.now() }).request;
      fx.queue.hold(other.key, later, 'another card held the pool longer', fx.now());
    };
    primary.push(HOLD_60);
    const f = await runner.formalReview(g(), card, run);
    assert.equal(f.classified.outcome, 'quota-hold');
    const r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'wait', r.directive.narration);
    if (r.directive.kind === 'wait') {
      assert.equal(r.directive.on, 'review-quota');
      assert.equal(r.directive.pollSeconds, 90, 'the pool reset, not the 60-second hold');
      assert.ok(r.directive.narration.includes(`holding until ${later}`), r.directive.narration);
    }
  } finally {
    fx.cleanup();
  }
});

test('T0-SHIP-QUOTA-RESET (issue 54): with both reviewers held the wait names the chosen reviewer and its own pool reset, never the other pool', async () => {
  const { fx, runner, card, g, primary, backup, hooks, run } = await atReview();
  try {
    const own = addMs(fx.now(), 90_000);
    const others = addMs(fx.now(), 150_000);
    const holdPool = (pool: string, until: string, digest: string) => {
      const other = fx.queue.enqueue({ pool, repository: 'Asun28/other', candidateDigest: digest, base: 'main', policyVersion: 'p', reviewer: 'x', requester: 'other', deadline: addMs(fx.now(), 3_600_000), now: fx.now() }).request;
      fx.queue.hold(other.key, until, 'another card held the pool longer', fx.now());
    };
    hooks.onPrimary = () => holdPool(`${g().reviewPool}/primary`, own, 'other-p');
    hooks.onBackup = () => holdPool(`${g().reviewPool}/backup`, others, 'other-b');
    primary.push(HOLD_60);
    let f = await runner.formalReview(g(), card, run);
    let r = runner.next(g(), card, f.run);
    assert.equal(reviewerOf(r.directive), 'backup');
    backup.push(HOLD_120);
    f = await runner.formalReview(g(), card, r.run);
    r = runner.next(g(), card, f.run);
    assert.equal(r.directive.kind, 'wait', r.directive.narration);
    if (r.directive.kind === 'wait') {
      assert.equal(r.directive.pollSeconds, 90, "the primary's earlier hold, raised to its own pool's reset");
      assert.ok(r.directive.narration.includes(`holding until ${own}`), r.directive.narration);
      assert.ok(!r.directive.narration.includes(others), 'never the other pool');
    }
  } finally {
    fx.cleanup();
  }
});

test('T0-PROMPT-TRANSPORT-LOOP acceptance 2: the default primary, whose argv holds {instructions}, receives the prompt as its last argv element with no fenced diff [R1]', async () => {
  const { fx, runner, g, card, run, argv } = await atReview();
  try {
    assert.equal((await runner.formalReview(g(), card, run)).classified.outcome, 'pass');
    const last = argv.primary[0]!.at(-1)!;
    assert.deepEqual([last.includes('## Candidate'), last.includes('```diff')], [true, false]);
  } finally {
    fx.cleanup();
  }
});

test('T0-REVIEW-INPUT-STEPS acceptance 2: with no fallback, a primary 429 that names no retry time holds the reviewer for 900000 ms from the fixture time [R2] [R4]', async () => {
  const { fx, runner, card, g, run } = await atReview(false, { script: { 'fake-p --schema': { stderr: '429 Too Many Requests\n', exitCode: 1 } } });
  try {
    const f = await runner.formalReview(g(), card, run);
    assert.deepEqual([f.classified.outcome, f.run.review.invocations.at(-1)?.holdUntil], ['quota-hold', '2026-09-11T00:15:00.000Z']);
  } finally {
    fx.cleanup();
  }
});

test('T0-REVIEW-INPUT-STEPS acceptance 3: a retained quota-hold envelope with no hold time recovers a hold 900000 ms after its at [R2] [R4]', async () => {
  const { fx, runner, card, g, persisted, stem } = await retainedHigh();
  try {
    const file = path.join(reviewDirOf(fx, persisted), `${stem}.result.json`);
    const { verdict: _v, holdUntil: _h, retryAfterMs: _r, ...rest } = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
    writeFileSync(file, JSON.stringify({ ...rest, outcome: 'quota-hold', runStatus: 'tool_error' }), 'utf8');
    const f = await runner.formalReview(g(), card, persisted);
    assert.deepEqual([rest['at'], f.classified.outcome, f.run.review.invocations.at(-1)?.holdUntil], ['2026-09-11T00:00:00.000Z', 'quota-hold', '2026-09-11T00:15:00.000Z']);
  } finally {
    fx.cleanup();
  }
});

test('T0-REVIEW-INPUT-STEPS acceptance 4: an empty candidate diff is refused at the pre-review and the review directive with the whole message, and nothing is written [R4] [R7]', async () => {
  let empty = false;
  const s = await atReview(true, { script: { 'git diff --text': () => ({ stdout: empty ? '' : 'diff --git a/src/t0-fb.ts b/src/t0-fb.ts\n+export const fb = 1;\n' }) } });
  try {
    const refused = async (goalId: string, call: () => Promise<unknown>, run: CardRun) => {
      const before = [s.fx.store.getCardRun(goalId, run.cardId), s.fx.events(goalId)];
      await assert.rejects(call, { message: `no committed candidate diff against ${run.base?.oid ?? 'main'} in ${path.dirname(reviewDirOf(s.fx, run))}; commit the candidate first` });
      assert.deepEqual([s.fx.store.getCardRun(goalId, run.cardId), s.fx.events(goalId)], before);
    };
    writeCard(s.fx, { id: 'T0-FB2', title: 'empty diff', allowPaths: ['src/t0-fb.ts'] });
    const goal = s.fx.controller.createGoal({ text: 'implement T0-FB2', source: 'card', ref: 'T0-FB2', affectedSurfaces: [] }, { cards: ['T0-FB2'] });
    s.fx.controller.next(goal.id);
    s.fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: ['T0-FB2'] } });
    const card = s.fx.card('T0-FB2');
    const pre = s.runner.next(s.fx.goal(goal.id), card, s.runner.recordAttempt(s.fx.goal(goal.id), card, s.runner.next(s.fx.goal(goal.id), card, s.fx.controller.ensureCardRun(s.fx.goal(goal.id), 'T0-FB2')).run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-2' }));
    assert.equal(pre.directive.kind, 'pre-review', pre.directive.narration);
    empty = true;
    await refused(goal.id, () => s.runner.preReview(s.fx.goal(goal.id), card, pre.run), pre.run);
    await refused(s.goalId, () => s.runner.formalReview(s.g(), s.card, s.run), s.run);
  } finally {
    s.fx.cleanup();
  }
});

/** The text and the key list in order of a retained JSON file. */
function retained(file: string): { text: string; doc: Record<string, unknown>; keys: string[] } {
  const text = readFileSync(file, 'utf8');
  const doc = JSON.parse(text) as Record<string, unknown>;
  return { text, doc, keys: Object.keys(doc) };
}

test('T0-R3-FILES-NAMES acceptance 1: an R3 pass writes the reservation, the result envelope and the canonical verdict under .review/ with the stem rule, the keys and the bytes of the base [R1] [R2] [R3] [R5]', async () => {
  const { fx, runner, g, card, run } = await atReview(false);
  try {
    const f = await runner.formalReview(g(), card, run);
    const decided = f.run.review.invocations.at(-1)!;
    assert.equal(decided.outcome, 'pass');
    const stem = decided.invocationId.slice('r3:'.length);
    assert.match(stem, /^T0-FB\.r3\.1\.[0-9a-f]{8}$/);
    const dir = reviewDirOf(fx, f.run);
    const names = readdirSync(dir);
    assert.deepEqual([`${stem}.reservation.json`, `${stem}.result.json`, 'T0-FB.json'].filter((n) => names.includes(n)), [`${stem}.reservation.json`, `${stem}.result.json`, 'T0-FB.json']);
    const reservation = retained(path.join(dir, `${stem}.reservation.json`));
    assert.equal(reservation.text, JSON.stringify(reservation.doc, null, 2) + '\n');
    assert.deepEqual(reservation.keys, ['invocationId', 'candidateSha', 'candidateDigest', 'requestedAt', 'changedPaths', 'seen', 'policyHash', 'timeoutMs']);
    const envelope = retained(path.join(dir, `${stem}.result.json`));
    assert.equal(envelope.text, stableStringify(envelope.doc) + '\n');
    assert.deepEqual(envelope.keys, ['advisory', 'at', 'candidateDigest', 'candidateSha', 'changedPaths', 'durationMs', 'invocationId', 'key', 'logRef', 'outcome', 'policyHash', 'reasons', 'receiptSha256', 'runStatus', 'seen', 'seq', 'verdict', 'verdictRef']);
    const canonical = retained(path.join(dir, 'T0-FB.json'));
    assert.equal(canonical.text, stableStringify(canonical.doc) + '\n');
    assert.deepEqual(canonical.keys, ['axes', 'branch', 'invocationId', 'policy_hash', 'reasons', 'reviewer', 'run_status', 'sha', 'verdict']);
  } finally {
    fx.cleanup();
  }
});

test('T0-R3-FILES-NAMES acceptance 2: a dispatch whose command is empty rejects and leaves <stem>.failed.json with the keys and the bytes of the base [R2] [R3] [R5]', async () => {
  const s = await atReview(false);
  try {
    const empty = s.makeRunner({ ...s.fx.config, formalReview: { ...s.fx.config.formalReview, command: [''] } } as typeof s.fx.config);
    await assert.rejects(empty.formalReview(s.g(), s.card, s.run), /review command is empty/);
    const markers = readdirSync(reviewDirOf(s.fx, s.run)).filter((n) => n.endsWith('.failed.json'));
    assert.equal(markers.length, 1, markers.join(', '));
    assert.match(markers[0]!, /^T0-FB\.r3\.1\.[0-9a-f]{8}\.failed\.json$/);
    const marker = retained(path.join(reviewDirOf(s.fx, s.run), markers[0]!));
    assert.equal(marker.text, JSON.stringify(marker.doc, null, 2) + '\n');
    assert.deepEqual(marker.keys, ['invocationId', 'candidateSha', 'at', 'error', 'key', 'seq']);
  } finally {
    s.fx.cleanup();
  }
});

/** Card T1-REVIEW-POLICY-PIN: a git-mode card at R2 on sha-1, an uncommitted REVIEW.md in the main checkout, and `read` answering the merge base read. */
function policyPin(config: Record<string, unknown> = {}, verdict = PASS) {
  const fx = makeFixture({ config: { gateRequired: true, preReview: { command: ['fake-r2', '{instructions}'], reviewer: 'fake-r2', rounds: 3, timeoutMs: 1000, onExhausted: 'stop', shell: false }, formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false }, ...config } });
  writeFileSync(path.join(fx.repo.mainRoot, 'REVIEW.md'), 'checkout policy\n', 'utf8');
  const read: { mergeBase: Partial<ExecReceipt>; tree: string } = { mergeBase: { stdout: 'base-1\n' }, tree: '100644 blob blob-1\tREVIEW.md\n' };
  const prompts: string[] = [];
  const script = scriptedRunner({
    'git merge-base main sha-1': () => read.mergeBase,
    'git ls-tree --full-tree base-1 -- REVIEW.md': () => ({ stdout: read.tree }),
    'git cat-file blob blob-1': { stdout: 'merge base policy\n' },
    'git rev-parse': { stdout: 'sha-1\n' },
    'git status': { stdout: '' },
    'git diff --name-only': { stdout: 'src/t1-pin.ts\u0000' },
    'git diff': { stdout: 'diff --git a/src/t1-pin.ts b/src/t1-pin.ts\n+export const pin = 1;\n' },
    'fake-r': (args) => (prompts.push(args.at(-1)!), { stdout: verdict }),
  });
  const ship = new DryRunShipPath(['merged']);
  const runner = new CardRunner({ ...fx.deps, repo: { ...fx.repo, isGit: true }, shipPath: ship, runner: script });
  writeCard(fx, { id: 'T1-PIN', title: 'policy pin', allowPaths: ['src/t1-pin.ts'] });
  const goal = fx.controller.createGoal({ text: 'implement T1-PIN', source: 'card', ref: 'T1-PIN', affectedSurfaces: [] }, { cards: ['T1-PIN'] });
  fx.controller.next(goal.id);
  fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: ['T1-PIN'] } });
  const card = fx.card('T1-PIN');
  const g = () => fx.goal(goal.id);
  const r = runner.next(g(), card, fx.controller.ensureCardRun(g(), 'T1-PIN'));
  runner.next(g(), card, runner.recordAttempt(g(), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' }));
  return { fx, runner, ship, card, g, read, prompts, stored: () => fx.store.getCardRun(goal.id, 'T1-PIN')!, merges: () => fx.ops.list({ goalId: goal.id, kind: 'merge' }).length };
}

test('T1-REVIEW-POLICY-PIN acceptance 2: in git mode R2, R3 and the ship binding apply and hash the REVIEW.md of the merge base, not the checkout file [R2] [R3]', async () => {
  const { fx, runner, card, g, prompts, stored } = policyPin();
  try {
    const hash = createHash('sha256').update('merge base policy\n', 'utf8').digest('hex');
    const round = await runner.preReview(g(), card, stored());
    assert.equal(runner.next(g(), card, round.run).directive.kind, 'review');
    const f = await runner.formalReview(g(), card, stored());
    assert.deepEqual(prompts.map((p) => [p.includes('merge base policy'), p.includes('checkout policy')]), [[true, false], [true, false]]);
    assert.deepEqual([round.round.policyHash, f.run.review.invocations.at(-1)?.policyHash, runner.shipBindings(f.run).policyHash], [hash, hash, hash]);
  } finally {
    fx.cleanup();
  }
});

test('T1-REVIEW-POLICY-PIN acceptance 3-4: a merge base without REVIEW.md gives the built-in text; while the merge base read fails, R2, R3 and the ship refuse with nothing run or recorded [R2] [R4]', async () => {
  const { fx, runner, ship, card, g, read, prompts, stored, merges } = policyPin();
  const refused = /git merge-base main sha-1 failed \(exit 128\)/;
  const failing = (fail: boolean) => void (read.mergeBase = fail ? { exitCode: 128, stderr: 'fatal: Not a valid object name main\n' } : { stdout: 'base-1\n' });
  try {
    read.tree = '';
    failing(true);
    await assert.rejects(() => runner.preReview(g(), card, stored()), refused);
    assert.deepEqual([prompts.length, stored().preReview.rounds.length], [0, 0]);
    failing(false);
    const round = await runner.preReview(g(), card, stored());
    assert.deepEqual([prompts[0]!.includes('Must-block: out of scope'), prompts[0]!.includes('checkout policy')], [true, false]);
    assert.equal(runner.next(g(), card, round.run).directive.kind, 'review');
    failing(true);
    await assert.rejects(() => runner.formalReview(g(), card, stored()), refused);
    assert.deepEqual([prompts.length, stored().review.invocations.length], [1, 0]);
    failing(false);
    assert.equal((await runner.formalReview(g(), card, stored())).classified.outcome, 'pass');
    failing(true);
    assert.throws(() => runner.next(g(), card, stored()), refused);
    assert.throws(() => runner.shipBindings(stored()), refused);
    assert.deepEqual([ship.requests.length, merges()], [0, 0]);
    failing(false);
    assert.deepEqual([runner.next(g(), card, stored()).directive.kind, ship.requests.length, merges()], ['close', 1, 1]);
  } finally {
    fx.cleanup();
  }
});

test('T1-REVIEW-POLICY-PIN R3 decisions 1-2: a ship whose merge base read fails records no R2 hand-off and no event first, and its binding reads no second time [R4]', async () => {
  const { fx, runner, card, g, read, stored } = policyPin({ gateRequired: false, preReview: { command: ['fake-r2', '{instructions}'], reviewer: 'fake-r2', rounds: 1, timeoutMs: 1000, onExhausted: 'ship', shell: false }, formalReview: { command: [], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } }, BLOCK.replace('src/t0-fb.ts', 'src/t1-pin.ts'));
  const handoffs = () => [stored().preReview.handoffs.length, fx.events(g().id).filter((e) => e.type === 'PRE_REVIEW_DECIDED' && e.data['exhausted'] === true).length];
  try {
    const round = await runner.preReview(g(), card, stored());
    read.mergeBase = { exitCode: 128, stderr: 'fatal: Not a valid object name main\n' };
    assert.throws(() => runner.next(g(), card, round.run), /git merge-base main sha-1 failed \(exit 128\)/);
    assert.deepEqual(handoffs(), [0, 0]);
    let reads = 0; // decision 2: only the first read succeeds, so a second read would fail after the hand-off
    Object.defineProperty(read, 'mergeBase', { get: () => (++reads === 1 ? { stdout: 'base-1\n' } : { exitCode: 128, stderr: 'fatal: Not a valid object name main\n' }) });
    assert.deepEqual([runner.next(g(), card, stored()).directive.kind, ...handoffs(), reads], ['close', 1, 1, 1]);
  } finally {
    fx.cleanup();
  }
});

/** The primary R3 passes; then a runner with the top-level `reviewer` given ships. Returns the formal request's key (card T0-SHIP-REQUEST-STAGE). */
async function shipAfterPrimaryPass(reviewer: string, withFallback: boolean, before?: (s: Awaited<ReturnType<typeof atReview>>, formalKey: string) => void) {
  const s = await atReview(withFallback);
  const f = await s.runner.formalReview(s.g(), s.card, s.run);
  assert.equal(f.classified.outcome, 'pass');
  const [formal] = s.fx.queue.list();
  before?.(s, formal!.key);
  const r = s.makeRunner({ ...s.fx.config, reviewer }).next(s.g(), s.card, f.run);
  const merges = s.fx.ops.list({ goalId: s.goalId, kind: 'merge' }).map((o) => o.status);
  const state = (q: { pool: string; state: string } | undefined) => [q?.pool, q?.state];
  return { s, kind: r.directive.kind, narration: r.directive.narration, shipCalls: s.ship.requests.length, merges, formal: state(s.fx.queue.get(formal!.key)), others: s.fx.queue.list().filter((q) => q.key !== formal!.key).map(state) };
}

for (const [row, reviewer, withFallback] of [['primary with a fallback', 'primary', true], ['PRIMARY with a fallback', 'PRIMARY', true], ['ship with a fallback', 'ship', true], ['primary without a fallback', 'primary', false]] as Array<[string, string, boolean]>) {
  test(`T0-SHIP-REQUEST-STAGE acceptance 1: reviewer ${row}: the ship has its own request in the goal pool and ships once [R1] [R2]`, async () => {
    const t = await shipAfterPrimaryPass(reviewer, withFallback);
    try {
      assert.deepEqual([t.kind, t.shipCalls, t.merges], ['close', 1, ['succeeded']], t.narration);
      assert.deepEqual(t.formal, [withFallback ? 'default/primary' : 'default', 'completed']);
      assert.deepEqual(t.others, [['default', 'completed']]);
    } finally {
      t.s.fx.cleanup();
    }
  });
}

for (const [row, setup, formalEnd] of [
  ['queued', () => {}, 'cancelled'],
  ['held with retry-after', (s, key) => s.fx.queue.hold(key, '2099-01-01T00:00:00.000Z', '429', s.fx.now()), 'cancelled'],
  ['joined by another card', (s, key) => {
    const q = s.fx.queue.get(key)!;
    s.fx.queue.enqueue({ pool: q.pool, repository: q.repository, candidateDigest: q.candidateDigest, base: q.base, policyVersion: q.policyVersion, reviewer: q.reviewer, requester: 'g-20260911000000-000000:T1-ELSE', deadline: q.deadline, now: s.fx.now() });
  }, 'queued'],
] as Array<[string, (s: Awaited<ReturnType<typeof atReview>>, key: string) => void, string]>) {
  test(`T0-SHIP-REQUEST-STAGE acceptance 2: a formal request an earlier ship requeued, ${row}: the ship ships from the goal pool [R1] [R4] [R5]`, async () => {
    const t = await shipAfterPrimaryPass('primary', true, (s, key) => {
      s.fx.queue.requeue(key, s.fx.now());
      setup(s, key);
    });
    try {
      assert.equal(t.kind, 'close', t.narration);
      assert.deepEqual(t.formal, ['default/primary', formalEnd]);
      assert.deepEqual(t.others, [['default', 'completed']]);
    } finally {
      t.s.fx.cleanup();
    }
  });
}

const CODEX = ['codex', 'exec', '--output-schema', '{schema}'];
/** The wording of codex-cli 0.179.0, each with the name it complains about. */
const STARTUP: Array<(name: string) => string> = [
  (name) => `Error: unknown configuration field \`${name}\` for -c/--config. Use a dedicated flag or set the key in config.toml.\n`,
  (name) => `error: unexpected argument '--${name}' found\n\nUsage: codex exec [OPTIONS] [PROMPT]\n`,
  (name) => `Windows sandbox setup failed: ${name}\n`,
];
const VALUED = ['-a', '-c', '-C', '-i', '-m', '-p', '-s', '--add-dir', '--ask-for-approval', '--cd', '--config', '--disable', '--enable', '--env', '--image', '--local-provider', '--model', '--profile', '--remote', '--remote-auth-token-env', '--sandbox', '--'];
const FLAGS = ['--approve-for-me', '--cloud', '--dangerously-bypass-approvals-and-sandbox', '--dangerously-bypass-hook-trust', '--no-alt-screen', '--no-daemon', '--oss', '--search', '--strict-config', '--worktree', '--yolo'];
const QUOTED = "error: unexpected argument '--quota_window' found\n";

/** A card at R3 whose primary (or the reviewer `opts` adds) runs `command` and always gives `reply`. `step` runs one review and asks for the next move. */
async function withCodex(reply: Partial<ExecReceipt>, command: string[] | undefined, body: (s: Awaited<ReturnType<typeof atReview>> & { runs: () => number; step: (run: CardRun) => ReturnType<typeof stepOf> }) => Promise<void>, opts: Parameters<typeof atReview>[1] = { formalReview: { command: command ?? CODEX } }) {
  let runs = 0;
  const s = await atReview(true, { ...opts, script: { [(command ?? CODEX)[0]!]: () => (runs++, reply) } });
  try {
    await body({ ...s, runs: () => runs, step: (run) => stepOf(s, run) });
  } finally {
    s.fx.cleanup();
  }
}
async function stepOf(s: Awaited<ReturnType<typeof atReview>>, run: CardRun) {
  const f = await s.runner.formalReview(s.g(), s.card, run);
  const last = f.run.review.invocations.at(-1)!;
  return { f, last, next: s.runner.next(s.g(), s.card, f.run), pool: s.fx.queue.pool(s.fx.queue.list().find((q) => q.reviewer === last.reviewer)!.pool, s.fx.now()) };
}

test('Codex startup diagnostics on either stream do not hold a pool or switch reviewer [R1] [R2] [R3]', async () => {
  const rows: Array<[Partial<ExecReceipt>, string[]?]> = STARTUP.flatMap((text) => ['quota_window', 'color_mode'].flatMap((name) => [[{ stdout: text(name) }], [{ stderr: text(name) }]] as Array<[Partial<ExecReceipt>]>));
  rows.push([{ stderr: 'unknown field quota_window' }], [{ stdout: '\n  ERROR:  Sandbox Setup FAILED in quota folder' }], [{ stderr: 'error:unexpected argument quota' }]);
  rows.push([{ stdout: 'Starting.\n', stderr: QUOTED }], [{ stdout: QUOTED, stderr: HOLD_60 }], [{ stderr: QUOTED }, ['C:\\bin\\Codex.exe', 'exec']], [{ stderr: QUOTED }, ['/opt/codex', 'exec']], [{ stderr: QUOTED }, ['codex.cmd', 'e']]);
  rows.push([{ stderr: QUOTED }, ['codex', '--strict-config', '-m', 'review', '--profile=x-m', 'e', 'review']], [{ stderr: QUOTED }, ['codex', '-i', 'a.png', '-m', 'x', 'exec']], [{ stderr: QUOTED }, ['codex', '--image=a.png', 'exec']], [{ stderr: QUOTED }, ['codex', '-ia.png', 'exec']], [{ stderr: QUOTED }, ['codex', '--strict-config', '-m', 'review', '--profile=x', 'e', 'review']], [{ stderr: QUOTED }, ['codex', ...FLAGS, '-mx', ...VALUED.slice(0, -1).flatMap((option) => [option, 'review']), '--image', 'a.png', 'b.png', '--search', 'exec', '-m', 'x']]);
  for (const [reply, command] of rows) await withCodex({ exitCode: 2, ...reply }, command, async (s) => {
    let run = s.run;
    for (const attempt of [1, 2]) {
      const { f, last, next, pool } = await s.step(run);
      const label = `${JSON.stringify([reply, command])} attempt ${attempt}: ${next.directive.narration}`;
      assert.deepEqual([f.classified.outcome, f.classified.runStatus, last.outcome, last.holdUntil, pool.resetAt, pool.active], ['no-verdict', 'tool_error', 'no-verdict', undefined, undefined, []], label);
      assert.deepEqual([f.run.review.noVerdictRetriesUsed, f.run.review.substantiveDecisions], [attempt, 0], label);
      assert.ok(readFileSync(f.logRef!, 'utf8').endsWith(`## stdout\n${reply.stdout ?? ''}\n## stderr\n${reply.stderr ?? ''}`), label);
      assert.deepEqual([next.directive.kind, reviewerOf(next.directive)], attempt === 1 ? ['review', 'primary'] : ['stop', undefined], label);
      run = next.run;
    }
    assert.deepEqual([s.runs(), s.calls], [2, []]);
  });
});

test('a Codex fallback and a Codex base-sync reviewer read a startup diagnostic the same way [R1] [R3]', async () => {
  const cx = { ...FALLBACK, command: CODEX, reviewer: 'cx' };
  for (const opts of [{ fallback: cx }, { formalReview: { baseSync: cx } }]) await withCodex({ exitCode: 2, stderr: QUOTED }, CODEX, async (s) => {
    s.primary.push(HOLD_60);
    const due = opts.fallback ? (await s.step(s.run)).next.run : s.fx.store.saveCardRun({ ...s.run, candidate: { ...s.run.candidate!, baseSync: true }, review: { ...s.run.review, substantiveDecisions: 2 } });
    const { last, pool } = await s.step(due);
    assert.deepEqual([last.reviewer, last.outcome, last.holdUntil, pool.resetAt, s.runs()], ['cx', 'no-verdict', undefined, undefined, 1], JSON.stringify(opts));
  }, opts);
});

test('authentic quota fixtures still dispatch backup with the recorded delay [R4] [R2]', async () => {
  const rows: Array<[Partial<ExecReceipt>, number, string[]?]> = [[{ stderr: HOLD_60 }, 60_000], [{ stdout: HOLD_120 }, 120_000], [{ stderr: 'Error: quota exceeded\n' }, 900_000]];
  // Text that only discusses a startup error, and the same error from a command that is not `codex exec`.
  for (const text of [`The log says ${QUOTED}`, `Notes of the review.\n${QUOTED}`, `"${QUOTED}"`, 'Unknown fields of the quota table\n']) rows.push([{ stdout: text }, 900_000], [{ stderr: text }, 900_000]);
  for (const command of [['codex'], ['codex', 'review'], ['codex', 'review', '--base', 'exec'], ['codex', '--quota_window', 'exec'], ['codex', '--search=x', 'exec'], ['codex', 'a prompt', 'exec'], ['codex', '-m', '--search', 'exec'], ['codex', '--model', '--search', 'exec'], ['codex', '-i', '--search', '-m', 'x', 'exec'], ['npx', 'codex', 'exec'], ['node', '/opt/codex.js', 'exec'], ['codex', '-i', 'a.png', 'exec'], ['codex', '--image', 'a.png', 'b.png', 'exec'], ['codex', '--', 'x', '-m', 'x', 'exec'], ['codex', 'exec-server'], ['codex', 'review-e'], ['my-codex', 'exec'], ['codex-wrapper', 'exec'], ['/opt/codex.py', 'exec'], ...VALUED.map((option) => ['codex', option, 'exec', 'review'])]) rows.push([{ stderr: QUOTED }, 900_000, command]);
  for (const [reply, delay, command] of rows) await withCodex({ exitCode: 1, ...reply }, command, async (s) => {
    const { last, next, pool } = await s.step(s.run);
    const until = addMs(s.fx.now(), delay);
    assert.deepEqual([last.outcome, last.holdUntil, pool.resetAt, reviewerOf(next.directive)], ['quota-hold', until, until, 'backup'], JSON.stringify([reply, command]));
    await s.step(next.run);
    assert.deepEqual([s.runs(), s.calls], [1, ['backup']]);
  });
});

test('timeouts and successful verdicts retain precedence [R5]', async () => {
  const rows: Array<[Partial<ExecReceipt>, string, string]> = [
    [{ timedOut: true, exitCode: 1, stderr: QUOTED }, 'no-verdict', 'timeout'],
    [{ exitCode: 0, stdout: PASS, stderr: QUOTED }, 'pass', 'success'],
    [{ exitCode: 1, stdout: PASS, stderr: QUOTED }, 'quota-hold', 'tool_error'],
    [{ exitCode: 0, stderr: QUOTED }, 'quota-hold', 'tool_error'],
    [{ exitCode: null, signal: 'SIGTERM', stderr: QUOTED }, 'quota-hold', 'tool_error'],
  ];
  for (const [reply, outcome, runStatus] of rows) await withCodex(reply, CODEX, async (s) => {
    const { f } = await s.step(s.run);
    assert.deepEqual([f.classified.outcome, f.classified.runStatus], [outcome, runStatus], JSON.stringify(reply));
  });
});

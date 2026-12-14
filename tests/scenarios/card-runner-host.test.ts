// Card T1-RUNNER-SPLIT-FAMILY: two behaviours of the card runner that a move of its code could change without a type error.
// Acceptance 4 records the receiver of each call of an injected `runner` and `asyncRunner`; acceptance 5 runs a subclass
// override of a public method that `ship` calls. Real git, scripted reviewers, the fixture clock.
import assert from 'node:assert/strict';
import { git } from '../infra/helpers.ts';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { makeFixture, writeCard, type Fixture } from './_harness.ts';
import { DryRunShipPath, type ShipRequest, type ShipResult } from '../../src/delivery/ship.ts';
import { CardRunner, type CardDirective, type CardRunnerDeps } from '../../src/loop/card-runner.ts';
import { runSync, type ExecOptions, type ExecReceipt, type Runner, type SyncRunner } from '../../src/probes/exec.ts';
import type { Card, CardRun, Goal, Verdict } from '../../src/core/types.ts';

const CARD = 'T1-HOST';
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const cited = '[standards] 9 error handling @ src/a.ts:1: unchecked value -> check it';
const BLOCK = `${JSON.stringify({ verdict: 'block', reasons: [cited], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'block', reasons: [cited] } } })}\n`;
const R3 = { command: ['fake-r3'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false };

function commit(fx: Fixture, file: string, text: string): string {
  writeFileSync(path.join(fx.tmp, file), text);
  git(fx.tmp, ['add', '-A']);
  git(fx.tmp, ['commit', '-q', '-m', file]);
  return git(fx.tmp, ['rev-parse', 'HEAD']);
}

/** One call of an injected function: the flow it ran in, the command line, and whether `this` was the card runner. */
interface Call {
  flow: string;
  line: string;
  self: boolean;
}

/**
 * A git fixture with card CARD on branch CARD, one commit on main and one on the branch, and a card runner of class `Make`
 * whose `runner` and `asyncRunner` are `function` expressions: each records `this` and the command, then answers git with
 * real git and a reviewer with the next reply.
 */
function hostFixture<R extends CardRunner>(config: Record<string, unknown>, replies: string[], make: (deps: CardRunnerDeps) => R, shipPath: DryRunShipPath) {
  const fx = makeFixture({ config: { gateRequired: true, ...config } });
  writeCard(fx, { id: CARD, title: 'injected calls', allowPaths: ['src/a.ts'] });
  mkdirSync(path.join(fx.tmp, 'src'), { recursive: true });
  writeFileSync(path.join(fx.tmp, '.gitignore'), '.aidlc/\n.review/\nwt/\n');
  git(fx.tmp, ['init', '-q', '-b', 'main']);
  commit(fx, 'src/b.ts', 'export const b = 0;\n');
  git(fx.tmp, ['checkout', '-q', '-b', CARD]);
  const c1 = commit(fx, 'src/a.ts', 'export const a = 1;\n');
  const calls: Call[] = [];
  const at = { flow: '' };
  let cr: R | undefined;
  const answer = (command: string, args: string[], options?: ExecOptions): ExecReceipt => {
    if (command === 'git') return runSync(command, args, options);
    const now = '2026-09-11T00:00:00.000Z';
    return { command, args, cwd: options?.cwd ?? '', exitCode: 0, signal: null, timedOut: false, stdout: replies.shift() ?? PASS, stderr: '', startedAt: now, finishedAt: now, durationMs: 0, outputSha256: '' };
  };
  const runner: SyncRunner = function (this: unknown, command, args, options) {
    calls.push({ flow: at.flow, line: [command, ...args].join(' '), self: this === cr });
    return answer(command, args, options);
  };
  const asyncRunner: Runner = async function (this: unknown, command, args, options) {
    calls.push({ flow: at.flow, line: [command, ...args].join(' '), self: this === cr });
    return answer(command, args, options);
  };
  cr = make({ ...fx.deps, repo: { ...fx.repo, isGit: true }, shipPath, runner, asyncRunner });
  const goal = fx.controller.createGoal({ text: `implement ${CARD}`, source: 'card', ref: CARD, affectedSurfaces: [] }, { cards: [CARD] });
  fx.controller.next(goal.id);
  fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: [CARD] } });
  const card = fx.card(CARD);
  const g = () => fx.goal(goal.id);
  const runner0 = cr;
  /** Record a success on `sha` and take `card next`, from BUILD. */
  const attempt = (run: CardRun, sha: string) => runner0.next(g(), card, runner0.recordAttempt(g(), card, run, { outcome: 'success', dodReceipt: `dod:${sha}`, redReceipt: 'red:1', candidateSha: sha }));
  const built = runner0.next(g(), card, runner0.next(g(), card, fx.controller.ensureCardRun(g(), CARD)).run).run;
  return { fx, cr: runner0, card, g, c1, calls, at, attempt, built };
}

/**
 * Each call of `flow`, in order, as `<receiver> <command line>`: `runner` when `this` was the card runner, else `other`.
 * Each value of `names` in a line is replaced by its key, and any other 40-digit sha by `<sha>`.
 */
function recorded(calls: Call[], flow: string, names: Record<string, string>): string[] {
  return calls
    .filter((c) => c.flow === flow)
    .map((c) => `${c.self ? 'runner' : 'other'} ${Object.entries(names).reduce((line, [name, value]) => line.replaceAll(value, name), c.line).replace(/\b[0-9a-f]{40}\b/g, '<sha>')}`);
}

test('acceptance 4: the receiver of each injected call [R5]', async () => {
  const ship: Verdict = { verdict: 'block', reasons: [`[standards] 9 error handling @ src/a.ts:40: [pre-existing] no check -> add one`], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'block', reasons: [`[standards] 9 error handling @ src/a.ts:40: [pre-existing] no check -> add one`] } }, run_status: 'success' };
  const h = hostFixture({ formalReview: R3 }, [BLOCK, PASS], (deps) => new CardRunner(deps), new DryRunShipPath(['merged'], ship));
  try {
    // An R3 block whose finding cites src/a.ts:1 of the candidate.
    h.at.flow = 'r3-block';
    let r = h.attempt(h.built, h.c1);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    const first = await h.cr.formalReview(h.g(), h.card, r.run);
    assert.equal(first.run.findings.length, 1, 'the block records its finding');
    // A second R3 review, of a later candidate: the delta since c1.
    h.at.flow = 'r3-delta';
    const c2 = commit(h.fx, 'src/a.ts', 'export const a = 2;\n');
    r = h.attempt(h.cr.next(h.g(), h.card, first.run).run, c2);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    const second = await h.cr.formalReview(h.g(), h.card, r.run);
    // `card next` at SHIP: the ship-path document carries a [pre-existing] reason, so the ship reads the candidate diff.
    h.at.flow = 'ship';
    const shipped = h.cr.next(h.g(), h.card, second.run);
    assert.notEqual(shipped.directive.kind, 'review', shipped.directive.narration);
    const names = { '<c1>': h.c1, '<c2>': c2, '<tmp>': h.fx.tmp };
    // The status and HEAD reads, the hook probe and the candidate pin run through GitProbe, so their receiver is the probe.
    const status = ['other git status --porcelain=v1 --untracked-files=all', 'other git rev-parse --verify HEAD'];
    const diff = (range: string) => [`other git diff --name-only -z ${range} --no-renames`, `other git diff --text ${range} --no-color --no-ext-diff --no-textconv --irreversible-delete`];
    const policy = (sha: string) => [`other git merge-base main ${sha}`, 'other git ls-tree --full-tree <sha> -- REVIEW.md'];
    const pin = (sha: string) => ['other git config --null --name-only --get-regexp ^hook\\..*\\.event$', `other git -c core.hooksPath=/dev/null update-ref --no-deref refs/aidlc/candidates/${sha} ${sha}`];
    assert.deepEqual(
      { r3Block: recorded(h.calls, 'r3-block', names), r3Delta: recorded(h.calls, 'r3-delta', names), ship: recorded(h.calls, 'ship', names) },
      {
        // candidateDiff (:554) passes the runner on; the reviewer (:2726) and the identity read of findingIdentities (:401) call it.
        r3Block: [...policy('<c1>'), ...status, ...policy('<c1>'), ...diff('main...<c1>'), ...status, 'runner fake-r3', ...pin('<c1>'), 'runner git --no-lazy-fetch cat-file blob <c1>:src/a.ts'],
        // collectDelta probes (:609) with the runner as receiver and passes it on to the delta read (:614).
        r3Delta: [...policy('<c2>'), ...status, ...policy('<c2>'), ...diff('main...<c2>'), 'runner git rev-list --min-parents=2 --count <c1>..<c2>', ...diff('<c1>...<c2>'), ...status, 'runner fake-r3', ...pin('<c2>')],
        // shipChangedLines (:3341) passes the runner on.
        ship: [...policy('<c2>'), ...policy('<c2>'), ...diff('main...<c2>'), ...pin('<c2>')],
      },
    );
  } finally {
    h.fx.cleanup();
  }
  // An R2 review with preReview.command set: the panel runs the reviewer command.
  const pre = hostFixture({ formalReview: R3, preReview: { ...R3, command: ['fake-r2'], reviewer: 'fake-r2', rounds: 3, onExhausted: 'stop' } }, [PASS], (deps) => new CardRunner(deps), new DryRunShipPath(['merged']));
  try {
    pre.at.flow = 'r2';
    const r = pre.attempt(pre.built, pre.c1);
    assert.equal(r.directive.kind, 'pre-review', r.directive.narration);
    const round = await pre.cr.preReview(pre.g(), pre.card, r.run);
    assert.equal(round.result.outcome, 'pass');
    // runReviewPanel (:3247) calls the asyncRunner it was passed, so its receiver is the panel's options, not the runner.
    const status = ['other git status --porcelain=v1 --untracked-files=all', 'other git rev-parse --verify HEAD'];
    const diff = ['other git diff --name-only -z main...<c1> --no-renames', 'other git diff --text main...<c1> --no-color --no-ext-diff --no-textconv --irreversible-delete'];
    assert.deepEqual(recorded(pre.calls, 'r2', { '<c1>': pre.c1, '<tmp>': pre.fx.tmp }), ['other git merge-base main <c1>', 'other git ls-tree --full-tree <sha> -- REVIEW.md', ...status, 'other git merge-base main <c1>', 'other git ls-tree --full-tree <sha> -- REVIEW.md', ...diff, ...status, 'other fake-r2']);
  } finally {
    pre.fx.cleanup();
  }
});

/** A card runner that records each run of its overrides of the public methods `ship` reaches. */
class Overriding extends CardRunner {
  readonly ran: string[] = [];
  override shipBindings(run: CardRun): { policyHash: string; deltaPaths?: string[] } {
    this.ran.push('shipBindings');
    return super.shipBindings(run);
  }
  override applyShipResult(goal: Goal, card: Card, run: CardRun, result: ShipResult, operationId: string, reviewKey: string, candidateDigest: string, bindings: { policyHash?: string; deltaPaths?: string[] } = {}, resume?: number): { run: CardRun; directive: CardDirective } {
    this.ran.push('applyShipResult');
    return super.applyShipResult(goal, card, run, result, operationId, reviewKey, candidateDigest, bindings, resume);
  }
  override worktreePath(cardId: string): string {
    this.ran.push('worktreePath');
    return super.worktreePath(cardId);
  }
}

/**
 * A dry-run ship path that fails on the DoD after another writer cleared the stored worktree path, so the build directive
 * of the failed ship asks `worktreePath` for the path.
 */
class ClearingShipPath extends DryRunShipPath {
  readonly clear: { store?: Fixture['store']; goalId?: string } = {};
  override ship(req: ShipRequest): ShipResult {
    const { store, goalId } = this.clear;
    if (store && goalId) store.updateCardRun(goalId, req.cardId, (current) => ({ ...current!, worktree: undefined }));
    return super.ship(req);
  }
}

test('acceptance 5: a subclass override of a public method runs [R6]', async () => {
  const shipPath = new ClearingShipPath(['dod-failed']);
  const h = hostFixture({ formalReview: R3 }, [PASS], (deps) => new Overriding(deps), shipPath);
  Object.assign(shipPath.clear, { store: h.fx.store, goalId: h.built.goalId });
  try {
    const r = h.attempt(h.built, h.c1);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    const passed = await h.cr.formalReview(h.g(), h.card, r.run);
    h.cr.ran.length = 0;
    const shipped = h.cr.next(h.g(), h.card, passed.run);
    assert.equal(shipped.directive.kind, 'build', shipped.directive.narration);
    assert.deepEqual([...new Set(h.cr.ran)].sort(), ['applyShipResult', 'shipBindings', 'worktreePath']);
  } finally {
    h.fx.cleanup();
  }
});

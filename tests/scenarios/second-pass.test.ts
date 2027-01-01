/**
 * T1-R3-SECOND-PASS: with `formalReview.secondPass` on, the first R3 pass of a card run does not admit the ship. One more R3
 * runs on the same candidate, with rules matched to its diff, and a block from it is an R3 block. These runs use real git in
 * a temporary repository and a scripted reviewer.
 */
import assert from 'node:assert/strict';
import fs, { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { makeFixture, writeCard, type Fixture } from './_harness.ts';
import { git } from '../infra/helpers.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import type { CardRun } from '../../src/core/types.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { runSync, scriptedRunner, type SyncRunner } from '../../src/probes/exec.ts';
import { formatReviewStats, summarizeReviews } from '../../src/review/stats.ts';

type Invocation = CardRun['review']['invocations'][number];
for (const name of Object.keys(process.env).filter((n) => /^GIT_/i.test(n))) delete process.env[name]; // such a name can set an option or move git off the fixture
process.env['HOME'] = process.env['XDG_CONFIG_HOME'] = path.join(import.meta.dirname, 'no-git-settings'); // absent: git reads no settings of the user
const CARD = 'T0-TWO';
const FILE = 'src/t0-two.ts';
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const NO_VERDICT = 'the reviewer printed no verdict\n';
const block = (n: number) => {
  const reason = `[standards] 9 error handling @ ${FILE}:1: unchecked value ${n} -> check it`;
  return `${JSON.stringify({ verdict: 'block', reasons: [reason], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'block', reasons: [reason] } } })}\n`;
};
const formal = (extra: Record<string, unknown> = {}) => ({ command: ['fake-r3', '--schema', '{schema}', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false, ...extra });
const ON = { gateRequired: true, formalReview: formal({ secondPass: true }) };
const OFF = { gateRequired: true, formalReview: formal() };
const WITH_R2 = { ...ON, preReview: { command: ['fake-r2'], reviewer: 'fake-r2', rounds: 3, timeoutMs: 1000, onExhausted: 'stop', shell: false } };

const OLD_RULE = '- 2026-01-01 T1-OLD-MATCH: ALWAYS check `export const v` before the ship (source: PR 1)';
/** The base commit's subject is `base` and it adds the card's file, so this rule matches by path alone: its text names no term of the diff. */
const PATH_RULE = '- 2026-01-02 base: ALWAYS keep the path rule first (source: PR 1)';
const newerRules = Array.from({ length: 30 }, (_, i) => `- 2026-02-${String((i % 28) + 1).padStart(2, '0')} T1-NEW-${i}: ALWAYS keep unrelated rule ${i} ${'z'.repeat(200)} (source: PR 2)`);

function commitCandidate(fx: Fixture, n: number): string {
  mkdirSync(path.join(fx.tmp, 'src'), { recursive: true });
  writeFileSync(path.join(fx.tmp, FILE), `export const v = ${n};\n`);
  git(fx.tmp, ['add', '-A']);
  git(fx.tmp, ['commit', '-q', '-m', `candidate ${n}`]);
  return git(fx.tmp, ['rev-parse', 'HEAD']);
}

function gitRepo(fx: Fixture): void {
  writeCard(fx, { id: CARD, title: 'review twice', allowPaths: [FILE] });
  mkdirSync(path.join(fx.tmp, 'docs'), { recursive: true });
  writeFileSync(path.join(fx.tmp, 'docs', 'LESSONS.md'), `# Lessons\n\n${[OLD_RULE, PATH_RULE, ...newerRules].join('\n')}\n`);
  mkdirSync(path.join(fx.tmp, 'src'), { recursive: true });
  writeFileSync(path.join(fx.tmp, FILE), 'export const v = 0;\n');
  writeFileSync(path.join(fx.tmp, '.gitignore'), '.aidlc/\n.review/\nwt/\n');
  git(fx.tmp, ['init', '-q', '--object-format=sha1', '-b', 'main']);
  git(fx.tmp, ['add', '-A']);
  git(fx.tmp, ['commit', '-q', '-m', 'base']);
  git(fx.tmp, ['checkout', '-q', '-b', CARD]);
}

type Reply = string | { exitCode: number; stderr: string };

interface Hooks {
  /** Runs when the formal reviewer starts. */
  onReview?: () => void;
  /** Runs before each git call. */
  onGit?: (args: string[]) => void;
}

/** `replies` is what `fake-r3` answers, one entry per call; the last repeats. Every prompt it receives lands in `prompts`. `store` is the runner's goal store. */
function runnerFor(fx: Fixture, replies: Reply[], hooks: Hooks = {}, store = fx.store): { runner: CardRunner; prompts: string[] } {
  const prompts: string[] = [];
  const left = [...replies];
  const reviewers = scriptedRunner({
    'fake-r2': () => ({ stdout: PASS }),
    'fake-r3': () => {
      const reply = left.length > 1 ? left.shift()! : left[0]!;
      return typeof reply === 'string' ? { stdout: reply } : reply;
    },
  });
  const runner: SyncRunner = (command, args, options) => {
    if (command === 'fake-r3') {
      prompts.push(args[args.length - 1]!);
      hooks.onReview?.();
    }
    if (command === 'git') hooks.onGit?.(args);
    return command === 'git' ? runSync(command, args, options) : reviewers(command, args, options);
  };
  const repo = { ...fx.repo, isGit: true };
  return { runner: new CardRunner({ paths: fx.paths, repo, config: fx.config, store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged', 'merged']), now: fx.now, runner }), prompts };
}

function start(fx: Fixture, runner: CardRunner): { goalId: string; run: CardRun } {
  const goal = fx.controller.createGoal({ text: `implement ${CARD}`, source: 'card', ref: CARD, affectedSurfaces: [] }, { cards: [CARD] });
  fx.controller.next(goal.id);
  fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: [CARD] } });
  const card = fx.card(CARD);
  const first = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), CARD));
  return { goalId: goal.id, run: runner.next(fx.goal(goal.id), card, first.run).run };
}

/** Record a candidate and run the R3 the gate directs. */
async function decide(fx: Fixture, runner: CardRunner, goalId: string, run: CardRun, candidate: string, attempt: number) {
  const card = fx.card(CARD);
  const recorded = runner.recordAttempt(fx.goal(goalId), card, run, { outcome: 'success', dodReceipt: `dod:${attempt}`, redReceipt: 'red:1', candidateSha: candidate });
  const ready = runner.next(fx.goal(goalId), card, recorded);
  assert.equal(ready.directive.kind, 'review');
  return runner.formalReview(fx.goal(goalId), card, ready.run);
}

const next = (fx: Fixture, runner: CardRunner, goalId: string, run: CardRun) => runner.next(fx.goal(goalId), fx.card(CARD), run);
const review = (fx: Fixture, runner: CardRunner, goalId: string, run: CardRun) => runner.formalReview(fx.goal(goalId), fx.card(CARD), run);
const decided = (fx: Fixture, goalId: string) => fx.events(goalId).filter((e) => e.type === 'REVIEW_DECIDED').map((e) => e.data as Record<string, unknown>);
const section = (prompt: string) => prompt.slice(prompt.indexOf('## Learned invariants'), prompt.indexOf('## Card contract'));

async function withRepo(config: Record<string, unknown>, body: (fx: Fixture) => Promise<void>): Promise<void> {
  const fx = makeFixture({ config });
  try {
    gitRepo(fx);
    await body(fx);
  } finally {
    fx.cleanup();
  }
}

test('T1-R3-SECOND-PASS acceptance 1: with the option off a first pass admits the ship and no invocation has secondPass [R1]', async () => {
  await withRepo(OFF, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    assert.equal(next(fx, runner, goalId, first.run).directive.kind, 'close');
    assert.equal(prompts.length, 1);
    assert.deepEqual(fx.store.getCardRun(goalId, CARD)!.review.invocations.map((i) => i.secondPass), [undefined]);
  });
});

test('T1-R3-SECOND-PASS acceptance 1: with the option on the first pass returns a review directive, and the ship follows the second pass [R2] [R4]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const due = next(fx, runner, goalId, first.run);
    assert.equal(due.directive.kind, 'review');
    assert.match(String((due.directive as { narration?: string }).narration), /second R3 pass/i);
    const second = await review(fx, runner, goalId, due.run);
    assert.equal(next(fx, runner, goalId, second.run).directive.kind, 'close');
    assert.equal(prompts.length, 2);
    assert.deepEqual(fx.store.getCardRun(goalId, CARD)!.review.invocations.map((i) => i.secondPass), [undefined, true]);
    assert.deepEqual(decided(fx, goalId).map((d) => d['secondPass']), [undefined, true]);
  });
});

test('T1-R3-SECOND-PASS acceptance 2: the second pass holds the matched rule and sentence, and the first the newest rules [R3]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    assert.ok(!section(prompts[0]!).includes('T1-OLD-MATCH'), 'the newest rules fill the first pass');
    assert.ok(section(prompts[0]!).includes('the newest rules are above'));
    assert.ok(section(prompts[1]!).includes('T1-OLD-MATCH'), 'the matching rule reaches the second pass');
    assert.ok(section(prompts[1]!).includes('keep the path rule first'), 'the history at the base gives a rule its paths');
    assert.ok(section(prompts[1]!).includes('the rules that best match this diff are above'));
  });
});

test('T1-R3-SECOND-PASS acceptance 2: the second pass sends no delta, though the pass before it did [R3]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [block(1), PASS]);
    const { goalId, run } = start(fx, runner);
    const blocked = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const passed = await decide(fx, runner, goalId, blocked.run, commitCandidate(fx, 2), 2);
    await review(fx, runner, goalId, next(fx, runner, goalId, passed.run).run);
    assert.ok(prompts[1]!.includes('## Delta since the last reviewed candidate'), 'the repair is reviewed as a delta');
    assert.ok(!prompts[2]!.includes('## Delta since the last reviewed candidate'), 'the second pass reads the whole diff');
  });
});

test('T1-R3-SECOND-PASS acceptance 2: the second pass sends no advisory notes, though the first did [R3]', async () => {
  await withRepo(WITH_R2, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const card = fx.card(CARD);
    const recorded = runner.recordAttempt(fx.goal(goalId), card, run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: commitCandidate(fx, 1) });
    const ready = next(fx, runner, goalId, recorded);
    await runner.preReview(fx.goal(goalId), card, ready.run);
    const noted = fx.store.updateCardRun(goalId, CARD, (latest) => ({ ...latest!, preReview: { ...latest!.preReview, rounds: latest!.preReview.rounds.map((r) => ({ ...r, advisory: ['AN ADVISORY NOTE'] })) } }));
    const first = await review(fx, runner, goalId, next(fx, runner, goalId, noted).run);
    await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    assert.ok(prompts[0]!.includes('AN ADVISORY NOTE'));
    assert.ok(!prompts[1]!.includes('AN ADVISORY NOTE'));
  });
});

test('T1-R3-SECOND-PASS acceptance 3: a second-pass pass spends no decision [R4]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    assert.equal(first.run.review.substantiveDecisions, 1);
    const second = await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    assert.equal(second.run.review.substantiveDecisions, 1);
    assert.equal(second.run.review.substantiveBlocks, 0);
  });
});

test('T1-R3-SECOND-PASS acceptance 3: a blocking second pass spends a decision, returns REVIEW_FIX, and after a repair one pass ships [R4]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS, block(1), PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const blocked = await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    assert.equal(blocked.run.state, 'REVIEW_FIX');
    assert.equal(blocked.run.review.substantiveDecisions, 2);
    assert.equal(blocked.run.review.substantiveBlocks, 1);
    const repaired = await decide(fx, runner, goalId, blocked.run, commitCandidate(fx, 2), 2);
    assert.equal(next(fx, runner, goalId, repaired.run).directive.kind, 'close');
    assert.equal(prompts.length, 3, 'no third review');
  });
});

test('T1-R3-SECOND-PASS acceptance 1: a candidate that has no decision of its own gets its first pass before any second pass [R2]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const sha = commitCandidate(fx, 2);
    const moved = fx.store.updateCardRun(goalId, CARD, (latest) => ({ ...latest!, candidate: { ...first.run.candidate!, sha, digest: 'a-later-candidate' } }));
    const gate = next(fx, runner, goalId, moved);
    assert.equal(gate.directive.kind, 'review');
    assert.doesNotMatch(String((gate.directive as { narration?: string }).narration), /second R3 pass/i);
  });
});

test('T1-R3-SECOND-PASS acceptance 3: a second pass recorded by another window while this one prepares refuses, so a run gets one [R4]', async () => {
  await withRepo(ON, async (fx) => {
    let goalId = '';
    let armed = false;
    const { runner, prompts } = runnerFor(fx, [PASS], {
      onGit: (args) => {
        if (!armed || args[0] !== 'diff') return;
        armed = false;
        fx.store.updateCardRun(goalId, CARD, (latest) => ({ ...latest!, review: { ...latest!.review, invocations: [...latest!.review.invocations, { ...latest!.review.invocations[0]!, invocationId: 'r3:other-window', secondPass: true }] } }));
      },
    });
    const started = start(fx, runner);
    goalId = started.goalId;
    const first = await decide(fx, runner, goalId, started.run, commitCandidate(fx, 1), 1);
    const due = next(fx, runner, goalId, first.run);
    armed = true;
    await assert.rejects(() => review(fx, runner, goalId, due.run), /the second pass changed since the review was prepared/);
    assert.equal(prompts.length, 1, 'no second dispatch');
  });
});

test('T1-R3-SECOND-PASS acceptance 3: a second-pass verdict committed later from its retained result keeps secondPass [R3] [R4]', async () => {
  await withRepo(ON, async (fx) => {
    let hold: (() => void) | undefined;
    // The refused review below waits 30 ms on the held lock, not the 2 s default (issue 605).
    const { runner, prompts } = runnerFor(fx, [PASS], { onReview: () => hold?.() }, new GoalStore(fx.paths, { lockTimeoutMs: 30 }));
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const due = next(fx, runner, goalId, first.run);
    const lock = `${fx.store.cardFile(goalId, CARD)}.lock`;
    hold = () => writeFileSync(lock, `pid=${process.pid} at=now nonce=held`, 'utf8');
    await assert.rejects(() => review(fx, runner, goalId, due.run), /locked/i);
    rmSync(lock, { force: true });
    hold = undefined;
    await review(fx, runner, goalId, fx.store.getCardRun(goalId, CARD)!);
    assert.equal(prompts.length, 2, 'the retained result is committed with no new dispatch');
    assert.deepEqual(fx.store.getCardRun(goalId, CARD)!.review.invocations.map((i) => [i.outcome, i.secondPass]), [['pass', undefined], ['pass', true]]);
    assert.deepEqual(decided(fx, goalId).map((d) => d['secondPass']), [undefined, true]);
  });
});

test('T1-R3-SECOND-PASS acceptance 4: a first pass at decision 2 gets its second pass and no STOP [R2] [R5]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner } = runnerFor(fx, [block(1), PASS]);
    const { goalId, run } = start(fx, runner);
    const blocked = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const passed = await decide(fx, runner, goalId, blocked.run, commitCandidate(fx, 2), 2);
    assert.equal(passed.run.review.substantiveDecisions, 2);
    const due = next(fx, runner, goalId, passed.run);
    assert.equal(due.directive.kind, 'review');
    const second = await review(fx, runner, goalId, due.run);
    assert.equal(next(fx, runner, goalId, second.run).directive.kind, 'close');
  });
});

test('T1-R3-SECOND-PASS acceptance 4: a first pass at decision 4 ships with no second pass [R2]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [block(1), block(2), block(3), PASS]);
    const { goalId, run } = start(fx, runner);
    let latest = run;
    for (let n = 1; n <= 4; n++) latest = (await decide(fx, runner, goalId, latest, commitCandidate(fx, n), n)).run;
    assert.equal(latest.review.substantiveDecisions, 4);
    assert.equal(next(fx, runner, goalId, latest).directive.kind, 'close');
    assert.equal(prompts.length, 4);
    assert.equal(fx.store.getCardRun(goalId, CARD)!.review.invocations.some((i) => i.secondPass), false);
  });
});

test('T0-R3-SECOND-PASS-ROOM acceptance 1: a first pass at decision 3 ships with no second pass [R1]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [block(1), block(2), PASS]);
    const { goalId, run } = start(fx, runner);
    let latest = run;
    for (let n = 1; n <= 3; n++) latest = (await decide(fx, runner, goalId, latest, commitCandidate(fx, n), n)).run;
    assert.equal(next(fx, runner, goalId, latest).directive.kind, 'close', 'the candidate goes to the ship');
    assert.equal(prompts.length, 3);
    const stored = fx.store.getCardRun(goalId, CARD)!;
    assert.equal(stored.review.invocations.some((i) => i.secondPass), false);
    assert.equal(stored.review.substantiveDecisions, 3);
  });
});

test('T0-R3-SECOND-PASS-ROOM acceptance 2: a first pass at decision 2 gets its second pass, whose block is decision 3 and returns REVIEW_FIX, and a pass at decision 4 ships [R2]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [block(1), PASS, block(2), PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const passed = await decide(fx, runner, goalId, first.run, commitCandidate(fx, 2), 2);
    const due = next(fx, runner, goalId, passed.run);
    assert.equal(due.directive.kind, 'review');
    assert.match(String((due.directive as { narration?: string }).narration), /second R3 pass/i);
    const blocked = await review(fx, runner, goalId, due.run);
    assert.equal(blocked.run.state, 'REVIEW_FIX');
    assert.equal(blocked.run.review.substantiveDecisions, 3);
    assert.deepEqual(blocked.run.review.invocations.map((i) => [i.outcome, i.secondPass]), [['block', undefined], ['pass', undefined], ['block', true]]);
    const repaired = await decide(fx, runner, goalId, blocked.run, commitCandidate(fx, 3), 3);
    assert.equal(repaired.run.review.substantiveDecisions, 4);
    assert.equal(next(fx, runner, goalId, repaired.run).directive.kind, 'close');
    assert.equal(prompts.length, 4, 'no further review');
  });
});

test('T1-R3-SECOND-PASS acceptance 5: a no-verdict on the second pass leaves it due, and the retry runs it [R5]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS, NO_VERDICT, PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const lost = await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    assert.deepEqual(lost.run.review.invocations.map((i) => [i.outcome, i.secondPass]), [['pass', undefined], ['no-verdict', true]]);
    const retry = next(fx, runner, goalId, lost.run);
    assert.equal(retry.directive.kind, 'review');
    const second = await review(fx, runner, goalId, retry.run);
    assert.ok(section(prompts[2]!).includes('T1-OLD-MATCH'), 'the retry is still the second pass');
    assert.equal(next(fx, runner, goalId, second.run).directive.kind, 'close');
  });
});

test('T1-R3-SECOND-PASS acceptance 5: a quota hold on the second pass waits and leaves it due [R5]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS, { exitCode: 1, stderr: '429 Too Many Requests, retry after 60 seconds\n' }, PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const held = await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    assert.deepEqual(held.run.review.invocations.map((i) => [i.outcome, i.secondPass]), [['pass', undefined], ['quota-hold', true]]);
    assert.equal(next(fx, runner, goalId, held.run).directive.kind, 'wait');
    const until = held.run.review.invocations.at(-1)!.holdUntil!;
    fx.advance(Date.parse(until) - Date.parse(fx.now()) + 1000);
    const retry = next(fx, runner, goalId, fx.store.getCardRun(goalId, CARD)!);
    assert.equal(retry.directive.kind, 'review');
    const second = await review(fx, runner, goalId, retry.run);
    assert.ok(section(prompts[2]!).includes('T1-OLD-MATCH'), 'the retry is still the second pass');
    assert.equal(next(fx, runner, goalId, second.run).directive.kind, 'close');
  });
});

/** Run `body` with the first journal append of a REVIEW_DECIDED line failing, the failure patched on the `node:fs` export. */
async function failingDecidedAppend(body: () => Promise<unknown>): Promise<unknown> {
  const target = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = target['appendFileSync']!;
  let fired = false;
  target['appendFileSync'] = (...args: unknown[]) => {
    if (!fired && String(args[0]).endsWith('.jsonl') && String(args[1]).includes('"type":"REVIEW_DECIDED"')) {
      fired = true;
      throw Object.assign(new Error('EIO: injected append'), { code: 'EIO' });
    }
    return real(...args);
  };
  syncBuiltinESMExports();
  try {
    await body();
    return undefined;
  } catch (error) {
    return error;
  } finally {
    target['appendFileSync'] = real;
    syncBuiltinESMExports();
  }
}

test('T1-R3-SECOND-PASS acceptance 6: a failed REVIEW_DECIDED append on a second pass is made by the next card next with secondPass [R3]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    const due = next(fx, runner, goalId, first.run);
    const error = await failingDecidedAppend(() => review(fx, runner, goalId, due.run));
    assert.match(String(error), /injected append/);
    assert.equal(decided(fx, goalId).length, 1, 'the append was lost');
    next(fx, runner, goalId, fx.store.getCardRun(goalId, CARD)!);
    assert.deepEqual(decided(fx, goalId).map((d) => d['secondPass']), [undefined, true]);
  });
});

test('T1-R3-SECOND-PASS acceptance 7: review stats count second-pass decisions and blocks, per card and in the text [R6]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner } = runnerFor(fx, [PASS]);
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    const passed = fx.store.getCardRun(goalId, CARD)!;
    const blocked: CardRun = { ...passed, cardId: 'T0-BLOCKED', review: { ...passed.review, invocations: passed.review.invocations.map((i) => (i.secondPass ? { ...i, outcome: 'block' as const } : i)) } };
    const none: CardRun = { ...passed, cardId: 'T0-NONE', review: { ...passed.review, invocations: passed.review.invocations.filter((i) => !i.secondPass) } };
    const lost: CardRun = { ...passed, cardId: 'T0-LOST', review: { ...passed.review, invocations: passed.review.invocations.map((i) => (i.secondPass ? { ...i, outcome: 'no-verdict' as const } : i)) } };
    const rows = summarizeReviews([passed, blocked, none, lost], []);
    const r3 = (id: string) => rows.find((r) => r.cardId === id)!.r3;
    assert.deepEqual([r3(CARD).secondPasses, r3(CARD).secondPassBlocks], [1, 0]);
    assert.deepEqual([r3('T0-BLOCKED').secondPasses, r3('T0-BLOCKED').secondPassBlocks], [1, 1]);
    assert.deepEqual([r3('T0-NONE').secondPasses, r3('T0-NONE').secondPassBlocks], [0, 0]);
    assert.deepEqual([r3('T0-LOST').secondPasses, r3('T0-LOST').secondPassBlocks], [0, 0], 'a no-verdict decides nothing');
    const lines = formatReviewStats(rows).split('\n');
    const line = (id: string) => lines.find((l) => l.startsWith(id))!;
    assert.match(line(CARD), /second pass 1, 0 blocks/);
    assert.match(line('T0-BLOCKED'), /second pass 1, 1 block /);
    assert.ok(!line('T0-NONE').includes('second pass'), 'a card with none prints none');
    const family = summarizeReviews([passed, blocked], [{ id: 'T0-BLOCKED', superseded_by: CARD }, { id: CARD }]).find((r) => r.cardId === CARD)!.family!;
    assert.deepEqual([family.totals.r3.secondPasses, family.totals.r3.secondPassBlocks], [2, 1]);
  });
});

test('T0-REVIEW-EVIDENCE-IDS acceptance 1: a run stores each R3 id as r3:<stem> with one evidence r3-<stem>, and stats measure both passes [R5] [R6] [R7]', async () => {
  await withRepo(ON, async (fx) => {
    const { runner } = runnerFor(fx, [PASS], { onReview: () => fx.advance(5000) });
    const { goalId, run } = start(fx, runner);
    const first = await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
    await review(fx, runner, goalId, next(fx, runner, goalId, first.run).run);
    const stored = fx.store.getCardRun(goalId, CARD)!;
    assert.equal(stored.review.invocations.length, 2);
    for (const { invocationId } of stored.review.invocations) {
      assert.match(invocationId, /^r3:T0-TWO\.r3\.[12]\.[0-9a-f]{8}$/);
      assert.equal(stored.evidence.filter((e) => e.id === 'r3-' + invocationId.slice('r3:'.length)).length, 1, invocationId);
    }
    assert.equal(summarizeReviews([stored], [])[0]!.r3.durationMs, 10000);
  });
});

test('T0-R3-PASS-REPLAY acceptance 2: a pass arriving after admission releases the slot [R2]', async () => {
  const rows: [typeof ON, Partial<Invocation>[], Partial<Invocation>, RegExp][] = [ // the configuration, the records before the call, the pass that lands, the refusal
    [OFF, [{ policyHash: 'an earlier policy' }], {}, /already holds its R3 pass/],
    [OFF, [], {}, /a formal decision was recorded since the delta was collected/],
    [ON, [{}], { secondPass: true }, /the second pass changed since the review was prepared/],
  ];
  for (const [config, earlier, other, wanted] of rows) {
    await withRepo(config, async (fx) => {
      const { runner, prompts } = runnerFor(fx, [PASS]);
      const { goalId, run } = start(fx, runner);
      await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1);
      const pass = fx.store.getCardRun(goalId, CARD)!.review.invocations[0]!;
      const record = (invocations: Invocation[]) => fx.store.updateCardRun(goalId, CARD, (latest) => ({ ...latest!, review: { ...latest!.review, invocations } }));
      let landed = record(earlier.map((change) => ({ ...pass, ...change })));
      const retained = () => fs.readdirSync(path.join(fx.tmp, '.review')).map((f) => [f, fs.readFileSync(path.join(fx.tmp, '.review', f), 'utf8')]);
      const [files, events, admit] = [retained(), fx.events(goalId), fx.queue.admit.bind(fx.queue)];
      fx.queue.admit = (...args) => {
        const admitted = admit(...args);
        landed = record([...landed.review.invocations, { ...pass, ...other, invocationId: 'r3:other-window' }]);
        return admitted;
      };
      await assert.rejects(review(fx, runner, goalId, landed), wanted);
      assert.deepEqual(fx.store.getCardRun(goalId, CARD), landed, 'no reservation: the record is as the other window left it');
      assert.deepEqual([prompts.length, fx.queue.list().map((r) => [r.state, fx.queue.pool(r.pool).active])], [1, [['cancelled', []]]], 'no reviewer call, and the slot is free');
      assert.deepEqual([fx.events(goalId).slice(0, events.length), fx.events(goalId).slice(events.length).map((e) => e.type)], [events, ['REVIEW_ADMITTED']]);
      assert.deepEqual(retained(), files, 'the retained results stay');
    });
  }
});

test('T0-R3-PASS-REPLAY acceptance 3: only a standing pass in unchanged context prevents replay [R3] [R5]', async (t) => {
  await withRepo({ gateRequired: true, formalReview: formal({ fallback: formal({ reviewer: 'fake-fb' }), baseSync: formal({ reviewer: 'fake-bs' }) }) }, async (fx) => {
    const { runner, prompts } = runnerFor(fx, [PASS, block(1), PASS]);
    const { goalId, run } = start(fx, runner);
    const passed = (await decide(fx, runner, goalId, run, commitCandidate(fx, 1), 1)).run;
    const pass = passed.review.invocations[0]!;
    const later = { ...pass, invocationId: 'r3:later' };
    const ledger = (invocations: Invocation[], counters: Partial<CardRun['review']> = {}) => ({ review: { ...passed.review, invocations, ...counters } });
    const set = (change: Partial<CardRun>) => fx.store.updateCardRun(goalId, CARD, (latest) => ({ ...latest!, ...passed, revision: latest!.revision, ...change }));
    const blocked = await review(fx, runner, goalId, set(ledger([{ ...pass, policyHash: 'changed' }])));
    const disputed = runner.disputeFinding(fx.goal(goalId), fx.card(CARD), blocked.run, blocked.run.findings[0]!.id, 'checked by the caller');
    const changed = { candidateSha: git(fx.tmp, ['rev-parse', 'main']), candidateDigest: 'other', base: 'release', policyVersion: 'REVIEW.md@1', policyHash: 'changed', reviewer: 'the ship' };
    const rows: [string, Partial<CardRun>, RegExp][] = [ // the state, its record, and the refusal or the reviewer that runs
      ['the pass', ledger([pass]), /already holds its R3 pass/],
      ['a pass that a ship recorded again', ledger([pass, { ...later, reviewer: 'the ship' }]), /already holds its R3 pass/],
      ['a pass before a record of another candidate', ledger([pass, { ...later, candidateDigest: 'other', outcome: 'no-verdict' }], { noVerdictRetriesUsed: 1 }), /already holds its R3 pass/],
      ['a pass of the fallback', ledger([{ ...pass, reviewer: 'fake-fb' }]), /already holds its R3 pass/],
      ['a due second pass', ledger([pass]), /^fake-r3$/],
      ['a decided second pass', ledger([pass, { ...later, secondPass: true }]), /already holds its R3 pass/],
      ...Object.entries(changed).map(([field, value]): [string, Partial<CardRun>, RegExp] => [`another ${field}`, ledger([{ ...pass, [field]: value }]), /^fake-r3$/]),
      ['no policy hash', ledger([{ ...pass, policyHash: undefined }]), /^fake-r3$/],
      ['a hold', ledger([pass, { ...later, outcome: 'quota-hold', holdUntil: '2099-01-01T00:00:00.000Z' }]), /^fake-fb$/],
      ['a hold that ended', ledger([pass, { ...later, outcome: 'quota-hold', holdUntil: fx.now() }]), /^fake-r3$/],
      ['a no-verdict', ledger([pass, { ...later, outcome: 'no-verdict' }], { noVerdictRetriesUsed: 1 }), /^fake-r3$/],
      ['a ship without a verdict', ledger([pass, { ...later, reviewer: 'the ship', outcome: 'no-verdict' }], { noVerdictRetriesUsed: 1 }), /^fake-r3$/],
      ['a pass of a ship after a no-verdict', ledger([{ ...pass, outcome: 'no-verdict' }, { ...later, reviewer: 'the ship' }], { noVerdictRetriesUsed: 1 }), /^fake-r3$/],
      ['a hold from a ship', ledger([pass, { ...later, reviewer: 'the ship', outcome: 'quota-hold' }]), /^fake-r3$/],
      ['a disputed block', { review: { ...disputed.review, invocations: [pass, disputed.review.invocations[1]!] }, findings: disputed.findings }, /^fake-r3$/],
      ['a disputed block of a ship', { review: { ...disputed.review, invocations: [pass, { ...disputed.review.invocations[1]!, reviewer: 'the ship' }] }, findings: disputed.findings }, /^fake-r3$/],
      ['a base sync', { ...ledger([{ ...pass, candidateDigest: 'other' }], { substantiveDecisions: 2 }), candidate: { ...passed.candidate!, baseSync: true } }, /^fake-bs$/],
      ['a used allowance', ledger([pass], { substantiveDecisions: 2 }), /review allowance is used/],
      ['a ruling', ledger([pass, { ...later, ruled: true }]), /passed by ruling/],
    ];
    for (const [name, change, wanted] of rows) {
      await t.test(name, async () => {
        fx.config.formalReview.secondPass = name.endsWith('second pass');
        const [at, calls] = [set(change), prompts.length];
        const result = await review(fx, runner, goalId, at).then((r) => r.reviewer, (error: Error) => error.message);
        assert.match(result, wanted);
        assert.deepEqual([prompts.length - calls, fx.store.getCardRun(goalId, CARD)!.revision === at.revision], result.startsWith('fake-') ? [1, false] : [0, true]);
      });
    }
  });
});

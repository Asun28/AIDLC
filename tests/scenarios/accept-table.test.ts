import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { goalForCards, makeFixture, writeCard, type CardSpec } from './_harness.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { DryRunShipPath, ScaffoldShipPath } from '../../src/delivery/ship.ts';

/** The directive text, as the card words it. */
const ACCEPTANCE_TABLE = 'When allow_paths lists this card file, write a table in its `## Attempt evidence` section before the final DoD run, one row per acceptance item: the item number, the test or command that proves it, and its result. A row with no proof is unfinished work. Correct the table on every repair.';

function assertCarriesTableOnce(narration: string): void {
  assert.equal(narration.split(ACCEPTANCE_TABLE).length, 2, narration);
}

/** Starts a tdd card and returns its first build directive, which has no RED receipt yet. */
function firstBuild(fx: ReturnType<typeof makeFixture>, spec: Partial<CardSpec> = {}) {
  writeCard(fx, { id: 'T0-AT', title: 'acceptance table', allowPaths: ['src/t0-at.ts'], ...spec });
  const goal = goalForCards(fx, ['T0-AT']);
  const card = fx.card('T0-AT');
  const runner = fx.runner();
  const prepared = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T0-AT'));
  const build = runner.next(fx.goal(goal.id), card, prepared.run);
  assert.equal(build.directive.kind, 'build', build.directive.narration);
  if (build.directive.kind !== 'build') throw new Error('unreachable');
  return { goal, card, runner, run: build.run, directive: build.directive };
}

test('T0-ACCEPT-TABLE acceptance 1: the build directive before RED carries the table text once [R1]', () => {
  const fx = makeFixture();
  try {
    const { directive } = firstBuild(fx);
    assert.equal(directive.tdd, true);
    assert.equal(directive.redReceipt, undefined);
    assert.match(directive.narration, /establish behavioural RED first/);
    assertCarriesTableOnce(directive.narration);
  } finally {
    fx.cleanup();
  }
});

test('T0-ACCEPT-TABLE acceptance 1: the build directive with a RED receipt carries the table text once [R1]', () => {
  const fx = makeFixture();
  try {
    const { goal, card, runner, run } = firstBuild(fx);
    const red = runner.recordAttempt(fx.goal(goal.id), card, run, { outcome: 'not-counted', notCountedReason: 'expected-red', redReceipt: 'red:1' });
    const next = runner.next(fx.goal(goal.id), card, red);
    assert.equal(next.directive.kind, 'build', next.directive.narration);
    if (next.directive.kind !== 'build') throw new Error('unreachable');
    assert.equal(next.directive.redReceipt, 'red:1');
    assert.match(next.directive.narration, /implement\/repair within allow_paths/);
    assertCarriesTableOnce(next.directive.narration);
  } finally {
    fx.cleanup();
  }
});

test('T0-ACCEPT-TABLE acceptance 1: the build directive of an R3 repair carries the table text once [R1]', async () => {
  const reason = '[spec] 6 tests missing @ src/t0-at.ts:1: no RED -> add a failing test';
  const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-r3', '--schema', '{schema}', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  try {
    const script = scriptedRunner({
      'git diff --name-only': { stdout: 'src/t0-at.ts\u0000' },
      'git diff': { stdout: 'diff --git a/src/t0-at.ts b/src/t0-at.ts\n+export const at = 1;\n' },
      'fake-r3': () => ({ stdout: JSON.stringify({ verdict: 'block', reasons: [reason], axes: { spec: { verdict: 'block', reasons: [reason] }, standards: { verdict: 'pass', reasons: [] } } }) + '\n' }),
    });
    const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: script });
    writeCard(fx, { id: 'T0-AT', title: 'acceptance table', allowPaths: ['src/t0-at.ts'] });
    const goal = goalForCards(fx, ['T0-AT']);
    const card = fx.card('T0-AT');
    const started = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T0-AT'));
    const built = runner.recordAttempt(fx.goal(goal.id), card, started.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    const ready = runner.next(fx.goal(goal.id), card, built);
    assert.equal(ready.directive.kind, 'review', ready.directive.narration);
    const block = await runner.formalReview(fx.goal(goal.id), card, ready.run);
    assert.equal(block.classified.outcome, 'block-defect');
    const repair = runner.next(fx.goal(goal.id), card, block.run);
    assert.equal(repair.directive.kind, 'build', repair.directive.narration);
    assert.ok(repair.directive.narration.startsWith('Review block to repair: '), repair.directive.narration);
    assertCarriesTableOnce(repair.directive.narration);
  } finally {
    fx.cleanup();
  }
});

/** The proof instruction that replaces the table, as the card words it; how often a narration holds it, the table and the summary instruction. */
const ATTEMPT_PROOF = 'Record the proof with the successful attempt, not in the card: pass `--evidence "review:<proof>"` to `aidlc card attempt --outcome success`, at most 4096 UTF-16 code units, one line per acceptance item: the item number, the test or command that proves it, and its actual result. Add the guard sweep and its result, and any RED output the card asks for. An item with no proof is unfinished work. Record fresh proof with every repaired candidate.';
const counts = (n: string) => [ATTEMPT_PROOF, ACCEPTANCE_TABLE, '`## PR summary`'].map((s) => n.split(s).length - 1);
const R3 = { formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } };

test('T0-ATTEMPT-PROOF-DIRECTIVE acceptance 1: with an R3 command, a ship path that probes and no item that names Attempt evidence, the build directives before and after RED ask for the proof and no table; otherwise for the table [R1] [R2] [R3] [R4]', () => {
  for (const [config, ship, spec, want] of [[R3, 'github', {}, [1, 0, 1]], [{ ...R3, gateRequired: true }, 'scaffold', {}, [1, 0, 1]], [{ ...R3, mode: 'local' }, 'github', {}, [1, 0, 0]], [R3, 'dry-run', {}, [0, 1, 1]], [{}, 'github', {}, [0, 1, 1]], [R3, 'github', { acceptance: ['1. Attempt evidence holds the raw TAP. [dod arm 1]'] }, [0, 1, 1]], [R3, 'github', { requirements: ['R1. The card file shall keep its attempt evidence.'] }, [0, 1, 1]]] as const) {
    const fx = makeFixture({ config });
    try {
      const { goal, card, run } = firstBuild(fx, spec as Partial<CardSpec>);
      Object.assign(fx.config, { shipPath: ship, repository: 'o/r' });
      mkdirSync(run.worktree!, { recursive: true });
      const runner = fx.runner(ship === 'scaffold' ? new ScaffoldShipPath({ mainRoot: fx.tmp, worktreeRoot: fx.config.worktreeRoot }) : undefined), g = () => fx.goal(goal.id);
      const before = runner.next(g(), card, run).directive.narration;
      const after = runner.next(g(), card, runner.recordAttempt(g(), card, run, { outcome: 'not-counted', notCountedReason: 'expected-red', redReceipt: 'red:1' })).directive.narration;
      assert.deepEqual([ship, before.includes('RED first'), counts(before), counts(after)], [ship, true, want, want]);
    } finally {
      fx.cleanup();
    }
  }
});

test('T0-ATTEMPT-PROOF-REPAIR acceptance 1: with an R3 command on a ship path that probes, the R3 repair directive asks for fresh proof and no table, and each R3 prompt quotes the table of its own candidate while the card file stays unchanged [R1] [R2]', async () => {
  const reason = '[spec] 6 tests missing @ src/t0-at.ts:1: no RED -> add a failing test', block = { verdict: 'block', reasons: [reason] };
  const fx = makeFixture({ config: { gateRequired: true, ...R3 } });
  try {
    const { goal, card, run } = firstBuild(fx);
    Object.assign(fx.config, { shipPath: 'github', repository: 'o/r' });
    mkdirSync(run.worktree!, { recursive: true });
    const head = { sha: 'a'.repeat(40) }, prompts: string[] = [], g = () => fx.goal(goal.id), text = () => readFileSync(`${fx.cardsDir}/T0-AT.md`, 'utf8'), before = text();
    const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: scriptedRunner({
      'git rev-parse --verify HEAD': () => ({ stdout: `${head.sha}\n` }), 'git status': {}, 'git diff --name-only': { stdout: 'src/t0-at.ts\u0000' }, 'git diff': { stdout: '+x\n' }, 'node --test': {},
      'fake-r3': (args: string[]) => (prompts.push(args[0]!), { stdout: JSON.stringify(prompts.length > 1 ? { verdict: 'pass', reasons: [] } : { ...block, axes: { spec: block, standards: { verdict: 'pass', reasons: [] } } }) + '\n' }),
    }) });
    const first = runner.recordAttempt(g(), card, run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', evidence: 'review:| 1 | t.test.ts | pass |' });
    const repair = runner.next(g(), card, (await runner.formalReview(g(), card, runner.next(g(), card, first).run)).run);
    head.sha = 'b'.repeat(40);
    const second = runner.recordAttempt(g(), card, repair.run, { outcome: 'success', dodReceipt: 'dod:2', evidence: 'review:| 1 | t.test.ts | pass after repair |' });
    await runner.formalReview(g(), card, runner.next(g(), card, second).run);
    assert.deepEqual([counts(repair.directive.narration), prompts.map((p) => ['"| 1 | t.test.ts | pass |"', '| 1 | t.test.ts | pass |', '"| 1 | t.test.ts | pass after repair |"', 'pass after repair'].map((s) => p.includes(s))), text() === before], [[1, 0, 1], [[true, true, false, false], [false, false, true, true]], true]);
  } finally {
    fx.cleanup();
  }
});

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { goalForCards, makeFixture, writeCard, type CardSpec } from './_harness.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { DryRunShipPath, ScaffoldShipPath, type ShipPath } from '../../src/delivery/ship.ts';

/** The two directive texts, as their cards word them. */
const PR_SUMMARY_ASK = 'When allow_paths lists this card file, write a `## PR summary` section in it before the final DoD run, for a person who reads the pull request: the headings `### What`, `### Why / Intent`, `### How / Behaviour`, `### System impact`, `### Security`, `### Tests and review`, `### Risk`, `### Ownership` and `### Docs` in that order, one to three short sentences under each, in ASD-STE100 style (at most 20 words a sentence, active voice, one meaning for each word) and New Zealand spelling, at most 6000 characters and no `@`. Where the repository holds `PR-TEMPLATE.md`, add each labelled line it names under its heading, with its answer, or with `Not applicable` or `Not verified` and the reason. The GitHub ship path makes it the text of the pull request it creates. Correct it on every repair.';
const ACCEPTANCE_TABLE = 'When allow_paths lists this card file, write a table in its `## Attempt evidence` section before the final DoD run, one row per acceptance item: the item number, the test or command that proves it, and its result. A row with no proof is unfinished work. Correct the table on every repair.';

/** The narration holds the summary instruction once, and it stands directly before the table instruction with one space between. */
function assertAsksOnceBeforeTable(narration: string): void {
  assert.equal(narration.split(PR_SUMMARY_ASK).length, 2, narration);
  assert.equal(narration.split(`${PR_SUMMARY_ASK} ${ACCEPTANCE_TABLE}`).length, 2, narration);
}

/** A local-mode narration holds the table instruction once and no summary instruction. */
function assertTableWithoutSummary(narration: string): void {
  assert.doesNotMatch(narration, /PR summary/);
  assert.equal(narration.split(ACCEPTANCE_TABLE).length, 2, narration);
}

/** Starts a tdd card and returns its first build directive, which has no RED receipt yet. */
/** A scaffold ship path whose worktree holds no `.red` file, so the build before RED takes its scaffold wording. */
class NoRedScaffold extends ScaffoldShipPath {
  override readRedReceipt(): undefined {
    return undefined;
  }
}

function firstBuild(fx: ReturnType<typeof makeFixture>, shipPath?: ShipPath, spec: Partial<CardSpec> = {}) {
  writeCard(fx, { id: 'T0-PS', title: 'summary instruction', allowPaths: ['src/t0-ps.ts'], ...spec });
  const goal = goalForCards(fx, ['T0-PS']);
  const card = fx.card('T0-PS');
  const runner = fx.runner(shipPath);
  const prepared = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T0-PS'));
  const build = runner.next(fx.goal(goal.id), card, prepared.run);
  assert.equal(build.directive.kind, 'build', build.directive.narration);
  if (build.directive.kind !== 'build') throw new Error('unreachable');
  return { goal, card, runner, run: build.run, directive: build.directive };
}

test('T0-PR-SUMMARY-ASK acceptance 1: the build directive before RED asks for the PR summary once, directly before the table [R1]', () => {
  const fx = makeFixture();
  try {
    const { directive } = firstBuild(fx);
    assert.equal(directive.redReceipt, undefined);
    assert.match(directive.narration, /establish behavioural RED first/);
    assertAsksOnceBeforeTable(directive.narration);
  } finally {
    fx.cleanup();
  }
});

test('T0-PR-SUMMARY-ASK acceptance 1: the build directive before RED on the scaffold ship path asks for the PR summary once, directly before the table [R1]', () => {
  const fx = makeFixture();
  try {
    const { directive } = firstBuild(fx, new NoRedScaffold({ mainRoot: fx.tmp, worktreeRoot: fx.config.worktreeRoot }));
    assert.equal(directive.redReceipt, undefined);
    assert.match(directive.narration, /establish behavioural RED first with `aidlc card red T0-PS`/);
    assertAsksOnceBeforeTable(directive.narration);
  } finally {
    fx.cleanup();
  }
});

test('T0-PR-SUMMARY-ASK acceptance 1: the build directive with a RED receipt asks for the PR summary once, directly before the table [R1]', () => {
  const fx = makeFixture();
  try {
    const { goal, card, runner, run } = firstBuild(fx);
    const red = runner.recordAttempt(fx.goal(goal.id), card, run, { outcome: 'not-counted', notCountedReason: 'expected-red', redReceipt: 'red:1' });
    const next = runner.next(fx.goal(goal.id), card, red);
    assert.equal(next.directive.kind, 'build', next.directive.narration);
    if (next.directive.kind !== 'build') throw new Error('unreachable');
    assert.equal(next.directive.redReceipt, 'red:1');
    assert.match(next.directive.narration, /implement\/repair within allow_paths/);
    assertAsksOnceBeforeTable(next.directive.narration);
  } finally {
    fx.cleanup();
  }
});

/** The narration of the R3 repair of a run created in `mode`, read with the configured mode set to `configured`. */
async function repairNarration(mode: 'local' | 'remote', configured = mode, shipPath = 'dry-run'): Promise<string> {
  const reason = '[spec] 6 tests missing @ src/t0-ps.ts:1: no RED -> add a failing test';
  const fx = makeFixture({ config: { mode, gateRequired: true, formalReview: { command: ['fake-r3', '--schema', '{schema}', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  try {
    const script = scriptedRunner({
      'git diff --name-only': { stdout: 'src/t0-ps.ts\u0000' },
      'git diff': { stdout: 'diff --git a/src/t0-ps.ts b/src/t0-ps.ts\n+export const ps = 1;\n' },
      'fake-r3': () => ({ stdout: JSON.stringify({ verdict: 'block', reasons: [reason], axes: { spec: { verdict: 'block', reasons: [reason] }, standards: { verdict: 'pass', reasons: [] } } }) + '\n' }),
    });
    const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: script });
    writeCard(fx, { id: 'T0-PS', title: 'summary instruction', allowPaths: ['src/t0-ps.ts'] });
    const goal = goalForCards(fx, ['T0-PS']);
    const card = fx.card('T0-PS');
    const started = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T0-PS'));
    const built = runner.recordAttempt(fx.goal(goal.id), card, started.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    const ready = runner.next(fx.goal(goal.id), card, built);
    assert.equal(ready.directive.kind, 'review', ready.directive.narration);
    const block = await runner.formalReview(fx.goal(goal.id), card, ready.run);
    assert.equal(block.classified.outcome, 'block-defect');
    Object.assign(fx.config, { mode: configured, shipPath, repository: 'o/r' });
    mkdirSync(block.run.worktree!, { recursive: true });
    const repair = runner.next(fx.goal(goal.id), card, block.run);
    assert.equal(repair.directive.kind, 'build', repair.directive.narration);
    assert.ok(repair.directive.narration.startsWith('Review block to repair: '), repair.directive.narration);
    return repair.directive.narration;
  } finally {
    fx.cleanup();
  }
}

test('T0-PR-SUMMARY-ASK acceptance 1: the build directive of an R3 repair asks for the PR summary once, directly before the table [R1]', async () => {
  assertAsksOnceBeforeTable(await repairNarration('remote'));
});

test('T0-LOCAL-NO-PR-SUMMARY acceptance 1: in local mode the build directives before RED, on both ship paths, and after RED ask for the table and no PR summary [R1]', () => {
  for (const scaffold of [false, true]) {
    const fx = makeFixture({ config: { mode: 'local' } });
    try {
      const { goal, card, runner, run, directive } = firstBuild(fx, scaffold ? new NoRedScaffold({ mainRoot: fx.tmp, worktreeRoot: fx.config.worktreeRoot }) : undefined);
      assert.match(directive.narration, scaffold ? /RED first with `aidlc card red T0-PS`/ : /RED first, then/);
      assertTableWithoutSummary(directive.narration);
      fx.config.mode = 'remote';
      assertTableWithoutSummary(runner.next(fx.goal(goal.id), card, run).directive.narration);
      const red = runner.next(fx.goal(goal.id), card, runner.recordAttempt(fx.goal(goal.id), card, run, { outcome: 'not-counted', notCountedReason: 'expected-red', redReceipt: 'red:1' })).directive;
      assert.match(red.narration, /implement\/repair within allow_paths/);
      assertTableWithoutSummary(red.narration);
    } finally {
      fx.cleanup();
    }
  }
});

test('T0-LOCAL-NO-PR-SUMMARY acceptance 2: the R3 repair directive follows the mode its run was created in, not the configured mode: local asks for the table and no PR summary [R1] [R2]', async () => {
  assertTableWithoutSummary(await repairNarration('local'));
  assertTableWithoutSummary(await repairNarration('local', 'remote'));
  assertAsksOnceBeforeTable(await repairNarration('remote', 'local'));
});

/** The attempt summary instruction, as the card words it; how often a narration holds it, the section instruction, the proof instruction and the table. */
const ATTEMPT_SUMMARY = 'Pass the PR summary with the successful attempt, not in the card: `--pr-summary "<text>"` to `aidlc card attempt --outcome success`, the nine `### ` sections of `PR-TEMPLATE.md` with its labelled lines, within its rules and without the `## PR summary` heading. The GitHub ship path makes it the public text of the pull request, so keep the review proof out of it. Pass a fresh summary with every repaired candidate.';
const counts = (n: string) => [ATTEMPT_SUMMARY, PR_SUMMARY_ASK, '--evidence "review:<proof>"', ACCEPTANCE_TABLE].map((s) => n.split(s).length - 1);
const R3 = { formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } };

test('T0-REMOTE-PR-SUMMARY-DIRECTIVE acceptance 1: a remote GitHub run asks for the summary with the attempt before and after RED and in the R3 repair; the scaffold and dry-run paths and an item that names the PR summary keep the section, and local mode asks for none [R1] [R2] [R3] [R4]', async () => {
  for (const [config, ship, spec, want] of [[R3, 'github', {}, [1, 0, 1, 0]], [{}, 'github', { acceptance: ['1. The `--pr-summary` text names the issue. [dod arm 1]'] }, [1, 0, 0, 1]], [{ ...R3, gateRequired: true }, 'scaffold', {}, [0, 1, 1, 0]], [R3, 'dry-run', {}, [0, 1, 0, 1]], [{ ...R3, mode: 'local' }, 'github', {}, [0, 0, 1, 0]], [R3, 'github', { acceptance: ['1. The PR summary names the issue. [dod arm 1]'] }, [0, 1, 1, 0]], [R3, 'github', { requirements: ['R1. The card shall keep its pr summary.'] }, [0, 1, 1, 0]]] as const) {
    const fx = makeFixture({ config });
    try {
      const { goal, card, run } = firstBuild(fx, undefined, spec as Partial<CardSpec>), g = () => fx.goal(goal.id);
      Object.assign(fx.config, { shipPath: ship, repository: 'o/r' });
      mkdirSync(run.worktree!, { recursive: true });
      const runner = fx.runner(ship === 'scaffold' ? new NoRedScaffold({ mainRoot: fx.tmp, worktreeRoot: fx.config.worktreeRoot }) : undefined);
      const before = runner.next(g(), card, run).directive.narration, red = runner.recordAttempt(g(), card, run, { outcome: 'not-counted', notCountedReason: 'expected-red', redReceipt: 'red:1' });
      assert.deepEqual([ship, before.includes('RED first'), counts(before), counts(runner.next(g(), card, red).directive.narration)], [ship, true, want, want]);
    } finally {
      fx.cleanup();
    }
  }
  assert.deepEqual(counts(await repairNarration('remote', 'remote', 'github')), [1, 0, 1, 0]);
});

/** A proof table of the form the proof instruction asks for, one per candidate, and a valid summary. */
const TABLE = (result: string) => `| 1 | tests/t0-ps.test.ts | ${result} |\n| 2 | node --test tests/t0-ps.test.ts | exit 0 |`;
const SUMMARY = (tag: string) => ['What', 'Why / Intent', 'How / Behaviour', 'System impact', 'Security', 'Tests and review', 'Risk', 'Ownership', 'Docs'].map((h) => `### ${h}\n${tag}\n`).join('\n');
test('T0-REMOTE-PR-SUMMARY-E2E acceptance 1: through one R3 block and its repair, R3 quotes the whole proof table of each candidate and no summary, the ship takes the summary of the repaired one, and the card file changes only by its status at closure [R1] [R2] [R3] [R4] [R5]', async () => {
  const block = { verdict: 'block', reasons: ['[spec] 6 tests missing @ src/t0-ps.ts:1: no RED -> add a failing test'] };
  const fx = makeFixture({ config: { gateRequired: true, ...R3 } });
  try {
    const { goal, card, run } = firstBuild(fx);
    Object.assign(fx.config, { shipPath: 'github', repository: 'o/r' });
    mkdirSync(run.worktree!, { recursive: true });
    const head = { sha: 'a'.repeat(40) }, prompts: string[] = [], g = () => fx.goal(goal.id), file = `${fx.cardsDir}/T0-PS.md`, before = readFileSync(file, 'utf8'), ship = Object.assign(new DryRunShipPath(['merged']), { readMergeToken: () => ({ tip: head.sha }) });
    const runner = new CardRunner({ ...fx.deps, shipPath: ship, runner: scriptedRunner({
      'git rev-parse --verify HEAD': () => ({ stdout: `${head.sha}\n` }), 'git status': {}, 'git diff --name-only': { stdout: 'src/t0-ps.ts\u0000' }, 'git diff': { stdout: '+x\n' }, 'node --test': {},
      'fake-r3': (args: string[]) => (prompts.push(args[0]!), { stdout: JSON.stringify(prompts.length > 1 ? { verdict: 'pass', reasons: [] } : { ...block, axes: { spec: block, standards: { verdict: 'pass', reasons: [] } } }) + '\n' }),
    }) });
    const first = runner.next(g(), card, run).directive.narration;
    const next = runner.next(g(), card, runner.recordAttempt(g(), card, run, { outcome: 'not-counted', notCountedReason: 'expected-red', redReceipt: 'red:1' }));
    const built = runner.recordAttempt(g(), card, next.run, { outcome: 'success', dodReceipt: 'dod:1', evidence: `review:${TABLE('pass')}`, prSummary: SUMMARY('summary-1') });
    const repair = runner.next(g(), card, (await runner.formalReview(g(), card, runner.next(g(), card, built).run)).run);
    head.sha = 'b'.repeat(40);
    const repaired = runner.recordAttempt(g(), card, repair.run, { outcome: 'success', dodReceipt: 'dod:2', evidence: `review:${TABLE('pass after repair')}`, prSummary: SUMMARY('summary-2') });
    const shipped = runner.next(g(), card, (await runner.formalReview(g(), card, runner.next(g(), card, repaired).run)).run), unchanged = readFileSync(file, 'utf8') === before;
    runner.markClosure(g(), card, shipped.run, { metadata: true });
    assert.deepEqual([[first, next.directive.narration, repair.directive.narration].map(counts), prompts.map((p) => [JSON.stringify(TABLE('pass')), JSON.stringify(TABLE('pass after repair')), '| pass |', '| pass after repair |', 'summary-'].map((s) => p.includes(s))), ship.requests.map((r) => r.prSummary), unchanged, readFileSync(file, 'utf8')],
      [[[1, 0, 1, 0], [1, 0, 1, 0], [1, 0, 1, 0]], [[true, false, true, false, false], [false, true, false, true, false]], [{ text: SUMMARY('summary-2'), sha: head.sha }], true, before.replace('status: todo', 'status: merged')]);
  } finally {
    fx.cleanup();
  }
});

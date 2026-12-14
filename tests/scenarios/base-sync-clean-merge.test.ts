// Card T0-BASE-SYNC-CLEAN-MERGE (issue 979): a clean merge of the base into the candidate R3 passed gets the base-sync decision.
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { mkdirSync } from 'node:fs';
import { goalForCards, makeFixture, writeCard } from './_harness.ts';
import type { CardRun, ReviewInvocation } from '../../src/core/types.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';

const CARD = 'T0-BSCM';
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const BLOCK = '{"verdict":"block","reasons":["[spec] [P1] 6 tests @ src/t0-bscm.ts:1: a guard is missing -> add it"],"axes":{"spec":{"verdict":"block","reasons":["guard"]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const [A, B, C, M, E, TREE] = ['a', 'b', 'c', 'd', 'e', '1'].map((c) => c.repeat(40)) as [string, string, string, string, string, string];
/** `above`: the lane commits E on M, which changes the card file or it and another file, or a read of the chain fails or times out (T0-BASE-SYNC-CLEAN-MERGE-2). */
type Merge = { mergeTree?: string; exit?: number; onBase?: readonly string[] | 'unknown'; primary?: string[]; secondPass?: boolean; above?: 'card' | 'other' | 'no list' | 'slow list' | 'slow names'; edit?: (run: CardRun) => CardRun };
const ledger = (f: (all: ReviewInvocation[]) => ReviewInvocation[]) => (r: CardRun): CardRun => ({ ...r, review: { ...r.review, invocations: f(r.review.invocations) } });
const admits4 = (r: CardRun): CardRun => ({ ...r, continuations: [{ at: '2026-01-01T00:00:00.000Z', by: 'owner', reason: 'more', stop: { reason: 'review', detail: 'stop', at: '2026-01-01T00:00:00.000Z' }, admits: 4 }] });

/** Decision 1 blocks A, decision 2 passes B (as `primary` says, then PASS), the ship of B fails, `edit` changes the run, and the lane records M = merge(B, C). */
async function toMerge(t: TestContext, git: Merge) {
  const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-p', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false, ...(git.secondPass ? { secondPass: true } : {}), baseSync: { command: ['fake-cx', '{instructions}'], reviewer: 'codex-bs', timeoutMs: 1000, shell: false } } } });
  t.after(fx.cleanup);
  writeCard(fx, { id: CARD, title: 'clean merge', allowPaths: ['src/t0-bscm.ts'] });
  const goalId = goalForCards(fx, [CARD]).id, card = fx.card(CARD), g = () => fx.goal(goalId), dry = fx.runner();
  mkdirSync(dry.next(g(), card, dry.next(g(), card, fx.controller.ensureCardRun(g(), CARD)).run).run.worktree!, { recursive: true });
  let head = A;
  const primary = [...(git.primary ?? [BLOCK])];
  const script = scriptedRunner({
    'git rev-parse --verify HEAD': () => ({ stdout: `${head}\n` }),
    'git status --porcelain=v1 --untracked-files=all': { stdout: '' },
    'git rev-list --first-parent': () => ({ stdout: git.above ? `${E}\n${M}\n` : `${M}\n`, exitCode: git.above === 'no list' ? 128 : 0, timedOut: git.above === 'slow list' }),
    'git log --first-parent': () => ({ stdout: !git.above ? '' : `specs/tasks/${CARD}.md\u0000${git.above === 'other' ? 'src/t0-bscm.ts\u0000' : ''}`, timedOut: git.above === 'slow names' }),
    'git rev-list --parents -n 1': (args) => ({ stdout: args.at(-1) === M ? `${M} ${B} ${C}\n` : `${args.at(-1)} ${A}\n` }),
    'git merge-tree --write-tree': () => ({ stdout: `${git.mergeTree ?? TREE}\n`, exitCode: git.exit ?? 0 }),
    'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { stdout: `${'f'.repeat(40)}\n` },
    'git merge-base --is-ancestor': (args) => ({ exitCode: git.onBase === 'unknown' ? 128 : args[3] === 'refs/remotes/origin/main' && (git.onBase ?? [C]).includes(args[2]!) ? 0 : 1 }),
    [`git rev-parse ${M}^{tree}`]: { stdout: `${TREE}\n` },
    'git diff --name-only': { stdout: 'src/t0-bscm.ts\u0000' }, 'git diff': { stdout: 'diff --git a/src/t0-bscm.ts b/src/t0-bscm.ts\n+export const bscm = 1;\n' },
    'fake-p': () => ({ stdout: primary.shift() ?? PASS }), 'fake-cx': { stdout: PASS },
    'node --test': { exitCode: 0 }, 'pwsh -NoProfile': { exitCode: 0 },
  });
  const ship = new DryRunShipPath(['dod-failed', 'merged']);
  const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, shipPath: 'github', repository: 'o/r' }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: ship, now: fx.now, runner: script });
  const run = () => fx.store.getCardRun(goalId, CARD)!, next = () => runner.next(g(), card, run());
  const success = (sha: string) => ((head = sha), runner.recordAttempt(g(), card, run(), { outcome: 'success', dodReceipt: `dod:${sha}`, redReceipt: 'red:1' }), next());
  const decide = async (reviewer: string, r = next()) => {
    assert.equal(r.directive.kind === 'review' && r.directive.reviewer, reviewer, r.directive.narration);
    return (await runner.formalReview(g(), card, run()), next());
  };
  success(A);
  await decide('primary');
  success(B);
  const repair = await decide('primary');
  assert.equal((git.secondPass ? await decide('primary') : repair).directive.kind, 'build', 'B is to repair');
  if (git.edit) fx.store.updateCardRun(goalId, CARD, (r) => git.edit!(r!));
  return { fx, r: success(git.above ? E : M), run, decide, ship };
}

for (const [name, git] of [
  ['B passed', {}],
  ['B passed and its second pass is pending', { secondPass: true, edit: ledger((all) => [...all, { ...all.at(-1)!, invocationId: 'nv', outcome: 'no-verdict' as const }].map((i) => ({ ...i, secondPass: undefined }))) }],
  ['a commit E on M changes only the card file (T0-BASE-SYNC-CLEAN-MERGE-2)', { above: 'card' }],
] as const) {
  test(`acceptance 1: ${name}: the clean merge of a base commit into B gets the base-sync decision, and its pass ships`, async (t) => {
    const s = await toMerge(t, git);
    assert.equal(s.run().candidate?.baseSync, true, `a base-sync candidate, not a stop: ${s.r.directive.narration}`);
    await s.decide('codex-bs', s.r);
    const sha = 'above' in git ? E : M, inv = s.run().review.invocations.find((i) => i.candidateSha === sha);
    assert.deepEqual([inv?.reviewer, inv?.baseSync, inv?.outcome], ['codex-bs', true, 'pass']);
    assert.deepEqual(s.ship.requests.map((q) => q.candidateSha), [B, sha], 'the pass ships the candidate');
  });
}

const rows: Array<[string, Merge, 'stop' | readonly [string, number]]> = [
  ['the merge commit holds a change of its own', { mergeTree: '2'.repeat(40) }, 'stop'],
  ['git finds a conflict in the merge', { exit: 1 }, 'stop'],
  ['the second parent is no commit of the base', { onBase: [] }, 'stop'],
  ['git cannot say whether the base holds the second parent', { onBase: 'unknown' }, 'stop'],
  ['an advisory block on B follows its pass', { edit: ledger((all) => [...all, { ...all.find((i) => i.candidateSha === B)!, invocationId: 'late', outcome: 'block', mergeBlocking: false }]) }, 'stop'],
  ['B has no R3 decision', { edit: ledger((all) => all.filter((i) => i.candidateSha !== B).map((i) => ({ ...i, outcome: 'pass' as const }))) }, 'stop'],
  ['decision 2 blocks B', { primary: [BLOCK, BLOCK] }, ['primary', 3]],
  ['a commit E on M changes the card file and another file (T0-BASE-SYNC-CLEAN-MERGE-2)', { above: 'other' }, 'stop'],
  ['git cannot list the chain after B (T0-BASE-SYNC-CLEAN-MERGE-2)', { above: 'no list' }, 'stop'],
  ['the chain read times out (T0-BASE-SYNC-CLEAN-MERGE-2)', { above: 'slow list' }, 'stop'],
  ['the read of the names E changes times out (T0-BASE-SYNC-CLEAN-MERGE-2)', { above: 'slow names' }, 'stop'],
];
for (const [name, git, expect] of rows) {
  test(`acceptance 2: ${name}: M is no base-sync candidate, and the gate acts as on main`, async (t) => {
    const s = await toMerge(t, git);
    assert.equal(s.run().candidate?.baseSync, undefined);
    if (expect === 'stop') assert.match(s.r.run.stop?.detail ?? '', /exceeds the two-decision allowance \(2 used\)/, s.r.directive.narration);
    else assert.deepEqual(s.r.directive.kind === 'review' && [s.r.directive.reviewer, s.r.directive.decision], expect, s.r.directive.narration);
  });
}

test('acceptance 2: in a continuation that admits four decisions, M is no base-sync candidate, and a block of primary decision 3 returns it to repair with decision 4 left', async (t) => {
  const s = await toMerge(t, { primary: [BLOCK, PASS, BLOCK], edit: admits4 });
  assert.equal(s.run().candidate?.baseSync, undefined);
  const r = await s.decide('primary', s.r);
  assert.match(`${r.directive.kind}: ${r.directive.narration}`, /^build: Review block to repair: .*with 1 substantive decision\(s\) left\./);
});

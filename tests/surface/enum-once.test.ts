// Card T0-TYPES-ENUM-ONCE (issue 571): an enumeration of src/core/types.ts is written once; its users take it from the schema.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as types from '../../src/core/types.ts';
import { ProjectConfig } from '../../src/config.ts';
import { EvalCase } from '../../src/evals/runner.ts';
import { Directive } from '../../src/loop/directive.ts';
import { runGoal, type RunDriverDeps } from '../../src/loop/run-driver.ts';
import { makeFixture } from '../scenarios/_harness.ts';
import { cardFamily } from '../infra/card-family.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
/** The members in order, each in ' or ", separated by a comma or a bar with any spacing. */
const listOf = (members: readonly string[]) => new RegExp(members.map((m) => `['"]${m}['"]`).join('\\s*[,|]\\s*'), 'g');
const SCAN: [readonly string[], string[]][] = [
  [types.EffortLevel.options, ['src/evals/runner.ts', 'src/loop/run-driver.ts']],
  [types.Role.options, ['src/evals/runner.ts', 'src/loop/controller.ts']],
  // Written out: `ProjectTier.options` is ['0', '1', 'S'], zod's enum object puts integer-like keys first.
  [['S', '1', '0'], ['src/core/review-policy.ts', 'src/artifacts/card.ts']],
  [types.RunStatus.options, ['src/core/review-policy.ts']],
  [types.PreReviewOutcome.options, ['src/core/review-policy.ts']],
  [['local', 'remote'], ['src/config.ts', 'src/loop/directive.ts', 'src/delivery/ship.ts']],
];

test('T0-TYPES-ENUM-ONCE: types.ts lists each enumeration once and the named files list none', () => {
  for (const [members, files] of SCAN) {
    assert.equal(read('src/core/types.ts').match(listOf(members))?.length ?? 0, 1, `src/core/types.ts: ${members.join(', ')}`);
    for (const file of files) assert.equal(read(file).match(listOf(members))?.length ?? 0, 0, `${file}: ${members.join(', ')}`);
  }
});

test('T0-TYPES-ENUM-ONCE: the eval case, the run-card directive, the config and the records take the schema', () => {
  assert.deepEqual(types.ShipMode?.options, ['local', 'remote']);
  assert.deepEqual(types.PreReviewRoundOutcome.options, [...types.PreReviewOutcome.options, 'pending']);
  assert.equal(types.ReviewInvocation.shape.outcome, types.PreReviewRoundOutcome);
  assert.equal(EvalCase.shape.role.unwrap(), types.Role);
  assert.equal(EvalCase.shape.effort.unwrap(), types.EffortLevel);
  const runCard = Directive.options.find((o) => o.shape.kind.value === 'run-card')!.shape as Record<string, unknown>;
  assert.equal(runCard['mode'], types.ShipMode);
  assert.equal(types.CardRun.shape.mode.unwrap(), types.ShipMode);
  assert.equal(ProjectConfig.shape.mode.unwrap(), types.ShipMode);
});

test('T0-TYPES-ENUM-ONCE: run sends the effort of a run-card directive when it is a level, else medium', async () => {
  for (const effort of [...types.EffortLevel.options, 'extreme']) {
    const seen: string[] = [];
    const directive = { kind: 'run-card', goalId: 'g-1', generation: 1, revision: 0, goalState: 'RUNNING', deadline: '2026-12-02T01:00:00.000Z', narration: '', skills: [], cardId: 'T0-X', cardState: 'BUILD', base: 'main', mode: 'local', effort, role: 'implementer', cardDeadline: '2026-12-02T01:00:00.000Z', context: {} };
    const deps = {
      controller: { mustGoal: () => ({ generation: 1, cards: [], reviewPool: 'default' }), next: () => directive },
      store: { listCardRuns: () => [] },
      queue: { list: () => [] },
      provider: { complete: async (r: { effort: string }) => { seen.push(r.effort); return { outcome: 'error', error: 'stop' }; } },
      cwd: root,
      now: () => '2026-12-02T00:00:00.000Z',
    } as unknown as RunDriverDeps;
    await runGoal('g-1', 1, deps);
    assert.deepEqual(seen, [(types.EffortLevel.options as readonly string[]).includes(effort) ? effort : 'medium']);
  }
});

test('T0-TYPES-ENUM-ONCE: a new goal holds one role profile for each role, in the order of Role', () => {
  const fx = makeFixture();
  try {
    const goal = fx.controller.createGoal({ text: 'Create a useful feature', source: 'natural-language', affectedSurfaces: [] });
    assert.deepEqual(goal.roleProfiles.map((p) => p.role), ['planner', 'implementer', 'investigator', 'reviewer', 'release-specialist']);
  } finally { fx.cleanup(); }
});

import { mkdirSync, writeFileSync } from 'node:fs';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { writeCard } from '../scenarios/_harness.ts';

test('T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations, and an R3 envelope is recovered only for a PreReviewOutcome', async () => {
  // Every file of the card runner (src/loop/card-*.ts) in place of card-runner.ts alone.
  for (const file of ['src/cli/main.ts', ...cardFamily(root), 'src/delivery/github-ship.ts']) {
    for (const [members] of SCAN) assert.equal(read(file).match(listOf(members))?.length ?? 0, 0, `${file}: ${members.join(', ')}`);
  }
  const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-r3'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  try {
    writeCard(fx, { id: 'T0-EO2', title: 'T0-EO2 scenario' });
    const goal = fx.controller.createGoal({ text: 'implement T0-EO2', source: 'card', ref: 'T0-EO2', affectedSurfaces: [] }, { cards: ['T0-EO2'] });
    fx.controller.next(goal.id);
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: ['T0-EO2'] } });
    const card = fx.card('T0-EO2'), g = () => fx.goal(goal.id), dir = path.join(fx.repo.mainRoot, '.review');
    const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: scriptedRunner({ 'git diff --name-only': { stdout: 'src/eo2.ts\u0000' }, 'git diff': { stdout: 'diff --git a/src/eo2.ts b/src/eo2.ts\n+export const eo2 = 1;\n' } }) });
    runner.next(g(), card, runner.recordAttempt(g(), card, runner.next(g(), card, fx.controller.ensureCardRun(g(), 'T0-EO2')).run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' }));
    mkdirSync(dir, { recursive: true });
    for (const outcome of ['pending', 'unknown', 7, 'no-verdict']) {
      const id = `T0-EO2.r3.${String(outcome)}`;
      const run = fx.store.updateCardRun(goal.id, 'T0-EO2', (c) => ({ ...c!, review: { ...c!.review, invocations: [...c!.review.invocations.filter((i) => i.outcome !== 'pending'), { invocationId: `r3:${id}`, candidateDigest: 'sha-1', candidateSha: 'sha-1', base: 'main', policyVersion: fx.config.reviewPolicyVersion, reviewer: 'fake-r3', requestedAt: fx.now(), outcome: 'pending' as const }] } }));
      writeFileSync(path.join(dir, `${id}.result.json`), JSON.stringify({ invocationId: `r3:${id}`, candidateSha: 'sha-1', candidateDigest: 'sha-1', key: 'k', seen: {}, at: fx.now(), outcome, runStatus: 'malformed', reasons: [], advisory: [], durationMs: 1, receiptSha256: 'x' }));
      if (outcome === 'no-verdict') assert.equal((await runner.formalReview(g(), card, run)).classified.outcome, 'no-verdict');
      else await assert.rejects(() => runner.formalReview(g(), card, run), /in flight/i, `outcome ${String(outcome)} is not recovered`);
    }
  } finally { fx.cleanup(); }
});

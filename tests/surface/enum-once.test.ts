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

test('T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations', () => {
  for (const file of ['src/cli/main.ts', 'src/loop/card-runner.ts', 'src/delivery/github-ship.ts']) {
    for (const [members] of SCAN) assert.equal(read(file).match(listOf(members))?.length ?? 0, 0, `${file}: ${members.join(', ')}`);
  }
});

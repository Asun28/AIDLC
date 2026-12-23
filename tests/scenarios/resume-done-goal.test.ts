// Card T0-DONE-GOAL-TERMINAL (issue 592): a resume with no revision cannot reopen a DONE goal; a resume with a revision still can.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, driveCardToDone, type Fixture } from './_harness.ts';
import type { Goal } from '../../src/core/types.ts';

const CARD = 'T1-A';
/** Runs `body` on a one-card goal driven to DONE: its card merged and closed, the goal closed and `next` returned done. */
function onDone(body: (fx: Fixture, goal: Goal) => void): void {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: CARD, title: 'a', allowPaths: ['src/a.ts'] });
    const g = goalForCards(fx, [CARD]);
    driveCardToDone(fx, g.id, CARD);
    fx.store.saveGoal({ ...fx.goal(g.id), state: 'CLOSE', stages: { ...g.stages, development: 'pass' } });
    assert.equal(fx.controller.next(g.id).kind, 'done');
    body(fx, fx.goal(g.id));
  } finally {
    fx.cleanup();
  }
}
/** A resume with `{ reason }` only throws a text that names the goal, DONE and "no work to resume", and leaves the goal file and the journal file byte-identical. */
function refusedResume(fx: Fixture, goal: Goal): void {
  const files = () => [fx.store.goalFile(goal.id), path.join(fx.paths.journal, `${goal.id}.jsonl`)].map((f) => readFileSync(f, 'utf8'));
  const before = files();
  assert.throws(() => fx.controller.report({ goalId: goal.id, generation: goal.generation, result: 'resume', data: { reason: 'the owner continues' } }), (err: Error) => {
    for (const part of [goal.id, 'DONE', 'no work to resume']) assert.ok(err.message.includes(part), `${err.message} names ${part}`);
    return true;
  });
  assert.deepEqual(files(), before);
}

test('T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal true is refused and writes nothing [R2] [R3]', () => onDone((fx, g) => (assert.deepEqual([g.state, g.terminal], ['DONE', true], 'setup: driven to DONE'), refusedResume(fx, g))));
// The record a resume on the base leaves: generation 1, linked from generation 0, still DONE, terminal false.
test('T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal false is refused and writes nothing [R2] [R3]', () => onDone((fx, g) => refusedResume(fx, fx.store.saveGoal({ ...g, generation: 1, terminal: false, linkedFrom: `${g.id}@0` }))));
test('T0-DONE-GOAL-TERMINAL acceptance 3: a resume with text and cards on a DONE goal links generation 1 and re-enters CARDS as on the base [R5]', () => onDone((fx, g) => {
  const r = fx.controller.report({ goalId: g.id, generation: 0, result: 'resume', data: { reason: 'the owner continues', text: 'implement T1-A again', cards: [CARD] } });
  assert.deepEqual([r.goal.generation, r.goal.state], [1, 'CARDS']);
  // The directive and stored goal of the same run on the base (0493caa1), goal id as <id>; fixture-only: `repository` (its temp directory), `updatedAt` (real clock). The model ids are the present role defaults.
  const pinned = (value: unknown) => JSON.parse(JSON.stringify(value).replaceAll(g.id, '<id>'));
  const { repository, updatedAt, ...stored } = pinned(fx.goal(g.id)) as Record<string, unknown>;
  assert.deepEqual([repository, Number.isNaN(Date.parse(String(updatedAt)))], [fx.tmp, false]);
  assert.deepEqual(pinned(r.directive), BASE_DIRECTIVE);
  assert.deepEqual(stored, BASE_GOAL);
}));
// A resume that carries only --replace carries a revision too (R2): it is not refused as a resume with no revision.
test('T0-DONE-GOAL-TERMINAL acceptance 2: a resume with only replacements on a DONE goal links generation 1 [R2] [R5]', () => onDone((fx, g) => assert.equal(fx.controller.report({ goalId: g.id, generation: 0, result: 'resume', data: { reason: 'r', replacements: {} } }).goal.generation, 1)));

const BASE_DIRECTIVE = {
  goalId: '<id>', generation: 1, revision: 1, goalState: 'VERIFY_ARC', deadline: '2026-09-11T03:00:00.000Z', kind: 'verify-arc', skills: ['tdd'], cards: ['T1-A'], integratedChecks: ['requested outcome verified on the integrated candidate'], repairCyclesLeft: 1,
  narration: `All required cards closed. Verify the whole goal on the final integrated artifact, then report arc-verified with the check results as its evidence (\`aidlc report --goal <id> --result arc-verified --data '{"evidence":""}'\`; empty evidence is refused) or arc-failed (with the coherent repair cards).`,
};
const BASE_GOAL = {
  schemaVersion: 1, id: '<id>', generation: 1, revision: 1, state: 'VERIFY_ARC', target: 'development', terminal: false, linkedFrom: '<id>@0', writes: 7, maxWorkers: 2, reviewPool: 'default', createdAt: '2026-09-11T00:00:00.000Z',
  revisions: [{ revision: 0, at: '2026-09-11T00:00:00.000Z', reason: 'intake', request: { text: 'implement T1-A', source: 'card', ref: 'T1-A', affectedSurfaces: [] }, supersededCards: {}, removedCards: [] }, { revision: 1, at: '2026-09-11T00:00:00.000Z', reason: 'the owner continues', request: { text: 'implement T1-A again', source: 'card', ref: 'T1-A', affectedSurfaces: [] }, supersededCards: {}, removedCards: [] }],
  routing: { size: 'T0', sizeSource: 'inferred', kind: 'card-execute', target: 'development', targetSource: 'default', cardCount: 1, modules: ['router', 'card-loop'], nextModule: 'card-loop', skills: ['tdd'], dataImpact: false, reasons: ['ref=T1-A', 'resolved card T1-A', 'kind=card-execute', 'size=T0 (inferred)', 'target=development (default; hosting/deploy not authorised by this request)'] },
  stages: { development: 'pending', package: 'not_requested', staging: 'not_requested', production: 'not_requested', migration: 'not_requested', operations: 'not_requested' },
  deadlines: { createdAt: '2026-09-11T00:00:00.000Z', goalDeadline: '2026-09-11T03:00:00.000Z', extensions: [], graceMs: 300000 }, cards: ['T1-A'], cardRevisions: { 'T1-A': 0 }, counters: { planningInvocations: 0, integrationRepairCycles: 0 }, evidence: [],
  authorizations: [{ id: 'auth-dev-<id>', kind: 'development', grantedBy: 'card', grantedAt: '2026-09-11T00:00:00.000Z', ref: 'the request itself authorises development-only work under installed policy', goalRevision: 0, goalGeneration: 0, operations: [], migrations: [], evidenceRefs: [] }],
  roleProfiles: [{ role: 'planner', provider: 'anthropic', model: 'claude-opus-5-6', supportedEfforts: ['low', 'medium', 'high', 'xhigh', 'max'], tools: ['Read', 'Grep', 'Glob'], pool: 'anthropic:default', readOnly: false, roleCheck: 'not-run' }, { role: 'implementer', provider: 'anthropic', model: 'claude-opus-5-6', supportedEfforts: ['low', 'medium', 'high', 'xhigh', 'max'], tools: ['Read', 'Edit', 'Write', 'Bash'], pool: 'anthropic:default', readOnly: false, roleCheck: 'not-run' }, { role: 'investigator', provider: 'anthropic', model: 'claude-sonnet-5-6', supportedEfforts: ['low', 'medium', 'high', 'xhigh', 'max'], tools: ['Read', 'Grep', 'Glob', 'Bash(git *)', 'Bash(gh run view *)'], pool: 'anthropic:default', readOnly: true, roleCheck: 'not-run' }, { role: 'reviewer', provider: 'anthropic', model: 'claude-opus-5-6', supportedEfforts: ['low', 'medium', 'high', 'xhigh', 'max'], tools: ['Read', 'Grep', 'Glob'], pool: 'anthropic:default', readOnly: true, roleCheck: 'not-run' }, { role: 'release-specialist', provider: 'anthropic', model: 'claude-opus-5-6', supportedEfforts: ['low', 'medium', 'high', 'xhigh', 'max'], tools: ['Read', 'Bash'], pool: 'anthropic:default', readOnly: false, roleCheck: 'not-run' }],
  journalOwed: [{ key: '<id>:7:0', type: 'GOAL_STATE', generation: 1, data: { eventKey: '<id>:7:0', from: 'RUN', to: 'VERIFY_ARC' } }],
};

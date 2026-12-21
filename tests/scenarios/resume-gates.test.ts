// Card T0-RESUME-GATES: a resume with no revision passes the checks of PLAN or CARDS again before any dispatch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, type Fixture } from './_harness.ts';

function onFixture(body: (fx: Fixture) => void): void {
  const fx = makeFixture();
  try {
    body(fx);
  } finally {
    fx.cleanup();
  }
}
const cardFile = (fx: Fixture, id: string) => path.join(fx.tmp, fx.config.cardsDir, `${id}.md`);
/** Stops the goal with `result`, resumes it with no revision and returns the state the resume stored. */
function stopAndResume(fx: Fixture, goalId: string, result: 'cancel' | 'rejected' = 'cancel'): string {
  assert.equal(fx.controller.report({ goalId, generation: 0, result, data: { detail: 'paused', by: 'owner', reason: 'paused' } }).goal.state, 'STOP');
  return fx.controller.report({ goalId, generation: 0, result: 'resume', data: { reason: 'the owner continues' } }).goal.state;
}
/** The `from->to` of each GOAL_STATE event of `generation` in the goal journal. */
const steps = (fx: Fixture, goalId: string, generation: number) => readFileSync(path.join(fx.paths.journal, `${goalId}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { type: string; generation: number; data?: { from?: string; to?: string } }).filter((e) => e.type === 'GOAL_STATE' && e.generation === generation).map((e) => `${e.data?.from}->${e.data?.to}`);

test('acceptance 1: a goal with no card resumes in PLAN, gets the plan directive and cannot be verified [R1] [R2] [R7]', () => onFixture((fx) => {
  const g = fx.controller.createGoal({ text: 'add a csv export to the report page', source: 'natural-language', explicitSize: 'T1', affectedSurfaces: [] });
  assert.equal(fx.controller.next(g.id).kind, 'plan');
  assert.equal(stopAndResume(fx, g.id), 'PLAN');
  assert.equal(fx.controller.next(g.id).kind, 'plan');
  assert.throws(() => fx.controller.report({ goalId: g.id, generation: 1, result: 'arc-verified', data: { evidence: 'none' } }));
  assert.deepEqual([fx.goal(g.id).state, fx.goal(g.id).terminal], ['PLAN', false]);
  // With an accepted plan and no card the same resume asks for the projection.
  const p = fx.controller.createGoal({ text: 'add a pdf export to the report page', source: 'natural-language', explicitSize: 'T1', affectedSurfaces: [] });
  fx.controller.report({ goalId: p.id, generation: 0, result: 'plan-produced', data: { planRef: 'plans/hello.md' } });
  assert.equal(stopAndResume(fx, p.id), 'PLAN');
  assert.deepEqual([fx.controller.next(p.id).kind, fx.goal(p.id).state], ['project-cards', 'PLAN']);
}));

test('acceptance 2: a T2 goal whose plan checkpoint was rejected resumes in CARDS and gets the checkpoint, with no card run [R1] [R3]', () => onFixture((fx) => {
  writeCard(fx, { id: 'T2-A', title: 'a', allowPaths: ['src/a.ts'] });
  const g = goalForCards(fx, ['T2-A'], { size: 'T2', text: 'build the alpha subsystem' });
  assert.equal(fx.controller.next(g.id).kind, 'checkpoint');
  assert.equal(stopAndResume(fx, g.id, 'rejected'), 'CARDS');
  const d = fx.controller.next(g.id);
  assert.equal(d.kind, 'checkpoint');
  assert.equal(fx.goal(g.id).authorizations.filter((a) => a.kind === 'plan-checkpoint').length, 0);
  assert.equal(fx.store.getCardRun(g.id, 'T2-A'), undefined);
}));

test('T0-CHECKPOINT-RESUME-GUIDANCE acceptance 1: a rejected T2 plan checkpoint names the resume that carries a revision, and that resume needs the checkpoint again', () => {
  onFixture((fx) => {
    writeCard(fx, { id: 'T2-A', title: 'a', allowPaths: ['src/a.ts'] });
    const g = goalForCards(fx, ['T2-A'], { size: 'T2', text: 'build the alpha subsystem' });
    assert.equal(fx.controller.next(g.id).kind, 'checkpoint');
    const { nextAction } = fx.controller.report({ goalId: g.id, generation: 0, result: 'rejected', data: { detail: 'no' } }).goal.stop!;
    assert.ok(nextAction.startsWith('the goal stays stopped unless the user authorizes a continuation;'), nextAction);
    const named = /aidlc goal resume (\S+) --text "<revised request>"/.exec(nextAction);
    assert.equal(named?.[1], g.id, nextAction);
    assert.ok(!nextAction.includes('goal amend'), nextAction);
    // The terminal guard stands: the revision `aidlc goal amend` reports is refused.
    assert.throws(() => fx.controller.report({ goalId: g.id, generation: 0, result: 'revision', data: { text: 'build the revised alpha subsystem' } }), /is terminal \(STOP\)/);
    // The named command: `aidlc goal resume <id> --text` reports this resume (src/cli/main.ts).
    const r = fx.controller.report({ goalId: named![1]!, generation: 0, result: 'resume', data: { text: 'build the revised alpha subsystem' } });
    assert.deepEqual([r.goal.generation, r.goal.revision, r.goal.state], [1, 1, 'CARDS']);
    assert.equal(fx.controller.next(g.id).kind, 'checkpoint');
    assert.equal(fx.store.getCardRun(g.id, 'T2-A'), undefined);
  });
  // A rejection outside PLAN and CARDS keeps its release-auth stop and next action.
  onFixture((fx) => {
    writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
    const g = goalForCards(fx, ['T1-A'], { size: 'T1', text: 'build the hello feature' });
    const { stop } = fx.controller.report({ goalId: g.id, generation: 0, result: 'rejected', data: { detail: 'no' } }).goal;
    assert.deepEqual([stop?.reason, stop?.nextAction], ['release-auth', 'prepare the concrete evidence and request the missing authorization; no automatic retry']);
  });
});

test('acceptance 2: a T2 goal with an approved checkpoint for its revision resumes through CARDS to its card [R3] [R4]', () => onFixture((fx) => {
  writeCard(fx, { id: 'T2-A', title: 'a', allowPaths: ['src/a.ts'] });
  const g = goalForCards(fx, ['T2-A'], { size: 'T2', text: 'build the alpha subsystem' });
  assert.equal(fx.controller.next(g.id).kind, 'checkpoint');
  fx.controller.report({ goalId: g.id, generation: 0, result: 'approved', data: { by: 'owner' } });
  assert.equal(fx.controller.next(g.id).kind, 'run-card');
  assert.equal(stopAndResume(fx, g.id), 'CARDS');
  const d = fx.controller.next(g.id);
  assert.deepEqual([d.kind, fx.goal(g.id).state], ['run-card', 'RUN']);
}));

test('acceptance 3: a goal whose card has a blocking finding, or is not in the registry, gets project-cards after a resume [R3]', () => {
  // A card whose branch differs from its id is projected: the goal stays in CARDS before the stop and after the resume.
  onFixture((fx) => {
    writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
    writeFileSync(cardFile(fx, 'T1-A'), readFileSync(cardFile(fx, 'T1-A'), 'utf8').replace('branch: T1-A', 'branch: other'));
    const g = fx.controller.createGoal({ text: 'build the hello feature', source: 'natural-language', explicitSize: 'T1', affectedSurfaces: [] });
    fx.controller.report({ goalId: g.id, generation: 0, result: 'plan-produced', data: { planRef: 'plans/hello.md' } });
    fx.controller.report({ goalId: g.id, generation: 0, result: 'cards-projected', data: { cards: ['T1-A'] } });
    assert.deepEqual([fx.controller.next(g.id).kind, fx.goal(g.id).state], ['project-cards', 'CARDS']);
    assert.equal(stopAndResume(fx, g.id), 'CARDS');
    assert.deepEqual([fx.controller.next(g.id).kind, fx.goal(g.id).state], ['project-cards', 'CARDS']);
    assert.equal(fx.store.getCardRun(g.id, 'T1-A'), undefined);
  });
  // A card file removed while the goal is in RUN: the resumed goal is not sent to the arc with no card.
  onFixture((fx) => {
    writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
    const g = goalForCards(fx, ['T1-A'], { size: 'T1', text: 'build the hello feature' });
    assert.equal(fx.goal(g.id).state, 'RUN');
    rmSync(cardFile(fx, 'T1-A'));
    assert.equal(stopAndResume(fx, g.id), 'CARDS');
    assert.deepEqual([fx.controller.next(g.id).kind, fx.goal(g.id).state], ['project-cards', 'CARDS']);
  });
});

test('acceptance 4: a goal with a valid card resumes through one journaled CARDS to RUN step, made inside the resume command [R1] [R4]', () => {
  for (const size of ['T0', 'T1'] as const) onFixture((fx) => {
    writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
    const g = goalForCards(fx, ['T1-A'], { size });
    assert.equal(fx.controller.next(g.id).kind, 'run-card', size);
    // The report returns the goal as resumed; the step it derives is stored and journaled before any separate `next`.
    assert.equal(stopAndResume(fx, g.id), 'CARDS', size);
    assert.deepEqual([fx.goal(g.id).state, fx.goal(g.id).generation], ['RUN', 1], size);
    assert.deepEqual(steps(fx, g.id, 1), ['CARDS->RUN'], size);
    const d = fx.controller.next(g.id);
    assert.deepEqual([d.kind, d.kind === 'run-card' ? d.cardId : undefined, fx.goal(g.id).state, fx.goal(g.id).generation], ['run-card', 'T1-A', 'RUN', 1], size);
    assert.deepEqual(steps(fx, g.id, 1), ['CARDS->RUN'], size);
  });
});

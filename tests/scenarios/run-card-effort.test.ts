import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goalForCards, makeFixture, writeCard } from './_harness.ts';
import type { Directive } from '../../src/loop/directive.ts';
import type { CardDirective } from '../../src/loop/card-runner.ts';
import { orchItem } from '../../src/core/orch.ts';
import { implementerLadder } from '../../src/core/roles.ts';
import type { EffortLevel } from '../../src/core/types.ts';

const ID = 'T1-EFFORT-RUN';

/** A goal on the Claude ladder whose one card has a diagnosis, 4 allow_paths, tier S and tdd. */
function setup() {
  const fx = makeFixture({ config: { family: 'claude' } });
  writeCard(fx, { id: ID, title: 'effort run', allowPaths: ['src/a.ts', 'src/b.ts', 'src/c.ts', 'src/d.ts'], tier: 'S', tdd: true, diagnosis: { root_cause: 'a known cause' } });
  const goal = goalForCards(fx, [ID]);
  return { fx, goal };
}

function runCardEffort(d: Directive): string {
  assert.equal(d.kind, 'run-card', d.narration);
  return d.kind === 'run-card' ? d.effort : '';
}

test('T1-ORCH-EFFORT-RULE acceptance 3: with no card run, the run-card directive carries medium for a card with diagnosis, 4 paths, tier S and tdd [R3]', () => {
  const { fx, goal } = setup();
  try {
    assert.equal(fx.store.getCardRun(goal.id, ID), undefined, 'no card run yet');
    assert.equal(runCardEffort(fx.controller.next(goal.id)), 'medium');
  } finally {
    fx.cleanup();
  }
});

test('T1-ORCH-EFFORT-RULE acceptance 4: a stored effort baseline of low wins over the rule [R3]', () => {
  const { fx, goal } = setup();
  try {
    fx.controller.ensureCardRun(goal, ID);
    fx.store.updateCardRun(goal.id, ID, (current) => ({ ...current!, effort: { taskId: ID, role: 'implementer', baseline: 'low', ladder: ['low', 'medium', 'high', 'xhigh', 'max'], attempts: [], escalationUsed: false } }));
    assert.equal(runCardEffort(fx.controller.next(goal.id)), 'low');
  } finally {
    fx.cleanup();
  }
});

test('T0-EFFORT-LADDER-ONE acceptance 4: with no implementer profile, the run-card effort, the BUILD effort and the stored episodes keep the low, medium, high ladder [R3]', () => {
  const { fx, goal } = setup();
  try {
    fx.store.saveGoal({ ...goal, roleProfiles: goal.roleProfiles.filter((p) => p.role !== 'implementer') });
    const g = () => fx.goal(goal.id), card = fx.card(ID), runner = fx.runner();
    assert.deepEqual(g().roleProfiles.map((p) => p.role), ['planner', 'investigator', 'reviewer', 'release-specialist']);
    assert.equal(runCardEffort(fx.controller.next(goal.id)), 'medium');
    const prepared = runner.next(g(), card, fx.controller.ensureCardRun(g(), ID));
    assert.equal(prepared.directive.kind, 'prepare', prepared.directive.narration);
    const build = runner.next(g(), card, prepared.run).directive;
    assert.deepEqual(build.kind === 'build' ? [build.kind, build.effort] : [build.kind, build.narration], ['build', 'medium']);
    assert.deepEqual(fx.store.getCardRun(goal.id, ID)!.effort, { taskId: ID, role: 'implementer', baseline: 'medium', ladder: ['low', 'medium', 'high'], attempts: [{ n: 1, effort: 'medium', startedAt: '2026-09-11T00:00:00.000Z', outcome: 'running', progress: false, checksGained: [], checksLost: [] }], escalationUsed: false });
    fx.store.updateCardRun(goal.id, ID, (current) => ({ ...current!, effort: undefined }));
    runner.recordAttempt(g(), card, fx.store.getCardRun(goal.id, ID)!, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    assert.deepEqual(fx.store.getCardRun(goal.id, ID)!.effort, { taskId: ID, role: 'implementer', baseline: 'medium', ladder: ['low', 'medium', 'high'], attempts: [{ n: 1, effort: 'medium', startedAt: '2026-09-11T00:00:00.000Z', finishedAt: '2026-09-11T00:00:00.000Z', outcome: 'success', progress: false, checksGained: [], checksLost: [], loopDod: { ran: false, command: 'node --test tests/t1-effort-run.test.ts', reason: 'no-directory' } }], escalationUsed: false, terminal: 'succeeded' });
  } finally {
    fx.cleanup();
  }
});

// Card T0-EFFORT-BASELINE (issue 567 part 1): a new episode opens at the assessed baseline, so the run-card directive, the
// orch item, the build directive and the stored episode give one level.
type Row = { name: string; card: { allowPaths: string[]; tier?: 'S'; tdd: boolean; budget?: number; diagnosis?: { root_cause: string } }; ladder?: EffortLevel[]; expected: EffortLevel };
const C1: Row = { name: 'C1', card: { allowPaths: ['src/a.ts'], tdd: false, budget: 100 }, expected: 'low' };
const C2: Row = { name: 'C2', card: { allowPaths: ['src/a/x.ts', 'src/b/x.ts', 'src/c/x.ts', 'src/d.ts'], tier: 'S', tdd: true, diagnosis: { root_cause: 'a known cause' } }, expected: 'high' };
const C3: Row = { ...C2, name: 'C3', ladder: ['low', 'high', 'xhigh'] };

/** A goal of family claude whose one card is the row's card, with the row's implementer ladder when it names one. */
function setupRow(row: Row) {
  const fx = makeFixture({ config: { family: 'claude' } });
  writeCard(fx, { id: ID, title: 'effort run', ...row.card });
  const made = goalForCards(fx, [ID]);
  if (row.ladder) fx.store.saveGoal({ ...made, roleProfiles: made.roleProfiles.map((p) => (p.role === 'implementer' ? { ...p, supportedEfforts: row.ladder! } : p)) });
  const g = () => fx.goal(made.id);
  return { fx, goal: made, g, card: fx.card(ID), runner: fx.runner() };
}

function buildEffort(d: CardDirective): string {
  return d.kind === 'build' ? d.effort : `${d.kind}: ${d.narration}`;
}

test('T0-EFFORT-BASELINE acceptance 1: with no stored run, the run-card, orch item, build, attempt 1 and episode baseline levels are the assessed baseline [R1] [R3] [R4]', async (t) => {
  for (const row of [C1, C2, C3]) {
    await t.test(row.name, () => {
      const { fx, goal, g, card, runner } = setupRow(row);
      try {
        assert.equal(fx.store.getCardRun(goal.id, ID), undefined, 'no card run yet');
        const runCard = runCardEffort(fx.controller.next(goal.id));
        const item = orchItem(ID, [card], { model: 'claude-opus-5-5', ladder: implementerLadder(g().roleProfiles) }).effort;
        const prepared = runner.next(g(), card, fx.controller.ensureCardRun(g(), ID));
        assert.equal(prepared.directive.kind, 'prepare', prepared.directive.narration);
        const build = buildEffort(runner.next(g(), card, prepared.run).directive);
        const episode = fx.store.getCardRun(goal.id, ID)!.effort!;
        assert.deepEqual({ runCard, item, build, attempt1: episode.attempts[0]?.effort, baseline: episode.baseline }, { runCard: row.expected, item: row.expected, build: row.expected, attempt1: row.expected, baseline: row.expected });
      } finally {
        fx.cleanup();
      }
    });
  }
});

test('T0-EFFORT-BASELINE acceptance 2: recordAttempt opens at the baseline, card next --effort wins in build, a stored episode wins over both [R1] [R2] [R3] [R4]', async (t) => {
  await t.test('(a) C2 with no episode: recordAttempt fail stores baseline and attempt 1 at high', () => {
    const { fx, goal, g, card, runner } = setupRow(C2);
    try {
      const prepared = runner.next(g(), card, fx.controller.ensureCardRun(g(), ID));
      assert.equal(prepared.directive.kind, 'prepare', prepared.directive.narration);
      assert.equal(fx.store.getCardRun(goal.id, ID)!.effort, undefined, 'no episode before the attempt');
      runner.recordAttempt(g(), card, fx.store.getCardRun(goal.id, ID)!, { outcome: 'fail', cause: 'dod red' });
      const episode = fx.store.getCardRun(goal.id, ID)!.effort!;
      assert.deepEqual({ baseline: episode.baseline, attempt1: episode.attempts[0]?.effort, outcome: episode.attempts[0]?.outcome }, { baseline: 'high', attempt1: 'high', outcome: 'fail' });
    } finally {
      fx.cleanup();
    }
  });
  await t.test('(b) C1 with card next --effort high: the build directive and the stored baseline are high', () => {
    const { fx, goal, g, card, runner } = setupRow(C1);
    try {
      const prepared = runner.next(g(), card, fx.controller.ensureCardRun(g(), ID));
      assert.equal(prepared.directive.kind, 'prepare', prepared.directive.narration);
      const build = buildEffort(runner.next(g(), card, prepared.run, { effort: 'high' }).directive);
      assert.deepEqual({ build, baseline: fx.store.getCardRun(goal.id, ID)!.effort!.baseline }, { build: 'high', baseline: 'high' });
    } finally {
      fx.cleanup();
    }
  });
  await t.test('(c) C2 with a stored episode at baseline low: the run-card and build directives are low', () => {
    const { fx, goal, g, card, runner } = setupRow(C2);
    try {
      fx.controller.ensureCardRun(g(), ID);
      fx.store.updateCardRun(goal.id, ID, (current) => ({ ...current!, effort: { taskId: ID, role: 'implementer', baseline: 'low', ladder: implementerLadder(g().roleProfiles), attempts: [], escalationUsed: false } }));
      const runCard = runCardEffort(fx.controller.next(goal.id));
      const prepared = runner.next(g(), card, fx.store.getCardRun(goal.id, ID)!);
      assert.equal(prepared.directive.kind, 'prepare', prepared.directive.narration);
      const build = buildEffort(runner.next(g(), card, prepared.run).directive);
      assert.deepEqual({ runCard, build }, { runCard: 'low', build: 'low' });
    } finally {
      fx.cleanup();
    }
  });
});

// Card T0-EFFORT-ASSESS-KIND (issue 567 part 2): the run-card directive names the basis of its effort.
test('T0-EFFORT-ASSESS-KIND acceptance 3: the run-card directive carries effortBasis and ends its narration with it [R7] [R8] [R9]', async (t) => {
  const basis = (d: Directive) => {
    assert.equal(d.kind, 'run-card', d.narration);
    const effortBasis = d.kind === 'run-card' ? d.context['effortBasis'] : undefined;
    const at = d.narration.indexOf(' Effort ');
    return { effort: d.kind === 'run-card' ? d.effort : '', effortBasis, suffix: at < 0 ? d.narration : d.narration.slice(at) };
  };
  await t.test('S1: with no run, the setup() card gives the reasons of its four axes', () => {
    const { fx, goal } = setup();
    try {
      assert.equal(fx.store.getCardRun(goal.id, ID), undefined, 'no card run yet');
      assert.deepEqual(basis(fx.controller.next(goal.id)), {
        effort: 'medium',
        effortBasis: ['uncertainty medium: diagnosis', 'scope moderate: budget 150, src layers 1', 'risk high: tier S', 'verification moderate: tdd'],
        suffix: ' Effort medium: uncertainty medium: diagnosis; scope moderate: budget 150, src layers 1; risk high: tier S; verification moderate: tdd.',
      });
    } finally {
      fx.cleanup();
    }
  });
  await t.test('S2: with a stored baseline low, the basis is the stored baseline', () => {
    const { fx, goal } = setup();
    try {
      fx.controller.ensureCardRun(goal, ID);
      fx.store.updateCardRun(goal.id, ID, (current) => ({ ...current!, effort: { taskId: ID, role: 'implementer', baseline: 'low', ladder: ['low', 'medium', 'high', 'xhigh', 'max'], attempts: [], escalationUsed: false } }));
      assert.deepEqual(basis(fx.controller.next(goal.id)), { effort: 'low', effortBasis: ['stored baseline'], suffix: ' Effort low: stored baseline.' });
    } finally {
      fx.cleanup();
    }
  });
});

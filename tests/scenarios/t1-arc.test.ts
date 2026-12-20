import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture, writeCard, driveCardToDone, goalForCards, T0 } from './_harness.ts';
import { validateRegistry } from '../../src/artifacts/card.ts';
import type { CardRun } from '../../src/core/types.ts';

/** The CLI from the sources (what `npm run dev` runs), never a compiled build that may be stale. */
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));

function threeCards(fx: ReturnType<typeof makeFixture>, resources?: string[]) {
  writeCard(fx, { id: 'T1-A', title: 'freeze the interface', freeze: true, allowPaths: ['src/a.ts'] });
  writeCard(fx, { id: 'T1-B', title: 'implement b', dependsOn: ['T1-A'], allowPaths: ['src/b.ts'], resources });
  writeCard(fx, { id: 'T1-C', title: 'implement c', dependsOn: ['T1-A'], allowPaths: ['src/c.ts'], resources });
}

test('Q3/Q9: a T1 arc runs the freeze card alone, then two disjoint cards in one wave with cap two', () => {
  const fx = makeFixture();
  try {
    threeCards(fx);
    const goal = goalForCards(fx, ['T1-A', 'T1-B', 'T1-C'], { size: 'T1' });
    assert.equal(goal.state, 'RUN');
    assert.equal(goal.routing.size, 'T1');
    assert.equal(goal.deadlines.goalDeadline, '2026-09-11T12:00:00.000Z', 'multi-card arc has the 12h limit');

    const d0 = fx.controller.next(goal.id);
    assert.equal(d0.kind, 'run-card');
    if (d0.kind === 'run-card') {
      assert.equal(d0.cardId, 'T1-A');
      assert.deepEqual(d0.context['wave'], ['T1-A'], 'freeze card runs alone');
    }
    driveCardToDone(fx, goal.id, 'T1-A');

    const d1 = fx.controller.next(goal.id);
    assert.equal(d1.kind, 'run-card');
    if (d1.kind === 'run-card') {
      assert.ok(['T1-B', 'T1-C'].includes(d1.cardId));
      assert.deepEqual([...(d1.context['wave'] as string[])].sort(), ['T1-B', 'T1-C']);
      assert.equal(d1.context['workers'], 2);
    }
    driveCardToDone(fx, goal.id, 'T1-B');
    driveCardToDone(fx, goal.id, 'T1-C');

    const d2 = fx.controller.next(goal.id);
    assert.equal(d2.kind, 'verify-arc');
    if (d2.kind === 'verify-arc') {
      assert.deepEqual(d2.cards, ['T1-A', 'T1-B', 'T1-C']);
      assert.equal(d2.repairCyclesLeft, 1);
      assert.ok(d2.integratedChecks.some((c) => /cross-card/.test(c)));
    }
  } finally {
    fx.cleanup();
  }
});

test('Q9: cards sharing a declared resource serialise even with disjoint allow_paths', () => {
  const fx = makeFixture();
  try {
    threeCards(fx, ['db:main']);
    const goal = goalForCards(fx, ['T1-A', 'T1-B', 'T1-C'], { size: 'T1' });
    driveCardToDone(fx, goal.id, 'T1-A');
    const d = fx.controller.next(goal.id);
    assert.equal(d.kind, 'run-card');
    if (d.kind === 'run-card') {
      assert.equal((d.context['wave'] as string[]).length, 1, 'shared db resource keeps the wave at one card');
      assert.ok((d.context['arcReasons'] as string[]).some((r) => /serialised: shares resources/.test(r)));
    }
  } finally {
    fx.cleanup();
  }
});

test('Q10: integrated acceptance failure opens one bounded repair cycle; a second failure is STOP/arc-verify', () => {
  const fx = makeFixture();
  try {
    threeCards(fx);
    writeCard(fx, { id: 'T1-FIX', title: 'repair the combined workflow', allowPaths: ['src/fix.ts'] });
    const goal = goalForCards(fx, ['T1-A', 'T1-B', 'T1-C'], { size: 'T1' });
    for (const id of ['T1-A', 'T1-B', 'T1-C']) driveCardToDone(fx, goal.id, id);
    assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');

    const failed = fx.controller.report({ goalId: goal.id, generation: 0, result: 'arc-failed', data: { repairCards: ['T1-FIX'], detail: 'combined workflow broken' } });
    const g1 = fx.goal(goal.id);
    assert.equal(g1.counters.integrationRepairCycles, 1);
    assert.ok(g1.cards.includes('T1-FIX'));
    assert.equal(g1.stages.development, 'fail');
    assert.equal(failed.directive.kind, 'run-card');
    if (failed.directive.kind === 'run-card') assert.equal(failed.directive.cardId, 'T1-FIX');
    assert.equal(fx.goal(goal.id).state, 'RUN');

    driveCardToDone(fx, goal.id, 'T1-FIX');
    assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');

    const second = fx.controller.report({ goalId: goal.id, generation: 0, result: 'arc-failed', data: { repairCards: ['T1-FIX'], detail: 'still broken' } });
    assert.equal(second.directive.kind, 'stop');
    const g2 = fx.goal(goal.id);
    assert.equal(g2.state, 'STOP');
    assert.equal(g2.terminal, true);
    assert.equal(g2.stop?.reason, 'arc-verify');
    assert.equal(g2.counters.integrationRepairCycles, 1, 'no second cycle is opened');
  } finally {
    fx.cleanup();
  }
});

test('Q9: a child STOP blocks its dependents and the goal stops with the child reason when nothing else is ready', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-X', title: 'x', allowPaths: ['src/x.ts'] });
    writeCard(fx, { id: 'T1-Y', title: 'y', dependsOn: ['T1-X'], allowPaths: ['src/y.ts'] });
    const goal = goalForCards(fx, ['T1-X', 'T1-Y'], { size: 'T1' });
    fx.controller.ensureCardRun(goal, 'T1-X');
    const r = fx.controller.report({
      goalId: goal.id,
      generation: 0,
      result: 'card-result',
      cardId: 'T1-X',
      data: { state: 'STOP', stop: { reason: 'capability', detail: 'no reviewer backend', nextAction: 'configure the reviewer', global: false, at: T0 } },
    });
    assert.equal(r.directive.kind, 'stop');
    const g = fx.goal(goal.id);
    assert.equal(g.state, 'STOP');
    assert.equal(g.stop?.reason, 'capability');
    assert.ok(/blocked by stopped dependencies: T1-Y/.test(g.stop?.detail ?? ''), g.stop?.detail);
  } finally {
    fx.cleanup();
  }
});

test('a prerequisite merged under an earlier goal satisfies the gate: the goal dispatches its card instead of stopping on a required gap', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-EARLIER', title: 'merged under an earlier goal', status: 'merged', allowPaths: ['src/earlier.ts'] });
    writeCard(fx, { id: 'T1-NEXT', title: 'the next card of the plan', dependsOn: ['T1-EARLIER'], allowPaths: ['src/next.ts'] });
    const goal = goalForCards(fx, ['T1-NEXT']);
    const d = fx.controller.next(goal.id);
    assert.equal(d.kind, 'run-card', d.narration);
    if (d.kind === 'run-card') {
      assert.equal(d.cardId, 'T1-NEXT');
      assert.deepEqual(d.context['wave'], ['T1-NEXT'], 'the merged prerequisite is never dispatched with its dependent');
    }
    assert.deepEqual(fx.goal(goal.id).cards, ['T1-NEXT'], 'the projection still holds one card');
  } finally {
    fx.cleanup();
  }
});

test('a prerequisite outside the projection that has not merged is still a required gap', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-OPEN', title: 'open under no goal', allowPaths: ['src/open.ts'] });
    writeCard(fx, { id: 'T1-NEXT', title: 'the next card of the plan', dependsOn: ['T1-OPEN'], allowPaths: ['src/next.ts'] });
    const goal = goalForCards(fx, ['T1-NEXT']);
    const d = fx.controller.next(goal.id);
    assert.equal(d.kind, 'stop', d.narration);
    assert.equal(fx.goal(goal.id).stop?.reason, 'card');
    assert.match(fx.goal(goal.id).stop?.detail ?? '', /required gaps remain/);
  } finally {
    fx.cleanup();
  }
});

test('aidlc board prints the one text it writes: the arc of a projection whose prerequisite merged elsewhere, rendered once', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-EARLIER', title: 'merged under an earlier goal', status: 'merged', allowPaths: ['src/earlier.ts'] });
    writeCard(fx, { id: 'T1-NEXT', title: 'the next card of the plan', dependsOn: ['T1-EARLIER'], allowPaths: ['src/next.ts'] });
    const goal = goalForCards(fx, ['T1-NEXT']);
    const r = spawnSync(process.execPath, [MAIN, 'board', '--goal', goal.id], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: 'win-A' }, encoding: 'utf8', timeout: 60_000 });
    assert.equal(r.status, 0, r.stderr);
    const written = readFileSync(path.join(fx.paths.board, `${goal.id}.md`), 'utf8');
    assert.equal(r.stdout, written + '\n', 'the printed board is the board that was written, not a second render');
    assert.match(written, /^- \*\*Arc\*\*: verdict=dispatch workers=\d+ wave=T1-NEXT ready=T1-NEXT$/m);
  } finally {
    fx.cleanup();
  }
});

test('a prerequisite the registry no longer records is a required gap, never closed by its absence', () => {
  const fx = makeFixture();
  try {
    const prerequisite = writeCard(fx, { id: 'T1-EARLIER', title: 'merged under an earlier goal', status: 'merged', allowPaths: ['src/earlier.ts'] });
    writeCard(fx, { id: 'T1-NEXT', title: 'the next card of the plan', dependsOn: ['T1-EARLIER'], allowPaths: ['src/next.ts'] });
    const goal = goalForCards(fx, ['T1-NEXT']);
    assert.equal(fx.controller.next(goal.id).kind, 'run-card', 'admitted while the registry recorded the prerequisite as merged');
    rmSync(prerequisite);
    const d = fx.controller.next(goal.id);
    assert.equal(d.kind, 'stop', d.narration);
    assert.match(fx.goal(goal.id).stop?.detail ?? '', /required gaps remain/, 'an id the registry does not record is an open gap, not a closed prerequisite');
  } finally {
    fx.cleanup();
  }
});

test('a projected card missing from the registry waits by name and resumes its step once restored, never closed by its absence (issue 1201)', () => {
  for (const build of [false, true]) {
    const fx = makeFixture();
    try {
      const a = writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
      const b = writeCard(fx, { id: 'T1-B', title: 'b', allowPaths: ['src/b.ts'] });
      writeCard(fx, { id: 'T1-M', title: 'm', allowPaths: ['src/m.ts'] });
      const valid = readFileSync(a, 'utf8');
      const incomplete = () => writeFileSync(a, '---\nid: T1-A\n---\n');
      const goal = goalForCards(fx, ['T1-A', 'T1-B', 'T1-M'], { size: 'T1' });
      writeCard(fx, { id: 'T1-M', title: 'm, merged elsewhere', status: 'merged', allowPaths: ['src/m.ts'] });
      incomplete();
      const other = fx.controller.next(goal.id);
      assert.equal(other.kind === 'run-card' && other.cardId, 'T1-B', `other ready work stays eligible: ${other.narration}`);
      driveCardToDone(fx, goal.id, 'T1-B');
      rmSync(b);
      writeFileSync(a, valid);
      if (build) [1, 2].reduce((run) => fx.runner().next(fx.goal(goal.id), fx.card('T1-A'), run).run, fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-A'));
      const before = fx.controller.next(goal.id);
      assert.equal(before.kind === 'wait' ? before.on : before.kind, build ? 'T1-A:BUILD' : 'run-card', 'the row of the issue table');
      const saved = () => [readFileSync(fx.store.goalFile(goal.id), 'utf8'), fx.events(goal.id).length];
      const was = saved();
      incomplete();
      const held = fx.controller.next(goal.id);
      assert.deepEqual(saved(), was, 'the wait writes no goal record and journals nothing');
      assert.equal(held.kind === 'wait' && held.on, 'registry:T1-A', `T1-A only: T1-B merged in this goal, T1-M in the registry: ${held.narration}`);
      assert.match(held.narration, /restore each card file in specs\/tasks.*aidlc goal amend/);
      writeFileSync(a, valid);
      assert.deepEqual(fx.controller.next(goal.id), before, 'restoring the file resumes the step');
      incomplete();
      fx.store.saveGoal({ ...fx.goal(goal.id), cards: ['T1-B', 'T1-M'] });
      assert.equal(fx.controller.next(goal.id).kind, 'verify-arc', 'a card removed from the projection is not waited on');
    } finally {
      fx.cleanup();
    }
  }
});

test('T0-ARC-MISSING-ACTIVE-CARD acceptance 1: a projected card missing from the registry keeps the worker slot of its active run until it closes; an unstarted or stopped run frees it, and a wait stays a wait (issue 1296) [R1] [R2]', async (t) => {
  // row: [maxWorkers, the run of T1-A, T1-C in BUILD, the directive once T1-A is missing]
  const rows = { build: [1, 'build', false, 'registry:T1-A'], worktree: [1, 'worktree', false, 'registry:T1-A'], unstarted: [1, 'unstarted', false, 'T1-B workers=1'],
    stopped: [1, 'stop', false, 'T1-B workers=1'], other: [2, 'none', true, 'T1-B workers=2'], busy: [1, 'build', true, 'T1-A:BUILD,T1-C:BUILD'] } as const;
  for (const [row, [maxWorkers, runA, buildC, expected]] of Object.entries(rows)) await t.test(row, () => {
    const fx = makeFixture({ config: { maxWorkers } });
    try {
      const a = writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
      for (const id of ['T1-B', 'T1-C']) writeCard(fx, { id, title: id, allowPaths: [`src/${id}.ts`] });
      const valid = readFileSync(a, 'utf8');
      const goal = goalForCards(fx, ['T1-A', 'T1-B', 'T1-C'], { size: 'T1' });
      const runner = fx.runner();
      const step = (id: string, run: CardRun) => runner.next(fx.goal(goal.id), fx.card(id), run).run;
      const build = (id: string) => step(id, step(id, fx.controller.ensureCardRun(fx.goal(goal.id), id)));
      if (buildC) build('T1-C');
      if (runA === 'unstarted') fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-A');
      if (runA === 'worktree') fx.store.saveCardRun({ ...fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-A'), worktree: path.join(fx.tmp, 'wt', 'T1-A') });
      if (runA === 'build' || runA === 'stop') build('T1-A');
      if (runA === 'stop') fx.controller.report({ goalId: goal.id, generation: 0, result: 'card-result', cardId: 'T1-A', data: { state: 'STOP', stop: { reason: 'capability', detail: 'no reviewer backend', nextAction: 'configure the reviewer', global: false, at: T0 } } });
      const before = fx.controller.next(goal.id);
      const saved = () => [readFileSync(fx.store.goalFile(goal.id), 'utf8'), fx.events(goal.id).length];
      const was = saved();
      writeFileSync(a, '---\nid: T1-A\n---\n');
      const d = fx.controller.next(goal.id);
      const got = d.kind === 'run-card' ? `${d.cardId} workers=${d.context['workers']}` : d.kind === 'wait' ? d.on : d.kind;
      assert.equal(got, expected, `${row}, T1-A ${fx.store.getCardRun(goal.id, 'T1-A')?.state ?? 'no run'}: ${d.narration}`);
      if (row !== 'build') return;
      assert.deepEqual(saved(), was, 'the wait writes no goal record and journals nothing');
      assert.equal(before.kind === 'wait' && before.on, 'T1-A:BUILD', before.narration);
      writeFileSync(a, valid);
      assert.deepEqual(fx.controller.next(goal.id), before, 'restored, T1-A holds the slot');
      const ship = step('T1-A', runner.recordAttempt(fx.goal(goal.id), fx.card('T1-A'), fx.store.getCardRun(goal.id, 'T1-A')!, { outcome: 'success', dodReceipt: 'dod:T1-A', redReceipt: 'red:T1-A', candidateSha: 'sha-t1-a' }));
      step('T1-A', runner.markClosure(fx.goal(goal.id), fx.card('T1-A'), ship, { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, lessons: true, followups: true }, { skipped: 'fixture: no rule learned' }));
      const after = fx.controller.next(goal.id);
      assert.equal(after.kind === 'run-card' && after.cardId, 'T1-B', `T1-A closed: ${after.narration}`);
    } finally {
      fx.cleanup();
    }
  });
});

test('a projected card missing from the registry that an open projected card depends on is waited on by name, not a stop for card; running work, a stopped card, a cycle and another gap keep their directive (issue 1218)', () => {
  for (const variant of ['gap', 'cycle', 'stopped', 'dependent', 'missing-stopped'] as const) {
    const fx = makeFixture();
    try {
      const a = writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
      writeCard(fx, { id: 'T1-B', title: 'b', dependsOn: [variant === 'gap' ? 'T1-OPEN' : 'T1-A'], allowPaths: ['src/b.ts'] });
      writeCard(fx, { id: 'T1-OPEN', title: 'open under no goal', allowPaths: ['src/open.ts'] });
      for (const id of ['T1-C', 'T1-D']) writeCard(fx, { id, title: id, allowPaths: [`src/${id}.ts`] });
      const valid = readFileSync(a, 'utf8');
      const goal = goalForCards(fx, ['T1-A', 'T1-B', 'T1-C', 'T1-D'].slice(0, { dependent: 2, 'missing-stopped': 2, gap: 3, stopped: 3, cycle: 4 }[variant]), { size: 'T1' });
      if (variant === 'gap') writeCard(fx, { id: 'T1-C', title: 'c, merged elsewhere', status: 'merged', dependsOn: ['T1-A'], allowPaths: ['src/c.ts'] });
      const build = (id: string) => [1, 2].reduce((run) => fx.runner().next(fx.goal(goal.id), fx.card(id), run).run, fx.controller.ensureCardRun(fx.goal(goal.id), id));
      const stop = (cardId: string) => fx.controller.report({ goalId: goal.id, generation: 0, result: 'card-result', cardId, data: { state: 'STOP', stop: { reason: 'capability', detail: 'no reviewer backend', nextAction: 'configure the reviewer', global: false, at: T0 } } }).directive;
      if (variant === 'stopped') build('T1-C');
      if (variant === 'dependent') stop(fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-OPEN').cardId); // an unlisted card's stopped run
      const before = fx.controller.next(goal.id);
      assert.equal(before.kind === 'run-card' && before.cardId, 'T1-A', before.narration);
      const saved = () => [readFileSync(fx.store.goalFile(goal.id), 'utf8'), fx.events(goal.id).length];
      const was = saved();
      if (variant === 'missing-stopped') build('T1-A');
      if (variant === 'cycle') for (const [id, dep] of [['T1-C', 'T1-D'], ['T1-D', 'T1-C']] as const) writeCard(fx, { id, title: id, dependsOn: [dep], allowPaths: [`src/${id}.ts`] });
      writeFileSync(a, '---\nid: T1-A\n---\n');
      let held = fx.controller.next(goal.id);
      if (variant.endsWith('stopped')) {
        assert.equal(held.kind === 'wait' && held.on, variant === 'stopped' ? 'T1-C:BUILD' : 'registry:T1-A', `running work is waited on as before: ${held.narration}`);
        held = stop(variant === 'stopped' ? 'T1-C' : 'T1-A');
      }
      if (variant !== 'dependent') {
        assert.equal(held.kind === 'stop' && held.stop?.reason, variant.endsWith('stopped') ? 'capability' : 'card', `${variant}: ${held.narration}`);
        continue;
      }
      assert.equal(held.kind === 'wait' && held.on, 'registry:T1-A', held.narration);
      assert.deepEqual(saved(), was, 'the wait writes no goal record and journals nothing');
      assert.match(held.narration, /restore each card file in specs\/tasks.*aidlc goal amend/);
      writeFileSync(a, valid);
      assert.deepEqual(fx.controller.next(goal.id), before, 'restoring the file resumes the goal');
    } finally {
      fx.cleanup();
    }
  }
});

test('a listed card missing from the registry is closed by its merge-verified run of this goal that is not stopped, so its dependent runs; a stopped run, an unlisted card, an unmerged run and a present card in CLOSE keep their directive (issue 1260)', () => {
  for (const variant of ['merged', 'merged-close', 'stopped', 'unlisted', 'unmerged', 'close'] as const) {
    const fx = makeFixture();
    try {
      const a = writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
      writeCard(fx, { id: 'T1-B', title: 'b', dependsOn: ['T1-A'], allowPaths: ['src/b.ts'] });
      const goal = goalForCards(fx, ['T1-A', 'T1-B'], { size: 'T1' });
      const build = () => [1, 2].reduce((run) => fx.runner().next(fx.goal(goal.id), fx.card('T1-A'), run).run, fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-A'));
      if (variant === 'unmerged') build();
      else if (variant.endsWith('close')) fx.runner().next(fx.goal(goal.id), fx.card('T1-A'), fx.runner().recordAttempt(fx.goal(goal.id), fx.card('T1-A'), build(), { outcome: 'success', dodReceipt: 'dod:T1-A', redReceipt: 'red:T1-A', candidateSha: 'sha-t1-a' }));
      else driveCardToDone(fx, goal.id, 'T1-A');
      const before = fx.controller.next(goal.id);
      if (variant !== 'close') rmSync(a);
      if (variant === 'unlisted') fx.store.saveGoal({ ...fx.goal(goal.id), cards: ['T1-B'] });
      const stop = () => fx.controller.report({ goalId: goal.id, generation: 0, result: 'card-result', cardId: 'T1-A', data: { state: 'STOP', stop: { reason: 'capability', detail: 'no reviewer backend', nextAction: 'configure the reviewer', global: false, at: T0 } } }).directive;
      const d = variant === 'stopped' ? stop() : fx.controller.next(goal.id);
      const runA = fx.store.getCardRun(goal.id, 'T1-A');
      assert.deepEqual([runA?.state, runA?.mergeVerified], variant === 'unmerged' ? ['BUILD', false] : [variant.endsWith('close') ? 'CLOSE' : variant === 'stopped' ? 'STOP' : 'DONE', true], `${variant}: the run evidence of T1-A`);
      const got = d.kind === 'run-card' ? d.cardId : d.kind === 'stop' ? d.stop?.reason : d.kind === 'wait' ? d.on : d.kind;
      assert.equal(got, { merged: 'T1-B', 'merged-close': 'T1-B', stopped: 'capability', unlisted: 'card', unmerged: 'registry:T1-A', close: 'T1-A:CLOSE' }[variant], `${variant}: ${d.narration}`);
      if (!variant.startsWith('merged')) continue;
      if (variant === 'merged') assert.deepEqual(d, before, 'the directive of the goal with the file present');
      assert.match(fx.controller.writeBoard(fx.goal(goal.id)), /^- \*\*Arc\*\*: verdict=dispatch workers=\d+ wave=T1-B ready=T1-B$/m, 'aidlc board shows the arc that aidlc next decided');
      assert.ok(validateRegistry(fx.registry()).get('T1-B')?.some((f) => f.message === 'depends_on T1-A does not resolve'), 'aidlc cards validate still reports the missing card');
    } finally {
      fx.cleanup();
    }
  }
});

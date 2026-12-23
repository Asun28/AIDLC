import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards } from './_harness.ts';

// T0-VALIDATE-ONE-CARD R3: the project-cards narration of a T0 goal with resolved cards names
// `aidlc cards validate --card <id>` for each card, joined by `; `, and keeps the rest of the narration.
// T0-CARDS-IMPACT-WRITERS R2: each narration that holds the lesson sentence holds the impact sentence directly after it.

const LESSON = '0 lessons so far in docs/LESSONS.md: check every card against the lessons of the `lessons` field before it is registered.';
const IMPACT = 'After each draft card file exists, read `aidlc cards impact <id>` (with `--worktree` for a card edited in a worktree): every listed test is in its DoD or was read and found unaffected, and every other listed card is ordered by `depends_on` or named in `sweep`.';
const form = (goalId: string, ids: string) => `\`aidlc report --goal ${goalId} --result cards-projected --cards ${ids}\``;

for (const ids of [['T0-NARR-ONE'], ['T0-NARR-ONE', 'T0-NARR-TWO']]) {
  test(`the project-cards narration of a T0 goal with ${ids.length} resolved card(s) names cards validate --card for each`, () => {
    const fx = makeFixture();
    try {
      for (const id of ids) writeCard(fx, { id, title: id });
      const goal = fx.controller.createGoal({ text: `do ${ids.join(' and ')}`, source: 'natural-language', explicitSize: 'T0', affectedSurfaces: [] }, { cards: ids });
      const d = fx.controller.next(goal.id);
      assert.equal(d.kind, 'project-cards');
      const commands = ids.map((id) => `aidlc cards validate --card ${id}`).join('; ');
      assert.equal(d.narration, `T0 route with resolved card ${ids.join(',')}: validate the card (${commands}) and report cards-projected: ${form(goal.id, ids.join(','))}. ${LESSON} ${IMPACT}`);
      assert.ok(!d.narration.includes('(aidlc cards validate)'));
    } finally {
      fx.cleanup();
    }
  });
}

test('the plan narration of a T1 goal ends with the lesson sentence and the impact sentence', () => {
  const fx = makeFixture();
  try {
    const g = fx.controller.createGoal({ text: 'Add support for exporting reports as a new feature module', source: 'natural-language', explicitSize: 'T1', affectedSurfaces: [] });
    const d = fx.controller.next(g.id);
    assert.equal(d.kind, 'plan');
    assert.ok(d.narration.endsWith(` ${LESSON} ${IMPACT}`), d.narration);
  } finally {
    fx.cleanup();
  }
});

test('the project-cards narration of a goal with no registered card is the text of main with the impact sentence appended', () => {
  const fx = makeFixture();
  try {
    const g = fx.controller.createGoal({ text: 'Add support for exporting reports as a new feature module', source: 'natural-language', explicitSize: 'T1', affectedSurfaces: [] });
    mkdirSync(path.join(fx.tmp, 'plans'), { recursive: true });
    writeFileSync(path.join(fx.tmp, 'plans', 'p.md'), '# Plan\n');
    const d = fx.controller.report({ goalId: g.id, generation: 0, result: 'plan-produced', data: { planRef: 'plans/p.md' } }).directive;
    assert.equal(d.kind, 'project-cards');
    assert.equal(d.narration, `No cards registered for this goal; project and report cards-projected: ${form(g.id, '<ids>')}. ${LESSON} ${IMPACT}`);
  } finally {
    fx.cleanup();
  }
});

test('the project-cards narration of a goal with an accepted plan is the text of main with the impact sentence appended', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-B', title: 'b', allowPaths: ['src/b.ts'] });
    writeCard(fx, { id: 'T1-C', title: 'c', allowPaths: ['src/c.ts'] });
    const run = goalForCards(fx, ['T1-B', 'T1-C'], { size: 'T1' });
    const d = fx.controller.report({ goalId: run.id, generation: 0, result: 'revision', data: { text: 'build it again', cards: ['T1-B'] } }).directive;
    assert.equal(d.kind, 'project-cards');
    assert.equal(d.narration, `Plan accepted; project cards into the registry (human sign-off writes the card files), validate them, then report cards-projected with the card ids: ${form(run.id, '<ids>')}. ${LESSON} ${IMPACT}`);
  } finally {
    fx.cleanup();
  }
});

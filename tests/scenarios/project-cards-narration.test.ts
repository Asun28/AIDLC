import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard } from './_harness.ts';

// T0-VALIDATE-ONE-CARD R3: the project-cards narration of a T0 goal with resolved cards names
// `aidlc cards validate --card <id>` for each card, joined by `; `, and keeps the rest of the narration.

const SUFFIX = ' and report cards-projected. 0 lessons so far in docs/LESSONS.md: check every card against the lessons of the `lessons` field before it is registered.';

for (const ids of [['T0-NARR-ONE'], ['T0-NARR-ONE', 'T0-NARR-TWO']]) {
  test(`the project-cards narration of a T0 goal with ${ids.length} resolved card(s) names cards validate --card for each`, () => {
    const fx = makeFixture();
    try {
      for (const id of ids) writeCard(fx, { id, title: id });
      const goal = fx.controller.createGoal({ text: `do ${ids.join(' and ')}`, source: 'natural-language', explicitSize: 'T0', affectedSurfaces: [] }, { cards: ids });
      const d = fx.controller.next(goal.id);
      assert.equal(d.kind, 'project-cards');
      const commands = ids.map((id) => `aidlc cards validate --card ${id}`).join('; ');
      assert.equal(d.narration, `T0 route with resolved card ${ids.join(',')}: validate the card (${commands})${SUFFIX}`);
      assert.ok(!d.narration.includes('(aidlc cards validate)'));
    } finally {
      fx.cleanup();
    }
  });
}

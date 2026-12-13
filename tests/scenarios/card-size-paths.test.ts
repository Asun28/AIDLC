import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GoalController } from '../../src/loop/controller.ts';
import { makeFixture, writeCard } from './_harness.ts';

// T0-CARD-SIZE-PATHS acceptance 4: the goal controller's own registry loader reads codePaths, so the project-cards step
// refuses a goal whose card is over the limit on a configured code path.
test('T0-CARD-SIZE-PATHS acceptance 4: the project-cards step reports [CARD-SIZE] under a configured code path [R2]', () => {
  for (const [codePaths, refused] of [[['android/'], true], [undefined, false]] as const) {
    const fx = makeFixture(codePaths ? { config: { codePaths } } : {});
    try {
      writeCard(fx, { id: 'T1-SIZED', title: 'sized', allowPaths: ['android/app/Foo.kt'], budget: 151 });
      const controller = new GoalController(fx.deps);
      const goal = controller.createGoal({ text: 'implement T1-SIZED', source: 'card', ref: 'T1-SIZED', affectedSurfaces: [] }, { cards: ['T1-SIZED'] });
      const { directive } = controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected' as const, data: { cards: ['T1-SIZED'] } });
      assert.equal(directive.kind === 'project-cards' && directive.narration.startsWith('Projection invalid: T1-SIZED: [CARD-SIZE] budget 151 is over 150 on a card that changes android/:'), refused, `${directive.kind}: ${directive.narration}`);
    } finally { fx.cleanup(); }
  }
});

// Card T0-CONTINUE-ACT-CHECKS (issue 580): the blank-field and decision-range checks of a continuation act live in one place.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { continueCiStop, continueReviewStop, requireActText, requireDecisionRange } from '../../src/core/continuation.ts';
import { MAX_NO_VERDICT_RETRIES, MAX_R3_DECISIONS } from '../../src/core/types.ts';
import { cardRun } from '../core/_fixtures.ts';
import { goalForCards, makeFixture, writeCard } from '../scenarios/_harness.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

/** The occurrences of `message` in each `.ts` file under src/ that holds it, keyed by the posix path from the repository root. */
function occurrences(message: string): Record<string, number> {
  const found: Record<string, number> = {};
  for (const entry of readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })) {
    if (!entry.endsWith('.ts')) continue;
    const count = readFileSync(path.join(root, 'src', entry), 'utf8').split(message).length - 1;
    if (count) found[`src/${entry.split(path.sep).join('/')}`] = count;
  }
  return found;
}

describe('the messages of a continuation act (card T0-CONTINUE-ACT-CHECKS)', () => {
  for (const message of ['by is blank: name who continues the run', 'reason is blank: say why the run goes on', 'is not a whole number from 1 to']) {
    test(`acceptance 1: "${message}" occurs once under src/, in src/core/continuation.ts [R1] [R2] [R3]`, () => {
      assert.deepEqual(occurrences(message), { 'src/core/continuation.ts': 1 });
    });
  }
});

describe('the order of the checks at each call site (card T0-CONTINUE-ACT-CHECKS)', () => {
  const AT = '2026-09-11T05:00:00.000Z';
  const stop = (reason: string) => ({ reason, detail: 'stopped', nextAction: 'rule', global: false, at: '2026-09-11T04:00:00.000Z' });
  const review = cardRun({ state: 'STOP', stop: stop('review'), review: { substantiveDecisions: 4, substantiveBlocks: 4 } });
  const ci = cardRun({ state: 'STOP', stop: stop('ci') });
  const blankBoth = { at: AT, by: ' ', reason: ' ', decisions: 0 };
  const blankReason = { at: AT, by: 'owner', reason: '\t', decisions: 0 };

  test('acceptance 2: continueReviewStop checks the review prerequisites, then the blank fields, then the decision range [R4]', () => {
    const prerequisites: Array<[typeof review, boolean, RegExp]> = [
      [{ ...review, state: 'BUILD' }, true, /^Error: the card run is in BUILD, not in STOP/],
      [{ ...review, stop: stop('ci') } as typeof review, true, /^Error: the stop reason ci is not review/],
      [review, false, /^Error: the formal reviewer is not a command/],
      [{ ...review, review: { ...review.review, noVerdictRetriesUsed: MAX_NO_VERDICT_RETRIES + 1 } }, true, /^Error: the review stopped on a missing verdict/],
    ];
    for (const [run, command, cause] of prerequisites) {
      for (const act of [blankBoth, { ...blankReason, decisions: MAX_R3_DECISIONS + 1 }]) assert.throws(() => continueReviewStop(run, act, command), cause);
    }
    assert.throws(() => continueReviewStop(review, blankBoth, true), /^Error: by is blank: name who continues the run$/);
    assert.throws(() => continueReviewStop(review, blankReason, true), /^Error: reason is blank: say why the run goes on$/);
    assert.throws(() => continueReviewStop(review, { ...blankReason, reason: 'r' }, true), /^Error: decisions 0 is not a whole number from 1 to 4$/);
  });

  test('acceptance 2: continueCiStop checks the state, the stop reason and refuseCiDecisions before the blank fields [R4]', () => {
    for (const act of [{ at: AT, by: ' ', reason: ' ' }, { ...blankBoth, decisions: 2 }]) {
      assert.throws(() => continueCiStop({ ...ci, state: 'BUILD' }, act, true), /^Error: the card run is in BUILD, not in STOP/);
      assert.throws(() => continueCiStop({ ...ci, stop: stop('review') } as typeof ci, act, true), /^Error: the stop reason review is not ci/);
    }
    assert.throws(() => continueCiStop(ci, { ...blankBoth, decisions: 2 }, true), /^Error: decisions 2 is given: a continuation of a ci stop admits a repair attempt/);
    assert.throws(() => continueCiStop(ci, { at: AT, by: ' ', reason: ' ' }, true), /^Error: by is blank: name who continues the run$/);
    assert.throws(() => continueCiStop(ci, { at: AT, by: 'owner', reason: ' ' }, true), /^Error: reason is blank: say why the run goes on$/);
  });

  test('acceptance 2: GoalController.continueCard checks the goal, then the blank fields, then the range, then reads the card run [R4]', () => {
    const fx = makeFixture();
    try {
      writeCard(fx, { id: 'T0-CA', title: 'continue act checks' });
      const goal = goalForCards(fx, ['T0-CA']);
      const runner = { continueStop(): never { throw new Error('the runner is called'); } };
      const go = (act: { by: string; reason: string; decisions?: number }) => fx.controller.continueCard(runner, goal.id, fx.card('T0-CA'), act);
      // An unreadable card-run record: a read of it throws.
      mkdirSync(path.dirname(fx.store.cardFile(goal.id, 'T0-CA')), { recursive: true });
      writeFileSync(fx.store.cardFile(goal.id, 'T0-CA'), '{ not json');
      assert.throws(() => go({ by: 'owner', reason: 'r' }), /^Error: MALFORMED_JSON: .*T0-CA\.json\)$/);
      assert.throws(() => go({ by: 'owner', reason: 'r', decisions: 0 }), /^Error: decisions 0 is not a whole number from 1 to 4$/);
      assert.throws(() => go({ by: 'owner', reason: '\t', decisions: 0 }), /^Error: reason is blank: say why the run goes on$/);
      assert.throws(() => go({ by: ' ', reason: ' ', decisions: 0 }), /^Error: by is blank: name who continues the run$/);
      fx.store.saveGoal({ ...fx.goal(goal.id), state: 'DONE', terminal: true });
      assert.throws(() => go({ by: ' ', reason: ' ', decisions: 0 }), /is DONE; card commands do no card work on it/);
    } finally {
      fx.cleanup();
    }
  });
});

describe('requireActText and requireDecisionRange (card T0-CONTINUE-ACT-CHECKS)', () => {
  test('acceptance 2: requireActText returns the trimmed fields [R1]', () => {
    assert.deepEqual(requireActText({ by: ' the owner\t', reason: '\n one more round ' }), { by: 'the owner', reason: 'one more round' });
  });

  test('acceptance 2: requireActText throws the by message when both fields are blank, and the reason message when only the reason is [R1]', () => {
    assert.throws(() => requireActText({ by: ' ', reason: ' ' }), /^Error: by is blank: name who continues the run$/);
    assert.throws(() => requireActText({ by: 'x', reason: '\t' }), /^Error: reason is blank: say why the run goes on$/);
  });

  test('acceptance 2: requireDecisionRange accepts 1 and MAX_R3_DECISIONS and throws for 0, MAX_R3_DECISIONS + 1 and 1.5 [R2]', () => {
    assert.doesNotThrow(() => requireDecisionRange(1));
    assert.doesNotThrow(() => requireDecisionRange(MAX_R3_DECISIONS));
    for (const n of [0, MAX_R3_DECISIONS + 1, 1.5]) assert.throws(() => requireDecisionRange(n), new RegExp(`^Error: decisions ${n} is not a whole number from 1 to ${MAX_R3_DECISIONS}$`));
  });
});

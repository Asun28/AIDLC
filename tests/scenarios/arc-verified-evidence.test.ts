// Card T0-ARC-VERIFIED-EVIDENCE (issue 1124): arc-verified passes development only with data.evidence, a nonblank
// string or a nonempty list of nonblank strings, and its GOAL_STATE event keeps the value as given.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, driveCardToDone, type Fixture } from './_harness.ts';

function verifyingGoal(fx: Fixture, target: 'development' | 'staging'): string {
  writeCard(fx, { id: 'T1-A', title: 'print hello' });
  const goal = goalForCards(fx, ['T1-A'], { target });
  driveCardToDone(fx, goal.id, 'T1-A');
  assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');
  return goal.id;
}

test('T0-ARC-VERIFIED-EVIDENCE acceptance 1 and 3: arc-verified without valid data.evidence is refused after the stale, state and merge refusals, and writes nothing [R1] [R2] [R4]', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-A', title: 'print hello' });
    const id = goalForCards(fx, ['T1-A']).id;
    const report = (data: Record<string, unknown>, generation = 0) => () => fx.controller.report({ goalId: id, generation, result: 'arc-verified', data });
    assert.throws(report({}), /arc-verified is only accepted in VERIFY_ARC/);
    driveCardToDone(fx, id, 'T1-A');
    assert.equal(fx.controller.next(id).kind, 'verify-arc');
    const run = fx.store.getCardRun(id, 'T1-A')!;
    fx.store.saveCardRun({ ...run, mergeVerified: false });
    assert.throws(report({}), /arc-verified is refused: T1-A not merged/);
    fx.store.saveCardRun({ ...fx.store.getCardRun(id, 'T1-A')!, mergeVerified: true });
    assert.throws(report({}, 1), /stale report/);
    const example = `aidlc report --goal ${id} --result arc-verified --data '{"evidence":"..."}'`;
    const rows: Array<[string, Record<string, unknown>]> = [
      ['missing', {}], ['null', { evidence: null }], ['empty', { evidence: '' }], ['blank', { evidence: ' \t\n' }], ['number', { evidence: 1 }],
      ['empty list', { evidence: [] }], ['blank entry', { evidence: ['dod:ok', '  '] }], ['number entry', { evidence: ['dod:ok', 2] }],
    ];
    for (const [name, data] of rows) {
      const bytes = readFileSync(fx.store.goalFile(id), 'utf8');
      const events = fx.events(id).length;
      assert.throws(report(data), (e: Error) => e.message.includes('data.evidence') && /string/.test(e.message) && /list/.test(e.message) && e.message.includes(example), name);
      assert.equal(readFileSync(fx.store.goalFile(id), 'utf8'), bytes, name);
      assert.equal(fx.events(id).length, events, name);
    }
    assert.equal(fx.controller.report({ goalId: id, generation: 0, result: 'arc-verified', data: { evidence: 'npm run check: exit 0' } }).directive.kind, 'done');
    assert.equal(fx.goal(id).state, 'DONE');
    assert.equal(fx.goal(id).stages.development, 'pass');
  } finally {
    fx.cleanup();
  }
});

test('T0-ARC-VERIFIED-EVIDENCE acceptance 2: a valid string or list passes development and GOAL_STATE keeps it as given [R1] [R3]', () => {
  const rows: Array<[unknown, 'development' | 'staging', string, string]> = [
    ['  npm run check: exit 0  ', 'development', 'done', 'DONE'],
    [[' dod:ok ', 'smoke: exit 0'], 'development', 'done', 'DONE'],
    ['  npm run check: exit 0  ', 'staging', 'release', 'DELIVER'],
    [[' dod:ok ', 'smoke: exit 0'], 'staging', 'release', 'DELIVER'],
  ];
  for (const [evidence, target, kind, state] of rows) {
    const fx = makeFixture();
    try {
      const id = verifyingGoal(fx, target);
      assert.equal(fx.controller.report({ goalId: id, generation: 0, result: 'arc-verified', data: { evidence } }).directive.kind, kind);
      assert.equal(fx.goal(id).state, state);
      assert.equal(fx.goal(id).stages.development, 'pass');
      const event = fx.events(id).find((e) => e.type === 'GOAL_STATE' && e.data['from'] === 'VERIFY_ARC');
      assert.deepEqual(event?.data['evidence'], evidence);
    } finally {
      fx.cleanup();
    }
  }
});

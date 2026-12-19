// Card T0-ARC-REPAIR-CARDS (issue 1125): arc-failed checks the whole repair card list before it spends the one repair cycle.
// Card T0-ARC-REPAIR-MERGED-REFUSAL (issue 1202): a repair card whose registry status is merged is refused too.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, driveCardToDone, type Fixture } from './_harness.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { GoalController } from '../../src/loop/controller.ts';
import type { CardRegistry } from '../../src/artifacts/card.ts';

const PREFIX = 'arc-failed is refused, no repair cycle is spent: ';

/** A goal of T1-A, with T1-A DONE at verify-arc, T1-B registered outside the projection and T1-M merged outside it. */
function verifying(fx: Fixture): string {
  writeCard(fx, { id: 'T1-A', title: 'a', allowPaths: ['src/a.ts'] });
  writeCard(fx, { id: 'T1-B', title: 'b', allowPaths: ['src/b.ts'] });
  writeCard(fx, { id: 'T1-M', title: 'm', status: 'merged', allowPaths: ['src/m.ts'] });
  const goal = goalForCards(fx, ['T1-A']);
  driveCardToDone(fx, goal.id, 'T1-A');
  assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');
  return goal.id;
}
const written = (fx: Fixture, id: string) => [readFileSync(fx.store.goalFile(id), 'utf8'), fx.events(id).length];
const repairs = (fx: Fixture, id: string) => fx.events(id).filter((e) => e.type === 'GOAL_STATE' && 'repairCards' in e.data).map((e) => e.data['repairCards']);

test('T0-ARC-REPAIR-CARDS acceptance 1 and 2', () => {
  const fx = makeFixture();
  try {
    let loads = 0;
    const c = new GoalController({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, cards: (): CardRegistry => (loads += 1, fx.registry()) });
    const id = verifying(fx);
    const arcFailed = (repairCards: unknown[]) => c.report({ goalId: id, generation: 0, result: 'arc-failed', data: { repairCards, detail: 'the flow fails' } });
    for (const [name, list, problems] of [
      ['a card of the projection', ['T1-A'], '"T1-A": already in the projection'],
      ['a card listed twice', ['T1-B', 'T1-B'], '"T1-B": listed twice'],
      ['an unregistered card', ['T1-NO'], '"T1-NO": not in specs/tasks'],
      ['a registered and an unregistered card', ['T1-B', 'T1-NO'], '"T1-NO": not in specs/tasks'],
      ['a blank id', ['T1-B', ' '], '" ": not a card id'],
      ['an id with spaces around it', [' T1-B '], '" T1-B ": not in specs/tasks'],
      ['a number', ['T1-B', 7], '7: not a card id'],
      ['a merged card', ['T1-M'], '"T1-M": already merged'],
      ['a merged and a ready card', ['T1-M', 'T1-B'], '"T1-M": already merged'],
    ] as const) {
      const before = written(fx, id);
      assert.throws(() => arcFailed([...list]), { message: `${PREFIX}${problems}` }, `${name}: names each problem, and only those`);
      assert.deepEqual(written(fx, id), before, `${name}: writes nothing`);
    }

    loads = 0;
    const r = arcFailed(['T1-B']);
    assert.deepEqual([r.directive.kind, r.directive.kind === 'run-card' && r.directive.cardId, loads], ['run-card', 'T1-B', 1]);
    assert.deepEqual([fx.goal(id).cards, fx.goal(id).counters.integrationRepairCycles], [['T1-A', 'T1-B'], 1]);
    assert.deepEqual(repairs(fx, id), [['T1-B']]);

    driveCardToDone(fx, id, 'T1-B');
    assert.equal(fx.controller.next(id).kind, 'verify-arc');
    loads = 0;
    const second = arcFailed(['T1-NO', 'T1-NO', 'T1-M']);
    assert.deepEqual([second.directive.kind, fx.goal(id).stop?.reason, loads], ['stop', 'arc-verify', 1]);
    assert.deepEqual([fx.goal(id).cards, fx.goal(id).counters.integrationRepairCycles], [['T1-A', 'T1-B'], 1]);
  } finally {
    fx.cleanup();
  }
});

test('T0-ARC-REPAIR-CARDS acceptance 3', async () => {
  for (const command of [(id: string, cards: string) => ['goal', 'repair', id, '--cards', cards], (id: string, cards: string) => ['report', '--goal', id, '--result', 'arc-failed', '--cards', cards]]) {
    const fx = makeFixture();
    try {
      const id = verifying(fx);
      fx.controller.extendDeadline(id, 'owner', '2099-01-01T00:00:00.000Z', 'the CLI clock');
      execFileSync('git', ['init', '-q', fx.tmp]);
      writeFileSync(path.join(fx.tmp, 'aidlc.config.json'), JSON.stringify({ cardsDir: 'specs/tasks' }));
      const cli = (cards: string) => runCliInProcess(command(id, cards), { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root } });
      const before = written(fx, id);
      const refused = await cli('T1-B,T1-A');
      assert.notStrictEqual(refused.status, 0, command(id, 'T1-B,T1-A').join(' '));
      assert.match(String(refused.stderr), /"T1-A": already in the projection/);
      assert.deepEqual(written(fx, id), before, 'nothing is written');
      const accepted = await cli('T1-B');
      assert.equal(accepted.status, 0, String(accepted.stderr));
      assert.deepEqual([fx.goal(id).cards, fx.goal(id).counters.integrationRepairCycles, repairs(fx, id)], [['T1-A', 'T1-B'], 1, [['T1-B']]]);
    } finally {
      fx.cleanup();
    }
  }
});

// Card T0-LOCK-ORDER-TEST (issue 550): each lock section names its rank, and a test observer sees every lock with the sections open around it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import * as store from '../../src/state/store.ts';
import { shortKey, statePathsFromRoot } from '../../src/state/paths.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { LeaseStore } from '../../src/coordination/lease.ts';
import { Journal, setActorForTests } from '../../src/state/journal.ts';
import { existsSync, mkdirSync } from 'node:fs';
import { ProjectConfig } from '../../src/config.ts';
import { loadCardRegistry } from '../../src/artifacts/card.ts';
import { GoalController } from '../../src/loop/controller.ts';
import { actor, cleanup, ensureStatePaths, tmpDir } from './helpers.ts';
import { goalForCards, makeFixture, opsConfigured, opsRunner, writeCard, T0 } from '../scenarios/_harness.ts';
import { ReleaseRunner } from '../../src/loop/release-runner.ts';
import { ReleaseAttempt, HOUR_MS, addMs } from '../../src/core/types.ts';

/** A lock as the base name of its file and its rank, `-` for none. */
const label = (h: store.HeldLock): string => `${path.basename(h.file)} ${h.rank ?? '-'}`;
/** Each lock `body` takes in a temporary directory, with the labels of the open sections; the namespace import makes the base fail here, not at link. */
function observed(body: (dir: string) => void): Array<[store.HeldLock, string[]]> {
  const seen: Array<[store.HeldLock, string[]]> = [];
  const dir = tmpDir('aidlc-lock-order-');
  store.setLockObserverForTests((lock, held) => seen.push([lock, held.map(label)]));
  try { body(dir); } finally { store.setLockObserverForTests(undefined); cleanup(dir); }
  return seen;
}

test('the observer sees each lock before its first create, with the files and ranks of the open sections outermost first, and undefined turns it off [R2] [R3] [R4]', () => {
  const seen = observed((dir) => {
    const [a, b, c] = ['a', 'b', 'c'].map((n) => path.join(dir, n)) as [string, string, string];
    store.createExclusive(`${c}.lock`, 'pid=1 at=2026-09-11T00:00:00.000Z nonce=held');
    store.withLock(a, () => store.withLock(b, () => assert.throws(() => store.withLock(c, () => 0, { timeoutMs: 20, rank: 'journal' }), store.StoreError), { rank: 'card run' }), { rank: 'goal lease' });
    assert.throws(() => store.withLock(b, () => { throw new Error('body'); }), /body/);
    store.withLock(a, () => store.setLockObserverForTests(undefined));
    store.withLock(b, () => 0);
  });
  assert.deepEqual(seen.map(([lock, held]) => [label(lock), held]), [['a goal lease', []], ['b card run', ['a goal lease']], ['c journal', ['a goal lease', 'b card run']], ['b -', []], ['a -', []]]);
});

test('LOCK_ORDER holds the six ranks; the goal, card-run, lease and journal sections take theirs, and a lease of another kind none [R1] [R5] [R6] [R7] [R8]', () => {
  assert.deepEqual(store.LOCK_ORDER, ['intake', 'goal lease', 'goal record', 'card run', 'card lease', 'journal']);
  const seen = observed((dir) => {
    const paths = ensureStatePaths(statePathsFromRoot(dir));
    new GoalStore(paths).updateGoal('g', (g) => g!);
    new GoalStore(paths).updateCardRun('g', 'T0-A', (r) => r!);
    for (const key of ['goal:r:g', 'card:r:t0-a', 'env:prod']) new LeaseStore(paths.leases).update(key, (l) => l);
    Journal.forGoal(paths.journal, 'g').append({ type: 'NOTE', actor: actor('lock-order') });
  });
  assert.deepEqual(seen.map(([lock]) => lock.rank), ['goal record', 'card run', 'goal lease', 'card lease', undefined, 'journal']);
});

test('T0-INTAKE-LOCK acceptance 3: createGoal loads the registry, then takes the intake lock outermost around its goal lease, goal record and journal locks [R2] [R3] [R4]', () => {
  const loads: boolean[] = [];
  const seen = observed((dir) => {
    const [paths, cardsDir] = [ensureStatePaths(statePathsFromRoot(path.join(dir, '.aidlc'))), path.join(dir, 'cards')];
    mkdirSync(cardsDir);
    const cards = () => (loads.push(existsSync(path.join(paths.goals, 'intake.lock'))), loadCardRegistry(cardsDir));
    setActorForTests(actor('lock-order'));
    new GoalController({ paths, repo: { mainRoot: dir, worktreeRoot: dir, isGit: false, key: shortKey(dir) }, config: ProjectConfig.parse({ cardsDir: 'cards' }), now: () => '2026-09-11T00:00:00.000Z', cards }).createGoal({ text: 'build the hello feature', source: 'natural-language', affectedSurfaces: [] });
  });
  assert.deepEqual(seen.map(([lock]) => lock.rank), ['intake', 'goal lease', 'goal record', 'journal', 'journal']);
  assert.deepEqual(seen.map(([, held], i) => (i === 0 ? held : held[0])), [[], 'intake intake', 'intake intake', 'intake intake', 'intake intake']);
  assert.deepEqual(loads, [false], 'one registry load, before the intake lock');
});

test('T0-JOURNAL-SEAL-SNAPSHOT acceptance 3: the journal stays innermost on both outcomes of a seal, and neither leaves its lock [R3]', () => {
  const seen = observed((dir) => {
    const journal = Journal.forGoal(dir, 'g');
    const input = { goalId: 'g', actor: actor('lock-order') };
    journal.append({ type: 'NOTE', ...input });
    for (const verdict of [false, true]) {
      const seal = () => store.withLock(path.join(dir, 'manifest.json'), () => journal.seal('g', input, () => verdict));
      if (verdict) assert.equal(seal().seq, 1);
      else assert.throws(seal, { code: 'SEAL_REFUSED' });
      assert.equal(existsSync(`${journal.file}.append.lock`), false);
    }
  });
  const sealing = [['manifest.json -', []], ['g.jsonl.append journal', ['manifest.json -']]];
  assert.deepEqual(seen.map(([lock, held]) => [label(lock), held]), [['g.jsonl.append journal', []], ...sealing, ...sealing]);
});

test('release admission observes the actual three lock files', (t) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goal = goalForCards(fx, ['T1-HELLO'], { target: 'staging' });
  const attempt = fx.store.saveRelease(ReleaseAttempt.parse({ id: 'rel-1', goalId: goal.id, generation: 0, target: 'staging', environment: 'staging', state: 'STAGE', candidateDigest: 'c1', startedAt: T0, deadline: addMs(T0, HOUR_MS), updatedAt: T0 }));
  const locks = [fx.store.goalFile(goal.id), ...['release-attempt:rel-1', 'env:staging'].map((key) => fx.leases.file(key))];
  let during: boolean[] = [];
  const runner: typeof opsRunner = (...call) => (during = locks.map((file) => existsSync(`${file}.lock`)), opsRunner(...call));
  const seen = observed(() => void new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner, opsLoad: opsConfigured(), now: fx.now, signals: () => [] }).next(goal, attempt));
  assert.deepEqual(seen.filter(([, held]) => held.length === 2).map(([lock, held]) => [...held, label(lock)]), [locks.map((file, i) => `${path.basename(file)} ${i ? '-' : 'goal record'}`)]);
  assert.deepEqual([during, fx.store.getGoal(goal.id)], [[false, false, false], goal], 'the command runs after the sections, and none of them writes the goal');
});

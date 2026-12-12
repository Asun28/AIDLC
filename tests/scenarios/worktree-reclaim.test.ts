import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actorA, actorB, candidateShaFor, goalForCards, makeFixture, T0, writeCard, type Fixture } from './_harness.ts';
import { resourceKeys } from '../../src/coordination/lease.ts';
import { makeStop } from '../../src/core/stop.ts';
import { decideWorktree } from '../../src/delivery/worktree.ts';
import { EvidenceStore } from '../../src/audit/manifest.ts';
import { sweepWorktrees, type ReclaimDeps, type ReclaimRow } from '../../src/loop/worktree-reclaim.ts';
import { GitProbe } from '../../src/probes/git.ts';
import { runSync, type SyncRunner } from '../../src/probes/exec.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import { hostName, shortKey } from '../../src/state/paths.ts';
import { changelogSince010 } from '../infra/changelog.ts';
import { git } from '../infra/helpers.ts';

// T0-WORKTREE-RECLAIM-2: the sweep removes the clean worktrees of finished cards and keeps every branch. Each test runs on a
// real temporary repository, because what is at stake is what git lists, refuses and deletes.

const CARD = 'T0-FINISHED';
const NEXT = 'T0-NEXT';
const TRACKED = 'tracked.txt';
const VERDICT = '{"verdict":"pass"}\n';
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));

type Ending = 'review' | 'cancelled' | 'done';

/** A repository at `fx.tmp` with one branch per card. */
function repository(fx: Fixture, cards: string[] = [CARD]): void {
  writeFileSync(path.join(fx.tmp, '.gitignore'), '.aidlc/\n.review/\nwt/\n_local/\nnode_modules/\ndist/\naidlc.config.json\n');
  writeFileSync(path.join(fx.tmp, TRACKED), 'base\n');
  git(fx.tmp, ['init', '-q', '-b', 'main']);
  git(fx.tmp, ['add', '-A']);
  git(fx.tmp, ['commit', '-q', '-m', 'base']);
  for (const card of cards) git(fx.tmp, ['branch', card]);
}

/** Git prints long paths and the fixture's temporary directory can be a short one, so the root is canonical. */
function rootOf(fx: Fixture): string {
  mkdirSync(path.join(fx.tmp, 'wt'), { recursive: true });
  return realpathSync.native(path.join(fx.tmp, 'wt'));
}

/** The card's worktree at the expected path, with one verdict under `.review/`. */
function linked(fx: Fixture, card: string = CARD): string {
  const dir = path.join(rootOf(fx), card);
  git(fx.tmp, ['worktree', 'add', '-q', dir, card]);
  mkdirSync(path.join(dir, '.review'));
  writeFileSync(path.join(dir, '.review', 'a.json'), VERDICT);
  return dir;
}

/**
 * A goal that projects the card, with a run of it unless the test says otherwise, ended as the test says.
 * Its intake names no card, so it may open beside an older open goal of the card.
 */
function ended(fx: Fixture, card: string, ending: Ending, withRun = true): string {
  if (!existsSync(path.join(fx.cardsDir, `${card}.md`))) writeCard(fx, { id: card, title: 'finishes' });
  const goal = fx.controller.createGoal({ text: 'implement the card', source: 'natural-language', affectedSurfaces: [] });
  fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: [card] } });
  if (withRun) fx.controller.ensureCardRun(fx.goal(goal.id), card);
  const current = fx.goal(goal.id);
  fx.store.saveGoal(ending === 'done' ? { ...current, state: 'DONE', terminal: true } : { ...current, state: 'STOP', terminal: true, stop: makeStop(ending, 'ended by the test', 'none', { at: T0 }) });
  return goal.id;
}

function supersede(fx: Fixture, card: string = CARD): void {
  const file = path.join(fx.cardsDir, `${card}.md`);
  writeFileSync(file, readFileSync(file, 'utf8').replace(/^status: todo$/m, `status: todo\nsuperseded_by: ${card}-2`), 'utf8');
}

function deps(fx: Fixture, calls: string[][] = [], over: Partial<ReclaimDeps> = {}): ReclaimDeps {
  const runner: SyncRunner = (command, args, options) => {
    calls.push([command, ...args]);
    return runSync(command, args, options);
  };
  return {
    paths: fx.paths,
    repo: { ...fx.repo, isGit: true },
    config: { ...fx.config, shipPath: 'github', worktreeRoot: rootOf(fx) },
    store: fx.store,
    leases: fx.leases,
    ops: fx.ops,
    git: new GitProbe(runner),
    now: fx.now,
    ...over,
  };
}

function only(rows: ReclaimRow[], card: string = CARD): ReclaimRow {
  const row = rows.find((r) => r.cardId === card);
  assert.ok(row, `a row for ${card} in ${JSON.stringify(rows)}`);
  return row;
}

/** The config file the CLI reads, on a real ship path unless the test says otherwise. */
function cliConfig(fx: Fixture, shipPath: 'github' | 'dry-run' = 'github'): void {
  writeFileSync(path.join(fx.tmp, 'aidlc.config.json'), JSON.stringify({ shipPath, worktreeRoot: rootOf(fx), cardsDir: 'specs/tasks', base: 'main' }));
}

/** The output with what differs between two fixtures taken out: goal ids, times and the temporary directory. */
function stable(fx: Fixture, text: string): string {
  return text.split(fx.tmp).join('<tmp>').replace(/g-\d{14}-[0-9a-f]{6}/g, '<goal>').replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, '<time>');
}

function cli(fx: Fixture, ...args: string[]) {
  return spawnSync(process.execPath, [MAIN, ...args, '--json'], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: actorA.session }, encoding: 'utf8', timeout: 120_000 });
}

test('T0-WORKTREE-RECLAIM-2 acceptance 1: a superseded card loses its worktree and keeps its branch and its verdicts [R1] [R2] [R4]', () => {
  const fx = makeFixture();
  try {
    const goalId = ended(fx, CARD, 'review');
    supersede(fx);
    repository(fx);
    const dir = linked(fx);
    const row = only(sweepWorktrees(deps(fx)));
    assert.equal(row.action, 'removed', row.reason);
    assert.match(row.reason, /superseded by T0-FINISHED-2/);
    assert.equal(existsSync(dir), false);
    assert.equal(git(fx.tmp, ['worktree', 'list', '--porcelain']).includes(CARD), false);
    git(fx.tmp, ['rev-parse', '--verify', CARD]);
    assert.equal(readFileSync(path.join(fx.paths.evidence, goalId, 'review', CARD, 'a.json'), 'utf8'), VERDICT);
  } finally {
    fx.cleanup();
  }
});

const finishedWays: Array<[string, (fx: Fixture) => void]> = [
  ['a card file that says merged', (fx) => {
    ended(fx, CARD, 'review');
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    writeFileSync(file, readFileSync(file, 'utf8').replace(/^status: todo$/m, 'status: merged'), 'utf8');
  }],
  ['a DONE run in its latest goal', (fx) => {
    const goalId = ended(fx, CARD, 'done');
    const run = fx.store.getCardRun(goalId, CARD);
    assert.ok(run);
    fx.store.saveCardRun({ ...run, state: 'DONE' });
  }],
  // Card T0-DONE-GOAL-CARD-READERS (issue 796): a DONE goal whose terminal field a resume cleared keeps no worktree.
  ['a DONE run in a DONE goal whose terminal field is false', (fx) => {
    const goalId = ended(fx, CARD, 'done');
    const run = fx.store.getCardRun(goalId, CARD);
    assert.ok(run);
    fx.store.saveCardRun({ ...run, state: 'DONE' });
    fx.store.saveGoal({ ...fx.goal(goalId), terminal: false });
  }],
  ['a latest goal that was cancelled', (fx) => {
    ended(fx, CARD, 'cancelled');
  }],
];

for (const [name, finish] of finishedWays) {
  test(`T0-WORKTREE-RECLAIM-2 acceptance 2: ${name} is finished [R2]`, () => {
    const fx = makeFixture();
    try {
      finish(fx);
      repository(fx);
      const dir = linked(fx);
      assert.equal(only(sweepWorktrees(deps(fx))).action, 'removed');
      assert.equal(existsSync(dir), false);
    } finally {
      fx.cleanup();
    }
  });
}

const notFinished: Array<[string, (fx: Fixture) => void, RegExp]> = [
  ['a goal that is not terminal', (fx) => {
    writeCard(fx, { id: CARD, title: 'still running' });
    const goal = goalForCards(fx, [CARD]);
    fx.controller.ensureCardRun(fx.goal(goal.id), CARD);
  }, /goal g-\S+ is not terminal/],
  ['an older goal that is not terminal', (fx) => {
    writeCard(fx, { id: CARD, title: 'still running' });
    const older = goalForCards(fx, [CARD]);
    fx.controller.ensureCardRun(fx.goal(older.id), CARD);
    fx.advance(60_000);
    ended(fx, CARD, 'cancelled');
  }, /goal g-\S+ is not terminal/],
  ['a live goal that projects the card and holds no run of it yet', (fx) => {
    ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    goalForCards(fx, [CARD]);
  }, /goal g-\S+ is not terminal/],
  ['a live goal that holds a run of a card it no longer projects', (fx) => {
    writeCard(fx, { id: CARD, title: 'replaced' });
    const goal = goalForCards(fx, [CARD]);
    fx.controller.ensureCardRun(fx.goal(goal.id), CARD);
    fx.store.saveGoal({ ...fx.goal(goal.id), cards: [] });
  }, /goal g-\S+ is not terminal/],
  // Card T0-DONE-GOAL-CARD-READERS R5: a goal in any state but DONE whose terminal field is false still keeps a merged card's worktree.
  ...(['RUN', 'CARDS', 'STOP'] as const).map((state): [string, (fx: Fixture) => void, RegExp] => [`a merged card in a ${state} goal whose terminal field is false`, (fx) => {
    const goalId = ended(fx, CARD, 'done');
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    writeFileSync(file, readFileSync(file, 'utf8').replace(/^status: todo$/m, 'status: merged'), 'utf8');
    fx.store.saveGoal({ ...fx.goal(goalId), state, terminal: false });
  }, /goal g-\S+ is not terminal/]),
  ['a card stopped for a ruling', (fx) => {
    ended(fx, CARD, 'review');
  }, /not merged, superseded or cancelled/],
  ['a newer goal that stopped for a ruling before its run, after an older cancel', (fx) => {
    ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    ended(fx, CARD, 'review', false);
  }, /not merged, superseded or cancelled/],
  ['no card file', (fx) => {
    ended(fx, CARD, 'cancelled');
    rmSync(path.join(fx.cardsDir, `${CARD}.md`));
  }, /no card file/],
  ['no run', (fx) => {
    writeCard(fx, { id: CARD, title: 'never ran' });
  }, /no run/],
];

for (const [name, arrange, reason] of notFinished) {
  test(`T0-WORKTREE-RECLAIM-2 acceptance 3: ${name} is skipped and stays [R1] [R2]`, () => {
    const fx = makeFixture();
    try {
      arrange(fx);
      repository(fx);
      const dir = linked(fx);
      const rows = sweepWorktrees(deps(fx));
      assert.equal(only(rows).action, 'skipped');
      assert.match(only(rows).reason, reason);
      assert.equal(existsSync(path.join(dir, TRACKED)), true);
      assert.equal(rows.length, 1, 'the main checkout has no row');
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-WORKTREE-RECLAIM-2 acceptance 3: a detached worktree is not a card worktree, and stays [R1] [R2]', () => {
  const fx = makeFixture();
  try {
    repository(fx, []);
    const dir = path.join(rootOf(fx), '_precheck');
    git(fx.tmp, ['worktree', 'add', '-q', '--detach', dir, 'main']);
    const rows = sweepWorktrees(deps(fx));
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.action, 'skipped');
    assert.match(rows[0]?.reason ?? '', /not a card worktree/);
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 3: a card branch at another path is skipped, and stays [R2]', () => {
  const fx = makeFixture();
  try {
    ended(fx, CARD, 'cancelled');
    repository(fx);
    const elsewhere = path.join(rootOf(fx), 'elsewhere');
    git(fx.tmp, ['worktree', 'add', '-q', elsewhere, CARD]);
    const row = only(sweepWorktrees(deps(fx)));
    assert.equal(row.action, 'skipped');
    assert.match(row.reason, /not a card worktree/);
    assert.equal(existsSync(path.join(elsewhere, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

const keptBack: Array<[string, (fx: Fixture, dir: string, goalId: string) => void, RegExp]> = [
  ['a live lease of another session', (fx) => {
    fx.leases.claim(resourceKeys.card(fx.repo.key, CARD), { actor: actorB, now: T0 });
  }, /lease held by win-B/],
  ['an unresolved operation', (fx, _dir, goalId) => {
    fx.ops.recordIntent({ kind: 'deploy', goalId, cardId: CARD, target: 'staging', ownerGeneration: 0, timeoutMs: 1000 }, T0);
  }, /unresolved operation/],
  ['a locked worktree', (fx, dir) => {
    git(fx.tmp, ['worktree', 'lock', dir]);
  }, /locked/],
  ['a modified tracked file', (_fx, dir) => {
    writeFileSync(path.join(dir, TRACKED), 'changed\n');
  }, /modified or untracked/],
  ['an untracked file', (_fx, dir) => {
    writeFileSync(path.join(dir, 'new.txt'), 'new\n');
  }, /modified or untracked/],
  ['an ignored directory the removal would delete', (_fx, dir) => {
    mkdirSync(path.join(dir, '_local'));
    writeFileSync(path.join(dir, '_local', 'build.log'), 'log\n');
  }, /ignored paths .*_local\//],
  ['an ignored directory under a git setting that hides untracked files', (fx, dir) => {
    git(fx.tmp, ['config', 'status.showUntrackedFiles', 'no']);
    mkdirSync(path.join(dir, '_local'));
    writeFileSync(path.join(dir, '_local', 'build.log'), 'log\n');
  }, /ignored paths .*_local\//],
  ['a directory inside .review/', (_fx, dir) => {
    mkdirSync(path.join(dir, '.review', 'nested'));
    writeFileSync(path.join(dir, '.review', 'nested', 'b.json'), '{}\n');
  }, /\.review\/nested/],
];

for (const [name, arrange, reason] of keptBack) {
  test(`T0-WORKTREE-RECLAIM-2 acceptance 4: ${name} keeps the worktree [R3]`, () => {
    const fx = makeFixture();
    try {
      const goalId = ended(fx, CARD, 'cancelled');
      repository(fx);
      const dir = linked(fx);
      arrange(fx, dir, goalId);
      const row = only(sweepWorktrees(deps(fx)));
      assert.equal(row.action, 'skipped', row.reason);
      assert.match(row.reason, reason);
      assert.equal(existsSync(path.join(dir, TRACKED)), true);
      assert.equal(existsSync(path.join(fx.paths.evidence, goalId, 'review')), false, 'a skip copies nothing');
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-WORKTREE-RECLAIM-2 acceptance 4: a tracked .review file keeps the worktree, and is no failed row [R3]', () => {
  const fx = makeFixture();
  try {
    ended(fx, CARD, 'cancelled');
    repository(fx);
    const dir = path.join(rootOf(fx), CARD);
    git(fx.tmp, ['worktree', 'add', '-q', dir, CARD]);
    writeFileSync(path.join(dir, '.review'), 'a file\n');
    git(dir, ['add', '-f', '.review']);
    git(dir, ['commit', '-q', '-m', 'a file at the review path']);
    const row = only(sweepWorktrees(deps(fx)));
    assert.equal(row.action, 'skipped', row.reason);
    assert.match(row.reason, /\.review is not a directory/);
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 4: a committed .review link keeps the worktree, and nothing it points at is copied [R3]', (t) => {
  const fx = makeFixture();
  try {
    const goalId = ended(fx, CARD, 'cancelled');
    repository(fx);
    const outside = path.join(fx.tmp, 'outside');
    mkdirSync(outside);
    writeFileSync(path.join(outside, 'private.txt'), 'not evidence\n');
    const dir = path.join(rootOf(fx), CARD);
    git(fx.tmp, ['worktree', 'add', '-q', dir, CARD]);
    try {
      symlinkSync(outside, path.join(dir, '.review'), 'dir');
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code ?? '';
      if (['EPERM', 'EACCES', 'ENOTSUP', 'ENOSYS'].includes(code)) return t.skip(`no symbolic link here: ${code}`);
      throw err;
    }
    git(dir, ['add', '-f', '.review']);
    git(dir, ['commit', '-q', '-m', 'a link at the review path']);
    const row = only(sweepWorktrees(deps(fx)));
    assert.equal(row.action, 'skipped', row.reason);
    assert.match(row.reason, /\.review is not a directory/);
    assert.equal(existsSync(path.join(fx.paths.evidence, goalId, 'review', CARD, 'private.txt')), false);
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 4: rebuilt ignored paths do not block, and go with the worktree [R3]', () => {
  const fx = makeFixture();
  try {
    ended(fx, CARD, 'cancelled');
    repository(fx);
    const dir = linked(fx);
    mkdirSync(path.join(dir, 'node_modules'));
    writeFileSync(path.join(dir, 'node_modules', 'a.js'), '');
    mkdirSync(path.join(dir, 'dist'));
    writeFileSync(path.join(dir, 'dist', 'a.js'), '');
    assert.equal(only(sweepWorktrees(deps(fx))).action, 'removed');
  } finally {
    fx.cleanup();
  }
});

const openLeases: Array<[string, (fx: Fixture) => void]> = [
  ['a released lease', (fx) => {
    const key = resourceKeys.card(fx.repo.key, CARD);
    const claimed = fx.leases.claim(key, { actor: actorB, now: T0 });
    fx.leases.release(key, claimed.lease.generation, actorB);
  }],
  ['an expired lease', (fx) => {
    fx.leases.claim(resourceKeys.card(fx.repo.key, CARD), { actor: actorB, now: T0 });
    fx.advance(11 * 60_000);
  }],
  ['a live lease of this session', (fx) => {
    fx.leases.claim(resourceKeys.card(fx.repo.key, CARD), { actor: actorA, now: T0 });
  }],
];

for (const [name, arrange] of openLeases) {
  test(`T0-WORKTREE-RECLAIM-2 acceptance 4: ${name} does not block [R3]`, () => {
    const fx = makeFixture();
    try {
      ended(fx, CARD, 'cancelled');
      repository(fx);
      linked(fx);
      arrange(fx);
      assert.equal(only(sweepWorktrees(deps(fx))).action, 'removed');
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-WORKTREE-RECLAIM-2 acceptance 5: a card with runs in two goals keeps its copies under the latest goal [R4]', () => {
  const fx = makeFixture();
  try {
    const older = ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    const latest = ended(fx, CARD, 'cancelled');
    repository(fx);
    linked(fx);
    assert.equal(only(sweepWorktrees(deps(fx))).action, 'removed');
    assert.equal(existsSync(path.join(fx.paths.evidence, latest, 'review', CARD, 'a.json')), true);
    assert.equal(existsSync(path.join(fx.paths.evidence, older, 'review')), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 5: a newer cancelled goal with no run decides, and keeps the copies [R2] [R4]', () => {
  const fx = makeFixture();
  try {
    const older = ended(fx, CARD, 'review');
    fx.advance(60_000);
    const newer = ended(fx, CARD, 'cancelled', false);
    repository(fx);
    linked(fx);
    const row = only(sweepWorktrees(deps(fx)));
    assert.equal(row.action, 'removed', row.reason);
    assert.match(row.reason, new RegExp(`goal ${newer} was cancelled`));
    assert.equal(existsSync(path.join(fx.paths.evidence, newer, 'review', CARD, 'a.json')), true);
    assert.equal(existsSync(path.join(fx.paths.evidence, older, 'review')), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 6: --dry-run prints what would go and changes nothing [R1]', () => {
  const fx = makeFixture();
  try {
    const goalId = ended(fx, CARD, 'cancelled');
    repository(fx);
    const dir = linked(fx);
    cliConfig(fx);
    const before = readFileSync(path.join(fx.cardsDir, `${CARD}.md`), 'utf8');
    const out = cli(fx, 'worktree', 'reclaim', '--dry-run');
    assert.equal(out.status, 0, out.stderr);
    const rows = JSON.parse(out.stdout) as ReclaimRow[];
    assert.equal(only(rows).action, 'would remove');
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
    assert.equal(existsSync(path.join(fx.paths.evidence, goalId, 'review')), false);
    assert.equal(readFileSync(path.join(fx.cardsDir, `${CARD}.md`), 'utf8'), before);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 7: a failed worktree is a row, the next one goes, and the command exits nonzero [R5]', () => {
  const fx = makeFixture();
  try {
    const failing = ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    ended(fx, NEXT, 'cancelled');
    repository(fx, [CARD, NEXT]);
    const dir = linked(fx);
    const next = linked(fx, NEXT);
    mkdirSync(path.join(fx.paths.evidence, failing), { recursive: true });
    writeFileSync(path.join(fx.paths.evidence, failing, 'review'), 'a file where the copies go\n');
    cliConfig(fx);
    const out = cli(fx, 'worktree', 'reclaim');
    assert.equal(out.status, 1, out.stderr);
    const rows = JSON.parse(out.stdout) as ReclaimRow[];
    assert.equal(only(rows).action, 'failed');
    assert.notEqual(only(rows).reason, '');
    assert.equal(only(rows, NEXT).action, 'removed');
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
    assert.equal(existsSync(next), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 7: rows that are only skipped exit zero [R5]', () => {
  const fx = makeFixture();
  try {
    ended(fx, CARD, 'review');
    repository(fx);
    linked(fx);
    cliConfig(fx);
    const out = cli(fx, 'worktree', 'reclaim');
    assert.equal(out.status, 0, out.stderr);
    assert.equal(only(JSON.parse(out.stdout) as ReclaimRow[]).action, 'skipped');
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 8: goal cancel removes the worktree of its card and says so on stderr [R6]', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: CARD, title: 'cancelled' });
    const goal = goalForCards(fx, [CARD]);
    fx.controller.ensureCardRun(fx.goal(goal.id), CARD);
    repository(fx);
    const dir = linked(fx);
    cliConfig(fx);
    const out = cli(fx, 'goal', 'cancel', goal.id);
    assert.equal(out.status, 0, out.stderr);
    assert.equal(fx.goal(goal.id).stop?.reason, 'cancelled');
    assert.match(out.stderr, new RegExp(`removed.*${CARD}`));
    assert.equal(existsSync(dir), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 8: a sweep that throws leaves the whole stdout and the exit code of goal cancel [R6]', () => {
  const plain = makeFixture();
  const broken = makeFixture();
  try {
    const cancel = (fx: Fixture, arrange: () => void) => {
      writeCard(fx, { id: CARD, title: 'cancelled' });
      const goal = goalForCards(fx, [CARD]);
      repository(fx);
      arrange();
      const out = cli(fx, 'goal', 'cancel', goal.id);
      return { status: out.status, stdout: stable(fx, out.stdout), stderr: out.stderr };
    };
    const without = cancel(plain, () => cliConfig(plain, 'dry-run'));
    const thrown = cancel(broken, () => {
      linked(broken);
      cliConfig(broken);
      writeFileSync(path.join(broken.paths.goals, 'g-broken.json'), '{');
    });
    assert.equal(thrown.status, 0, thrown.stderr);
    assert.equal(thrown.status, without.status);
    assert.equal(thrown.stdout, without.stdout);
    assert.notEqual(thrown.stdout, '');
    assert.match(thrown.stderr, /worktree sweep did not finish/);
  } finally {
    plain.cleanup();
    broken.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 8: with its stderr closed goal cancel exits zero and the sweep has run [R6]', async () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: CARD, title: 'cancelled' });
    const goal = goalForCards(fx, [CARD]);
    fx.controller.ensureCardRun(fx.goal(goal.id), CARD);
    repository(fx);
    const dir = linked(fx);
    cliConfig(fx);
    const child = spawn(process.execPath, [MAIN, 'goal', 'cancel', goal.id, '--json'], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: actorA.session }, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stderr.destroy();
    let stdout = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    const code = await new Promise((resolve) => child.on('close', resolve));
    assert.equal(code, 0);
    assert.notEqual(stdout, '');
    assert.equal(fx.goal(goal.id).stop?.reason, 'cancelled');
    assert.equal(existsSync(dir), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 8: a failed row changes neither the exit code of goal cancel nor its result [R6]', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: CARD, title: 'cancelled' });
    const goal = goalForCards(fx, [CARD]);
    fx.controller.ensureCardRun(fx.goal(goal.id), CARD);
    repository(fx);
    const dir = linked(fx);
    mkdirSync(path.join(fx.paths.evidence, goal.id), { recursive: true });
    writeFileSync(path.join(fx.paths.evidence, goal.id, 'review'), 'a file where the copies go\n');
    cliConfig(fx);
    const out = cli(fx, 'goal', 'cancel', goal.id);
    assert.equal(out.status, 0, out.stderr);
    assert.equal(fx.goal(goal.id).stop?.reason, 'cancelled');
    assert.match(out.stderr, new RegExp(`worktree failed: ${CARD}`));
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

/** A run at CLOSE whose lease the CLI of this host and session holds far ahead of the fixed clock, with its worktree. */
function closingAtCli(fx: Fixture): { goalId: string; dir: string } {
  writeCard(fx, { id: NEXT, title: 'closes' });
  const goal = goalForCards(fx, [NEXT]);
  const runner = fx.runner();
  const card = fx.card(NEXT);
  let r = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), NEXT));
  r = runner.next(fx.goal(goal.id), card, r.run);
  const built = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:ok', redReceipt: 'red:ok', candidateSha: candidateShaFor(NEXT) });
  r = runner.next(fx.goal(goal.id), card, built);
  assert.equal(r.directive.kind, 'close', r.directive.narration);
  const generation = r.run.ownerGeneration;
  assert.notEqual(generation, undefined);
  const lease = fx.leases.heartbeat(resourceKeys.card(fx.repo.key, NEXT), generation as number, { now: '2099-01-01T00:00:00.000Z' });
  // The CLI keys the lease by the canonical checkout path, and a short temporary path (a CI runner's RUNNER~1) gives the fixture another key.
  const cliKey = resourceKeys.card(shortKey(realpathSync.native(fx.tmp)), NEXT);
  if (cliKey !== lease.resourceKey) fx.leases.update(cliKey, () => ({ ...lease, resourceKey: cliKey }));
  return { goalId: goal.id, dir: path.join(rootOf(fx), NEXT) };
}

test('T0-WORKTREE-RECLAIM-2 acceptance 8: card close --all removes a finished card beside its own [R6]', () => {
  const fx = makeFixture({ actor: { ...actorA, host: hostName() } });
  try {
    ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    const { goalId, dir } = closingAtCli(fx);
    repository(fx, [CARD, NEXT]);
    const finished = linked(fx);
    linked(fx, NEXT);
    const evidence = new EvidenceStore(fx.paths.evidence, goalId);
    evidence.retain(evidence.load(goalId, 1, 1, T0), { id: 'verdict.json', kind: 'review-verdict', content: VERDICT, cardId: NEXT });
    cliConfig(fx);
    const out = cli(fx, 'card', 'close', NEXT, '--goal', goalId, '--all');
    assert.equal(out.status, 0, out.stderr);
    assert.equal((JSON.parse(out.stdout) as { cleanup: boolean }).cleanup, true);
    assert.match(out.stderr, new RegExp(`removed.*${CARD}`));
    assert.equal(existsSync(dir), false);
    assert.equal(existsSync(finished), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 8: a sweep that throws leaves the whole stdout and the exit code of card close [R6]', () => {
  const actor = { ...actorA, host: hostName() };
  const plain = makeFixture({ actor });
  const broken = makeFixture({ actor });
  try {
    const close = (fx: Fixture, arrange: (goalId: string) => void) => {
      setActorForTests(actor);
      const other = ended(fx, CARD, 'cancelled');
      fx.advance(60_000);
      const { goalId } = closingAtCli(fx);
      repository(fx, [CARD, NEXT]);
      linked(fx, NEXT);
      const evidence = new EvidenceStore(fx.paths.evidence, goalId);
      evidence.retain(evidence.load(goalId, 1, 1, T0), { id: 'verdict.json', kind: 'review-verdict', content: VERDICT, cardId: NEXT });
      arrange(other);
      const out = cli(fx, 'card', 'close', NEXT, '--goal', goalId, '--all');
      return { status: out.status, stdout: stable(fx, out.stdout), stderr: out.stderr };
    };
    const without = close(plain, () => cliConfig(plain, 'dry-run'));
    const thrown = close(broken, (other) => {
      linked(broken);
      cliConfig(broken);
      writeFileSync(broken.store.cardFile(other, CARD), '{');
    });
    assert.equal(thrown.status, 0, thrown.stderr);
    assert.equal(thrown.status, without.status);
    assert.equal(thrown.stdout, without.stdout);
    assert.deepEqual(JSON.parse(thrown.stdout), { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, lessons: false, followups: true });
    assert.match(thrown.stderr, /worktree sweep did not finish/);
    assert.equal(existsSync(path.join(rootOf(broken), CARD, TRACKED)), true);
  } finally {
    plain.cleanup();
    broken.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 8: a card close that fails keeps its error and exit code and still sweeps [R6]', () => {
  const fx = makeFixture({ actor: { ...actorA, host: hostName() } });
  try {
    ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    const { goalId, dir } = closingAtCli(fx);
    repository(fx, [CARD, NEXT]);
    const finished = linked(fx);
    linked(fx, NEXT);
    cliConfig(fx);
    const out = cli(fx, 'card', 'close', NEXT, '--goal', goalId, '--all');
    assert.notEqual(out.status, 0);
    assert.match(out.stderr, /evidence: the manifest of /);
    assert.match(out.stderr, new RegExp(`removed.*${CARD}`));
    assert.equal(existsSync(finished), false);
    assert.equal(existsSync(path.join(dir, TRACKED)), true, 'a failed check keeps the card worktree');
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 8: a card close that stops at load keeps its error and exit code and still sweeps [R6]', () => {
  const fx = makeFixture({ actor: { ...actorA, host: hostName() } });
  try {
    ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    const { goalId } = closingAtCli(fx);
    repository(fx, [CARD, NEXT]);
    const finished = linked(fx);
    rmSync(path.join(fx.cardsDir, `${NEXT}.md`));
    cliConfig(fx);
    const out = cli(fx, 'card', 'close', NEXT, '--goal', goalId, '--all');
    assert.equal(out.status, 1, out.stderr);
    assert.match(out.stderr, new RegExp(`aidlc: card ${NEXT} not found`));
    assert.equal(out.stdout, '');
    assert.match(out.stderr, new RegExp(`removed.*${CARD}`));
    assert.equal(existsSync(finished), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 9: card close without the cleanup step runs no sweep [R6]', () => {
  const fx = makeFixture({ actor: { ...actorA, host: hostName() } });
  try {
    ended(fx, CARD, 'cancelled');
    fx.advance(60_000);
    const { goalId } = closingAtCli(fx);
    repository(fx, [CARD, NEXT]);
    const finished = linked(fx);
    cliConfig(fx);
    const out = cli(fx, 'card', 'close', NEXT, '--goal', goalId, '--doc-sync');
    assert.equal(out.status, 0, out.stderr);
    assert.equal(existsSync(path.join(finished, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 10: the dry-run path and a repository that is not git run no git and report no row [R7]', () => {
  const fx = makeFixture();
  try {
    ended(fx, CARD, 'cancelled');
    repository(fx);
    const dir = linked(fx);
    const calls: string[][] = [];
    assert.deepEqual(sweepWorktrees(deps(fx, calls, { config: { ...fx.config, shipPath: 'dry-run' } })), []);
    assert.deepEqual(sweepWorktrees(deps(fx, calls, { repo: { ...fx.repo, isGit: false } })), []);
    assert.deepEqual(calls, []);
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 11: after a removal PREPARE starts the worktree again on the branch, which keeps its commit [R4]', () => {
  const fx = makeFixture();
  try {
    ended(fx, CARD, 'cancelled');
    repository(fx);
    const dir = linked(fx);
    writeFileSync(path.join(dir, 'work.txt'), 'committed work\n');
    git(dir, ['add', 'work.txt']);
    git(dir, ['commit', '-q', '-m', 'work']);
    const head = git(dir, ['rev-parse', 'HEAD']);
    assert.equal(only(sweepWorktrees(deps(fx))).action, 'removed');
    assert.equal(git(fx.tmp, ['rev-parse', CARD]), head);
    const decision = decideWorktree(new GitProbe(runSync), { mainRoot: fx.tmp, worktreeRoot: rootOf(fx), cardId: CARD, session: actorA.session });
    assert.equal(decision.action, 'start');
    assert.equal(decision.action === 'start' ? decision.path : '', dir);
  } finally {
    fx.cleanup();
  }
});

test('T0-WORKTREE-RECLAIM-2 acceptance 12: the guide, the architecture note and the changelog state the sweep [R8]', () => {
  const flat = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\s+/g, ' ');
  const sentence = '`aidlc worktree reclaim` removes the clean worktrees of merged, superseded and cancelled cards, and `card close --cleanup`, `card close --all` and `goal cancel` run it; the branch stays and `.review/` goes to the evidence tree.';
  for (const doc of ['docs/OPERATIONS.md', 'docs/ARCHITECTURE.md']) assert.ok(flat(doc).includes(sentence), `${doc} holds the sentence`);
  assert.ok(flat('docs/OPERATIONS.md').includes('no lock spans the check and the removal, so a `goal resume` and `card next` in another session in that window can lose a clean worktree, and `card next` then starts it again on the branch.'), 'the guide states the limit');
  assert.ok(flat('docs/OPERATIONS.md').includes('ignored path'), 'the guide states the rule on ignored paths');
  const unreleased = changelogSince010(readFileSync(path.resolve('CHANGELOG.md'), 'utf8'));
  assert.match(unreleased ?? '', /T0-WORKTREE-RECLAIM-2/);
  assert.deepEqual(readdirSync(path.resolve('tests/scenarios')).filter((f) => f === 'worktree-reclaim.test.ts'), ['worktree-reclaim.test.ts']);
});

// T0-RECLAIM-LEFTOVER-DIR (issue 657): after a `git worktree remove` that exits 0 the sweep removes the directory git left
// when it is empty or holds only the `node_modules` link, and never follows the link; any other path still there is a failed row.

/** A runner that passes every call to `runSync` and, after a `git worktree remove` that exits 0, calls `after`. */
function afterRemoval(after: () => void, exitCode = 0, stderr = ''): SyncRunner {
  return (command, args, options) => {
    const r = runSync(command, args, options);
    if (command !== 'git' || !args.includes('worktree') || !args.includes('remove') || r.exitCode !== 0) return r;
    after();
    return { ...r, exitCode, stderr };
  };
}

/** A directory under `fx.tmp` holding one file, which the links of these tests point to. */
function linkTarget(fx: Fixture): string {
  const target = path.join(fx.tmp, 'target');
  mkdirSync(target, { recursive: true });
  writeFileSync(path.join(target, 'kept.txt'), 'kept\n');
  return target;
}

/** A link at `at` to `target`: a junction on Windows, a symbolic link elsewhere; a creation error fails the test. */
function link(target: string, at: string): void {
  symlinkSync(target, at, 'junction');
}

/** What is at `at`: whether it is a link by `lstat`, the bytes of a file, the entries of a directory; a link is not followed. */
function record(at: string): unknown {
  const s = lstatSync(at);
  return { at, link: s.isSymbolicLink(), ...(s.isFile() ? { bytes: readFileSync(at, 'hex') } : {}), ...(s.isDirectory() ? { entries: readdirSync(at).sort().map((name) => record(path.join(at, name))) } : {}) };
}

/** What the runner puts at the worktree path after the removal, whether the sweep then removes it, and the other paths recorded. */
const leftRows: Array<[string, boolean, (fx: Fixture, dir: string) => string[]]> = [
  ['1(a) an empty directory', true, (_fx, dir) => (mkdirSync(dir), [])],
  ['1(b) a directory holding only the node_modules link', true, (fx, dir) => {
    mkdirSync(dir);
    link(linkTarget(fx), path.join(dir, 'node_modules'));
    return [path.join(fx.tmp, 'target')];
  }],
  ['2(c) a file in the directory', false, (_fx, dir) => {
    mkdirSync(dir);
    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
    return [];
  }],
  ['2(d) a node_modules that is a real directory holding a file', false, (_fx, dir) => {
    mkdirSync(path.join(dir, 'node_modules'), { recursive: true });
    writeFileSync(path.join(dir, 'node_modules', 'left.txt'), 'left\n');
    return [];
  }],
  ['2(e) the node_modules link beside a file', false, (fx, dir) => {
    mkdirSync(dir);
    link(linkTarget(fx), path.join(dir, 'node_modules'));
    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
    return [path.join(fx.tmp, 'target')];
  }],
  ['2(f) one link named dist', false, (fx, dir) => {
    mkdirSync(dir);
    link(linkTarget(fx), path.join(dir, 'dist'));
    return [path.join(fx.tmp, 'target')];
  }],
  ['2(g) the path itself a link to a directory whose one entry is a node_modules link', false, (fx, dir) => {
    const inner = path.join(fx.tmp, 'inner');
    mkdirSync(inner);
    link(linkTarget(fx), path.join(inner, 'node_modules'));
    link(inner, dir);
    return [inner, path.join(fx.tmp, 'target')];
  }],
  ['2(h) the path a file', false, (_fx, dir) => (writeFileSync(dir, 'left\n'), [])],
  ['2(i) the path a link whose target does not exist', false, (fx, dir) => (link(path.join(fx.tmp, 'missing'), dir), [])],
  ['2(j) a detached worktree added at the path and emptied, so git lists it', false, (fx, dir) => {
    git(fx.tmp, ['worktree', 'add', '-q', '--detach', dir, 'main']);
    for (const name of readdirSync(dir)) rmSync(path.join(dir, name), { recursive: true, force: true });
    return [];
  }],
];

for (const [name, goes, put] of leftRows) {
  test(`T0-RECLAIM-LEFTOVER-DIR acceptance ${name} after the removal: ${goes ? 'is removed and the row is removed [R1]' : 'is a failed row and nothing changes [R2]'}`, () => {
    const fx = makeFixture();
    try {
      const goalId = ended(fx, CARD, 'cancelled');
      repository(fx);
      const dir = linked(fx);
      let others: string[] = [];
      let before: unknown[] = [];
      const runner = afterRemoval(() => {
        others = put(fx, dir);
        before = [dir, ...others].map(record);
      });
      const row = only(sweepWorktrees(deps(fx, [], { git: new GitProbe(runner) })));
      assert.equal(before.length > 0, true, 'the runner put the content there');
      if (goes) {
        assert.equal(lstatSync(dir, { throwIfNoEntry: false }), undefined);
        assert.deepEqual(row, { cardId: CARD, path: dir, action: 'removed', reason: `goal ${goalId} was cancelled` });
        assert.deepEqual(others.map(record), before.slice(1));
      } else {
        assert.deepEqual(row, { cardId: CARD, path: dir, action: 'failed', reason: `git worktree remove exited 0 and ${dir} is still there; the sweep left it as it is` });
        assert.deepEqual([dir, ...others].map(record), before);
      }
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-RECLAIM-LEFTOVER-DIR acceptance 3: a removal that exits 255 is a failed row with the text git printed, and the directory it left stays [R1]', () => {
  const fx = makeFixture();
  try {
    ended(fx, CARD, 'cancelled');
    repository(fx);
    const dir = linked(fx);
    const target = linkTarget(fx);
    const put = () => {
      mkdirSync(dir);
      link(target, path.join(dir, 'node_modules'));
    };
    const stderr = `error: failed to delete '${dir}': Permission denied`;
    const row = only(sweepWorktrees(deps(fx, [], { git: new GitProbe(afterRemoval(put, 255, stderr)) })));
    assert.deepEqual(row, { cardId: CARD, path: dir, action: 'failed', reason: `git worktree remove ${dir} failed (exit 255): ${stderr}` });
    assert.deepEqual(record(dir), { at: dir, link: false, entries: [{ at: path.join(dir, 'node_modules'), link: true }] });
    assert.equal(readFileSync(path.join(target, 'kept.txt'), 'utf8'), 'kept\n');
  } finally {
    fx.cleanup();
  }
});

// T0-RECLAIM-ROOT-FOLDERS (issue 661): the sweep also gives a row to each directory directly under the worktree root at which
// git lists no worktree, and removes the one of a merged card when it is empty or holds only the `node_modules` link.

const MERGED = 'merged, no worktree listed';
const HELD = 'not empty and not only a node_modules link';

/** A directory under the root: the test name, the directory's name, its card (none, a status, or todo and superseded), what it holds, and the reason of a skipped row (none: it goes). */
const rootRows: Array<[string, string, 'merged' | 'todo' | 'superseded' | undefined, (fx: Fixture, dir: string) => void, string | undefined]> = [
  ['1(a) an empty directory of a merged card', CARD, 'merged', () => undefined, undefined],
  ['1(b) a directory of a merged card whose one entry is the node_modules link', CARD, 'merged', (fx, dir) => link(linkTarget(fx), path.join(dir, 'node_modules')), undefined],
  ['2(c) a directory of a merged card with the node_modules link beside a file', CARD, 'merged', (fx, dir) => {
    link(linkTarget(fx), path.join(dir, 'node_modules'));
    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
  }, HELD],
  ['2(d) a directory of a merged card whose node_modules is a real directory holding a file', CARD, 'merged', (_fx, dir) => {
    mkdirSync(path.join(dir, 'node_modules'));
    writeFileSync(path.join(dir, 'node_modules', 'left.txt'), 'left\n');
  }, HELD],
  ['2(e) a directory of a merged card whose one entry is a link named dist', CARD, 'merged', (fx, dir) => link(linkTarget(fx), path.join(dir, 'dist')), HELD],
  ['2(f) an empty directory whose name is the id of no card', 'T0-NO-CARD', undefined, () => undefined, 'no card file for T0-NO-CARD'],
  ['2(g) an empty directory of a card with status todo', CARD, 'todo', () => undefined, `card ${CARD} is todo, not merged`],
  ['2(h) an empty directory of a card with status todo and a superseded_by line', CARD, 'superseded', () => undefined, `card ${CARD} is todo, not merged`],
];

for (const [name, id, card, fill, skip] of rootRows) {
  for (const dryRun of [false, true]) {
    test(`T0-RECLAIM-ROOT-FOLDERS acceptance ${name}, ${dryRun ? 'with' : 'without'} dryRun: ${skip ? 'a skipped row, and it stays [R3]' : dryRun ? 'a would remove row, and it stays [R2]' : 'a removed row, and the link target stays [R2]'} [R1]`, () => {
      const fx = makeFixture();
      try {
        repository(fx, []);
        if (card) writeCard(fx, { id, title: 'closed', status: card === 'merged' ? 'merged' : 'todo' });
        if (card === 'superseded') supersede(fx);
        const dir = path.join(rootOf(fx), id);
        mkdirSync(dir);
        fill(fx, dir);
        const target = linkTarget(fx);
        const before = [dir, target].map(record);
        const action = skip ? 'skipped' : dryRun ? 'would remove' : 'removed';
        assert.deepEqual(sweepWorktrees(deps(fx), { dryRun }), [{ cardId: id, path: dir, action, reason: skip ?? MERGED }]);
        if (action === 'removed') {
          assert.equal(lstatSync(dir, { throwIfNoEntry: false }), undefined);
          assert.deepEqual(record(target), before[1]);
        } else assert.deepEqual([dir, target].map(record), before);
      } finally {
        fx.cleanup();
      }
    });
  }
}

test('T0-RECLAIM-ROOT-FOLDERS acceptance 3: a link and a file under the root, each named as a merged card, get no row and stay [R4]', () => {
  const fx = makeFixture();
  try {
    repository(fx, []);
    for (const id of [CARD, NEXT]) writeCard(fx, { id, title: 'closed', status: 'merged' });
    const inner = path.join(fx.tmp, 'inner');
    mkdirSync(inner);
    const target = linkTarget(fx);
    link(target, path.join(inner, 'node_modules'));
    link(inner, path.join(rootOf(fx), CARD));
    writeFileSync(path.join(rootOf(fx), NEXT), 'a file\n');
    const kept = [rootOf(fx), inner, target];
    const before = kept.map(record);
    assert.deepEqual(sweepWorktrees(deps(fx)), []);
    assert.deepEqual(kept.map(record), before);
  } finally {
    fx.cleanup();
  }
});

test('T0-RECLAIM-ROOT-FOLDERS acceptance 4: a worktree root that does not exist gives no row and is not created [R5]', () => {
  const fx = makeFixture();
  try {
    repository(fx, []);
    const absent = path.join(fx.tmp, 'no-root');
    assert.deepEqual(sweepWorktrees(deps(fx, [], { config: { ...fx.config, shipPath: 'github', worktreeRoot: absent } })), []);
    assert.equal(existsSync(absent), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-RECLAIM-ROOT-FOLDERS acceptance 5: with no linked worktree a goal record that cannot be read changes no directory row [R6]', () => {
  const fx = makeFixture();
  try {
    repository(fx, []);
    writeCard(fx, { id: CARD, title: 'closed', status: 'merged' });
    writeFileSync(path.join(fx.paths.goals, 'g-broken.json'), '{');
    const dir = path.join(rootOf(fx), CARD);
    mkdirSync(dir);
    assert.deepEqual(sweepWorktrees(deps(fx)), [{ cardId: CARD, path: dir, action: 'removed', reason: MERGED }]);
  } finally {
    fx.cleanup();
  }
});

test('T0-RECLAIM-ROOT-FOLDERS acceptance 6: an error while one directory is removed is its failed row, and the other directory goes [R7]', () => {
  const fx = makeFixture();
  const real = fs.rmdirSync;
  try {
    repository(fx, []);
    for (const id of [CARD, NEXT]) writeCard(fx, { id, title: 'closed', status: 'merged' });
    const [busy, free] = [path.join(rootOf(fx), CARD), path.join(rootOf(fx), NEXT)];
    mkdirSync(busy);
    mkdirSync(free);
    (fs as unknown as Record<string, unknown>)['rmdirSync'] = ((dir: fs.PathLike, ...rest: unknown[]) => {
      if (String(dir) === busy) throw new Error('EBUSY: resource busy or locked');
      return (real as unknown as (...a: unknown[]) => unknown)(dir, ...rest);
    }) as typeof fs.rmdirSync;
    syncBuiltinESMExports();
    const rows = sweepWorktrees(deps(fx));
    assert.equal(rows.length, 2);
    assert.deepEqual(only(rows, CARD), { cardId: CARD, path: busy, action: 'failed', reason: 'EBUSY: resource busy or locked' });
    assert.deepEqual(only(rows, NEXT), { cardId: NEXT, path: free, action: 'removed', reason: MERGED });
  } finally {
    (fs as unknown as Record<string, unknown>)['rmdirSync'] = real;
    syncBuiltinESMExports();
    fx.cleanup();
  }
});

// T0-RECLAIM-ROOT-FOLDERS R3 decision 1: a read of one entry under the root that throws is that entry's row, and the sweep goes on.

const DENIED = 'T0-DENIED';

/** Runs `body` while each of `sites` throws `thrown` for the path `at` and passes every other call to the real function. */
function throwingAt(at: string, thrown: unknown, sites: Array<[Record<string, unknown>, string]>, body: () => void): void {
  const real = sites.map(([owner, key]) => owner[key] as (...a: unknown[]) => unknown);
  try {
    sites.forEach(([owner, key], i) => {
      owner[key] = (p: unknown, ...rest: unknown[]) => {
        if (String(p) === at) throw thrown;
        return real[i]!(p, ...rest);
      };
    });
    syncBuiltinESMExports();
    body();
  } finally {
    sites.forEach(([owner, key], i) => (owner[key] = real[i]));
    syncBuiltinESMExports();
  }
}

const fsSite = (key: string): [Record<string, unknown>, string] => [fs as unknown as Record<string, unknown>, key];
const eacces = (call: string, at: string) => Object.assign(new Error(`EACCES: permission denied, ${call} '${at}'`), { code: 'EACCES' });

/** The read that throws: the path it throws at, the sites, the value thrown, and the reason of the denied directory's failed row (none: the read is of the worktree, and the directory goes). */
const deniedReads: Array<[string, (child: string, wt: string) => { at: string; sites: Array<[Record<string, unknown>, string]>; thrown: unknown; reason?: string }]> = [
  ['the lstat of the directory throws EACCES', (child) => ({ at: child, sites: [fsSite('lstatSync')], thrown: eacces('lstat', child), reason: `EACCES: permission denied, lstat '${child}'` })],
  ['the listing of the directory throws EACCES', (child) => ({ at: child, sites: [fsSite('readdirSync')], thrown: eacces('scandir', child), reason: `EACCES: permission denied, scandir '${child}'` })],
  ['the lstat of its node_modules entry throws EACCES', (child) => {
    const at = path.join(child, 'node_modules');
    return { at, sites: [fsSite('lstatSync')], thrown: eacces('lstat', at), reason: `EACCES: permission denied, lstat '${at}'` };
  }],
  ['the listing of the directory throws a value that is no Error', (child) => ({ at: child, sites: [fsSite('readdirSync')], thrown: 'EACCES as a string', reason: 'EACCES as a string' })],
  ['the lstat and the real path of the linked worktree throw EACCES', (_child, wt) => ({ at: wt, sites: [fsSite('lstatSync'), [fs.realpathSync as unknown as Record<string, unknown>, 'native']], thrown: eacces('lstat', wt) })],
];

for (const [name, arrange] of deniedReads) {
  for (const dryRun of [false, true]) {
    test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 1: ${name}, ${dryRun ? 'with' : 'without'} dryRun: the sibling and the linked worktree keep their rows [R7] [R4]`, () => {
      const fx = makeFixture();
      try {
        const goalId = ended(fx, CARD, 'cancelled');
        for (const id of [DENIED, NEXT]) writeCard(fx, { id, title: 'closed', status: 'merged' });
        repository(fx);
        const wt = linked(fx);
        const [child, sibling] = [path.join(rootOf(fx), DENIED), path.join(rootOf(fx), NEXT)];
        mkdirSync(child);
        link(linkTarget(fx), path.join(child, 'node_modules'));
        mkdirSync(sibling);
        const { at, sites, thrown, reason } = arrange(child, wt);
        let rows: ReclaimRow[] = [];
        throwingAt(at, thrown, sites, () => (rows = sweepWorktrees(deps(fx), { dryRun })));
        const worktreeRow: ReclaimRow = reason === undefined ? { cardId: CARD, path: wt, action: 'skipped', reason: `not a card worktree at ${rootOf(fx)}` } : { cardId: CARD, path: wt, action: dryRun ? 'would remove' : 'removed', reason: `goal ${goalId} was cancelled` };
        const goes = { action: dryRun ? 'would remove' as const : 'removed' as const, reason: MERGED };
        const expected: ReclaimRow[] = [worktreeRow, { cardId: DENIED, path: child, ...(reason === undefined ? goes : { action: 'failed' as const, reason }) }, { cardId: NEXT, path: sibling, ...goes }];
        const byPath = (list: ReclaimRow[]) => [...list].sort((a, b) => a.path.localeCompare(b.path));
        assert.deepEqual(byPath(rows), byPath(expected));
        assert.equal(rows[0]?.cardId, CARD, 'the worktree rows come first, as on the base');
      } finally {
        fx.cleanup();
      }
    });
  }
}

// T0-RECLAIM-ROOT-FOLDERS R3 decision 2: a worktree git lists gets no directory row in every form the root can name it in.

/**
 * A form of the worktree root: the configured root, given the fixture's real directory, and whether the lstat and the real
 * path of the listed worktree throw EACCES in every text the sweep can read them by. `only` names the platforms it runs on.
 */
const rootForms: Array<[string, (real: string) => string, boolean, NodeJS.Platform[]?]> = [
  ['the relative root .', () => '.', true],
  ['the relative root wt', () => 'wt', true],
  ['an absolute root with . and .. segments and a trailing separator', (real) => `${path.join(real, 'wt')}${path.sep}..${path.sep}wt${path.sep}.${path.sep}`, true],
  ['an absolute root written with forward slashes', (real) => path.join(real, 'wt').split(path.sep).join('/'), true],
  ['an absolute root in lower case, on a file system that folds case', (real) => path.join(real, 'wt').toLowerCase(), true, ['win32']],
  ['a root reached through a link, which only the real path matches', (real) => path.join(real, 'wtlink'), false],
];

for (const [name, rootFor, denied, only] of rootForms) {
  for (const dryRun of [false, true]) {
    test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 2: ${name}, ${dryRun ? 'with' : 'without'} dryRun: the listed worktree has its base row alone [R4]`, { skip: only && !only.includes(process.platform) ? `runs on ${only.join(', ')}` : false }, () => {
      const fx = makeFixture();
      const cwd = process.cwd();
      try {
        const goalId = ended(fx, CARD, 'cancelled');
        repository(fx);
        const real = realpathSync.native(fx.tmp);
        const root = rootFor(real);
        const wt = path.join(root === '.' ? real : path.join(real, 'wt'), CARD);
        mkdirSync(path.join(real, 'wt'), { recursive: true });
        if (!denied) link(path.join(real, 'wt'), path.join(real, 'wtlink'));
        git(fx.tmp, ['worktree', 'add', '-q', wt, CARD]);
        process.chdir(real);
        let rows: ReclaimRow[] = [];
        const sweep = (): void => {
          rows = sweepWorktrees(deps(fx, [], { config: { ...fx.config, shipPath: 'github', worktreeRoot: root } }), { dryRun });
        };
        const texts = [...new Set([wt, path.join(root, CARD), path.resolve(root, CARD)])];
        const run = texts.reduce((body, at) => () => throwingAt(at, eacces('lstat', at), [fsSite('lstatSync'), [fs.realpathSync as unknown as Record<string, unknown>, 'native']], body), sweep);
        (denied ? run : sweep)();
        const base: ReclaimRow = denied ? { cardId: CARD, path: wt, action: 'skipped', reason: `not a card worktree at ${root}` } : { cardId: CARD, path: wt, action: dryRun ? 'would remove' : 'removed', reason: `goal ${goalId} was cancelled` };
        assert.deepEqual(rows.filter((r) => r.cardId === CARD), [base]);
        assert.equal(rows[0]?.cardId, CARD, 'the worktree row comes first, as on the base');
      } finally {
        process.chdir(cwd);
        fx.cleanup();
      }
    });
  }
}

test('T0-RECLAIM-ROOT-FOLDERS R3 decision 2: on a file system that keeps case, a directory whose name differs from a listed worktree in case alone gets its row [R1] [R4]', { skip: process.platform === 'win32' || process.platform === 'darwin' ? 'the file system folds case' : false }, () => {
  const fx = makeFixture();
  try {
    const goalId = ended(fx, CARD, 'cancelled');
    repository(fx);
    const wt = linked(fx);
    const twin = path.join(rootOf(fx), CARD.toLowerCase());
    mkdirSync(twin);
    assert.deepEqual(sweepWorktrees(deps(fx), { dryRun: true }), [
      { cardId: CARD, path: wt, action: 'would remove', reason: `goal ${goalId} was cancelled` },
      { cardId: CARD.toLowerCase(), path: twin, action: 'skipped', reason: `no card file for ${CARD.toLowerCase()}` },
    ]);
  } finally {
    fx.cleanup();
  }
});

// T0-RECLAIM-ROOT-FOLDERS R3 decision 3: a listed worktree is matched by the real path of its parent and its own name, never by
// a read of the child, and a name that differs in letter case alone matches only where the file system folds case.

/** Runs `body` while each of `sites` throws `thrown` for every path text `hit` accepts and passes every other call to the real function. */
function throwingWhere(hit: (at: string) => boolean, thrown: unknown, sites: Array<[Record<string, unknown>, string]>, body: () => void): void {
  const real = sites.map(([owner, key]) => owner[key] as (...a: unknown[]) => unknown);
  try {
    sites.forEach(([owner, key], i) => {
      owner[key] = (p: unknown, ...rest: unknown[]) => {
        if (hit(String(p))) throw thrown;
        return real[i]!(p, ...rest);
      };
    });
    syncBuiltinESMExports();
    body();
  } finally {
    sites.forEach(([owner, key], i) => (owner[key] = real[i]));
    syncBuiltinESMExports();
  }
}

const keepsCase = process.platform !== 'win32' && process.platform !== 'darwin';
const realpathSite = (): [Record<string, unknown>, string] => [fs.realpathSync as unknown as Record<string, unknown>, 'native'];
const childReads = (): Array<[Record<string, unknown>, string]> => [fsSite('lstatSync'), fsSite('readdirSync'), realpathSite()];
const enoent = (at: string) => Object.assign(new Error(`ENOENT: no such file or directory, lstat '${at}'`), { code: 'ENOENT' });

/** Whether `at` is `dir` or a path under it, letter case folded where the file system folds it. */
function within(at: string, dir: string): boolean {
  const fold = (p: string) => (keepsCase ? path.resolve(p) : path.resolve(p).toLowerCase());
  return fold(at) === fold(dir) || fold(at).startsWith(fold(dir) + path.sep);
}

for (const dryRun of [false, true]) {
  test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 3 (F2): a root reached through a link, every read of the listed worktree denied, ${dryRun ? 'with' : 'without'} dryRun: the listed worktree has its base row alone [R4]`, () => {
    const fx = makeFixture();
    try {
      ended(fx, CARD, 'cancelled');
      repository(fx);
      const real = realpathSync.native(fx.tmp);
      const root = path.join(real, 'wtlink');
      const wt = path.join(real, 'wt', CARD);
      mkdirSync(path.join(real, 'wt'));
      link(path.join(real, 'wt'), root);
      git(fx.tmp, ['worktree', 'add', '-q', wt, CARD]);
      let rows: ReclaimRow[] = [];
      throwingWhere((at) => within(at, wt) || within(at, path.join(root, CARD)), eacces('lstat', wt), childReads(), () => {
        rows = sweepWorktrees(deps(fx, [], { config: { ...fx.config, shipPath: 'github', worktreeRoot: root } }), { dryRun });
      });
      assert.deepEqual(rows, [{ cardId: CARD, path: wt, action: 'skipped', reason: `not a card worktree at ${root}` }]);
    } finally {
      fx.cleanup();
    }
  });
}

for (const dryRun of [false, true]) {
  test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 3 (F3): a listed worktree whose directory is gone, its name the name of a merged card's directory in other letter case, on a file system that keeps case, ${dryRun ? 'with' : 'without'} dryRun: the directory has its row [R1] [R2]`, () => {
    const fx = makeFixture();
    try {
      repository(fx, [NEXT]);
      writeCard(fx, { id: CARD, title: 'closed', status: 'merged' });
      const stale = path.join(rootOf(fx), CARD.toLowerCase());
      git(fx.tmp, ['worktree', 'add', '-q', stale, NEXT]);
      rmSync(stale, { recursive: true, force: true });
      const dir = path.join(rootOf(fx), CARD);
      mkdirSync(dir);
      let rows: ReclaimRow[] = [];
      // Where the file system folds case the stale text reaches the directory, so its reads answer as on one that keeps case.
      throwingWhere((at) => path.resolve(at) === stale, enoent(stale), [fsSite('lstatSync'), realpathSite()], () => (rows = sweepWorktrees(deps(fx), { dryRun })));
      assert.deepEqual(rows.filter((r) => r.path === dir), [{ cardId: CARD, path: dir, action: dryRun ? 'would remove' : 'removed', reason: MERGED }]);
      assert.equal(existsSync(dir), dryRun);
    } finally {
      fx.cleanup();
    }
  });
}

for (const dryRun of [false, true]) {
  test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 3 (F3): on a file system that keeps case, a listed worktree removed earlier in the sweep, ${dryRun ? 'with' : 'without'} dryRun: its case twin under the root keeps its row [R1] [R3] [R4]`, { skip: keepsCase ? false : 'the file system folds case' }, () => {
    const fx = makeFixture();
    try {
      const goalId = ended(fx, CARD, 'cancelled');
      repository(fx);
      const wt = linked(fx);
      const twin = path.join(rootOf(fx), CARD.toLowerCase());
      mkdirSync(twin);
      assert.deepEqual(sweepWorktrees(deps(fx), { dryRun }), [
        { cardId: CARD, path: wt, action: dryRun ? 'would remove' : 'removed', reason: `goal ${goalId} was cancelled` },
        { cardId: CARD.toLowerCase(), path: twin, action: 'skipped', reason: `no card file for ${CARD.toLowerCase()}` },
      ]);
      assert.equal(existsSync(wt), dryRun);
      assert.ok(existsSync(twin));
    } finally {
      fx.cleanup();
    }
  });
}

for (const denied of [false, true]) {
  for (const dryRun of [false, true]) {
    test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 3 (F3): on a file system that folds case, a listed worktree renamed in letter case alone${denied ? ', every read of it denied' : ''}, ${dryRun ? 'with' : 'without'} dryRun: it gets no directory row [R4]`, { skip: keepsCase ? 'the file system keeps case' : false }, () => {
      const fx = makeFixture();
      try {
        ended(fx, CARD, 'cancelled');
        repository(fx);
        const wt = linked(fx);
        const renamed = path.join(rootOf(fx), CARD.toLowerCase());
        fs.renameSync(wt, renamed);
        let rows: ReclaimRow[] = [];
        const sweep = (): void => {
          rows = sweepWorktrees(deps(fx), { dryRun });
        };
        if (denied) throwingWhere((at) => within(at, renamed), eacces('lstat', renamed), childReads(), sweep);
        else sweep();
        assert.equal(rows.length, 1, JSON.stringify(rows));
        assert.equal(rows[0]?.path, wt);
      } finally {
        fx.cleanup();
      }
    });
  }
}

const elsewhere: Array<[string, (tmp: string) => string, boolean]> = [
  ['whose parent directory is gone', (tmp) => path.join(tmp, 'gone', 'x'), true],
  ['outside the root, its name the name of the directory in other letter case', (tmp) => path.join(tmp, 'elsewhere', CARD.toLowerCase()), false],
];

for (const [name, listedPath, parentGone] of elsewhere) {
  for (const dryRun of [false, true]) {
    test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 3: a listed worktree ${name}, ${dryRun ? 'with' : 'without'} dryRun: a merged card's directory under the root has its row [R1] [R2]`, () => {
      const fx = makeFixture();
      try {
        repository(fx, [NEXT]);
        writeCard(fx, { id: CARD, title: 'closed', status: 'merged' });
        const other = listedPath(realpathSync.native(fx.tmp));
        git(fx.tmp, ['worktree', 'add', '-q', other, NEXT]);
        if (parentGone) rmSync(path.dirname(other), { recursive: true, force: true });
        const dir = path.join(rootOf(fx), CARD);
        mkdirSync(dir);
        const rows = sweepWorktrees(deps(fx), { dryRun });
        assert.deepEqual(rows.filter((r) => r.path === dir), [{ cardId: CARD, path: dir, action: dryRun ? 'would remove' : 'removed', reason: MERGED }]);
      } finally {
        fx.cleanup();
      }
    });
  }
}

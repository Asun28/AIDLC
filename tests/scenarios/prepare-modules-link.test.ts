/** Card T0-PREPARE-MODULES-LINK (issue 1120): an attach stays in PREPARE while git lists an untracked node_modules entry in the worktree, or its status fails. */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { appendFileSync, mkdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards } from './_harness.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { GitProbe } from '../../src/probes/git.ts';
import { resourceKeys } from '../../src/coordination/lease.ts';
import { git } from '../infra/helpers.ts';

const CARD = 'T1-HELLO';
const ERROR = 'git status failed (exit 128): fatal: unable to read index';
const failing = (): GitProbe => Object.assign(new GitProbe(), { status: (): never => { throw new Error(ERROR); } });
const COMMON_ERROR = 'git rev-parse --git-common-dir failed (exit 128): fatal: unable to read the common git directory';
/** A probe whose common-directory read fails after `reads` reads; the worktree decision reads it twice before the check does (an earlier failure is the tool stop of T0-PREPARE-WORKTREE acceptance 3). */
const commonFails = (reads: number): GitProbe => { const probe = new GitProbe(); const read = probe.commonDir.bind(probe); return Object.assign(probe, { commonDir: (cwd: string) => { if (reads-- <= 0) throw new Error(COMMON_ERROR); return read(cwd); } }); };
type Setup = { ignore?: string; tracked?: boolean; link?: boolean; extra?: string; dryRun?: boolean };

/**
 * T1-HELLO in a git repository whose main checkout holds node_modules (committed when `tracked`) and `ignore` in .gitignore.
 * Off dry-run: the first card next, `git worktree add` at its path, the link it names (a junction on win32) unless `link`
 * is false or `tracked`, and `extra` in the worktree. Paths are canonical, as in prepare-worktree.test.ts.
 */
function make(t: TestContext, options: Setup) {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  writeCard(fx, { id: CARD, title: 'say hello' });
  const goal = goalForCards(fx, [CARD]);
  writeFileSync(path.join(fx.tmp, '.gitignore'), `.aidlc/\nwt/\n${options.ignore ?? ''}\n`);
  const mainRoot = realpathSync.native(fx.tmp);
  const modules = path.join(mainRoot, 'node_modules');
  const addModules = () => (mkdirSync(path.join(modules, 'pkg'), { recursive: true }), writeFileSync(path.join(modules, 'pkg', 'index.js'), '1;\n'));
  git(mainRoot, ['init', '-q', '-b', 'main']);
  git(mainRoot, ['config', 'core.quotePath', 'true']);
  if (options.tracked) addModules();
  git(mainRoot, ['add', '-A']);
  git(mainRoot, ['commit', '-q', '-m', 'base']);
  addModules();
  mkdirSync(path.join(mainRoot, 'wt'));
  const worktree = path.join(mainRoot, 'wt', CARD);
  const runner = (probe?: GitProbe) => new CardRunner({ paths: fx.paths, repo: { ...fx.repo, mainRoot, worktreeRoot: mainRoot }, config: { ...fx.config, shipPath: options.dryRun ? 'dry-run' : 'github', worktreeRoot: path.join(mainRoot, 'wt') }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, ...(probe ? { git: probe } : {}) });
  const run = () => fx.store.getCardRun(goal.id, CARD) ?? fx.controller.ensureCardRun(fx.goal(goal.id), CARD);
  const next = (probe?: GitProbe) => runner(probe).next(fx.goal(goal.id), fx.card(CARD), run());
  if (!options.dryRun) {
    assert.equal(next().directive.kind, 'prepare');
    git(mainRoot, ['worktree', 'add', '-q', '-b', CARD, worktree]);
    if (options.link ?? !options.tracked) symlinkSync(modules, path.join(worktree, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    if (options.extra) writeFileSync(path.join(worktree, options.extra), '1;\n');
  }
  const attempt = () => runner().recordAttempt(fx.goal(goal.id), fx.card(CARD), run(), { outcome: 'success', dodReceipt: 'dod: exit 0', redReceipt: 'red:1' });
  return { fx, exclude: path.join(mainRoot, '.git', 'info', 'exclude'), next, attempt, run, worktree };
}

/** A `prepare` directive with action attach, the run in `state` with a worktree path only in BUILD, and `parts` in the narration. */
function attach(r: ReturnType<ReturnType<typeof make>['next']>, state: 'PREPARE' | 'BUILD', ...parts: string[]): void {
  assert.deepEqual([r.directive.kind, r.directive.kind === 'prepare' && r.directive.action, r.run.state, Boolean(r.run.worktree)], ['prepare', 'attach', state, state === 'BUILD'], r.directive.narration);
  for (const part of parts) assert.ok(r.directive.narration.includes(part), `the narration names ${part}: ${r.directive.narration}`);
}

test('T0-PREPARE-MODULES-LINK acceptance 1: with no ignore rule a failed git status or common-directory read, then the link, keep the run in PREPARE; with /node_modules in info/exclude it attaches [R1] [R3] [R4]', (t) => {
  const { exclude, next } = make(t, {});
  attach(next(failing()), 'PREPARE', ERROR, `aidlc card next ${CARD}`);
  attach(next(commonFails(2)), 'PREPARE', COMMON_ERROR, `aidlc card next ${CARD}`);
  attach(next(), 'PREPARE', '`/node_modules`', exclude, process.platform === 'win32' ? 'node_modules/pkg/index.js' : 'node_modules', `aidlc card next ${CARD}`);
  attach(next(), 'PREPARE', '`/node_modules`');
  appendFileSync(exclude, '/node_modules\n');
  attach(next(), 'BUILD');
  assert.equal(next().directive.kind, 'build');
});

test('T0-PREPARE-MODULES-LINK acceptance 2: a rule git applies and a tracked node_modules attach; node_modules/ misses a symbolic link, a quoted untracked name under a tracked node_modules holds, and the narration names three entries [R1] [R2] [R3]', (t) => {
  const cases: [Setup, boolean][] = [[{ ignore: '/node_modules' }, false], [{ ignore: 'node_modules' }, false], [{ ignore: 'node_modules/' }, process.platform !== 'win32'], [{ tracked: true }, false], [{ tracked: true, extra: 'node_modules/caf\u00e9.js' }, true], [{ link: false, extra: 'node_modules' }, true], [{ ignore: '/node_modules', extra: 'node_modules.txt' }, false]];
  for (const [options, holds] of cases) attach(make(t, options).next(), holds ? 'PREPARE' : 'BUILD', ...(holds ? ['node_modules', '`/node_modules`'] : []));
  // The narration names the count and the first three entries, in git's order, and marks more with `...` [R3].
  const { next, worktree } = make(t, { tracked: true });
  for (const name of ['a', 'b', 'c']) writeFileSync(path.join(worktree, 'node_modules', `${name}.js`), '1;\n');
  attach(next(), 'PREPARE', '3 untracked node_modules entries (node_modules/a.js, node_modules/b.js, node_modules/c.js)');
  writeFileSync(path.join(worktree, 'node_modules', 'd.js'), '1;\n');
  attach(next(), 'PREPARE', '4 untracked node_modules entries (node_modules/a.js, node_modules/b.js, node_modules/c.js, ...)');
});

test('T0-PREPARE-MODULES-LINK acceptance 3: an untracked file outside node_modules attaches, and the success attempt still refuses it [R2] [R5]', (t) => {
  const { next, attempt } = make(t, { ignore: '/node_modules', extra: 'notes.txt' });
  attach(next(), 'BUILD');
  assert.equal(next().directive.kind, 'build');
  assert.throws(attempt, (e: Error) => e.message.includes('?? notes.txt') && e.message.includes('nothing was recorded') && !e.message.includes('node_modules'));
});

test('T0-PREPARE-MODULES-LINK acceptance 4: on the dry-run ship path an attach after the lease was released selects BUILD and reads no git status [R5]', (t) => {
  const { fx, next, run } = make(t, { dryRun: true });
  assert.equal(next().run.state, 'BUILD');
  fx.leases.release(resourceKeys.card(fx.repo.key, CARD), run().ownerGeneration!);
  attach(next(failing()), 'BUILD');
});

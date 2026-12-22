import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture, writeCard, goalForCards, candidateShaFor, T0, type Fixture } from './_harness.ts';
import { withCardStatus } from '../../src/artifacts/card.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { Journal } from '../../src/state/journal.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { EvidenceStore } from '../../src/audit/manifest.ts';
import { runSync, type SyncRunner } from '../../src/probes/exec.ts';
import { GitProbe, GitProbeError } from '../../src/probes/git.ts';
import { cleanup, git } from '../infra/helpers.ts';
import { changelogSince010 } from '../infra/changelog.ts';
import { tmpDir } from '../infra/helpers.ts';
import { leftoverReason } from '../../src/loop/worktree-reclaim.ts';

// T0-CLOSE-CLEANUP-2: `aidlc card close` does the cleanup and metadata steps it records. The card reaches CLOSE on the
// dry-run path of the harness; the closing runner is on a real path over a real repository, so git does the refusing.

const CARD = 'T0-CLOSING';
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));
const TRACKED = 'tracked.txt';

/** The card driven to CLOSE: merge verified, all seven closure steps missing. */
function atClose(fx: Fixture) {
  writeCard(fx, { id: CARD, title: 'closes for real' });
  const goal = goalForCards(fx, [CARD]);
  const runner = fx.runner();
  const card = fx.card(CARD);
  let r = runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), CARD));
  r = runner.next(fx.goal(goal.id), card, r.run);
  assert.equal(r.directive.kind, 'build');
  const built = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:ok', redReceipt: 'red:ok', candidateSha: candidateShaFor(CARD) });
  r = runner.next(fx.goal(goal.id), card, built);
  assert.equal(r.directive.kind, 'close', r.directive.narration);
  return { goalId: goal.id, card, run: r.run };
}

/** A real repository at `fx.tmp` holding the card file, with the card branch off `main`. */
function repository(fx: Fixture): void {
  writeFileSync(path.join(fx.tmp, '.gitignore'), '.aidlc/\n.review/\nwt/\nelsewhere/\n');
  writeFileSync(path.join(fx.tmp, TRACKED), 'base\n');
  git(fx.tmp, ['init', '-q', '-b', 'main']);
  git(fx.tmp, ['add', '-A']);
  git(fx.tmp, ['commit', '-q', '-m', 'base']);
  git(fx.tmp, ['branch', CARD]);
}

/** Git prints long paths and the fixture's temporary directory can be a short one, so the root the runner holds is canonical. */
function worktreeRootOf(fx: Fixture): string {
  mkdirSync(path.join(fx.tmp, 'wt'), { recursive: true });
  return realpathSync.native(path.join(fx.tmp, 'wt'));
}

/** The card's worktree with one verdict under `.review/`. */
function worktree(fx: Fixture): string {
  const dir = path.join(worktreeRootOf(fx), CARD);
  git(fx.tmp, ['worktree', 'add', '-q', dir, CARD]);
  mkdirSync(path.join(dir, '.review', 'nested'), { recursive: true });
  writeFileSync(path.join(dir, '.review', 'a.json'), '{"verdict":"pass"}\n');
  writeFileSync(path.join(dir, '.review', 'nested', 'skipped.json'), '{}\n');
  return dir;
}

/** The closing runner, on a real ship path unless the test says otherwise, recording each command. */
function closingRunner(fx: Fixture, calls: string[][], shipPath: 'github' | 'dry-run' = 'github', runSync: SyncRunner = passThrough): CardRunner {
  const runner: SyncRunner = (command, args, options) => {
    calls.push([command, ...args]);
    return runSync(command, args, options);
  };
  return new CardRunner({
    paths: fx.paths,
    repo: { ...fx.repo, isGit: true },
    config: { ...fx.config, shipPath, worktreeRoot: shipPath === 'github' ? worktreeRootOf(fx) : fx.config.worktreeRoot },
    store: fx.store,
    leases: fx.leases,
    queue: fx.queue,
    ops: fx.ops,
    shipPath: new DryRunShipPath(['merged']),
    runner,
    now: fx.now,
  });
}

function stored(fx: Fixture, goalId: string) {
  const run = fx.store.getCardRun(goalId, CARD);
  assert.ok(run, 'the run is stored');
  return run;
}

function listed(fx: Fixture): string {
  return git(fx.tmp, ['worktree', 'list', '--porcelain']);
}

function flat(file: string): string {
  return readFileSync(path.resolve(file), 'utf8').replace(/\s+/g, ' ');
}

test('T0-CLOSE-CLEANUP-2 acceptance 1: cleanup copies .review/ into the evidence tree, then removes the worktree and leaves the branch [R1]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    const marked = closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true });
    assert.equal(marked.closure.cleanup, true);
    assert.equal(existsSync(dir), false, 'the directory is gone');
    assert.doesNotMatch(listed(fx), new RegExp(`refs/heads/${CARD}`), 'git lists no worktree of the branch');
    assert.ok(git(fx.tmp, ['rev-parse', '--verify', `refs/heads/${CARD}`]), 'the branch stays');
    const kept = path.join(fx.paths.evidence, goalId, 'review', CARD);
    assert.equal(readFileSync(path.join(kept, 'a.json'), 'utf8'), '{"verdict":"pass"}\n');
    assert.deepEqual(readdirSync(kept), ['a.json'], 'only files directly under .review/ are copied');
  } finally {
    fx.cleanup();
  }
});

for (const [kind, change, undo] of [
  ['a modified tracked file', (dir: string) => writeFileSync(path.join(dir, TRACKED), 'changed\n'), (dir: string) => git(dir, ['checkout', '--', TRACKED])],
  ['an untracked file', (dir: string) => writeFileSync(path.join(dir, 'new.txt'), 'new\n'), (dir: string) => rmSync(path.join(dir, 'new.txt'))],
] as const) {
  test(`T0-CLOSE-CLEANUP-2 acceptance 2: ${kind} refuses the removal, the other flags stay recorded, and the same call completes once it is gone [R2]`, () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      const dir = worktree(fx);
      change(dir);
      const runner = closingRunner(fx, []);
      assert.throws(() => runner.markClosure(fx.goal(goalId), card, run, { cleanup: true, docSync: true }), /worktree remove[\s\S]*modified or untracked/);
      assert.equal(stored(fx, goalId).closure.cleanup, false);
      assert.equal(stored(fx, goalId).closure.docSync, true, 'the other flag is recorded');
      assert.equal(existsSync(path.join(dir, TRACKED)), true, 'the worktree stays');
      const refused = fx.events(goalId).filter((e) => e.type === 'EVIDENCE_RETAINED' && e.cardId === CARD).at(-1);
      assert.match(String(refused?.data['closureFailures']), /cleanup: /, 'the journal names the failed step');
      undo(dir);
      const marked = runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { cleanup: true });
      assert.equal(marked.closure.cleanup, true);
      assert.equal(existsSync(dir), false);
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-CLOSE-CLEANUP-2 acceptance 3: a copy that fails leaves the worktree, and a sealed manifest is no failure [R1] [R2]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    const evidence = new EvidenceStore(fx.paths.evidence, goalId);
    evidence.seal(evidence.load(goalId, 1, 1, T0), { journalHead: 'head', journalEvents: 1, now: T0 });
    const sealed = readFileSync(evidence.manifestFile(), 'utf8');
    const taken = path.join(evidence.dir, 'review');
    writeFileSync(taken, 'a file where the copies go\n');
    const calls: string[][] = [];
    const runner = closingRunner(fx, calls);
    assert.throws(() => runner.markClosure(fx.goal(goalId), card, run, { cleanup: true }), /cleanup: /);
    assert.equal(stored(fx, goalId).closure.cleanup, false);
    assert.equal(existsSync(path.join(dir, '.review', 'a.json')), true, 'the verdict stays with its worktree');
    assert.equal(calls.some((c) => c.includes('remove')), false, 'nothing is removed before the copy holds');
    rmSync(taken);
    assert.equal(runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { cleanup: true }).closure.cleanup, true);
    assert.equal(readFileSync(evidence.manifestFile(), 'utf8'), sealed, 'the step leaves the manifest alone');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 4: a branch without a worktree records the step and removes nothing, twice [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const calls: string[][] = [];
    const runner = closingRunner(fx, calls);
    assert.equal(runner.markClosure(fx.goal(goalId), card, run, { cleanup: true }).closure.cleanup, true);
    assert.equal(runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { cleanup: true }).closure.cleanup, true);
    assert.equal(calls.some((c) => c.includes('remove')), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 5: a worktree of the branch at another path is refused and stays [R4]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const elsewhere = path.join(fx.tmp, 'elsewhere', CARD);
    git(fx.tmp, ['worktree', 'add', '-q', elsewhere, CARD]);
    assert.throws(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }), /expected/);
    assert.equal(stored(fx, goalId).closure.cleanup, false);
    assert.equal(existsSync(path.join(elsewhere, TRACKED)), true);
    assert.match(listed(fx), new RegExp(`refs/heads/${CARD}`));
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 6: metadata sets the status value and no other byte [R5]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    const before = readFileSync(file, 'utf8').replace(/\r?\n/g, '\r\n').replace(/^status: todo\r$/m, 'status:  todo   # todo | merged\r');
    writeFileSync(file, before, 'utf8');
    const marked = closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { metadata: true });
    assert.equal(marked.closure.metadata, true);
    assert.equal(readFileSync(file, 'utf8'), before.replace('status:  todo   #', 'status:  merged   #'));
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 6: a file already merged is not written [R5]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    writeFileSync(file, readFileSync(file, 'utf8').replace(/^status: .*$/m, 'status: merged'), 'utf8');
    const old = new Date('2020-01-02T03:04:05Z');
    utimesSync(file, old, old);
    closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { metadata: true });
    assert.equal(statSync(file).mtime.toISOString(), old.toISOString());
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 6: a missing card file leaves the flag false and names the path [R5] [R2]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    rmSync(path.join(fx.cardsDir, `${CARD}.md`));
    assert.throws(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { metadata: true, findings: true }), new RegExp(`metadata: .*${CARD}\\.md`));
    assert.equal(stored(fx, goalId).closure.metadata, false);
    assert.equal(stored(fx, goalId).closure.findings, true);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 9: a detached checkout at the expected path is refused, and stays [R4]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    git(dir, ['checkout', '-q', '--detach']);
    assert.throws(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }), /git lists no worktree/);
    assert.equal(stored(fx, goalId).closure.cleanup, false);
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 9: a status key with a space before its colon is written as the parser reads it [R5]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    const before = readFileSync(file, 'utf8').replace(/^status: todo$/m, 'status : todo');
    writeFileSync(file, before, 'utf8');
    closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { metadata: true });
    assert.equal(readFileSync(file, 'utf8'), before.replace('status : todo', 'status : merged'));
  } finally {
    fx.cleanup();
  }
});

/** Whether the directory tells two names apart by case, which the mount decides and the platform does not. */
function caseSensitive(dir: string): boolean {
  const probe = path.join(dir, 'CaseProbe');
  writeFileSync(probe, '');
  const sensitive = !existsSync(path.join(dir, 'caseprobe'));
  rmSync(probe);
  return sensitive;
}

test('T0-CLOSE-CLEANUP-2 acceptance 9: a nonbreaking space the parser trims around the value stays, and a value that says merged is not written [R5]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    const before = readFileSync(file, 'utf8').replace(/^status: todo$/m, 'status:\u00a0todo\u00a0 # held');
    writeFileSync(file, before, 'utf8');
    const runner = closingRunner(fx, []);
    const marked = runner.markClosure(fx.goal(goalId), card, run, { metadata: true });
    const after = before.replace('\u00a0todo', '\u00a0merged');
    assert.equal(readFileSync(file, 'utf8'), after);
    const old = new Date('2020-01-02T03:04:05Z');
    utimesSync(file, old, old);
    runner.markClosure(fx.goal(goalId), card, marked, { metadata: true });
    assert.equal(statSync(file).mtime.toISOString(), old.toISOString());
    assert.equal(readFileSync(file, 'utf8'), after);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 13: a card whose step removed the worktree reaches DONE [R1]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    retained(fx, goalId, { cardId: CARD });
    const runner = closingRunner(fx, []);
    const marked = runner.markClosure(fx.goal(goalId), card, run, { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, followups: true });
    assert.equal(existsSync(dir), false);
    const recorded = runner.markClosure(fx.goal(goalId), card, marked, { lessons: true }, { skipped: 'nothing to record' });
    assert.equal(runner.next(fx.goal(goalId), card, recorded).directive.kind, 'done');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 10: a worktree whose path differs from the expected one by case alone is refused [R4]', (t) => {
  const fx = makeFixture();
  try {
    if (!caseSensitive(fx.tmp)) return t.skip('this filesystem folds case');
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const other = path.join(fx.tmp, 'WT', CARD);
    git(fx.tmp, ['worktree', 'add', '-q', other, CARD]);
    assert.throws(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }), /expected/);
    assert.equal(stored(fx, goalId).closure.cleanup, false);
    assert.equal(existsSync(path.join(other, TRACKED)), true);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 11: a step that succeeded earlier and fails now records false [R2] [R5]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const runner = closingRunner(fx, []);
    const marked = runner.markClosure(fx.goal(goalId), card, run, { metadata: true, cleanup: true });
    assert.equal(marked.closure.metadata, true);
    assert.equal(marked.closure.cleanup, true);
    rmSync(path.join(fx.cardsDir, `${CARD}.md`));
    mkdirSync(path.join(worktreeRootOf(fx), CARD));
    writeFileSync(path.join(worktreeRootOf(fx), CARD, 'left.txt'), 'left\n');
    assert.throws(() => runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { metadata: true, cleanup: true }), /cleanup: [\s\S]*metadata: /);
    assert.equal(stored(fx, goalId).closure.metadata, false);
    assert.equal(stored(fx, goalId).closure.cleanup, false);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 12: two files whose copies reach one destination are refused, and both stay [R1] [R2]', (t) => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    const kept = path.join(fx.paths.evidence, goalId, 'review', CARD);
    mkdirSync(kept, { recursive: true });
    writeFileSync(path.join(kept, 'first.json'), '');
    try {
      symlinkSync(path.join(kept, 'first.json'), path.join(kept, 'second.json'));
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code ?? '';
      if (['EPERM', 'EACCES', 'ENOTSUP', 'ENOSYS'].includes(code)) return t.skip(`no symbolic link here: ${code}`);
      throw err;
    }
    writeFileSync(path.join(dir, '.review', 'first.json'), 'first\n');
    writeFileSync(path.join(dir, '.review', 'second.json'), 'second\n');
    assert.throws(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }), /differs/);
    assert.equal(stored(fx, goalId).closure.cleanup, false);
    assert.equal(readFileSync(path.join(dir, '.review', 'first.json'), 'utf8'), 'first\n');
    assert.equal(readFileSync(path.join(dir, '.review', 'second.json'), 'utf8'), 'second\n');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 6: a card file with no status in its front matter fails the step and stays as it is [R5] [R2]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    const before = `${readFileSync(file, 'utf8').replace(/^status: .*\n/m, '')}\nstatus: body text, not the key\n`;
    writeFileSync(file, before, 'utf8');
    assert.throws(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { metadata: true }), /metadata: the card has no status/);
    assert.equal(stored(fx, goalId).closure.metadata, false);
    assert.equal(readFileSync(file, 'utf8'), before);
    assert.throws(() => withCardStatus('---\nid: x\nstatus:\n---\n', 'merged'), /no status/, 'an empty value is no status');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 14: a failed step lowers its flag when the journal fails too, and the message names both causes [R2]', (t) => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const runner = closingRunner(fx, []);
    assert.equal(runner.markClosure(fx.goal(goalId), card, run, { cleanup: true }).closure.cleanup, true);
    mkdirSync(path.join(worktreeRootOf(fx), CARD));
    writeFileSync(path.join(worktreeRootOf(fx), CARD, 'left.txt'), 'left\n');
    const append = t.mock.method(Journal.prototype, 'append', () => {
      throw new Error('EIO: injected');
    });
    assert.throws(() => runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { cleanup: true, docSync: true }), /cleanup: [\s\S]*journal: EIO: injected/);
    append.mock.restore();
    assert.equal(stored(fx, goalId).closure.cleanup, false);
    assert.equal(stored(fx, goalId).closure.docSync, false, 'no flag rises without its journal event');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 7: the dry-run path runs no git and writes no file [R6]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    const before = readFileSync(file, 'utf8');
    const calls: string[][] = [];
    const marked = closingRunner(fx, calls, 'dry-run').markClosure(fx.goal(goalId), card, run, { metadata: true, cleanup: true });
    assert.equal(marked.closure.metadata, true);
    assert.equal(marked.closure.cleanup, true);
    assert.equal(calls.filter((c) => c[0] === 'git').length, 0);
    assert.equal(readFileSync(file, 'utf8'), before);
  } finally {
    fx.cleanup();
  }
});

/** One file retained in the goal manifest; the path returned is the stored copy. */
function retained(fx: Fixture, goalId: string, input: { cardId?: string; kind?: string; id?: string } = {}): string {
  const evidence = new EvidenceStore(fx.paths.evidence, goalId);
  const id = input.id ?? 'verdict.json';
  evidence.retain(evidence.load(goalId, 1, 1, T0), { id, kind: input.kind ?? 'review-verdict', content: '{"verdict":"pass"}\n', cardId: input.cardId });
  return path.join(evidence.dir, id);
}

/** The message of the throw the action must make. */
function refusal(action: () => unknown): string {
  try {
    action();
  } catch (err) {
    return (err as Error).message;
  }
  return assert.fail('the call throws');
}

/** Every file under the directory with its bytes, so a read-only step is checked by content. */
function snapshot(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .sort()
    .map((name) => (statSync(path.join(dir, name)).isFile() ? name + ':' + readFileSync(path.join(dir, name), 'hex') : name));
}

/** The stored run with one passing decision that names the verdict file. */
function withVerdict(fx: Fixture, goalId: string, verdictRef: string) {
  const run = stored(fx, goalId);
  return fx.store.saveCardRun({ ...run, review: { ...run.review, invocations: [{ invocationId: 'r3:one', candidateDigest: 'digest', base: 'main', policyVersion: 'REVIEW.md@2', reviewer: 'codex', requestedAt: T0, outcome: 'pass', verdictRef }] } });
}

test('T0-CLOSE-EVIDENCE-CHECK acceptance 1: evidence retain stores the card of --card, and no card without it [R1]', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: CARD, title: 'closes for real' });
    const goal = goalForCards(fx, [CARD]);
    const retain = (...args: string[]) => spawnSync(process.execPath, [MAIN, 'evidence', 'retain', '--goal', goal.id, '--kind', 'other', '--content', 'kept', ...args, '--json'], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root }, encoding: 'utf8', timeout: 60_000 });
    const bound = retain('--id', 'bound', '--card', CARD);
    assert.equal(bound.status, 0, bound.stderr);
    const free = retain('--id', 'free');
    assert.equal(free.status, 0, free.stderr);
    const entries = new EvidenceStore(fx.paths.evidence, goal.id).load(goal.id, 1, 1, T0).entries;
    assert.equal(entries.find((e) => e.id === 'bound')?.cardId, CARD);
    assert.equal(entries.find((e) => e.id === 'free')?.cardId, undefined);
  } finally {
    fx.cleanup();
  }
});

for (const kind of ['review-verdict', 'other']) {
  test('T0-CLOSE-EVIDENCE-CHECK acceptance 2: an intact entry of kind ' + kind + ' retained for the card records the flag [R2]', () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      retained(fx, goalId, { cardId: CARD, kind });
      assert.equal(closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { evidence: true }).closure.evidence, true);
    } finally {
      fx.cleanup();
    }
  });
}

const nothingForTheCard: Array<[string, (fx: Fixture, goalId: string) => unknown]> = [
  ['no manifest', () => undefined],
  ['an entry for another card', (fx, goalId) => retained(fx, goalId, { cardId: 'T0-OTHER' })],
  ['an entry for a card whose id has this one as a prefix', (fx, goalId) => retained(fx, goalId, { cardId: CARD + '-2' })],
  ['an entry with no card', (fx, goalId) => retained(fx, goalId)],
];

for (const [name, arrange] of nothingForTheCard) {
  test('T0-CLOSE-EVIDENCE-CHECK acceptance 3: ' + name + ' fails the check with the retain command [R2] [R3]', () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      arrange(fx, goalId);
      const message = refusal(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { evidence: true }));
      assert.match(message, /^evidence: /);
      assert.ok(message.includes('aidlc evidence retain --goal ' + goalId + ' --card ' + CARD), message);
      assert.equal(stored(fx, goalId).closure.evidence, false);
    } finally {
      fx.cleanup();
    }
  });
}

const damaged: Array<[string, (file: string, manifest: string) => void, RegExp]> = [
  ['a retained file that is gone', (file) => rmSync(file), /missing or altered/],
  ['a retained file that changed', (file) => writeFileSync(file, 'changed\n'), /missing or altered/],
];

for (const [name, damage, expected] of damaged) {
  test('T0-CLOSE-EVIDENCE-CHECK acceptance 4: ' + name + ' fails the check [R2] [R3]', () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      const file = retained(fx, goalId, { cardId: CARD });
      damage(file, new EvidenceStore(fx.paths.evidence, goalId).manifestFile());
      assert.match(refusal(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { evidence: true })), expected);
      assert.equal(stored(fx, goalId).closure.evidence, false);
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-CLOSE-EVIDENCE-CHECK acceptance 4: a manifest that does not parse names its cause, the restore and the retain command [R2] [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const manifest = new EvidenceStore(fx.paths.evidence, goalId);
    mkdirSync(manifest.dir, { recursive: true });
    writeFileSync(manifest.manifestFile(), '{');
    const message = refusal(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { evidence: true }));
    assert.match(message, /^evidence: the manifest of .* cannot be read, so restore it first \(.*JSON.*\); run aidlc evidence retain /);
    assert.ok(message.includes('--goal ' + goalId + ' --card ' + CARD), message);
    assert.equal(stored(fx, goalId).closure.evidence, false);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 4: an entry whose path cannot be read is not intact, and an intact entry beside it passes [R2]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const unreadable = retained(fx, goalId, { cardId: CARD, id: 'first.json' });
    rmSync(unreadable);
    mkdirSync(unreadable);
    const runner = closingRunner(fx, []);
    assert.match(refusal(() => runner.markClosure(fx.goal(goalId), card, run, { evidence: true })), /missing or altered/);
    assert.equal(stored(fx, goalId).closure.evidence, false);
    retained(fx, goalId, { cardId: CARD, id: 'second.json' });
    assert.equal(runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { evidence: true }).closure.evidence, true);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 5: a flag recorded true goes false when the retained file is lost [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const file = retained(fx, goalId, { cardId: CARD });
    const runner = closingRunner(fx, []);
    assert.equal(runner.markClosure(fx.goal(goalId), card, run, { evidence: true }).closure.evidence, true);
    rmSync(file);
    assert.match(refusal(() => runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { evidence: true })), /^evidence: /);
    assert.equal(stored(fx, goalId).closure.evidence, false);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 6: the message names the verdict where it exists, and <file> where it does not [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    const verdict = path.join(dir, '.review', 'a.json');
    const runner = closingRunner(fx, []);
    const inWorktree = refusal(() => runner.markClosure(fx.goal(goalId), card, withVerdict(fx, goalId, verdict), { evidence: true }));
    assert.ok(inWorktree.includes('--file "' + verdict + '"'), inWorktree);
    runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { cleanup: true });
    const copy = path.join(fx.paths.evidence, goalId, 'review', CARD, 'a.json');
    const inEvidence = refusal(() => runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { evidence: true }));
    assert.ok(inEvidence.includes('--file "' + copy + '"'), inEvidence);
    rmSync(copy);
    assert.ok(refusal(() => runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { evidence: true })).includes('--file <file>'));
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 7: a failed check keeps the other flags, and the same call completes once a file is retained [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const runner = closingRunner(fx, []);
    assert.match(refusal(() => runner.markClosure(fx.goal(goalId), card, run, { evidence: true, docSync: true })), /^evidence: /);
    assert.equal(stored(fx, goalId).closure.docSync, true);
    assert.equal(stored(fx, goalId).closure.evidence, false);
    retained(fx, goalId, { cardId: CARD });
    assert.equal(runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { evidence: true, docSync: true }).closure.evidence, true);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 8: a failed check leaves the worktree and the recorded cleanup flag [R4]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    const calls: string[][] = [];
    assert.match(refusal(() => closingRunner(fx, calls).markClosure(fx.goal(goalId), card, run, { evidence: true, cleanup: true })), /^evidence: /);
    assert.equal(existsSync(path.join(dir, TRACKED)), true);
    assert.equal(calls.some((c) => c.includes('remove')), false, 'the removal waits for the evidence step');
    assert.equal(stored(fx, goalId).closure.cleanup, false);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 8: a failed check leaves an earlier true cleanup flag, because the step did not run [R4]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const runner = closingRunner(fx, []);
    assert.equal(runner.markClosure(fx.goal(goalId), card, run, { cleanup: true }).closure.cleanup, true);
    mkdirSync(path.join(worktreeRootOf(fx), CARD));
    assert.match(refusal(() => runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { evidence: true, cleanup: true })), /^evidence: [^;]*; run /);
    assert.equal(stored(fx, goalId).closure.cleanup, true);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 9: the check writes nothing, passing or failing, and passes with the worktree gone [R5]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    worktree(fx);
    const runner = closingRunner(fx, []);
    const cleaned = runner.markClosure(fx.goal(goalId), card, run, { cleanup: true });
    retained(fx, goalId, { cardId: 'T0-OTHER' });
    const evidence = new EvidenceStore(fx.paths.evidence, goalId).dir;
    const before = snapshot(evidence);
    refusal(() => runner.markClosure(fx.goal(goalId), card, cleaned, { evidence: true }));
    assert.deepEqual(snapshot(evidence), before, 'a failing check writes nothing');
    retained(fx, goalId, { cardId: CARD, id: 'second.json' });
    const held = snapshot(evidence);
    assert.equal(runner.markClosure(fx.goal(goalId), card, stored(fx, goalId), { evidence: true }).closure.evidence, true);
    assert.deepEqual(snapshot(evidence), held, 'a passing check writes nothing');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 10: the dry-run path records the flag with no manifest [R6]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    assert.equal(closingRunner(fx, [], 'dry-run').markClosure(fx.goal(goalId), card, run, { evidence: true }).closure.evidence, true);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-EVIDENCE-CHECK acceptance 11: the guide, the architecture note, both card-loop copies, the close directive and the changelog state the check [R7]', () => {
  const check = '`card close --evidence` checks that the goal manifest holds an intact file retained with `aidlc evidence retain --card <id>`, and any kind counts.';
  for (const doc of ['docs/OPERATIONS.md', 'docs/ARCHITECTURE.md']) assert.ok(flat(doc).includes(check), doc + ' holds the sentence');
  assert.ok(flat('docs/OPERATIONS.md').includes('a manifest sealed before the card closes refuses a new entry, so a card with nothing retained keeps `closure.evidence` false; `aidlc goal cancel` ends the goal and the merge stands.'), 'the guide states the limit');
  assert.equal(flat('docs/OPERATIONS.md').includes('and `--evidence` record a step done by hand'), false);
  for (const copy of ['.claude/skills/aidlc-loop/card-loop.md', 'templates/claude/skills/aidlc-loop/card-loop.md']) {
    const retain = flat(copy).indexOf('aidlc evidence retain --card');
    assert.ok(retain >= 0, copy + ' names the option');
    assert.ok(flat(copy).indexOf('card close --all') > retain, copy + ' puts the removal after the evidence step');
    assert.ok(Buffer.byteLength(readFileSync(path.resolve(copy), 'utf8'), 'utf8') <= 6500, copy + ' stays under the cap');
  }
  const unreleased = changelogSince010(readFileSync(path.resolve('CHANGELOG.md'), 'utf8'));
  assert.match(unreleased ?? '', /T0-CLOSE-EVIDENCE-CHECK/);
  const fx = makeFixture();
  try {
    const { goalId, run } = atClose(fx);
    const directive = closingRunner(fx, [], 'dry-run').next(fx.goal(goalId), fx.card(CARD), run).directive;
    assert.ok(directive.narration.includes('aidlc evidence retain --card ' + CARD), directive.narration);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-CLEANUP-2 acceptance 8: the guide, the architecture note, both card-loop copies, the close directive and the changelog say what the steps do [R7]', () => {
  const sentence = '`card close --cleanup` and `--metadata` do the step and record it: cleanup copies `.review/` into the evidence tree and removes the worktree, metadata writes `status: merged` in the main checkout, and the session commits that file on main.';
  for (const doc of ['docs/OPERATIONS.md', 'docs/ARCHITECTURE.md']) assert.ok(flat(doc).includes(sentence), `${doc} holds the sentence`);
  const order = 'un `--cleanup` or `--all` after the doc_sync, findings and evidence steps, because it removes the worktree that holds `.review/`.';
  assert.ok(flat('docs/OPERATIONS.md').includes(order), 'the guide states the order');
  assert.ok(flat('docs/OPERATIONS.md').includes('A card file in neither card directory stops `card close` at load, like every `card` command, so no step runs and the flags stay as recorded; restore the file and run the step again.'), 'the guide states the limit');
  for (const copy of ['.claude/skills/aidlc-loop/card-loop.md', 'templates/claude/skills/aidlc-loop/card-loop.md']) {
    const retain = flat(copy).indexOf('aidlc evidence retain');
    assert.ok(retain >= 0, `${copy} names the evidence step`);
    assert.ok(flat(copy).indexOf('card close --all') > retain, `${copy} puts the removal after the evidence step`);
    assert.ok(Buffer.byteLength(readFileSync(path.resolve(copy), 'utf8'), 'utf8') <= 6500, `${copy} stays under the cap`);
  }
  const unreleased = changelogSince010(readFileSync(path.resolve('CHANGELOG.md'), 'utf8'));
  assert.match(unreleased ?? '', /T0-CLOSE-CLEANUP-2/);
  const fx = makeFixture();
  try {
    const { goalId, run } = atClose(fx);
    const directive = closingRunner(fx, [], 'dry-run').next(fx.goal(goalId), fx.card(CARD), run).directive;
    assert.match(directive.narration, /`--cleanup` and `--metadata` do their step/);
    assert.ok(directive.narration.includes(order), 'the directive states the order');
  } finally {
    fx.cleanup();
  }
});

test('T0-AUDIT-BINDING: the closure failure names --candidate with the digest of the last passing decision, else <digest>', (t) => {
  const invocation = (outcome: 'pass' | 'block', candidateDigest: string, n: number) => ({ invocationId: `r3:${n}`, candidateDigest, base: 'main', policyVersion: 'REVIEW.md@2', reviewer: 'codex', requestedAt: T0, outcome });
  const rows: Array<[string, Array<['pass' | 'block', string]>, string]> = [
    ['one pass', [['pass', 'd1']], 'd1'],
    ['a pass, then a block', [['pass', 'd1'], ['block', 'd2']], 'd1'],
    ['two passes', [['pass', 'd1'], ['pass', 'd2']], 'd2'],
    ['one block', [['block', 'd2']], '<digest>'],
    ['no decision', [], '<digest>'],
  ];
  for (const [name, decisions, candidate] of rows) {
    const fx = makeFixture();
    t.after(() => cleanup(fx.tmp));
    const { goalId, card } = atClose(fx);
    const run = stored(fx, goalId);
    const saved = fx.store.saveCardRun({ ...run, review: { ...run.review, invocations: decisions.map(([outcome, digest], i) => invocation(outcome, digest, i)) } });
    const message = refusal(() => closingRunner(fx, [], 'github').markClosure(fx.goal(goalId), card, saved, { evidence: true }));
    assert.ok(message.endsWith(` --candidate ${candidate}`), `${name}: ${message}`);
    const retain = `run aidlc evidence retain --goal ${goalId} --card ${CARD} --id ${CARD}.verdict --kind review-verdict --file `;
    assert.ok(message.includes(retain) && message.indexOf(retain) < message.lastIndexOf(' --candidate '), `${name}: ${message}`);
  }
});

test('T0-AUDIT-BINDING: the close narration and both card-loop copies name --candidate <digest>', (t) => {
  const fx = makeFixture();
  t.after(() => cleanup(fx.tmp));
  const { goalId, run } = atClose(fx);
  const directive = closingRunner(fx, [], 'dry-run').next(fx.goal(goalId), fx.card(CARD), run).directive;
  const sentence = `\`--evidence\` checks that the goal manifest holds an intact file retained with \`aidlc evidence retain --card ${CARD}\`; \`aidlc audit seal\` also needs \`--candidate <digest>\` on each retained \`dod-receipt\`, \`review-verdict\`, \`ci-run\`, \`test-output\` or \`health\` file.`;
  assert.ok(directive.narration.includes(sentence), directive.narration);
  const close = [
    '## CLOSE',
    'Verify the merge on the intended base; do only missing steps:',
    'doc_sync, finding dispositions replayed idempotently from all verdicts,',
    'evidence (`aidlc evidence retain --card <id> --candidate <digest>`),',
    'base contents; last, `card close --all` writes status (commit on main),',
    'removes the worktree. A reminder or exit 0 is not closure. Persistence',
    'failure after merge => merge_verified + STOP/audit; never merge again.',
    'Lessons only under repository policy; no unrelated staging, sweeps or',
    'base pushes.',
    '',
  ].join('\n');
  const copies = ['.claude/skills/aidlc-loop/card-loop.md', 'templates/claude/skills/aidlc-loop/card-loop.md'].map((copy) => readFileSync(path.resolve(copy)));
  for (const text of copies) {
    assert.ok(text.toString('utf8').replace(/\r\n/g, '\n').includes(`\n${close}`), 'the CLOSE section holds the eight lines');
    assert.ok(text.every((b) => b < 0x80), 'ASCII');
    assert.ok(text.length <= 6500, `${text.length} bytes`);
  }
  assert.ok(copies[0]!.equals(copies[1]!), 'the copies are byte-identical');
});

// T0-CLOSE-LEFTOVER-DIR (issue 615): the cleanup step removes the directory git left at the expected path when it is empty
// or holds only the `node_modules` link, and never follows the link; any other content keeps the refusal.

/** The runner `closingRunner` uses unless a test passes its own: every call goes to `runSync`. */
function passThrough(command: string, args: string[], options?: Parameters<SyncRunner>[2]) {
  return runSync(command, args, options);
}

/** A directory under `fx.tmp` holding one file, which the links of these tests point to. */
function linkTarget(fx: Fixture): string {
  const target = path.join(fx.tmp, 'target');
  mkdirSync(target, { recursive: true });
  writeFileSync(path.join(target, 'kept.txt'), 'kept\n');
  return target;
}

/** A link named `name` in `dir` to `target`: a junction on Windows, a symbolic link elsewhere; a creation error fails the test. */
function link(target: string, dir: string, name = 'node_modules'): void {
  symlinkSync(target, path.join(dir, name), 'junction');
}

interface Held {
  name: string;
  link: boolean;
  bytes?: string;
  entries?: Held[];
}

/** The entries under `dir` by name, which are links by `lstat`, the bytes of each file; a link is not followed. */
function record(dir: string): Held[] {
  return readdirSync(dir)
    .sort()
    .map((name) => {
      const at = path.join(dir, name);
      const s = lstatSync(at);
      return { name, link: s.isSymbolicLink(), ...(s.isFile() ? { bytes: readFileSync(at, 'hex') } : {}), ...(s.isDirectory() ? { entries: record(at) } : {}) };
    });
}

/** Each path: whether it is a link by `lstat`, and its entries. */
function state(...dirs: string[]) {
  return dirs.map((dir) => ({ dir, link: lstatSync(dir).isSymbolicLink(), entries: record(dir) }));
}

/** The expected path of the card's worktree, made as a directory. */
function leftover(fx: Fixture): string {
  const dir = path.join(worktreeRootOf(fx), CARD);
  mkdirSync(dir, { recursive: true });
  return dir;
}

test('T0-CLOSE-LEFTOVER-DIR acceptance 1(a): an empty directory at the expected path is removed and the step recorded [R1]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = leftover(fx);
    assert.equal(closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }).closure.cleanup, true);
    assert.equal(existsSync(dir), false);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-LEFTOVER-DIR acceptance 1(b): a directory holding only the node_modules link is removed and the link target stays [R1]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = leftover(fx);
    const target = linkTarget(fx);
    link(target, dir);
    assert.equal(closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }).closure.cleanup, true);
    assert.equal(existsSync(dir), false);
    assert.equal(readFileSync(path.join(target, 'kept.txt'), 'utf8'), 'kept\n');
  } finally {
    fx.cleanup();
  }
});

const refused: Array<[string, (fx: Fixture) => string[]]> = [
  ['(c) a file in the directory', (fx) => {
    const dir = leftover(fx);
    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
    return [dir];
  }],
  ['(d) a node_modules that is a real directory holding a file', (fx) => {
    const dir = leftover(fx);
    mkdirSync(path.join(dir, 'node_modules'));
    writeFileSync(path.join(dir, 'node_modules', 'left.txt'), 'left\n');
    return [dir];
  }],
  ['(e) the node_modules link beside a file', (fx) => {
    const dir = leftover(fx);
    const target = linkTarget(fx);
    link(target, dir);
    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
    return [dir, target];
  }],
  ['(f) the expected path itself a link to a directory whose one entry is a node_modules link', (fx) => {
    const target = linkTarget(fx);
    const inner = path.join(fx.tmp, 'inner');
    mkdirSync(inner);
    link(target, inner);
    link(inner, worktreeRootOf(fx), CARD);
    return [path.join(worktreeRootOf(fx), CARD), inner, target];
  }],
  ['(g) a detached worktree at the path whose directory is emptied, so git still lists it', (fx) => {
    const dir = path.join(worktreeRootOf(fx), CARD);
    git(fx.tmp, ['worktree', 'add', '-q', '--detach', dir, 'main']);
    for (const name of readdirSync(dir)) rmSync(path.join(dir, name), { recursive: true, force: true });
    assert.ok(listed(fx).split(/\r?\n/).some((line) => line.startsWith('worktree ') && path.resolve(line.slice(9)).toLowerCase() === dir.toLowerCase()), 'git lists the worktree');
    return [dir];
  }],
  ['(h) one link named dist', (fx) => {
    const dir = leftover(fx);
    const target = linkTarget(fx);
    link(target, dir, 'dist');
    return [dir, target];
  }],
];

for (const [name, arrange] of refused) {
  test(`T0-CLOSE-LEFTOVER-DIR acceptance 2${name}: is refused, the flag stays false and nothing changes [R2]`, () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      const dirs = arrange(fx);
      const before = state(...dirs);
      assert.throws(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }), /git lists no worktree/);
      assert.equal(stored(fx, goalId).closure.cleanup, false);
      assert.deepEqual(state(...dirs), before);
    } finally {
      fx.cleanup();
    }
  });
}

/** A runner that passes every call to `runSync` and, after a `git worktree remove` that exits 0, puts the directory back. */
function puttingBack(dir: string, putBack: (dir: string) => void): SyncRunner {
  return (command, args, options) => {
    const r = runSync(command, args, options);
    if (command === 'git' && args.includes('worktree') && args.includes('remove') && r.exitCode === 0) {
      mkdirSync(dir, { recursive: true });
      putBack(dir);
    }
    return r;
  };
}

test('T0-CLOSE-LEFTOVER-DIR acceptance 3(a): a directory git leaves holding only the link is removed in the same call [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    const target = linkTarget(fx);
    const marked = closingRunner(fx, [], 'github', puttingBack(dir, (d) => link(target, d))).markClosure(fx.goal(goalId), card, run, { cleanup: true });
    assert.equal(marked.closure.cleanup, true);
    assert.equal(existsSync(dir), false);
    assert.equal(readFileSync(path.join(target, 'kept.txt'), 'utf8'), 'kept\n');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-LEFTOVER-DIR acceptance 3(b): a directory git leaves holding the link and a file is refused, and both stay [R3] [R2]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = worktree(fx);
    const target = linkTarget(fx);
    const runner = closingRunner(fx, [], 'github', puttingBack(dir, (d) => {
      link(target, d);
      writeFileSync(path.join(d, 'left.txt'), 'left\n');
    }));
    assert.throws(() => runner.markClosure(fx.goal(goalId), card, run, { cleanup: true }), new RegExp(`exists and git lists no worktree of branch ${CARD} there`));
    assert.equal(stored(fx, goalId).closure.cleanup, false);
    assert.deepEqual(record(dir).map((e) => [e.name, e.link]), [['left.txt', false], ['node_modules', true]]);
    assert.equal(readFileSync(path.join(target, 'kept.txt'), 'utf8'), 'kept\n');
  } finally {
    fx.cleanup();
  }
});

// T0-CLEANUP-LONG-PATHS (issue 1044): `git worktree remove` runs with core.longpaths, so Git for Windows removes a path
// past 260 characters.

/** The card's worktree with `app/.gitignore` (`build/`) and `app/Main.kt` committed, and one file `depth` directories of 60 characters under `app/build/`. */
function withOutput(fx: Fixture, depth: number): { dir: string; output: string } {
  const dir = worktree(fx);
  mkdirSync(path.join(dir, 'app'));
  writeFileSync(path.join(dir, 'app', '.gitignore'), 'build/\n');
  writeFileSync(path.join(dir, 'app', 'Main.kt'), 'main\n');
  for (const args of [['add', '-A'], ['commit', '-q', '-m', 'app']]) git(dir, args);
  const output = path.join(dir, 'app', 'build', ...Array.from({ length: depth }, (_, i) => String(i).repeat(60)), 'out.class');
  mkdirSync(path.dirname(output), { recursive: true });
  writeFileSync(output, 'class\n');
  return { dir, output };
}

test('T0-CLEANUP-LONG-PATHS acceptance 1: git worktree remove runs with -c core.longpaths=true and takes a path past 260 characters while the repository sets core.longpaths false [R1]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    git(fx.tmp, ['config', 'core.longpaths', 'false']);
    const { dir, output } = withOutput(fx, 4);
    assert.ok(output.length > 260, `${output.length} characters`);
    const calls: string[][] = [];
    assert.equal(closingRunner(fx, calls).markClosure(fx.goal(goalId), card, run, { cleanup: true }).closure.cleanup, true);
    assert.equal(existsSync(dir), false);
    assert.deepEqual(calls.filter((c) => c.includes('remove')), [['git', '-c', 'core.longpaths=true', 'worktree', 'remove', dir]]);
  } finally {
    fx.cleanup();
  }
});

// T0-CLEANUP-LEFTOVER-FINDINGS (issue 1044): `GitProbe.leftoverFindings` compares a directory git no longer lists with the
// branch tip. Only the `.gitignore` files committed at the tip count, and only whole output directories are disposable.

/** The leftover of a removal that stopped part way: no `.git` file and no `.gitignore` in it, git lists no worktree there, `origin` holds the tip. */
function stopped(fx: Fixture): string {
  const { dir } = withOutput(fx, 1);
  git(fx.tmp, ['update-ref', `refs/remotes/origin/${CARD}`, CARD]);
  for (const name of ['.git', '.gitignore', path.join('app', '.gitignore')]) rmSync(path.join(dir, name));
  git(fx.tmp, ['worktree', 'prune']);
  return dir;
}

/** Write `text` to `name` under `root`, its directories made. */
function put(root: string, name: string, text = 'x\n'): void {
  mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
  writeFileSync(path.join(root, name), text);
}

/** A new card branch tip that `origin` holds, made in a scratch worktree: `files` written, then the index entries `entries` (`<mode>,<object>,<path>`) added. */
function commitAtTip(fx: Fixture, files: string[][], entries: string[] = []): void {
  const scratch = path.join(fx.tmp, 'wt', 'scratch');
  git(fx.tmp, ['worktree', 'add', '-q', scratch, CARD]);
  for (const [name = '', text] of files) put(scratch, name, text);
  git(scratch, ['add', '-A']);
  for (const entry of entries) git(scratch, ['update-index', '--add', '--cacheinfo', entry]);
  git(scratch, ['commit', '-q', '-m', 'tip']);
  git(fx.tmp, ['worktree', 'remove', '--force', scratch]);
  git(fx.tmp, ['update-ref', `refs/remotes/origin/${CARD}`, CARD]);
}

/** A repository at `sub` in `dir` with an untracked file, committed as a gitlink at the tip. */
function gitlinkAtTip(fx: Fixture, dir: string): void {
  put(dir, path.join('sub', 'dirty.txt'));
  for (const args of [['init', '-q'], ['commit', '-q', '--allow-empty', '-m', 'sub']]) git(path.join(dir, 'sub'), args);
  commitAtTip(fx, [], [`160000,${git(path.join(dir, 'sub'), ['rev-parse', 'HEAD'])},sub`]);
}

/** The guard sweep: nested rules, a linked `.gitignore` and a gitlink `lib` committed at the tip, none in `dir`; the files those rules name in `dir`; a hook, a named hook, a split index and a required process filter and a clean filter of the empty driver name on. */
function nestedRules(fx: Fixture, dir: string): void {
  const rules = [['app/.gitignore', '# build\n\n*.log\n!keep.log\n/top.txt\nrebuild/ \nbuild\n'], ['app/-x/.gitignore', '\uFEFF!a.log\n'], ['app/[x]/.gitignore', 'y.txt\n']];
  commitAtTip(fx, rules, [`160000,${git(fx.tmp, ['rev-parse', CARD])},lib`, `120000,${git(fx.tmp, ['rev-parse', `${CARD}:${TRACKED}`])},app/sub/.gitignore`]);
  for (const name of ['app/# build', 'app/-x/a.log', 'app/[x]/y.txt', 'app/keep.log', 'app/sub/base', 'app/sub/top.txt', 'app/top.txt', 'app/sub/build', 'app/sub/rebuild/o.txt']) put(dir, name);
  writeFileSync(path.join(fx.tmp, '.git', 'hooks', 'post-index-change'), `#!/bin/sh\ntouch "${dir.replace(/\\/g, '/')}/hooked"\n`, { mode: 0o755 });
  put(fx.tmp, path.join('.git', 'info', 'attributes'), '*.txt filter=proc\n*.kt filter=\n');
  for (const pair of [['core.splitIndex', 'true'], ['hook.mark.event', 'post-index-change'], ['hook.mark.command', `touch "${fx.tmp.replace(/\\/g, '/')}/.git/named"`], ['filter.proc.process', `touch "${fx.tmp.replace(/\\/g, '/')}/.git/processed"`], ['filter.proc.required', 'true'], ['filter..clean', `touch "${fx.tmp.replace(/\\/g, '/')}/.git/emptied"; cat`]]) git(fx.tmp, ['config', ...pair]);
}

const NOT_ON_ORIGIN = ['no ref under refs/remotes/origin/ contains <tip>, the tip of T0-CLOSING'];
const leftoverRows: Array<{ row: string; arrange: (fx: Fixture, dir: string) => void; expected: string[] | RegExp; runner?: SyncRunner; skip?: boolean }> = [
  { row: '(a) [R1] [R4] no change: only whole output directories and missing tracked files, no finding', arrange: () => undefined, expected: [] },
  { row: '(b) [R3] a changed tracked file', arrange: (_fx, dir) => put(dir, path.join('app', 'Main.kt'), 'changed\n'), expected: ['M app/Main.kt'] },
  { row: '(c) [R5] an untracked file', arrange: (_fx, dir) => put(dir, 'notes.txt'), expected: ['?? notes.txt'] },
  { row: '(d) [R2] no ref under refs/remotes/origin/ holds the tip', arrange: (fx) => void git(fx.tmp, ['update-ref', '-d', `refs/remotes/origin/${CARD}`]), expected: NOT_ON_ORIGIN },
  { row: '(e) [R6] a failing read-tree throws its GitProbeError', arrange: () => undefined, expected: /^git read-tree [0-9a-f]{40} failed \(exit 128\): scripted$/, runner: (c, args, o) => (args.includes('read-tree') ? { ...runSync(c, ['--version'], o), exitCode: 128, stderr: 'scripted' } : runSync(c, args, o)) },
  { row: '(guards e) [R6] a failing read of the named hooks throws its GitProbeError', arrange: () => undefined, expected: /^git config .+ failed \(exit 128\): scripted$/, runner: (c, args, o) => (args.includes('--get-regexp') ? { ...runSync(c, ['--version'], o), exitCode: 128, stderr: 'scripted' } : runSync(c, args, o)) },
  { row: '(f) [R5] an untracked file only .git/info/exclude names', arrange: (fx, dir) => { put(fx.tmp, path.join('.git', 'info', 'exclude'), 'notes.txt\n'); put(dir, 'notes.txt'); }, expected: ['?? notes.txt'] },
  { row: '(g) [R5] an untracked file only core.excludesFile names', arrange: (fx, dir) => { put(fx.tmp, path.join('.git', 'excludes'), 'notes.txt\n'); git(fx.tmp, ['config', 'core.excludesFile', path.join(fx.tmp, '.git', 'excludes')]); put(dir, 'notes.txt'); }, expected: ['?? notes.txt'] },
  { row: '(h) [R5] an untracked notes/.gitignore with * and notes/a.txt give two findings', arrange: (_fx, dir) => { put(dir, path.join('notes', '.gitignore'), '*\n'); put(dir, path.join('notes', 'a.txt')); }, expected: ['?? notes/.gitignore', '?? notes/a.txt'] },
  { row: '(i) [R5] build/out.class at the top, which only app/.gitignore names', arrange: (_fx, dir) => put(dir, path.join('build', 'out.class')), expected: ['?? build/out.class'] },
  { row: '(j) [R3] a repository with an untracked file at a gitlink of the tip', arrange: gitlinkAtTip, expected: ['S sub'] },
  { row: '(k) [R2] only refs/remotes/fork/ holds the tip', arrange: (fx) => { git(fx.tmp, ['update-ref', '-d', `refs/remotes/origin/${CARD}`]); git(fx.tmp, ['update-ref', `refs/remotes/fork/${CARD}`, CARD]); }, expected: NOT_ON_ORIGIN },
  { row: '(l) [R8] elsewhere/.env, which the committed rule elsewhere/ ignores', arrange: (_fx, dir) => put(dir, path.join('elsewhere', '.env'), 'TOKEN=1\n'), expected: ['!! elsewhere/'] },
  { row: '(guards) [R3] [R4] [R5] [R8] nested committed rules, hooks and a split index', arrange: nestedRules, expected: ['?? app/# build', '?? app/-x/a.log', '?? app/keep.log', '?? app/sub/base', '?? app/sub/top.txt', '!! app/[x]/y.txt', '!! app/sub/build', '!! app/sub/rebuild/', '!! app/top.txt'] },
  { row: '(m) [R4] a changed app/Main.kt with a clean filter that .git/info/attributes and the repository configuration name', arrange: (fx, dir) => { put(fx.tmp, path.join('.git', 'info', 'attributes'), '*.kt filter=mark\n'); git(fx.tmp, ['config', 'filter.mark.clean', `touch "${fx.tmp.replace(/\\/g, '/')}/.git/filtered"; cat`]); put(dir, path.join('app', 'Main.kt'), 'changed\n'); }, expected: ['M app/Main.kt'] },
  { row: '(n) [R5] [R8] a committed app/.gitignore with build/ and then a lone ! (and !<NUL>x and <NUL>; at the end of a file with no line feed, ! and <CR> after build/, a lone <CR>, build/ and <CR>)', arrange: (fx, dir) => { commitAtTip(fx, [['app/.gitignore', 'build/\n!\n!\0x\n\0\n'], ['bang/.gitignore', 'build/\n!\r'], ['cr/.gitignore', '\r'], ['end/.gitignore', 'build/\r']]); for (const name of ['app/docs/a.txt', 'bang/build/out', 'cr/build/x', 'end/deep/build/x']) put(dir, name); }, expected: ['?? app/docs/a.txt', '?? cr/build/x', '!! end/deep/'] },
  { row: '(guards n) [R5] [R8] a <CR> before <CR><LF>, two BOMs at the start of the root file, a backslash before U+2028 and then a trailing space', arrange: (fx, dir) => { commitAtTip(fx, [['.gitignore', '\uFEFF\uFEFFnotes.txt\n.aidlc/\n.review/\nwt/\nelsewhere/\n'], ['dcr/.gitignore', 'build/\r\r\n'], ['esc/.gitignore', 'x\\\u2028b/ \n']]); for (const name of ['notes.txt', 'dcr/build/x', 'esc/deep/x\u2028b/f']) put(dir, name); }, expected: ['?? dcr/build/x', '?? notes.txt', '!! esc/deep/', '!! esc/deep/x\u2028b/'] },
  { row: '(o) [R5] a committed directory a<LF> whose .gitignore holds build/ (and !.review/), and build/out at the top (and a<LF>/build/out, ab/.review/x; m/a<CR>b, which the committed rule a<CR>b ignores)', arrange: (fx, dir) => { commitAtTip(fx, [['a\n/.gitignore', 'build/\n!.review/\n'], ['m/.gitignore', 'a\rb\n']]); for (const name of ['build/out', 'a\n/.review/x', 'a\n/build/out', 'ab/.review/x', 'm/a\rb']) put(dir, name); }, expected: ['?? build/out', '?? a\n/.review/x', '!! ab/', '!! m/a\rb'], skip: process.platform === 'win32' },
];

for (const { row, arrange, expected, runner, skip } of leftoverRows) {
  test(`T0-CLEANUP-LEFTOVER-FINDINGS acceptance 1${row}; the directory and the top of .git are unchanged`, { skip }, () => {
    const fx = makeFixture();
    try {
      repository(fx);
      const dir = stopped(fx);
      arrange(fx, dir);
      const held = () => [record(dir), readdirSync(path.join(fx.tmp, '.git')).filter((name) => !name.startsWith('leftover-index'))];
      const [before, tip] = [held(), git(fx.tmp, ['rev-parse', CARD])];
      const probe = () => new GitProbe(runner).leftoverFindings(fx.tmp, dir, CARD, path.join(fx.tmp, '.git', 'leftover-index'));
      if (expected instanceof RegExp) assert.throws(probe, (err) => err instanceof GitProbeError && expected.test(err.message) && err.receipt.exitCode === 128);
      else assert.deepEqual(probe(), expected.map((line) => line.replace('<tip>', tip)));
      assert.deepEqual(held(), before);
    } finally {
      fx.cleanup();
    }
  });
}

// T0-CLEANUP-LEFTOVER-CHECK (issue 1044): a refused leftover names the findings of `leftoverFindings`, or the git error, and stays.

/** `work` with `os.tmpdir()` set to a new directory under `parent`; the variables are restored and the directory removed after. */
function inTemp(work: (temp: string) => void, parent?: string): void {
  const temp = tmpDir('leftover-check-', parent);
  const saved = ['TMPDIR', 'TEMP', 'TMP'].map((key) => [key, process.env[key]] as const);
  for (const [key] of saved) process.env[key] = `${temp}${path.sep}.`; // not resolved, so the reason must resolve it
  try {
    work(temp);
  } finally {
    for (const [key, value] of saved) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    rmSync(temp, { recursive: true, force: true });
  }
}

test('T0-CLEANUP-LEFTOVER-CHECK acceptance 1: leftoverReason gives no reason for the stopped leftover, uses an index in a new temporary directory and removes it [R2] [R3]', () => {
  const fx = makeFixture();
  try {
    repository(fx);
    const dir = stopped(fx);
    const before = record(dir);
    const indexes = new Set<string>();
    const runner: SyncRunner = (command, args, options) => {
      const index = options?.env?.['GIT_INDEX_FILE'];
      if (index) indexes.add(index);
      return runSync(command, args, options);
    };
    inTemp((temp) => {
      assert.equal(leftoverReason(new GitProbe(runner), fx.tmp, dir, CARD), undefined);
      assert.equal(indexes.size, 1);
      const [index = ''] = indexes;
      assert.equal(path.dirname(path.dirname(index)), temp, 'the index is in a new directory under the temporary directory');
      assert.deepEqual(readdirSync(temp), [], 'the temporary directory of the index is removed');
    });
    assert.deepEqual(record(dir), before);
  } finally {
    fx.cleanup();
  }
});

/** The leftover of the running row of `undecided`, for the reasons that name a path in it (T0-CLEANUP-LEFTOVER-REMOVE). */
let at = '';
const undecided: Array<{ row: string; arrange: (fx: Fixture, dir: string) => void; reason: (tip: string) => string; runner?: SyncRunner }> = [
  { row: '(a) a changed tracked file', arrange: (_fx, dir) => put(dir, path.join('app', 'Main.kt'), 'changed\n'), reason: () => '1 findings: M app/Main.kt' },
  { row: '(b) no ref under refs/remotes/origin/ holds the tip', arrange: (fx) => void git(fx.tmp, ['update-ref', '-d', `refs/remotes/origin/${CARD}`]), reason: (tip) => `1 findings: no ref under refs/remotes/origin/ contains ${tip}, the tip of ${CARD}` },
  { row: '(c) a runner that fails read-tree with exit 128', arrange: () => undefined, reason: (tip) => `git read-tree ${tip} failed (exit 128): scripted`, runner: (c, args, o) => (args.includes('read-tree') ? { ...runSync(c, ['--version'], o), exitCode: 128, stderr: 'scripted' } : runSync(c, args, o)) },
  { row: '(guards a) four untracked files: the count and the first three', arrange: (_fx, dir) => ['a', 'b', 'c', 'd'].forEach((name) => put(dir, `${name}.txt`)), reason: () => '4 findings: ?? a.txt, ?? b.txt, ?? c.txt' },
  // T0-CLEANUP-LEFTOVER-REMOVE acceptance 2: rows a, b, c, i and l are the .git guard and the link scan; the others end to end with the removal in place.
  { row: '(remove a) [R2] a .git directory', arrange: (_fx, dir) => { at = dir; mkdirSync(path.join(dir, '.git')); }, reason: () => `${path.join(at, '.git')} names a repository` },
  { row: '(remove b) [R2] a .git link whose target does not exist', arrange: (fx, dir) => { at = dir; link(path.join(fx.tmp, 'missing'), dir, '.git'); }, reason: () => `${path.join(at, '.git')} names a repository` },
  { row: '(remove c) [R3] a .review link to a directory outside', arrange: (fx, dir) => { at = dir; rmSync(path.join(dir, '.review'), { recursive: true }); link(linkTarget(fx), dir, '.review'); }, reason: () => `${path.join(at, '.review')} is a link` },
  { row: '(remove i) [R3] a link to a directory outside, in the ignored app/build/', arrange: (fx, dir) => { at = dir; link(linkTarget(fx), path.join(dir, 'app', 'build'), 'out'); }, reason: () => `${path.join(at, 'app', 'build', 'out')} is a link` },
  { row: '(remove d) [R4] a file only .git/info/exclude names', arrange: (fx, dir) => { put(fx.tmp, path.join('.git', 'info', 'exclude'), 'notes.txt\n'); put(dir, 'notes.txt'); }, reason: () => '1 findings: ?? notes.txt' },
  { row: '(remove e) [R4] a file only core.excludesFile names', arrange: (fx, dir) => { put(fx.tmp, path.join('.git', 'excludes'), 'notes.txt\n'); git(fx.tmp, ['config', 'core.excludesFile', path.join(fx.tmp, '.git', 'excludes')]); put(dir, 'notes.txt'); }, reason: () => '1 findings: ?? notes.txt' },
  { row: '(remove f) [R4] an untracked notes/.gitignore with * and notes/a.txt', arrange: (_fx, dir) => { put(dir, path.join('notes', '.gitignore'), '*\n'); put(dir, path.join('notes', 'a.txt')); }, reason: () => '2 findings: ?? notes/.gitignore, ?? notes/a.txt' },
  { row: '(remove g) [R4] build/out.class at the top, which only app/.gitignore names', arrange: (_fx, dir) => put(dir, path.join('build', 'out.class')), reason: () => '1 findings: ?? build/out.class' },
  { row: '(remove h) [R4] a repository with an untracked file at a gitlink of the tip', arrange: gitlinkAtTip, reason: () => '1 findings: S sub' },
  { row: '(remove j) [R4] elsewhere/.env, which the committed rule elsewhere/ ignores', arrange: (_fx, dir) => put(dir, path.join('elsewhere', '.env'), 'TOKEN=1\n'), reason: () => '1 findings: !! elsewhere/' },
  { row: '(remove k) [R4] only refs/remotes/fork/<card> holds the tip', arrange: (fx) => { git(fx.tmp, ['update-ref', '-d', `refs/remotes/origin/${CARD}`]); git(fx.tmp, ['update-ref', `refs/remotes/fork/${CARD}`, CARD]); }, reason: (tip) => `1 findings: no ref under refs/remotes/origin/ contains ${tip}, the tip of ${CARD}` },
  { row: '(remove l) [R2] a .git file whose gitdir: target does not exist: its content is not read', arrange: (_fx, dir) => { at = dir; put(dir, '.git', 'gitdir: ../../missing\n'); }, reason: () => `${path.join(at, '.git')} names a repository` },
  { row: '(guards remove a) [R2] a .git file whose relative gitdir: target exists', arrange: (_fx, dir) => { at = dir; put(dir, '.git', 'gitdir: ../../.git\r\n'); }, reason: () => `${path.join(at, '.git')} names a repository` },
];

for (const { row, arrange, reason, runner } of undecided) {
  test(`T0-CLEANUP-LEFTOVER-CHECK acceptance 2${row}: the refusal names the reason, the flag stays false and the leftover is unchanged [R1] [R3] [R4]`, () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      const dir = stopped(fx);
      arrange(fx, dir);
      const before = state(dir);
      const message = refusal(() => closingRunner(fx, [], 'github', runner).markClosure(fx.goal(goalId), card, run, { cleanup: true }));
      assert.equal(message, `cleanup: ${dir} exists and git lists no worktree of branch ${CARD} there; it stays: ${reason(git(fx.tmp, ['rev-parse', CARD]))}`);
      assert.equal(stored(fx, goalId).closure.cleanup, false);
      assert.deepEqual(state(dir), before);
      assert.equal(existsSync(path.join(fx.paths.evidence, goalId, 'review', CARD)), false, 'no copy of .review/');
    } finally {
      fx.cleanup();
    }
  });
}

for (const tree of ['leftover', 'repository'] as const) {
  test(`T0-CLEANUP-LEFTOVER-CHECK acceptance 7 (${tree}): a temporary directory inside the ${tree} is the reason, no index directory is made and the leftover is unchanged [R2] [R3] [R4]`, () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      const dir = stopped(fx);
      put(dir, path.join('app', 'Main.kt'), 'changed\n');
      const root = tree === 'leftover' ? dir : fx.tmp;
      inTemp((temp) => {
        const [before, calls] = [state(dir), [] as string[][]];
        const message = refusal(() => closingRunner(fx, calls).markClosure(fx.goal(goalId), card, run, { cleanup: true }));
        assert.equal(message, `cleanup: ${dir} exists and git lists no worktree of branch ${CARD} there; it stays: the temporary directory ${temp} is inside ${root}`);
        assert.deepEqual([readdirSync(temp), calls.filter((c) => c.includes('read-tree'))], [[], []], 'no index directory and no git call of leftoverFindings');
        assert.deepEqual(state(dir), before);
      }, root);
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-CLEANUP-LEFTOVER-CHECK acceptance 7 (links): leftoverReason follows a link to os.tmpdir() into the leftover and a link to the repository root, with no git call [R2] [R3]', () => {
  const fx = makeFixture();
  const saved = ['TMPDIR', 'TEMP', 'TMP'].map((key) => [key, process.env[key]] as const);
  try {
    repository(fx);
    const [dir, links, calls] = [stopped(fx), tmpDir('leftover-links-'), [] as string[][]];
    const probe = new GitProbe((command, args, options) => (calls.push(args), runSync(command, args, options)));
    const [inLeftover, inRepository] = [tmpDir('leftover-check-', dir), tmpDir('leftover-check-', fx.tmp)];
    for (const [target, name] of [[inLeftover, 'temp'], [fx.tmp, 'repository']] as const) link(target, links, name);
    for (const [temp, root, real, tree] of [[path.join(links, 'temp'), fx.tmp, inLeftover, dir], [inRepository, path.join(links, 'repository'), inRepository, path.join(links, 'repository')]] as const) {
      for (const [key] of saved) process.env[key] = temp;
      assert.equal(leftoverReason(probe, root, dir, CARD), `the temporary directory ${real} is inside ${tree}`);
    }
    assert.deepEqual([readdirSync(inLeftover), readdirSync(inRepository), calls], [[], [], []], 'no aidlc-leftover- folder and no git call of leftoverFindings');
  } finally {
    for (const [key, value] of saved) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    fx.cleanup();
  }
});

// T0-CLEANUP-LEFTOVER-REMOVE (issue 1044): a leftover with no reason is removed after its .review/ files go to the evidence tree.

test('T0-CLEANUP-LEFTOVER-REMOVE acceptance 1: the stopped leftover is removed, the step recorded and a.json kept with its bytes [R1]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = stopped(fx);
    assert.equal(closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true }).closure.cleanup, true);
    assert.equal(existsSync(dir), false);
    assert.equal(readFileSync(path.join(fx.paths.evidence, goalId, 'review', CARD, 'a.json'), 'utf8'), '{"verdict":"pass"}\n');
  } finally {
    fx.cleanup();
  }
});

const throwing: Array<{ row: string; arrange: (fx: Fixture, goalId: string, dir: string) => () => void; code: RegExp }> = [
  { row: '(a) a file stands where the .review/ copy goes', arrange: (fx, goalId) => { put(path.join(fx.paths.evidence, goalId, 'review'), CARD); return () => undefined; }, code: /EEXIST|ENOTDIR/ },
  { row: '(b) rmSync of the directory throws EBUSY', arrange: (_fx, _goalId, dir) => {
    const real = fs.rmSync;
    fs.rmSync = ((p: fs.PathLike, options?: fs.RmOptions) => (path.relative(dir, String(p)) === '' ? assert.fail(Object.assign(new Error(`EBUSY: resource busy or locked, rm '${String(p)}'`), { code: 'EBUSY' })) : real(p, options))) as typeof fs.rmSync;
    syncBuiltinESMExports();
    return () => { fs.rmSync = real; syncBuiltinESMExports(); };
  }, code: /EBUSY/ },
];

for (const { row, arrange, code } of throwing) {
  test(`T0-CLEANUP-LEFTOVER-REMOVE acceptance 3${row}: the message names the error after main's text, the flag is false and the path is unchanged [R5]`, () => {
    const fx = makeFixture();
    try {
      const { goalId, card, run } = atClose(fx);
      repository(fx);
      const dir = stopped(fx);
      const before = state(dir);
      const restore = arrange(fx, goalId, dir);
      const message = (() => { try { return refusal(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true })); } finally { restore(); } })();
      const main = `cleanup: ${dir} exists and git lists no worktree of branch ${CARD} there; it stays: `;
      assert.ok(message.startsWith(main) && code.test(message.slice(main.length)), message);
      assert.equal(stored(fx, goalId).closure.cleanup, false);
      assert.deepEqual(state(dir), before);
    } finally {
      fx.cleanup();
    }
  });
}

// T0-CLEANUP-LEFTOVER-PATHS (issue 1071): `leftoverFindings` resolves a relative `mainRoot`, `dir` or `index` from the process
// folder before any git call or file write.

test('T0-CLEANUP-LEFTOVER-PATHS acceptance 1 [R1]: from another folder, a relative mainRoot, dir and index give the findings, and the index files are in that folder', () => {
  const fx = makeFixture();
  const back = process.cwd();
  try {
    repository(fx);
    const dir = stopped(fx);
    gitlinkAtTip(fx, dir);
    put(dir, path.join('app', 'Main.kt'), 'changed\n');
    put(dir, 'notes.txt');
    const from = path.join(fx.tmp, 'elsewhere', 'cwd');
    mkdirSync(from, { recursive: true });
    const before = [record(dir), readdirSync(path.join(fx.tmp, '.git'))];
    process.chdir(from);
    const findings = new GitProbe().leftoverFindings(path.relative(from, fx.tmp), path.relative(from, dir), CARD, 'leftover-index');
    process.chdir(back);
    assert.deepEqual(findings, ['S sub', 'M app/Main.kt', '?? notes.txt']);
    assert.deepEqual(readdirSync(from).sort(), ['leftover-index', 'leftover-index.exclude']);
    assert.deepEqual([record(dir), readdirSync(path.join(fx.tmp, '.git'))], before);
  } finally {
    process.chdir(back);
    fx.cleanup();
  }
});

// T0-CLEANUP-LEFTOVER-BYTES (issue 1070): `leftoverFindings` keeps the bytes of git output.

/** `git` of `tests/infra/helpers.ts` with byte input and output. */
function gitBytes(cwd: string, args: string[], input?: Buffer, env = process.env): Buffer {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, input, env, windowsHide: true });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

/** A new card branch tip that `origin` holds: each entry `[mode, blob bytes or gitlink object, name bytes]` added to the tip. */
function commitBytes(fx: Fixture, entries: Array<[string, Buffer | string, Buffer]>): void {
  const run = (args: string[], input?: Buffer) => gitBytes(fx.tmp, args, input, { ...process.env, GIT_INDEX_FILE: path.join(fx.tmp, '.git', 'bytes-index') }).toString().trim();
  run(['read-tree', CARD]);
  const entry = ([mode, data, name]: [string, Buffer | string, Buffer]) => Buffer.concat([Buffer.from(`${mode} ${typeof data === 'string' ? data : run(['hash-object', '-w', '--stdin'], data)}\t`), name, Buffer.from([0])]);
  run(['update-index', '-z', '--index-info'], Buffer.concat(entries.map(entry)));
  run(['update-ref', `refs/heads/${CARD}`, run(['commit-tree', run(['write-tree']), '-p', CARD, '-m', 'tip'])]);
  run(['update-ref', `refs/remotes/origin/${CARD}`, CARD]);
}

/** `record` by name bytes: each entry's name in hex, whether `lstat` reads a link, and its bytes or entries. */
function recordBytes(dir: Buffer): unknown[] {
  return readdirSync(dir, { encoding: 'buffer' }).sort(Buffer.compare).map((name) => {
    const at = Buffer.concat([dir, Buffer.from(path.sep), name]);
    const s = lstatSync(at);
    return [name.toString('hex'), s.isSymbolicLink(), s.isFile() ? readFileSync(at).toString('hex') : s.isDirectory() ? recordBytes(at) : null];
  });
}

const FF = (text: string) => Buffer.from(text, 'latin1');
/** Whether the temporary directory keeps a name with byte FF as written. The mount decides: APFS refuses it with EILSEQ, and Node on Windows with ENOENT. */
const KEEPS_FF = ((dir: string): boolean => {
  try {
    writeFileSync(Buffer.concat([Buffer.from(dir + path.sep), FF('\xff')]), '');
  } catch (err) {
    if (!['EILSEQ', 'ENOENT'].includes(String((err as NodeJS.ErrnoException).code))) throw err;
  }
  return readdirSync(dir, { encoding: 'buffer' }).some((name) => name.equals(FF('\xff')));
})(tmpDir('byte-name-'));
/** The path in `dir` of the name `<text><FF>`, or of `<text><U+FFFD>`, which byte FF decodes to, where no name keeps byte FF. */
const byteName = (dir: string, text: string) => Buffer.concat([Buffer.from(`${dir}/`), KEEPS_FF ? FF(`${text}\xff`) : Buffer.from(`${text}\uFFFD`)]);
/** Append `text`, one byte per character, to the repository configuration. */
const configBytes = (fx: Fixture, text: string) => writeFileSync(path.join(fx.tmp, '.git', 'config'), Buffer.concat([readFileSync(path.join(fx.tmp, '.git', 'config')), FF(text)]));
const byteRows: Array<{ row: string; arrange: (fx: Fixture, dir: string) => void; expected: string[] | RegExp; skip?: boolean }> = [
  { row: '(a) [R1] [R6] a root rule with byte FF before /build/, a tracked U+FFFD/keep and an untracked U+FFFD/build/out', arrange: (fx, dir) => { commitBytes(fx, [['100644', FF('\xff/build/\n.aidlc/\n.review/\nwt/\nelsewhere/\n'), FF('.gitignore')], ['100644', FF('k\n'), Buffer.from('\uFFFD/keep')]]); put(dir, '\uFFFD/keep', 'k\n'); put(dir, '\uFFFD/build/out'); }, expected: ['?? \uFFFD/build/out'] },
  { row: '(b) [R2] [R6] a gitlink s<FF> whose directory exists, or a directory s<U+FFFD> where no name keeps byte FF', arrange: (fx, dir) => { mkdirSync(byteName(dir, 's')); writeFileSync(Buffer.concat([byteName(dir, 's'), Buffer.from('/dirty.txt')]), 'x\n'); commitBytes(fx, [['160000', git(fx.tmp, ['rev-parse', CARD]), FF('s\xff')]]); }, expected: KEEPS_FF ? ['S s\uFFFD'] : ['?? s\uFFFD/dirty.txt'] },
  { row: '(c) [R3] a tracked file f<FF> missing from the directory', arrange: (fx) => commitBytes(fx, [['100644', FF('f\n'), FF('f\xff')]]), expected: [] },
  { row: '(d) [R4] a clean filter of the driver <FF>, which .git/info/attributes and .git/config name, and a changed app/Main.kt', arrange: (fx, dir) => { mkdirSync(path.join(fx.tmp, '.git', 'info'), { recursive: true }); writeFileSync(path.join(fx.tmp, '.git', 'info', 'attributes'), FF('*.kt filter=\xff\n')); configBytes(fx, `[filter "\xff"]\n\tclean = touch "${fx.tmp.replace(/\\/g, '/')}/.git/filtered"; cat\n`); put(dir, path.join('app', 'Main.kt'), 'changed\n'); }, expected: /^Error: no argument holds a byte that is not UTF-8, so --config-env cannot disable the filter driver \uFFFD$/ },
  { row: '(e) [R5] a named hook <FF> of post-index-change', arrange: (fx) => configBytes(fx, `[hook "\xff"]\n\tevent = post-index-change\n\tcommand = touch "${fx.tmp.replace(/\\/g, '/')}/.git/hooked"\n`), expected: /^Error: no argument holds a byte that is not UTF-8, so git -c cannot disable the hook of hook\.\uFFFD\.event$/ },
  { row: '(guards f) [R1] a committed directory \u00E9<LF> whose .gitignore holds build/, and \u00E9<LF>/x and \u00E9<LF>/build/y', arrange: (fx, dir) => { commitAtTip(fx, [['\u00E9\n/.gitignore', 'build/\n']]); put(dir, '\u00E9\n/x'); put(dir, '\u00E9\n/build/y'); }, expected: ['?? \u00E9\n/x'], skip: process.platform === 'win32' },
];

test('T0-MACOS-BYTE-NAMES acceptance 1: the temporary directory keeps the name the byte tests use as written, and on Linux that name holds byte FF', (t) => {
  const dir = tmpDir('byte-name-');
  writeFileSync(byteName(dir, 'n'), '');
  const held = readdirSync(dir, { encoding: 'buffer' }).map((name) => name.toString('hex'));
  t.diagnostic(`${process.platform}: the byte tests use a name as ${held.join()}`);
  assert.deepEqual(held, [KEEPS_FF || process.platform === 'linux' ? '6eff' : '6eefbfbd']);
});

for (const { row, arrange, expected, skip } of byteRows) {
  test(`T0-CLEANUP-LEFTOVER-BYTES acceptance 1${row}; the directory and the top of .git are unchanged`, { skip }, () => {
    const fx = makeFixture();
    try {
      repository(fx);
      const dir = stopped(fx);
      arrange(fx, dir);
      const held = () => [recordBytes(Buffer.from(dir)), readdirSync(path.join(fx.tmp, '.git')).filter((name) => !name.startsWith('leftover-index'))];
      const before = held();
      const probe = () => new GitProbe().leftoverFindings(fx.tmp, dir, CARD, path.join(fx.tmp, '.git', 'leftover-index'));
      if (expected instanceof RegExp) assert.throws(probe, (err) => !(err instanceof GitProbeError) && expected.test(String(err)) && !existsSync(path.join(fx.tmp, '.git', 'leftover-index')));
      else assert.deepEqual(probe(), expected);
      assert.deepEqual(held(), before);
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-CLEANUP-LEFTOVER-REMOVE acceptance 2 (guards bytes) [R1] [R3] [R4]: a link named l<FF>, or l<U+FFFD> where no name keeps byte FF, keeps the leftover, read by its name bytes; then .review/ names keep their bytes', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    repository(fx);
    const dir = stopped(fx);
    symlinkSync(linkTarget(fx), byteName(dir, 'l'), 'junction');
    const before = recordBytes(Buffer.from(dir));
    assert.equal(refusal(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { cleanup: true })), `cleanup: ${dir} exists and git lists no worktree of branch ${CARD} there; it stays: ${path.join(dir, 'l\uFFFD')} is a link`);
    assert.deepEqual([stored(fx, goalId).closure.cleanup, recordBytes(Buffer.from(dir))], [false, before]);
    fs.unlinkSync(byteName(dir, 'l'));
    for (const name of [...(KEEPS_FF ? [FF('a\xff')] : []), Buffer.from('a\uFFFD')]) writeFileSync(Buffer.concat([Buffer.from(`${dir}/.review/`), name]), name);
    assert.equal(closingRunner(fx, []).markClosure(fx.goal(goalId), card, stored(fx, goalId), { cleanup: true }).closure.cleanup, true);
    assert.deepEqual(recordBytes(Buffer.from(path.join(fx.paths.evidence, goalId, 'review', CARD))), [['612e6a736f6e', false, Buffer.from('{"verdict":"pass"}\n').toString('hex')], ['61efbfbd', false, '61efbfbd'], ...(KEEPS_FF ? [['61ff', false, '61ff']] : [])]);
  } finally {
    fx.cleanup();
  }
});
// T0-CLOSE-RUN-RECORDS: the metadata step removes `## Attempt evidence` and `## PR summary` from the card it marks merged, only
// when HEAD of the main checkout holds the text the removal takes.

const RECORDS = '\n## Attempt evidence\n| Item | Result |\n|---|---|\n```text\n# tests 2\n# pass 2\n```\n\n## PR summary\nThe summary.\n';
const KEPT = '\n## Notes\nThis line stays.\n';
const ADDED = (file: string) => writeFileSync(file, readFileSync(file, 'utf8').replace('The summary.\n', 'The summary.\nAn added line.\n'), 'utf8');

/** Runs `work` on the card at CLOSE in a real repository whose HEAD holds it with both sections and a retained section after them. */
function withRecords(work: (fx: Fixture, at: ReturnType<typeof atClose> & { file: string; expected: string }) => void): void {
  const fx = makeFixture();
  try {
    const at = atClose(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    const base = readFileSync(file, 'utf8');
    writeFileSync(file, base + RECORDS + KEPT, 'utf8');
    repository(fx);
    work(fx, { ...at, file, expected: base.replace(/^status: todo$/m, 'status: merged') + KEPT });
  } finally {
    fx.cleanup();
  }
}

test('T0-CLOSE-RUN-RECORDS acceptance 1: metadata removes both sections HEAD holds, keeps the later section, and a second call runs no git and writes nothing [R1] [R4]', () => withRecords((fx, { goalId, card, run, file, expected }) => {
  const other = path.join(worktree(fx), 'specs', 'tasks', `${CARD}.md`);
  writeFileSync(other, 'the worktree card\n', 'utf8');
  const calls: string[][] = [];
  const runner = closingRunner(fx, calls);
  const marked = runner.markClosure(fx.goal(goalId), card, run, { metadata: true });
  assert.deepEqual([marked.closure.metadata, readFileSync(file, 'utf8'), readFileSync(other, 'utf8')], [true, expected, 'the worktree card\n']);
  const old = new Date('2020-01-02T03:04:05Z');
  utimesSync(file, old, old);
  const count = calls.length;
  runner.markClosure(fx.goal(goalId), card, marked, { metadata: true });
  assert.deepEqual([statSync(file).mtime.toISOString(), calls.length], [old.toISOString(), count]);
}));

test('T0-CLOSE-RUN-RECORDS acceptance 2: a CRLF file already merged, whose HEAD copy is LF and todo, loses both sections and keeps CRLF [R3]', () => withRecords((fx, { goalId, card, run, file, expected }) => {
  writeFileSync(file, readFileSync(file, 'utf8').replace(/^status: todo$/m, 'status: merged').replace(/\n/g, '\r\n'), 'utf8');
  assert.deepEqual([closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { metadata: true }).closure.metadata, readFileSync(file, 'utf8')], [true, expected.replace(/\n/g, '\r\n')]);
}));

const uncommitted: Array<[string, (fx: Fixture, file: string) => void]> = [
  ['an unstaged added line', (_fx, file) => ADDED(file)],
  ['the same line staged', (fx, file) => (ADDED(file), git(fx.tmp, ['add', '--', file]))],
  ['a card absent from HEAD', (fx, file) => (git(fx.tmp, ['rm', '-q', '--cached', '--', file]), git(fx.tmp, ['commit', '-q', '-m', 'untrack the card']))],
  ['a HEAD copy with no status', (fx, file) => {
    const text = readFileSync(file, 'utf8');
    writeFileSync(file, text.replace(/^status: todo\n/m, ''), 'utf8');
    git(fx.tmp, ['commit', '-q', '-a', '-m', 'drop the status']);
    writeFileSync(file, text, 'utf8');
  }],
];
for (const [name, arrange] of uncommitted) {
  test(`T0-CLOSE-RUN-RECORDS acceptance 3: ${name} fails the step, names the file and leaves it unchanged [R2] [R6]`, () => withRecords((fx, { goalId, card, run, file }) => {
    arrange(fx, file);
    const before = readFileSync(file, 'utf8');
    const message = refusal(() => closingRunner(fx, []).markClosure(fx.goal(goalId), card, run, { metadata: true }));
    assert.ok(message.includes(file) && message.includes('commit the card file, then run the step again'), message);
    assert.deepEqual([stored(fx, goalId).closure.metadata, readFileSync(file, 'utf8')], [false, before]);
  }));
}

test('T0-CLOSE-RUN-RECORDS acceptance 4: on the dry-run path a card with both sections stays and no command runs [R5]', () => {
  const fx = makeFixture();
  try {
    const { goalId, card, run } = atClose(fx);
    const file = path.join(fx.cardsDir, `${CARD}.md`);
    writeFileSync(file, readFileSync(file, 'utf8') + RECORDS, 'utf8');
    const before = readFileSync(file, 'utf8');
    const calls: string[][] = [];
    assert.equal(closingRunner(fx, calls, 'dry-run').markClosure(fx.goal(goalId), card, run, { metadata: true }).closure.metadata, true);
    assert.deepEqual([readFileSync(file, 'utf8'), calls], [before, []]);
  } finally {
    fx.cleanup();
  }
});

test('T0-CLOSE-RUN-RECORDS acceptance 5: a card with no section changes its status and runs no command [R4]', () => withRecords((fx, { goalId, card, run, file }) => {
  writeFileSync(file, readFileSync(file, 'utf8').replace(RECORDS, ''), 'utf8');
  const before = readFileSync(file, 'utf8');
  const calls: string[][] = [];
  closingRunner(fx, calls).markClosure(fx.goal(goalId), card, run, { metadata: true });
  assert.deepEqual([readFileSync(file, 'utf8'), calls], [before.replace(/^status: todo$/m, 'status: merged'), []]);
}));

test('T0-CLOSE-SYNC-COMMIT acceptance 1 and 2: the close directive says once when the sync commit moves for a card that names a verify skill or a sync commit, and only while the docSync step is missing [R1] [R2] [R3]', (t) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  const { goalId, card, run } = atClose(fx);
  const runner = closingRunner(fx, [], 'dry-run');
  const skill = '.claude/skills/verify-main-screen/SKILL.md';
  const rows: Array<[string | undefined, string[], boolean]> = [
    ['None after merge.', [...card.allow_paths, skill], true],
    [`${skill} (the sync commit, at CLOSE)`, [skill], true],
    [`docs/OPERATIONS.md, ${skill}`, card.allow_paths, true],
    ['"verify-card-run-writes check before SHIP, sync commit at CLOSE"', card.allow_paths, true],
    ['At CLOSE the closing commit sets the Sync commits of verify-notice and verify-alarm', card.allow_paths, true],
    ['docs/OPERATIONS.md (Hooks table row verify-before-done)', card.allow_paths, false],
    [undefined, [...card.allow_paths, '.claude/skills/ui-verify/SKILL.md'], false],
  ];
  const hint = ' The card names a verify skill. Its sync commit moves to the merge commit when the merge changed a file the skill covers, or when it names a branch commit, which a squash merge drops. Move it before `--doc-sync` or `--all`, after confirming that the check describes the merged code.';
  const narration = (doc_sync: string | undefined, allow_paths: string[]) => runner.next(fx.goal(goalId), { ...card, doc_sync, allow_paths }, run).directive.narration;
  for (const [text, paths, named] of rows) assert.equal(narration(text, paths).split(hint).length, named ? 2 : 1, `${text} | ${paths}`);
  runner.markClosure(fx.goal(goalId), card, run, { docSync: true });
  assert.equal(narration(undefined, [skill]).includes('sync commit'), false, 'the step is recorded');
});

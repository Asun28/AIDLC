import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { git, tmpDir } from '../infra/helpers.ts';
import { chmodSync, unlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { renderCard } from '../../src/artifacts/card.ts';
import { ProjectConfig } from '../../src/config.ts';

// T0-CARDS-IMPACT-CLI: `aidlc cards impact <id>` reports, as candidates, the test files and the open cards that touch the
// files a card may change, for the main checkout or with `--worktree` for the checkout it runs in.

const CONFIG = ProjectConfig.parse({});
const ID = 'T0-IMP';

function writeAt(root: string, file: string, text: string): void {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  writeFileSync(path.join(root, file), text);
}

const card = (id: string, allowPaths: string[]): string =>
  renderCard({ id, title: `card ${id}`, allowPaths, dodCommand: `node --test tests/${id.toLowerCase()}.test.ts`, acceptance: [`1. ${id} holds. [dod arm 1]`], deliverable: id });

/**
 * A repository with one commit: card T0-IMP lists `src/target.ts` and `docs/manual.md`, todo card T0-OTHER lists
 * `src/target.ts`, a test two directories below `tests/` imports the source and another names the manual; a linked
 * worktree of that commit. `cli` asserts that `git status --porcelain` of each checkout is unchanged by the call (item 4).
 */
function fixture(tests: 'dirs' | 'file' | 'none' = 'dirs') {
  const main = realpathSync.native(tmpDir('aidlc-impact-'));
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: tmpDir('aidlc-impact-state-'), AIDLC_SESSION: 'impact-session' };
  const git = (cwd: string, args: string[]): void => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  };
  git(main, ['init', '-q', '-b', 'main']);
  writeAt(main, `${CONFIG.cardsDir}/${ID}.md`, card(ID, ['src/target.ts', 'docs/manual.md', 'docs', 'src/later.ts']));
  writeAt(main, `${CONFIG.cardsDir}/T0-OTHER.md`, card('T0-OTHER', ['src/target.ts']));
  writeAt(main, 'src/target.ts', 'export const x = 1;\n');
  writeAt(main, 'docs/manual.md', '# manual\n');
  if (tests === 'dirs') {
    writeAt(main, 'tests/core/deep/target.test.ts', "import '../../../src/target.ts';\n");
    writeAt(main, 'tests/surface/manual.test.ts', "const doc = 'docs/manual.md';\n");
    writeAt(main, 'tests/README.md', 'docs/manual.md is not counted: the name does not end in .ts\n');
  } else if (tests === 'file') writeAt(main, 'tests', 'not a directory\n');
  const worktree = realpathSync.native(tmpDir('aidlc-impact-wt-'));
  for (const args of [['add', '-A'], ['commit', '-q', '-m', 'base'], ['worktree', 'add', '-q', '-b', 'side', worktree]]) git(main, args);
  const status = (): string[] => [main, worktree].map((cwd) => spawnSync('git', ['status', '--porcelain'], { cwd, encoding: 'utf8' }).stdout);
  const cli = async (argv: string[], cwd: string): ReturnType<typeof runCliInProcess> => {
    const before = status();
    const r = await runCliInProcess(argv, { cwd, env });
    assert.deepEqual(status(), before, `git status of each checkout after ${argv.join(' ')} in ${cwd}`);
    return r;
  };
  return { main, worktree, cli };
}

interface Entry { path: string; kind: string; references: string[]; mentions: string[]; cards: string[] }
interface Report { card: string; checkout: string; complete: boolean; testFiles: number; entries: Entry[] }

const entry = (p: string, references: string[], mentions: string[], cards: string[]): Entry => ({ path: p, kind: 'file', references, mentions, cards });
/** The directory and the file that does not exist yet, named with their kind and not searched. */
const UNSEARCHED: Entry[] = [{ path: 'docs', kind: 'not-expanded', references: [], mentions: [], cards: [] }, { path: 'src/later.ts', kind: 'missing', references: [], mentions: [], cards: [] }];
const json = (stdout: string): Report => JSON.parse(stdout) as Report;

test('acceptance 1: from the main checkout the JSON holds card, checkout, complete false, testFiles and the three lists [R1] [R2]', async () => {
  const { main, cli } = fixture();
  const r = await cli(['cards', 'impact', ID], main);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const id = git(main, ['rev-parse', 'main']);
  assert.deepEqual(json(r.stdout), { card: ID, checkout: main, complete: false, testFiles: 2, entries: [entry('src/target.ts', ['tests/core/deep/target.test.ts'], [], ['T0-OTHER']), entry('docs/manual.md', [], ['tests/surface/manual.test.ts'], []), ...UNSEARCHED], drift: { status: 'compared', base: id, basis: id, changed: [], notCompared: [] } });
});

test('acceptance 1: the --no-json output is the lines of R3 for the same report [R3]', async () => {
  const { main, cli } = fixture();
  const r = await cli(['--no-json', 'cards', 'impact', ID], main);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout, [
    `impact ${ID} in ${main}: candidates read from the text of 2 test files, not a complete list`,
    'src/target.ts [file]',
    '  references 1: tests/core/deep/target.test.ts',
    '  cards 1: T0-OTHER',
    'docs/manual.md [file]',
    '  mentions 1: tests/surface/manual.test.ts',
    'docs [not-expanded]',
    'src/later.ts [missing]',
    '',
  ].join('\n'));
});

/** The worktree gains a test naming the manual and a T0-OTHER that lists it; the main checkout gains a test of its own. */
function diverged() {
  const f = fixture();
  writeAt(f.worktree, 'tests/wt.test.ts', "const doc = 'docs/manual.md';\n");
  writeAt(f.worktree, `${CONFIG.cardsDir}/T0-OTHER.md`, card('T0-OTHER', ['src/target.ts', 'docs/manual.md']));
  writeAt(f.main, 'tests/main.test.ts', "const doc = 'docs/manual.md';\n");
  return f;
}

test('acceptance 2: --worktree from the worktree reads its cards and tests and names it as checkout [R1] [R2]', async () => {
  const { worktree, cli } = diverged();
  const r = await cli(['cards', 'impact', ID, '--worktree'], worktree);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const id = git(worktree, ['rev-parse', 'main']);
  assert.deepEqual(json(r.stdout), { card: ID, checkout: worktree, complete: false, testFiles: 3, entries: [entry('src/target.ts', ['tests/core/deep/target.test.ts'], [], ['T0-OTHER']), entry('docs/manual.md', [], ['tests/surface/manual.test.ts', 'tests/wt.test.ts'], ['T0-OTHER']), ...UNSEARCHED], drift: { status: 'compared', base: id, basis: id, changed: [], notCompared: [] } });
});

test('acceptance 2: without --worktree from the worktree the report is that of the main checkout [R1]', async () => {
  const { main, worktree, cli } = diverged();
  const fromWorktree = await cli(['cards', 'impact', ID], worktree);
  assert.equal(fromWorktree.status, 0, fromWorktree.stdout + fromWorktree.stderr);
  assert.equal(json(fromWorktree.stdout).checkout, main);
  assert.deepEqual(json(fromWorktree.stdout), json((await cli(['cards', 'impact', ID], main)).stdout));
});

const notFound = (id: string): string => `aidlc: card ${id} not found in ${CONFIG.cardsDir}\n`;

test('acceptance 3: an id no card has exits 1 with the message of R4 and prints no report [R4]', async () => {
  const { main, cli } = fixture();
  const r = await cli(['cards', 'impact', 'T0-NOPE'], main);
  assert.deepEqual([r.status, r.stderr, r.stdout], [1, notFound('T0-NOPE'), '']);
});

test('acceptance 3: with --worktree, the id of a card only the main checkout has exits 1 with the message of R4 [R4]', async () => {
  const { main, worktree, cli } = fixture();
  writeAt(main, `${CONFIG.cardsDir}/T0-MAIN-ONLY.md`, card('T0-MAIN-ONLY', ['src/target.ts']));
  const r = await cli(['cards', 'impact', 'T0-MAIN-ONLY', '--worktree'], worktree);
  assert.deepEqual([r.status, r.stderr, r.stdout], [1, notFound('T0-MAIN-ONLY'), '']);
});

test('acceptance 3: a tests entry that is a file exits 1 and prints no report [R5]', async () => {
  const { main, cli } = fixture('file');
  const r = await cli(['cards', 'impact', ID], main);
  assert.deepEqual([r.status, r.stdout], [1, '']);
  assert.match(r.stderr, /^aidlc: /);
});

test('acceptance 3: a checkout with no tests entry exits 0 with testFiles 0 and no references or mentions [R1] [R2]', async () => {
  const { main, cli } = fixture('none');
  const r = await cli(['cards', 'impact', ID], main);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const id = git(main, ['rev-parse', 'main']);
  assert.deepEqual(json(r.stdout), { card: ID, checkout: main, complete: false, testFiles: 0, entries: [entry('src/target.ts', [], [], ['T0-OTHER']), entry('docs/manual.md', [], [], []), ...UNSEARCHED], drift: { status: 'compared', base: id, basis: id, changed: [], notCompared: [] } });
});

test('acceptance 3: a .ts file two directories below tests/ is counted and is a reference [R1] [R2]', async () => {
  const { main, cli } = fixture();
  writeAt(main, 'tests/a/b/two.ts', "export * from '../../../src/target.ts';\n");
  const report = json((await cli(['cards', 'impact', ID], main)).stdout);
  assert.equal(report.testFiles, 3);
  assert.deepEqual(report.entries[0]!.references, ['tests/a/b/two.ts', 'tests/core/deep/target.test.ts']);
});

test('acceptance 3: a directory link under tests/ is not followed [R1]', async () => {
  const { main, cli } = fixture();
  const outside = realpathSync.native(tmpDir('aidlc-impact-linked-'));
  writeAt(outside, 'linked.test.ts', "const doc = 'docs/manual.md';\n");
  // Named like a test file, so the link itself is not counted as one either.
  symlinkSync(outside, path.join(main, 'tests', 'linked.ts'), process.platform === 'win32' ? 'junction' : 'dir');
  const report = json((await cli(['cards', 'impact', ID], main)).stdout);
  assert.equal(report.testFiles, 2);
  assert.deepEqual(report.entries[1]!.mentions, ['tests/surface/manual.test.ts']);
});

test('acceptance 3: a tests entry that is itself a directory link is not followed (R3 decision 1, F1) [R1]', async () => {
  const { main, cli } = fixture('none');
  const outside = realpathSync.native(tmpDir('aidlc-impact-linked-root-'));
  writeAt(outside, 'linked.test.ts', "import '../src/target.ts';\nconst doc = 'docs/manual.md';\n");
  symlinkSync(outside, path.join(main, 'tests'), process.platform === 'win32' ? 'junction' : 'dir');
  const r = await cli(['cards', 'impact', ID], main);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const id = git(main, ['rev-parse', 'main']);
  assert.deepEqual(json(r.stdout), { card: ID, checkout: main, complete: false, testFiles: 0, entries: [entry('src/target.ts', [], [], ['T0-OTHER']), entry('docs/manual.md', [], [], []), ...UNSEARCHED], drift: { status: 'compared', base: id, basis: id, changed: [], notCompared: [] } });
});

// Card T0-CARD-DRIFT-REPORT: the JSON key `drift`, ids read with `git rev-parse`, never from a run of the command.
const driftOf = (stdout: string): unknown => (JSON.parse(stdout) as { drift: unknown }).drift;
const compared = (base: string, basis: string, changed: string[], notCompared: string[] = []) => ({ status: 'compared', base, basis, changed, notCompared });

/** The fixture with a second commit on `main` that changes `src/target.ts`; the ids of both commits. */
function moved() {
  const f = fixture();
  const first = git(f.main, ['rev-parse', 'HEAD']);
  writeAt(f.main, 'src/target.ts', 'export const x = 2;\n');
  git(f.main, ['commit', '-q', '-am', 'second']);
  return { ...f, first, second: git(f.main, ['rev-parse', 'HEAD']) };
}

test('drift acceptance 1: a second commit on main that changes src/target.ts is compared from the card commit [R1]', async () => {
  const { main, cli, first, second } = moved();
  assert.deepEqual(driftOf((await cli(['cards', 'impact', ID], main)).stdout), compared(second, first, ['src/target.ts']));
});

test('drift acceptance 2: a card file that is not committed gives unknown with reason card [R1]', async () => {
  const { main, cli } = fixture();
  writeAt(main, `${CONFIG.cardsDir}/T0-NEW.md`, card('T0-NEW', ['src/target.ts']));
  assert.deepEqual(driftOf((await cli(['cards', 'impact', 'T0-NEW'], main)).stdout), { status: 'unknown', reason: 'card' });
});

test('drift acceptance 2: a repository with neither main nor origin/main gives unknown with reason base [R1] [R3]', async () => {
  const { main, cli } = fixture();
  git(main, ['branch', '-m', 'main', 'trunk']);
  assert.deepEqual(driftOf((await cli(['cards', 'impact', ID], main)).stdout), { status: 'unknown', reason: 'base' });
});

test('drift acceptance 2: a base commit whose src tree object is lost gives unknown with reason compare [R1]', async () => {
  const { main, cli } = moved();
  const tree = git(main, ['rev-parse', 'main:src']);
  const object = path.join(main, '.git', 'objects', tree.slice(0, 2), tree.slice(2));
  chmodSync(object, 0o644);
  unlinkSync(object);
  assert.deepEqual(driftOf((await cli(['cards', 'impact', ID], main)).stdout), { status: 'unknown', reason: 'compare' });
});

test('drift acceptance 3: a committed card whose allow_paths holds docs/ names it in notCompared [R1]', async () => {
  const { main, cli } = fixture();
  writeAt(main, `${CONFIG.cardsDir}/T0-DIR.md`, card('T0-DIR', ['docs/']));
  git(main, ['add', '-A']);
  git(main, ['commit', '-q', '-m', 'dir card']);
  const id = git(main, ['rev-parse', 'HEAD']);
  assert.deepEqual(driftOf((await cli(['cards', 'impact', 'T0-DIR'], main)).stdout), compared(id, id, [], ['docs/']));
});

/** `main` at the second commit, `origin/main` at the first, and the configuration given. */
const configured = [
  { config: { mode: 'local' }, base: 'second', changed: ['src/target.ts'] },
  { config: { mode: 'remote' }, base: 'first', changed: [] },
  { config: { mode: 'local', base: 'origin/main' }, base: 'first', changed: [] },
] as const;
for (const c of configured) {
  test(`drift acceptance 4: ${JSON.stringify(c.config)} compares to the ${c.base} commit [R3]`, async () => {
    const f = moved();
    git(f.main, ['update-ref', 'refs/remotes/origin/main', f.first]);
    writeAt(f.main, 'aidlc.config.json', JSON.stringify(c.config));
    assert.deepEqual(driftOf((await f.cli(['cards', 'impact', ID], f.main)).stdout), compared(f[c.base], f.first, [...c.changed]));
  });
}

test('drift acceptance 5: --cwd names the checkout whose git history drift reads, not the process directory [R2]', async () => {
  const { main, cli } = fixture();
  const other = realpathSync.native(tmpDir('aidlc-impact-other-'));
  git(other, ['init', '-q', '-b', 'main']);
  writeAt(other, 'src/target.ts', 'export const y = 1;\n');
  git(other, ['add', '-A']);
  git(other, ['commit', '-q', '-m', 'other']);
  const id = git(main, ['rev-parse', 'HEAD']);
  assert.deepEqual(driftOf((await cli(['--cwd', main, 'cards', 'impact', ID], other)).stdout), compared(id, id, []));
});

test('drift R3 decision 1: a partial clone with missing history trees gives unknown and fetches nothing from its remote [R1]', async () => {
  const f = moved();
  git(f.main, ['config', 'uploadpack.allowFilter', 'true']);
  const clone = path.join(realpathSync.native(tmpDir('aidlc-impact-partial-')), 'clone');
  git(path.dirname(clone), ['clone', '-q', '--filter=tree:0', pathToFileURL(f.main).href, clone]);
  const r = await f.cli(['cards', 'impact', ID], clone);
  assert.deepEqual([driftOf(r.stdout), git(clone, ['rev-list', '--objects', '--missing=print', 'HEAD']).includes(`?${git(f.main, ['rev-parse', `${f.first}^{tree}`])}`)], [{ status: 'unknown', reason: 'card' }, true]);
});

// The committed text lines from the base to HEAD against `--max-changed-lines`: the JSON key, '' for no stdout.
const lines = (stdout: string): unknown => stdout && (JSON.parse(stdout) as { changedLines?: unknown }).changedLines;

test('T0-IMPACT-MAX-CHANGED-LINES acceptance 1: 99 committed lines, a card edit and a deletion among them, pass a limit of 99, and 100 exit 1 after the report, in both output modes [R1] [R2] [R3]', async () => {
  const { worktree, cli } = fixture();
  const check = async (status: number, additions: number, total: number, note: string): Promise<void> => {
    const [j, t] = [await cli(['cards', 'impact', ID, '--worktree', '--max-changed-lines', '99'], worktree), await cli(['--no-json', 'cards', 'impact', ID, '--worktree', '--max-changed-lines', '99'], worktree)];
    assert.deepEqual([j.status, lines(j.stdout), t.status, t.stdout.split('\n').at(-2)], [status, { additions, deletions: 1, total, limit: 99 }, status, `committed text lines: ${additions} added, 1 deleted, ${total} total, limit 99 (${note} the limit)`]);
  };
  writeFileSync(path.join(worktree, CONFIG.cardsDir, `${ID}.md`), '## Attempt evidence\n', { flag: 'a' });
  unlinkSync(path.join(worktree, 'docs', 'manual.md'));
  writeAt(worktree, 'bin/blob', '\u0000\u0001\n');
  writeAt(worktree, 'src/n.ts', 'x\n'.repeat(97));
  for (const args of [['add', '-A'], ['commit', '-q', '-m', '99 lines']]) git(worktree, args);
  writeAt(worktree, 'src/target.ts', 'x\n'.repeat(5));
  await check(0, 98, 99, 'within');
  writeAt(worktree, 'src/n.ts', 'x\n'.repeat(98));
  git(worktree, ['commit', '-q', '-m', '100 lines', 'src/n.ts']);
  await check(1, 99, 100, 'over');
});

test('T0-IMPACT-MAX-CHANGED-LINES acceptance 2: a limit that is not a whole number, no base or a diff git cannot compute exits 1 with no report; 0 is a limit; without the option nothing changes [R4] [R5] [R6]', async () => {
  const { main, worktree, cli } = fixture();
  const run = async (cwd: string, ...argv: string[]): Promise<unknown[]> => { const r = await cli(['cards', 'impact', ID, ...argv], cwd); return [r.status, lines(r.stdout), r.stderr]; };
  for (const bad of ['-1', '1.5', '1e2', '0x9', ' 9', '', '9007199254740992']) assert.deepEqual(await run(main, '--max-changed-lines', bad), [1, '', `aidlc: --max-changed-lines ${JSON.stringify(bad)}: pass a whole number of lines from 0 to 9007199254740991\n`]);
  assert.deepEqual(await run(main, '--max-changed-lines', '0'), [0, { additions: 0, deletions: 0, total: 0, limit: 0 }, '']);
  for (const args of [['checkout', '-q', '--orphan', 'lone'], ['commit', '-q', '-m', 'no history in common with main']]) git(worktree, args);
  assert.deepEqual(await run(worktree, '--worktree'), [0, undefined, '']);
  assert.match((await run(worktree, '--worktree', '--max-changed-lines', '99')).join(' '), /^1  aidlc: git diff --numstat [0-9a-f]{40}\.\.\.HEAD failed/);
  git(main, ['branch', '-m', 'main', 'trunk']);
  assert.deepEqual(await run(main, '--max-changed-lines', '99'), [1, '', `aidlc: --max-changed-lines: no ref gives a commit for the base main in ${main}\n`]);
});

test('T0-IMPACT-COUNT-WIDE acceptance 1: a path that 31 test files name gives their number, one that 30 name gives the names, and --all names them all, in both output modes [R1] [R2] [R3] [R4]', async () => {
  const { main, cli } = fixture();
  // With the test files of the fixture: src/target.ts has 1 reference and 30 mentions, docs/manual.md has 30 mentions.
  const names = Array.from({ length: 30 }, (_, i) => `tests/wide/w${String(i).padStart(2, '0')}.test.ts`);
  names.forEach((name, i) => writeAt(main, name, `// src/target.ts${i < 29 ? ' docs/manual.md' : ''}\n`));
  const run = async (...argv: string[]): Promise<string> => {
    const r = await cli(argv, main);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.stdout;
  };
  const id = git(main, ['rev-parse', 'main']), manual = ['tests/surface/manual.test.ts', ...names.slice(0, 29)];
  const report = (target: Entry): Report & { drift: unknown } => ({ card: ID, checkout: main, complete: false, testFiles: 32, entries: [target, entry('docs/manual.md', [], manual, []), ...UNSEARCHED], drift: { status: 'compared', base: id, basis: id, changed: [], notCompared: [] } });
  const text = (target: string[]): string => [`impact ${ID} in ${main}: candidates read from the text of 32 test files, not a complete list`, 'src/target.ts [file]', ...target, '  cards 1: T0-OTHER', 'docs/manual.md [file]', `  mentions 30: ${manual.join(', ')}`, 'docs [not-expanded]', 'src/later.ts [missing]', ''].join('\n');
  const short: Entry & { omitted: number } = { ...entry('src/target.ts', [], [], ['T0-OTHER']), omitted: 31 };
  assert.deepEqual(json(await run('cards', 'impact', ID)), report(short));
  assert.deepEqual(json(await run('cards', 'impact', ID, '--all')), report(entry('src/target.ts', ['tests/core/deep/target.test.ts'], names, ['T0-OTHER'])));
  assert.equal(await run('--no-json', 'cards', 'impact', ID), text(['  test files 31: more than 30, so not named; --all names them']));
  assert.equal(await run('--no-json', 'cards', 'impact', ID, '--all'), text(['  references 1: tests/core/deep/target.test.ts', `  mentions 30: ${names.join(', ')}`]));
});

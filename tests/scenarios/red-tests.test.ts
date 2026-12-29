/** Card T0-RED-TESTS-KEPT (issue 1554): what a candidate did to the tests of its RED commit, on real git repositories. */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { goalForCards, makeFixture, writeCard } from './_harness.ts';
import { redTests } from '../../src/loop/card-review-common.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { runSync, scriptedRunner } from '../../src/probes/exec.ts';
import { GitProbe } from '../../src/probes/git.ts';
import { buildReviewPrompt, type RedTests } from '../../src/review/pre-review.ts';
import { git, makeCard, tmpDir } from '../infra/helpers.ts';

// The git settings of the user, such as a signature or a hook, reach no repository of this file.
process.env.HOME = process.env.XDG_CONFIG_HOME = tmpDir();
const CUT = 'tests/n\u00e4me one.test.ts';

/** Writes and commits `files` in `dir`, and returns the commit. */
function commit(dir: string, files: Record<string, string>): string {
  for (const file of ['src', 'tests']) mkdirSync(path.join(dir, file), { recursive: true });
  for (const [file, text] of Object.entries(files)) writeFileSync(path.join(dir, file), text);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'c']);
  return git(dir, ['rev-parse', 'HEAD']);
}

/** A card branch off a `main` that moves on: two commits up to RED, and a candidate that cuts one of its tests, extends one, renames one and changes two other files. */
function branch(dir: string): { base: string; red: string; head: string } {
  git(dir, ['init', '-q', '-b', 'main', '--object-format=sha1']);
  const base = commit(dir, { 'tests/of-main.test.ts': 'one\ntwo\n', 'src/a.ts': '1\n' });
  git(dir, ['branch', 'card']);
  commit(dir, { 'tests/of-main.test.ts': 'main moved\n' });
  git(dir, ['checkout', '-q', 'card']);
  commit(dir, { [CUT]: 'one\ntwo\nthree\n' });
  const red = commit(dir, { 'tests/old.test.ts': 'one\n', 'tests/longer.test.ts': 'one\n', 'src/a.ts': '2\n' });
  git(dir, ['mv', 'tests/old.test.ts', 'tests/new.test.ts']);
  return { base, red, head: commit(dir, { [CUT]: 'one\nTWO\n', 'tests/longer.test.ts': 'one\ntwo\n', 'tests/of-main.test.ts': 'one\n', 'src/a.ts': '3\n' }) };
}

test('T0-RED-TESTS-KEPT acceptance 1: the test files that the branch changed up to RED are compared with the candidate, and only they [R1]', () => {
  const dir = tmpDir();
  const { base, red, head } = branch(dir);
  const read = (receipt: string | undefined, o: { tdd?: boolean; testPathPatterns?: string[]; at?: string; main?: string } = {}) =>
    redTests({ git: new GitProbe(), repo: { mainRoot: dir }, config: { base: o.main ?? 'main', hooks: { testPathPatterns: o.testPathPatterns } } } as unknown as Parameters<typeof redTests>[0], dir, 'remote', makeCard('T0-RT', { tdd: o.tdd ?? true }), receipt, o.at ?? head);
  const files = [{ path: 'tests/longer.test.ts', added: '1', removed: '0', gone: false }, { path: CUT, added: '1', removed: '2', gone: false }, { path: 'tests/old.test.ts', added: '0', removed: '1', gone: true }];
  assert.deepEqual(read(`${red}:1`), { red, files });
  assert.deepEqual(read(` ${red.slice(0, 8).toUpperCase()}: tests fail`), { red: red.slice(0, 8).toUpperCase(), files });
  assert.deepEqual(read(`${red}:1`, { testPathPatterns: ['^src/A'] })?.files.map((f) => f.path), ['src/a.ts']);
  assert.throws(() => read(`${red}:1`, { testPathPatterns: ['a', '('] }), { message: 'aidlc.config.json: hooks.testPathPatterns.1 is not a valid regular expression', file: path.join(dir, 'aidlc.config.json') });
  // The base holds no test of the card. A commit that the candidate lacks, one that git lacks, a text and a base that git lacks give nothing to compare.
  assert.deepEqual(read(`${base}:1`), { red: base, files: [] });
  assert.deepEqual([read(`${head}:1`, { at: red }), read('deadbeef:1'), read(`on ${red}`), read(`${red}:1`, { main: 'none' })], [{ files: [] }, { files: [] }, { files: [] }, { files: [] }]);
  assert.deepEqual([read(`${red.slice(0, 6)}:1`), read(`${red.slice(0, 8)}x:1`)], [{ files: [] }, { files: [] }]);
  assert.deepEqual([read(undefined), read(`${red}:1`, { tdd: false })], [undefined, undefined]);
});

test('T0-RED-TESTS-KEPT acceptance 2: R3 alone is told of the tests that lost lines, or that nothing was compared [R2]', () => {
  const file = (name: string, removed: string) => ({ path: name, added: '4', removed, gone: false });
  const prompt = (redTests?: RedTests, stage: 'pre' | 'formal' = 'formal') => buildReviewPrompt({ stage, includeDiff: true, reviewPolicy: 'P', card: makeCard('T0-RT'), base: 'main', head: 'h1', changedPaths: [], diff: '', priorFindings: [], round: 1, maxRounds: 2, redTests });
  const entries = (text: string) => text.split('## Tests changed after RED\n')[1]?.split('\n\n')[0]!.split('\n').slice(1);
  assert.deepEqual(entries(prompt({ red: 'r1', files: [file('a "b".ts', '3'), file('longer.ts', '0'), file('binary.ts', '-')] })), ['- "a \\"b\\".ts": 3 lines removed, 4 added; `git diff r1 h1 --text --no-color --no-ext-diff --no-textconv` shows them', '- "binary.ts": - lines removed, 4 added; `git diff r1 h1 --text --no-color --no-ext-diff --no-textconv` shows them']);
  assert.deepEqual(entries(prompt({ files: [] })), ['- not compared: the RED receipt starts with no commit of this branch, or git failed']);
  assert.deepEqual([entries(prompt()), prompt({ red: 'r1', files: [file('longer.ts', '0')] }), prompt({ files: [] }, 'pre')], [undefined, prompt(), prompt(undefined, 'pre')]);
});

test('T0-RED-TESTS-KEPT acceptance 3: a success whose candidate lacks a test of its RED commit records nothing; with the test back, R3 is told of the lines that another one lost [R2] [R3]', async () => {
  const fx = makeFixture({ config: { formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  try {
    writeCard(fx, { id: 'T0-RT', title: 'red tests', allowPaths: ['src/a.ts', 'tests/**'] });
    const goal = goalForCards(fx, ['T0-RT']), card = fx.card('T0-RT'), run = () => fx.store.getCardRun(goal.id, card.id)!;
    fx.runner().next(goal, card, fx.controller.ensureCardRun(goal, card.id));
    const dir = fx.runner().next(goal, card, run()).run.worktree!;
    mkdirSync(dir, { recursive: true });
    const { red } = branch(dir);
    let prompt = '';
    const script = scriptedRunner({ 'fake-r3': (args) => ({ stdout: (prompt = args[0]!) && '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n' }), node: {}, pwsh: {} });
    const runner = new CardRunner({ ...fx.deps, config: { ...fx.config, shipPath: 'github', repository: 'o/r' }, runner: (command, args, options) => (command === 'git' ? runSync : script)(command, args, options) });
    const before = run(), record = () => runner.recordAttempt(goal, card, run(), { outcome: 'success', dodReceipt: 'dod:1', redReceipt: `${red}:1` });
    assert.throws(record, /the candidate lacks "tests\/old\.test\.ts", a test of its RED commit; nothing was recorded: .*--red-receipt "<sha>:<test>"/);
    assert.deepEqual(run(), before);
    const head = commit(dir, { 'tests/old.test.ts': 'one\n' });
    await runner.formalReview(goal, card, runner.next(goal, card, record()).run);
    assert.ok(prompt.includes(`\n- ${JSON.stringify(CUT)}: 2 lines removed, 1 added; \`git diff ${red} ${head} --text --no-color --no-ext-diff --no-textconv\` shows them\n`), prompt);
  } finally {
    fx.cleanup();
  }
});

/** A run of T0-RT in `mode` on real git, and a reviewer that keeps its prompt. */
function real(t: TestContext, mode: 'local' | 'remote', base = 'main', tdd = true) {
  const fx = makeFixture({ config: { mode, base, formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  t.after(fx.cleanup);
  writeCard(fx, { id: 'T0-RT', title: 'red tests', allowPaths: ['src/a.ts', 'tests/**'], tdd });
  const goal = goalForCards(fx, ['T0-RT']), card = fx.card('T0-RT'), run = () => fx.store.getCardRun(goal.id, card.id)!;
  fx.runner().next(goal, card, fx.controller.ensureCardRun(goal, card.id));
  const dir = fx.runner().next(goal, card, run()).run.worktree!;
  mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q', '-b', 'main', '--object-format=sha1']);
  let prompt = '';
  const script = scriptedRunner({ 'fake-r3': (args) => ({ stdout: (prompt = args[0]!) && '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n' }), node: {}, pwsh: {} });
  const runner = new CardRunner({ ...fx.deps, config: { ...fx.config, shipPath: 'github', repository: 'o/r' }, runner: (command, args, options) => (command === 'git' ? runSync : script)(command, args, options) });
  const record = (red?: string, o: { outcome: 'success' } | { outcome: 'not-counted'; notCountedReason: 'expected-red' } = { outcome: 'success' }) => runner.recordAttempt(goal, card, run(), { ...o, dodReceipt: 'dod:1', redReceipt: red && `${red}:1` });
  return { dir, run, record, review: async () => (await runner.formalReview(goal, card, runner.next(goal, card, run()).run), prompt) };
}

test('T0-RED-TESTS-BASE acceptance 1: the refusal compares with the local base branch in mode local, and with that of origin in mode remote [R1]', async (t) => {
  const MAIN = '"tests/of-main.test.ts", ', OWN = '"tests/own.test.ts", ';
  // One leading `origin/` names no other branch. `absent`: the preferred ref is gone, and a tag has its full name.
  for (const [mode, base, name, lacks, absent] of [['local', 'main', 'main', ''], ['remote', 'main', 'main', MAIN], ['local', 'origin/main', 'main', ''], ['remote', 'origin/main', 'main', MAIN], ['local', 'origin/origin/main', 'origin/main', ''],
    ['remote', 'origin/origin/main', 'origin/main', MAIN], ['remote', 'a/origin/main', 'a/origin/main', MAIN], ['local', 'main', 'main', MAIN + OWN, true], ['remote', 'origin/main', 'main', OWN, true]] as const) {
    const { dir, record, review } = real(t, mode, base), ref = `refs/${mode === 'local' ? 'heads' : 'remotes/origin'}/${name}`;
    commit(dir, { 'src/a.ts': '1\n' });
    for (const args of [['branch', '-m', name], ['update-ref', `refs/remotes/origin/${name}`, 'HEAD']]) git(dir, args);
    commit(dir, { 'tests/of-main.test.ts': 'one\n' });
    git(dir, ['checkout', '-q', '-b', 'card']);
    if (absent) for (const args of [['update-ref', `refs/tags/${ref}`, ref], ['update-ref', '-d', ref]]) git(dir, args);
    const red = commit(dir, { 'tests/own.test.ts': 'one\n' });
    git(dir, ['rm', '-q', 'tests/of-main.test.ts', ...(absent ? ['tests/own.test.ts'] : [])]);
    commit(dir, { 'src/a.ts': '2\n' });
    if (lacks) assert.throws(() => record(red), (e: Error) => e.message.startsWith(`the candidate lacks ${lacks}a test`), `${mode} ${base} ${absent}`);
    else {
      assert.doesNotThrow(() => record(red));
      assert.doesNotMatch(await review(), /## Tests changed after RED/, base);
    }
  }
});

test('T0-RED-TESTS-BASE acceptance 2: in mode remote R3 is told of the lost line also when the local base branch is behind [R1]', async (t) => {
  const { dir, record, review } = real(t, 'remote');
  commit(dir, { 'src/a.ts': '1\n', 'tests/x.test.ts': 'one\nassertion\n' });
  git(dir, ['checkout', '-q', '-b', 'card']);
  git(dir, ['update-ref', 'refs/remotes/origin/main', commit(dir, { 'tests/x.test.ts': 'one\n' })]);
  const red = commit(dir, { 'tests/x.test.ts': 'one\nassertion\n' });
  commit(dir, { 'tests/x.test.ts': 'one\n', 'src/a.ts': '2\n' });
  record(red);
  assert.match(await review(), /\n- "tests\/x\.test\.ts": 1 lines removed, 0 added; /);
});

test('T0-RED-RECEIPT-COMMIT acceptance 1: a success is refused when its RED receipt starts like a commit and the candidate holds no such commit; other text is kept [R1] [R2]', (t) => {
  const { dir, run, record } = real(t, 'local');
  commit(dir, { 'src/a.ts': '1\n' });
  git(dir, ['checkout', '-q', '-b', 'card']);
  const red = commit(dir, { 'tests/own.test.ts': 'one\n' }), head = commit(dir, { 'src/a.ts': '2\n' });
  git(dir, ['checkout', '-q', '-b', 'other']);
  const later = commit(dir, { 'src/a.ts': '3\n' }), blob = git(dir, ['rev-parse', 'HEAD:src/a.ts']);
  git(dir, ['checkout', '-q', 'card']);
  const held = later.slice(0, 12).toUpperCase();
  git(dir, ['tag', '--no-sign', '-a', 'v1', '-m', 'v1', red]);
  git(dir, ['branch', 'deadbee', red]);
  record(` ${held}`, { outcome: 'not-counted', notCountedReason: 'expected-red' });
  const before = run();
  // One digit is wrong, only a branch has the name, a commit of another branch, two objects that are no commit, and the receipt that the run holds.
  for (const [word, given] of [[(red[0] === 'a' ? 'b' : 'a') + red.slice(1), true], ['deadbee', true], [later, true], [blob, true], [git(dir, ['rev-parse', 'v1']), true], [held, false]] as const) {
    assert.throws(() => record(given ? word : undefined), { message: `the RED receipt starts with ${word}, which git does not find as a commit of the candidate ${head.slice(0, 12)}; nothing was recorded: record the success again with --red-receipt "<sha>:<test>"` });
    assert.deepEqual(run(), before);
  }
  assert.equal(record(red.slice(0, 7).toUpperCase()).redReceipt, `${red.slice(0, 7).toUpperCase()}:1`);
  // A text, a word that is too short or too long for a commit, and a card without `tdd` are recorded as before.
  for (const [word, tdd] of [['RED at deadbeef', true], ['deadbe', true], ['deadbeefx', true], ['a'.repeat(41), true], ['deadbeef', false]] as const) {
    const other = real(t, 'local', 'main', tdd);
    commit(other.dir, { 'src/a.ts': '1\n' });
    assert.equal(other.record(word).redReceipt, `${word}:1`);
  }
  // Of a worktree that git cannot read nothing is checked: the answer is the one for a missing candidate.
  const unread = real(t, 'local');
  writeFileSync(path.join(unread.dir, '.git/config'), '[');
  assert.throws(() => unread.record('deadbeef'), /binds no candidate/);
});

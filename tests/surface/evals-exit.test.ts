// Card T0-EVALS-EXIT (issue 666): `aidlc evals run` flushes stdout and stderr after its report and ends its process with
// the exit code, so a timer left running in the process, as the SDK wait between two claude-api attempts, does not hold it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';

const MAIN = path.resolve(import.meta.dirname, '..', '..', 'src', 'cli', 'main.ts');
/** Above the 64 KiB a Linux pipe holds, so a write still queued at the exit would be cut. */
const BIG = 200_000;
/** The preload's timer: on the code before card T0-EVALS-EXIT it holds the child this long, then ends it with exit 99. */
const HOLD_MS = 60_000;
/** The child's limit (issue 1046): half the timer, so a held child is still alive at it and a slow healthy child gets 30 s. */
const LIMIT_MS = HOLD_MS / 2;
const git = (cwd: string, ...args: string[]) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });

/**
 * The child's preload: a timer of HOLD_MS that exits 99 if it fires, the stderr block written right after the first stdout write, and, for the stream
 * `T0_EVALS_EXIT_FLUSH_ERROR` names, an empty write made in order whose callback, once it completes, gets an error.
 */
const PRELOAD = `setTimeout(() => process.exit(99), ${HOLD_MS});
let sent = false;
for (const name of ['stdout', 'stderr']) {
  const s = process[name];
  const write = s.write.bind(s);
  s.write = (chunk, ...rest) => {
    if (chunk === '' && process.env.T0_EVALS_EXIT_FLUSH_ERROR === name) {
      const done = rest.find((x) => typeof x === 'function');
      return write('', () => done(new Error('refused')));
    }
    const r = write(chunk, ...rest);
    if (name === 'stdout' && chunk.length > 0 && !sent) {
      sent = true;
      process.stderr.write('e'.repeat(${BIG}) + '\\n');
    }
    return r;
  };
}
`;

/** A repository with one case whose id is BIG characters long; `pass` decides its one check; with `commit` false HEAD names no commit. */
function fixture(pass: boolean, commit = true) {
  const cwd = tmpDir('aidlc-evals-exit-');
  writeFileSync(path.join(cwd, 'note.txt'), 'hello world', 'utf8');
  git(cwd, 'init', '-q');
  if (commit) git(cwd, 'add', 'note.txt'), git(cwd, 'commit', '-q', '-m', 'fixture');
  mkdirSync(path.join(cwd, 'evals'));
  const id = 'c'.repeat(BIG);
  writeFileSync(path.join(cwd, 'evals', 'big.json'), JSON.stringify({ id, prompt: 'do it', checks: [{ type: 'contains', file: 'note.txt', text: pass ? 'hello' : 'absent' }] }));
  return { cwd, id, state: tmpDir('aidlc-evals-exit-state-') };
}

/** The four report rows: name, extra argv, the case passes, HEAD names a commit, the exit code (no gate with --trials). */
const ROWS: Array<[string, string[], boolean, boolean, number]> = [
  ['the suite, gate pass', [], true, true, 0],
  ['the suite, gate fail', [], false, true, 1],
  ['--trials 1, the case failing', ['--trials', '1'], false, true, 0],
  ['--trials 1, no checkout', ['--trials', '1'], true, false, 1],
];
/** The case ids of the JSON report, the passed runs of its one case and its checkoutError; a cut report does not parse. */
function report(stdout: string, trials: boolean): [string[], number, unknown] {
  const r = JSON.parse(stdout) as { results?: Array<{ id: string; passed: boolean }>; cases?: Array<{ id: string; head: { passed: number } }>; checkoutError?: unknown };
  const passed = trials ? r.cases![0]!.head.passed : Number(r.results![0]!.passed);
  return [(trials ? r.cases : r.results)!.map((x) => x.id), passed, r.checkoutError];
}

function child(cwd: string, state: string, args: string[], env: Record<string, string> = {}) {
  const dir = tmpDir('aidlc-evals-exit-preload-');
  const preload = path.join(dir, 'hold.mjs');
  writeFileSync(preload, PRELOAD, 'utf8');
  // spawnSync ends the child at LIMIT_MS: on the code before card T0-EVALS-EXIT the timer still holds it then.
  return spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, MAIN, 'evals', 'run', '--skip-model', ...args, '--json'], { cwd, encoding: 'utf8', windowsHide: true, timeout: LIMIT_MS, maxBuffer: 16 * 1024 * 1024, env: { ...process.env, AIDLC_STATE_DIR: state, ...env } });
}

for (const [name, args, pass, commit, exit] of ROWS) {
  test(`T0-EVALS-EXIT acceptance 1: ${name}: the child with a 60 s timer ends with exit ${exit}, the whole JSON and the whole stderr [R1] [R2]`, () => {
    const { cwd, id, state } = fixture(pass, commit);
    const r = child(cwd, state, args);
    assert.equal(r.error, undefined, `the child ended before the ${LIMIT_MS / 1000} s limit`);
    assert.equal(r.signal, null);
    assert.equal(r.status, exit, r.stderr.slice(-500));
    const [ids, passed, checkoutError] = report(r.stdout, args.length > 0);
    assert.deepEqual([ids, passed], [[id], pass && commit ? 1 : 0]);
    assert.equal(typeof checkoutError, commit ? 'undefined' : 'string');
    assert.equal(r.stderr, `${'e'.repeat(BIG)}\n`);
  });
}

for (const stream of ['stdout', 'stderr']) {
  test(`T0-EVALS-EXIT acceptance 2: an error in the callback of the ${stream} flush exits 1 after a passing gate [R3]`, () => {
    const { cwd, id, state } = fixture(true);
    const r = child(cwd, state, [], { T0_EVALS_EXIT_FLUSH_ERROR: stream });
    assert.equal(r.error, undefined, `the child ended before the ${LIMIT_MS / 1000} s limit`);
    assert.equal(r.status, 1);
    assert.deepEqual(report(r.stdout, false)[0], [id]);
  });
}

for (const [name, args, pass, commit, exit] of ROWS) {
  test(`T0-EVALS-EXIT acceptance 3: ${name}, in process: process.exit ends the action with exit ${exit} and the whole JSON [R1] [R4]`, async () => {
    const { cwd, id, state } = fixture(pass, commit);
    const r = await runCliInProcess(['evals', 'run', '--skip-model', ...args, '--json'], { cwd, env: { ...process.env, AIDLC_STATE_DIR: state } });
    assert.equal(r.status, exit, r.stderr);
    const [ids, passed, checkoutError] = report(r.stdout, args.length > 0);
    assert.deepEqual([ids, passed], [[id], pass && commit ? 1 : 0]);
    assert.equal(typeof checkoutError, commit ? 'undefined' : 'string');
    assert.equal(r.stderr, '');
  });
}

// Card T0-EVAL-CASE-REPLAY (issue 1135): `evals run --case <id> --trials <n>` replays one case and reports no suite gate.
/** A repository with the cases one, two and three, each passing, plus the `extra` files as [file name, id]. */
function replayFixture(extra: Array<[string, string]> = []) {
  const cwd = tmpDir('aidlc-evals-replay-');
  writeFileSync(path.join(cwd, 'note.txt'), 'hello world', 'utf8');
  git(cwd, 'init', '-q'), git(cwd, 'add', 'note.txt'), git(cwd, 'commit', '-q', '-m', 'fixture');
  mkdirSync(path.join(cwd, 'evals'));
  for (const [name, id] of [['one.json', 'one'], ['two.json', 'two'], ['three.json', 'three'], ...extra]) writeFileSync(path.join(cwd, 'evals', name!), JSON.stringify({ id, prompt: 'do it', checks: [{ type: 'contains', file: 'note.txt', text: 'hello' }] }));
  return { cwd, env: { ...process.env, AIDLC_STATE_DIR: tmpDir('aidlc-evals-replay-state-') } };
}

test('T0-EVAL-CASE-REPLAY acceptance 3: --case two --trials 3 runs that case alone, exits 0 and reports the replay with no gate; the text report says so on its first line [R1] [R3] [R4]', async () => {
  const { cwd, env } = replayFixture();
  const json = await runCliInProcess(['evals', 'run', '--skip-model', '--case', 'two', '--trials', '3', '--json'], { cwd, env });
  assert.equal(json.status, 0, json.stderr);
  const r = JSON.parse(json.stdout) as Record<string, unknown> & { cases: Array<{ id: string; head: { passed: number; trials: number } }> };
  assert.deepEqual({ replay: r['replay'], cases: r.cases.map((c) => [c.id, c.head.passed, c.head.trials]), keys: ['gate', 'threshold', 'verdict'].filter((k) => k in r) }, { replay: 'two', cases: [['two', 3, 3]], keys: [] });
  const text = await runCliInProcess(['evals', 'run', '--skip-model', '--case', 'two', '--trials', '1', '--no-json'], { cwd, env });
  assert.equal(text.status, 0, text.stderr);
  assert.equal(text.stdout.split('\n')[0], 'replay of case two: not a suite result, no gate');
});

test('T0-EVAL-CASE-REPLAY acceptance 4: --case without --trials, with --variant, with an id that matches no case, and in a directory with two files of that id is refused with exit 1 and no report [R2] [R4]', async () => {
  const rows: Array<[string[], string, Array<[string, string]>]> = [
    [['--skip-model', '--case', 'two'], 'evals run: --case needs --trials: a replay of one case is not a suite run', []],
    [['--provider', 'mock', '--case', 'two', '--trials', '3', '--variant', 'HEAD'], 'evals run: --case cannot be used with --variant', []],
    [['--skip-model', '--case', 'tw', '--trials', '1'], 'evals run: --case "tw" matches 0 cases, not 1', []],
    [['--skip-model', '--case', 'two', '--trials', '1'], 'both have the id "two"', [['two-copy.json', 'two']]],
  ];
  for (const [args, message, extra] of rows) {
    const { cwd, env } = replayFixture(extra);
    const r = await runCliInProcess(['evals', 'run', ...args], { cwd, env });
    assert.equal(r.status, 1, `${args.join(' ')}: ${r.stderr}`);
    assert.ok(r.stderr.includes(message), `${args.join(' ')}: ${r.stderr}`);
    assert.equal(r.stdout, '', `${args.join(' ')}: no report`);
  }
});

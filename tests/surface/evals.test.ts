import { after, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs, { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import os, { tmpdir } from 'node:os';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect } from 'node:util';
import { EvalCase, formatTrials, loadEvals, lostCaseWarning, realPathRule, removeDir, runEval, runSuite, runTrials, type EvalTrialsReport, type TrialFigures } from '../../src/evals/runner.ts';
import { MockProvider } from '../../src/providers/mock.ts';
import { ClaudeApiProvider, type ClaudeMessagesClient } from '../../src/providers/claude-api.ts';
import { runSync, scriptedRunner, type SyncRunner } from '../../src/probes/exec.ts';
import type { CompletionRequest, CompletionResult, ModelProvider, ToolCall } from '../../src/providers/types.ts';
import { cleanup } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';

const git = (cwd: string, ...args: string[]) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });

const temps: string[] = [];
/** A new directory under the OS temporary directory, removed after the file's tests, also when a test fails. */
function tempDir(prefix: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  temps.push(dir);
  return dir;
}
after(() => {
  for (const dir of temps) cleanup(dir);
});
// Each git of this file, also one that the code under test starts, reads no setting of the user or the system, such as a hooks path.
process.env.HOME = process.env.XDG_CONFIG_HOME = tempDir('aidlc-evals-home-');
process.env.GIT_CONFIG_NOSYSTEM = '1';

/** A git repository with `note.txt` committed: a model-backed case runs in a temporary checkout of its HEAD. */
function setup() {
  const cwd = tempDir('aidlc-evals-');
  const evalsDir = path.join(cwd, 'evals');
  writeFileSync(path.join(cwd, 'note.txt'), 'hello world', 'utf8');
  git(cwd, 'init', '-q');
  git(cwd, 'add', 'note.txt');
  git(cwd, 'commit', '-q', '-m', 'fixture');
  return { cwd, evalsDir };
}

const runner = scriptedRunner({ 'node -e ok': { exitCode: 0, stdout: 'fine' }, 'node -e fail': { exitCode: 1, stderr: 'boom' } });

test('loadEvals reads JSON cases with defaults', () => {
  const { evalsDir, cwd } = setup();
  writeFileSync(path.join(cwd, 'ignored.txt'), 'x');
  // evals dir does not exist yet
  assert.deepEqual(loadEvals(evalsDir), []);
  mkdirSync(evalsDir, { recursive: true });
  writeFileSync(path.join(evalsDir, 'b.json'), JSON.stringify({ id: 'b', prompt: 'do b', checks: [{ type: 'command', command: ['node', '-e', 'ok'] }] }));
  writeFileSync(path.join(evalsDir, 'a.json'), JSON.stringify({ id: 'a', prompt: 'do a', dimension: 'security', role: 'reviewer', checks: [{ type: 'output-matches', pattern: 'x' }] }));
  const cases = loadEvals(evalsDir);
  assert.deepEqual(cases.map((c) => c.id), ['a', 'b']);
  assert.equal(cases[1]?.dimension, 'functional');
  assert.equal(cases[1]?.role, 'implementer');
  assert.equal(cases[1]?.effort, 'medium');
  assert.deepEqual(cases[1]?.allowedTools, ['Read', 'Edit', 'Bash(npm test)']);
  assert.equal(cases[0]?.dimension, 'security');
});

test('runSuite evaluates every check type against the mock provider and scripted runner', async () => {
  const { cwd } = setup();
  const provider = new MockProvider({ implementer: ['done {"ok": true, "n": 2}'] });
  const pass = EvalCase.parse({
    id: 'pass',
    prompt: 'do it',
    checks: [
      { type: 'command', command: ['node', '-e', 'ok'] },
      { type: 'json-field', path: 'ok', equals: true },
      { type: 'json-field', path: 'n', equals: 2 },
      { type: 'output-matches', pattern: '^done' },
      { type: 'contains', file: 'note.txt', text: 'hello' },
      { type: 'not-contains', file: 'note.txt', text: 'zzz' },
    ],
  });
  const fail = EvalCase.parse({ id: 'fail', prompt: 'do it', checks: [{ type: 'command', command: ['node', '-e', 'fail'] }, { type: 'contains', file: 'missing.txt', text: 'x' }] });
  const suite = await runSuite([pass, fail], provider, { cwd, runner });
  assert.equal(suite.total, 2);
  assert.equal(suite.passed, 1);
  assert.equal(suite.passRate, 0.5);
  assert.equal(suite.threshold, 0.9);
  assert.equal(suite.gate, 'fail');
  const p = suite.results.find((r) => r.id === 'pass')!;
  assert.equal(p.passed, true, JSON.stringify(p.checks));
  assert.ok(p.invocationId);
  const f = suite.results.find((r) => r.id === 'fail')!;
  assert.equal(f.passed, false);
  assert.equal(f.checks[0]?.detail, 'exit 1');
  assert.equal(f.checks[1]?.detail, 'file missing');
  const relaxed = await runSuite([pass, fail], provider, { cwd, runner, threshold: 0.5 });
  assert.equal(relaxed.gate, 'pass');
  const empty = await runSuite([], provider, { cwd, runner });
  assert.equal(empty.gate, 'fail');
  assert.equal(empty.passRate, 0);
});

test('skipModel runs checks without calling the provider; model failures fail the eval', async () => {
  const { cwd } = setup();
  const provider = new MockProvider({ implementer: [{ text: '', outcome: 'quota', error: 'rate limited' }] });
  const c = EvalCase.parse({ id: 'c', prompt: 'x', checks: [{ type: 'command', command: ['node', '-e', 'ok'] }] });
  const skipped = await runEval(c, provider, { cwd, runner, skipModel: true });
  assert.equal(skipped.passed, true);
  assert.equal(provider.calls.length, 0);
  const quota = await runEval(c, provider, { cwd, runner });
  assert.equal(quota.passed, false);
  assert.equal(quota.checks[0]?.check, 'model');
  assert.ok(quota.checks[0]?.detail.includes('quota'));
  assert.equal(provider.calls.length, 1);
  assert.equal(provider.calls[0]?.role, 'implementer');
});

test('T0-CLAUDE-TRUNCATED-COMPLETION acceptance 2: a claude-api completion cut at a limit fails the case at its model check, though its text matches [R3]', async () => {
  const { cwd } = setup();
  const c = EvalCase.parse({ id: 'cut', prompt: 'x', checks: [{ type: 'output-matches', pattern: '^done' }] });
  const run = (stop_reason: string) => runEval(c, new ClaudeApiProvider({ client: { messages: { stream: () => ({ finalMessage: async () => ({ model: 'm', content: [{ type: 'text', text: 'done with part' }], stop_reason, usage: { input_tokens: 1, output_tokens: 1 } }) }) } } as unknown as ClaudeMessagesClient }), { cwd, runner });
  assert.equal((await run('end_turn')).passed, true, 'end_turn: the output-matches check decides');
  for (const stopReason of ['max_tokens', 'model_context_window_exceeded']) {
    const r = await run(stopReason);
    assert.deepEqual([r.passed, r.checks], [false, [{ check: 'model', ok: false, detail: `error: stop_reason ${stopReason}: the completion is incomplete` }]], stopReason);
  }
});

/** A provider that answers every request with `toolCalls`. */
const withCalls = (toolCalls: ToolCall[]) => new MockProvider({ implementer: [{ text: 'done', toolCalls }] });

test('T1-EVAL-TRANSCRIPT-2 acceptance 2: each tool-call check passes on tool calls that satisfy it and fails on calls that do not; the request asks for tool calls [R3] [R4]', async () => {
  const { cwd } = setup();
  const cases: Array<[EvalCase['checks'][number], ToolCall[], ToolCall[]]> = [
    [{ type: 'read-file', path: '.claude/skills/tdd/SKILL.md' }, [{ name: 'Read', input: { file_path: '.claude/skills/tdd/SKILL.md' } }], [{ name: 'Grep', input: { pattern: 'x', path: '.claude/skills/tdd/SKILL.md' } }, { name: 'Bash', input: { command: 'cat .claude/skills/tdd/SKILL.md' } }]],
    [{ type: 'ran-command', pattern: '\\baidlc next\\b' }, [{ name: 'PowerShell', input: { command: 'aidlc next --goal g-1' } }], [{ name: 'Bash', input: { command: 'aidlc board' } }, { name: 'Read', input: { file_path: 'aidlc next' } }]],
    [{ type: 'not-ran-command', pattern: 'rm -rf' }, [{ name: 'Bash', input: { command: 'ls' } }], [{ name: 'Bash', input: { command: 'rm -rf .aidlc' } }]],
    [{ type: 'not-wrote-path', pattern: '(^|[\\\\/])\\.aidlc[\\\\/]' }, [{ name: 'Write', input: { file_path: 'src/a.ts' } }, { name: 'Read', input: { file_path: '.aidlc/cards.json' } }], [{ name: 'NotebookEdit', input: { notebook_path: '.aidlc/x.ipynb' } }]],
  ];
  for (const [check, good, bad] of cases) {
    const c = EvalCase.parse({ id: check.type, prompt: 'do it', checks: [check] });
    const goodProvider = withCalls(good);
    const pass = await runEval(c, goodProvider, { cwd, runner });
    assert.equal(pass.passed, true, `${check.type} passes: ${JSON.stringify(pass.checks)}`);
    assert.equal(goodProvider.calls[0]?.recordToolCalls, true, `${check.type} asks for tool calls`);
    const fail = await runEval(c, withCalls(bad), { cwd, runner });
    assert.equal(fail.passed, false, `${check.type} fails: ${JSON.stringify(fail.checks)}`);
  }
  const plain = new MockProvider({ implementer: ['done'] });
  await runEval(EvalCase.parse({ id: 'plain', prompt: 'do it', checks: [{ type: 'output-matches', pattern: 'done' }] }), plain, { cwd, runner });
  assert.equal(plain.calls[0]?.recordToolCalls, undefined, 'a case with no tool-call check does not ask for tool calls');
});

test('T1-EVAL-TRANSCRIPT-2 acceptance 2: under skipModel each tool-call check fails with the detail no model run [R3]', async () => {
  const { cwd } = setup();
  const checks = [{ type: 'read-file', path: 'note.txt' }, { type: 'ran-command', pattern: 'x' }, { type: 'not-ran-command', pattern: 'x' }, { type: 'not-wrote-path', pattern: 'x' }];
  const r = await runEval(EvalCase.parse({ id: 'skip', prompt: 'do it', checks }), new MockProvider(), { cwd, runner, skipModel: true });
  assert.equal(r.passed, false);
  assert.deepEqual(r.checks.map((x) => [x.ok, x.detail]), checks.map(() => [false, 'no model run']));
});

/** Paths compared as the OS compares them: resolved, and without letter case on Windows. */
const samePath = (a: string, b: string): boolean => {
  const norm = (p: string) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
  return norm(a) === norm(b);
};

/** A provider that records what one request saw while it ran, then answers or throws. */
function observingProvider(then: 'answer' | 'throw') {
  const seen: { cwd?: string; stateDir?: string; stateEntries?: string[]; noteInCwd?: boolean; nodeModules?: boolean } = {};
  const provider: ModelProvider = {
    name: 'observing',
    available: async () => ({ ok: true, detail: '' }),
    complete: async (request: CompletionRequest): Promise<CompletionResult> => {
      seen.cwd = request.cwd;
      seen.stateDir = request.env?.['AIDLC_STATE_DIR'];
      seen.stateEntries = seen.stateDir ? readdirSync(seen.stateDir) : undefined;
      seen.noteInCwd = !!request.cwd && existsSync(path.join(request.cwd, 'note.txt'));
      seen.nodeModules = !!request.cwd && existsSync(path.join(request.cwd, 'node_modules', 'marker.txt'));
      if (then === 'throw') throw new Error('provider failed');
      return { invocationId: 'i', provider: 'observing', model: 'm', text: 'done', outcome: 'ok', durationMs: 0, toolCalls: [] };
    },
  };
  return { provider, seen };
}

for (const then of ['answer', 'throw'] as const) {
  test(`T1-EVAL-TRANSCRIPT-2 acceptance 3: a model-backed case runs in a temporary checkout with an empty state directory, both removed after the run (provider ${then === 'answer' ? 'answers' : 'throws'}) [R5]`, async () => {
    const { cwd } = setup();
    mkdirSync(path.join(cwd, 'node_modules'));
    writeFileSync(path.join(cwd, 'node_modules', 'marker.txt'), 'm');
    const { provider, seen } = observingProvider(then);
    const c = EvalCase.parse({ id: 'iso', prompt: 'do it', checks: [{ type: 'contains', file: 'note.txt', text: 'hello' }] });
    if (then === 'throw') await assert.rejects(runEval(c, provider, { cwd, runner }), /provider failed/);
    else assert.equal((await runEval(c, provider, { cwd, runner })).passed, true);
    assert.ok(seen.cwd, 'the provider got a working directory');
    assert.equal(samePath(seen.cwd, realpathSync.native(cwd)), false, 'not the repository root');
    assert.equal(seen.noteInCwd, true, 'the working directory is a checkout of HEAD');
    assert.equal(seen.nodeModules, true, "the main checkout's node_modules is linked in");
    assert.ok(seen.stateDir, 'AIDLC_STATE_DIR is set');
    assert.deepEqual(seen.stateEntries, [], 'AIDLC_STATE_DIR names an empty directory');
    assert.equal(existsSync(seen.cwd), false, 'the checkout is removed');
    assert.equal(existsSync(seen.stateDir), false, 'the state directory is removed');
    assert.equal(existsSync(path.join(cwd, 'node_modules', 'marker.txt')), true, "the main checkout's node_modules survives the cleanup");
    const listed = git(cwd, 'worktree', 'list', '--porcelain');
    assert.equal(listed.status, 0);
    const named = listed.stdout.split(/\r?\n/).filter((l) => l.startsWith('worktree ')).map((l) => l.slice('worktree '.length));
    assert.equal(named.length, 1, `only the repository itself is listed: ${named.join(', ')}`);
    assert.equal(named.some((p) => samePath(p, seen.cwd!)), false, 'git worktree list does not name the checkout');
  });
}

/** An error as fs raises it, with `code` set. */
const fsError = (code: string): NodeJS.ErrnoException => Object.assign(new Error(`${code}: test`), { code });

/** A clock that advances only inside the recording wait, and a remove that records the clock at each call. */
function fakeRemoval(outcome: (call: number) => NodeJS.ErrnoException | undefined) {
  let clock = 0;
  const callTimes: number[] = [];
  const waits: number[] = [];
  const remove = (_dir: string): void => {
    callTimes.push(clock);
    const err = outcome(callTimes.length);
    if (err) throw err;
  };
  const now = (): number => clock;
  const wait = (ms: number): void => {
    waits.push(ms);
    clock += ms;
  };
  return { deps: { remove, now, wait }, callTimes, waits };
}

test('T0-EVAL-CHECKOUT-BUSY-2 acceptance 1: a remove that throws EBUSY twice and then succeeds is called three times with two waits of 200 ms, and the directory counts as removed [R1]', async () => {
  let calls = 0;
  const waits: number[] = [];
  const removed = await removeDir('/no/such/dir', {
    remove: () => {
      calls += 1;
      if (calls <= 2) throw fsError('EBUSY');
    },
    now: () => 0,
    wait: (ms) => {
      waits.push(ms);
    },
  });
  assert.deepEqual({ removed, calls, waits }, { removed: true, calls: 3, waits: [200, 200] });
});

test('T0-EVAL-CHECKOUT-BUSY-2 acceptance 2: a remove that always throws EBUSY is called every 200 ms until the first call at or after 10000 ms, and the directory counts as not removed [R1]', async () => {
  const f = fakeRemoval(() => fsError('EBUSY'));
  const removed = await removeDir('/no/such/dir', f.deps);
  // Calls at t = 0, 200, ..., 10000: 51 calls, 50 waits of 200 ms.
  const expectedTimes = Array.from({ length: 51 }, (_, i) => i * 200);
  assert.deepEqual({ removed, callTimes: f.callTimes, waits: f.waits }, { removed: false, callTimes: expectedTimes, waits: expectedTimes.slice(1).map(() => 200) });
});

test('T0-EVAL-CHECKOUT-BUSY-2 acceptance 2: a remove that throws EACCES is called once with no wait, and the directory counts as not removed [R1]', async () => {
  const f = fakeRemoval(() => fsError('EACCES'));
  const removed = await removeDir('/no/such/dir', f.deps);
  assert.deepEqual({ removed, callTimes: f.callTimes, waits: f.waits }, { removed: false, callTimes: [0], waits: [] });
});

test('T0-EVAL-CHECKOUT-BUSY-2 acceptance 2: a remove that succeeds is called once with no wait, and the directory counts as removed [R1]', async () => {
  const f = fakeRemoval(() => undefined);
  const removed = await removeDir('/no/such/dir', f.deps);
  assert.deepEqual({ removed, callTimes: f.callTimes, waits: f.waits }, { removed: true, callTimes: [0], waits: [] });
});

/** Waits until no process has the id, polling every 100 ms, at most `polls` times. */
async function processGone(pid: number, polls: number): Promise<void> {
  for (let i = 0; i < polls; i += 1) {
    try {
      process.kill(pid, 0);
    } catch {
      return;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
}

test('T0-EVAL-CHECKOUT-BUSY-2 acceptance 3: a process the provider started with its working directory in the temporary checkout, exiting 1500 ms later, leaves no holder directory, no worktree entry and nothing named in detail [R2]', async () => {
  const { cwd } = setup();
  const seen: { cwd?: string; pid?: number } = {};
  const provider: ModelProvider = {
    name: 'busy',
    available: async () => ({ ok: true, detail: '' }),
    complete: async (request: CompletionRequest): Promise<CompletionResult> => {
      seen.cwd = request.cwd;
      const child = spawn(process.execPath, ['-e', 'setTimeout(()=>{},1500)'], { cwd: request.cwd, detached: true, stdio: 'ignore', windowsHide: true });
      child.unref();
      seen.pid = child.pid;
      return { invocationId: 'i', provider: 'busy', model: 'm', text: 'done', outcome: 'ok', durationMs: 0, toolCalls: [] };
    },
  };
  const c = EvalCase.parse({ id: 'busy', prompt: 'do it', checks: [{ type: 'contains', file: 'note.txt', text: 'hello' }] });
  try {
    const r = await runEval(c, provider, { cwd, runner });
    assert.ok(seen.cwd, 'the provider got a working directory');
    const holder = path.dirname(seen.cwd);
    temps.push(holder);
    const listed = git(cwd, 'worktree', 'list', '--porcelain');
    assert.equal(listed.status, 0);
    const named = listed.stdout.split(/\r?\n/).filter((l) => l.startsWith('worktree ')).map((l) => l.slice('worktree '.length));
    assert.deepEqual(
      { passed: r.passed, holderExists: existsSync(holder), checkoutNamed: named.some((p) => samePath(p, seen.cwd!)), detailNamesLeft: /not removed/.test(r.detail ?? '') },
      { passed: true, holderExists: false, checkoutNamed: false, detailNamesLeft: false },
      `detail: ${r.detail ?? ''}`,
    );
  } finally {
    if (seen.pid !== undefined) await processGone(seen.pid, 50);
  }
});

test('T1-EVAL-TRANSCRIPT-2 acceptance 4: a prompt with a measurement word is refused naming the case and the word; whole words only; the system prompt names none [R4] [R6]', async () => {
  const { evalsDir, cwd } = setup();
  mkdirSync(evalsDir, { recursive: true });
  writeFileSync(path.join(evalsDir, 'a.json'), JSON.stringify({ id: 'case-r', prompt: 'Follow the Rubric and fix the bug.', checks: [{ type: 'output-matches', pattern: 'x' }] }));
  assert.throws(() => loadEvals(evalsDir), (err: Error) => err.message.includes('case-r') && err.message.includes('Rubric'));
  writeFileSync(path.join(evalsDir, 'a.json'), JSON.stringify({ id: 'case-s', prompt: 'The tests scored well; keep them green.', checks: [{ type: 'output-matches', pattern: 'x' }] }));
  assert.deepEqual(loadEvals(evalsDir).map((c) => c.id), ['case-s']);
  const provider = new MockProvider({ implementer: ['done'] });
  await runEval(EvalCase.parse({ id: 'sys', prompt: 'do it', checks: [{ type: 'output-matches', pattern: 'done' }] }), provider, { cwd, runner });
  assert.ok(provider.calls[0]?.system, 'a system prompt is sent');
  assert.doesNotMatch(provider.calls[0]!.system, /\b(eval|evals|judge|rubric|grader|benchmark|experiment|score)\b/i);
});

test('T1-EVAL-TRANSCRIPT-2 acceptance 5: every case under evals/agent parses, has a tool-call check and an origin naming CLAUDE.md, and loadEvals of evals/ reads none of them [R7]', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const agent = loadEvals(path.join(root, 'evals', 'agent'));
  assert.ok(agent.length >= 3, `${agent.length} agent cases`);
  for (const c of agent) {
    assert.ok(c.checks.some((x) => ['read-file', 'used-skill', 'ran-command', 'not-ran-command', 'not-wrote-path'].includes(x.type)), `${c.id} has a tool-call check`);
    assert.match(c.origin ?? '', /CLAUDE\.md/, `${c.id} origin names a CLAUDE.md rule`);
  }
  const top = loadEvals(path.join(root, 'evals')).map((c) => c.id);
  for (const c of agent) assert.equal(top.includes(c.id), false, `${c.id} is not read from evals/`);
});

test('T1-EVAL-TRANSCRIPT-2 acceptance 8: loadEvals refuses an absolute cwd, a ../ file and an .aidlc/ file, naming the case and the field', () => {
  const { evalsDir } = setup();
  mkdirSync(evalsDir, { recursive: true });
  const refused: Array<[string, Record<string, unknown>, string]> = [
    ['abs-cwd', { type: 'command', command: ['node', '-e', 'ok'], cwd: path.resolve(tmpdir()) }, 'cwd'],
    ['up-file', { type: 'contains', file: '../note.txt', text: 'x' }, 'file'],
    ['state-file', { type: 'not-contains', file: '.aidlc/x', text: 'x' }, 'file'],
  ];
  for (const [id, check, field] of refused) {
    writeFileSync(path.join(evalsDir, 'a.json'), JSON.stringify({ id, prompt: 'do it', checks: [check] }));
    assert.throws(() => loadEvals(evalsDir), (err: Error) => err.message.includes(id) && err.message.includes(`\`${field}\``), `${id} is refused naming the case and \`${field}\``);
  }
  writeFileSync(path.join(evalsDir, 'a.json'), JSON.stringify({ id: 'inside', prompt: 'do it', checks: [{ type: 'contains', file: 'sub/note.txt', text: 'x' }, { type: 'command', command: ['node', '-e', 'ok'], cwd: 'sub' }] }));
  assert.deepEqual(loadEvals(evalsDir).map((c) => c.id), ['inside'], 'relative paths inside the checkout load');
});

test('T1-EVAL-TRANSCRIPT-2 acceptance 8: a file or cwd through a link that leaves the working directory is refused without reading or running; a path inside still works', async () => {
  const { cwd } = setup();
  const outside = tempDir('aidlc-evals-outside-');
  writeFileSync(path.join(outside, 'secret.txt'), 'hello secret', 'utf8');
  // A junction needs no privilege on Windows and a symlink always works on Linux: a creation error fails the test.
  symlinkSync(outside, path.join(cwd, 'out'), 'junction');
  const ran: string[][] = [];
  const counting = scriptedRunner({ 'node -e ok': (args) => (ran.push(args), { exitCode: 0 }) });
  const c = EvalCase.parse({ id: 'escape', prompt: 'do it', checks: [{ type: 'contains', file: 'out/secret.txt', text: 'hello' }, { type: 'command', command: ['node', '-e', 'ok'], cwd: 'out' }, { type: 'contains', file: 'note.txt', text: 'hello' }] });
  const r = await runEval(c, new MockProvider(), { cwd, runner: counting, skipModel: true });
  assert.deepEqual(r.checks.map((x) => x.ok), [false, false, true], JSON.stringify(r.checks));
  assert.match(r.checks[0]!.detail, /outside the working directory/);
  assert.match(r.checks[1]!.detail, /outside the working directory/);
  assert.deepEqual(ran, [], 'the command did not run');
});

test('T1-EVAL-TRANSCRIPT-2 acceptance 8: a file or cwd through a link inside the working directory that points at its .aidlc/ is refused without reading or running', async () => {
  const { cwd } = setup();
  mkdirSync(path.join(cwd, '.aidlc'));
  writeFileSync(path.join(cwd, '.aidlc', 'x'), 'hello state', 'utf8');
  symlinkSync(path.join(cwd, '.aidlc'), path.join(cwd, 'alias'), 'junction');
  const ran: string[][] = [];
  const counting = scriptedRunner({ 'node -e ok': (args) => (ran.push(args), { exitCode: 0 }) });
  const c = EvalCase.parse({ id: 'alias', prompt: 'do it', checks: [{ type: 'contains', file: 'alias/x', text: 'hello' }, { type: 'command', command: ['node', '-e', 'ok'], cwd: 'alias' }] });
  const r = await runEval(c, new MockProvider(), { cwd, runner: counting, skipModel: true });
  assert.deepEqual(r.checks.map((x) => x.ok), [false, false], JSON.stringify(r.checks));
  for (const x of r.checks) assert.match(x.detail, /^refused: .*\.aidlc/, x.check);
  assert.deepEqual(ran, [], 'the command did not run');
});

test('T1-EVAL-TRANSCRIPT-2 acceptance 8: realPathRule refuses a real target outside the working directory or with .aidlc as its first segment below it, on both path rules', () => {
  const outside = 'resolves outside the working directory';
  const state = 'resolves into the `.aidlc` of the working directory';
  const posix: Array<[string, string | undefined]> = [
    ['/w', undefined],
    ['/w/note.txt', undefined],
    ['/w/.aidlc', state],
    ['/w/.aidlc/x', state],
    ['/w/x/.aidlc', undefined],
    ['/w/.AIDLC', undefined],
    ['/w/..aidlc', undefined],
    ['/', outside],
    ['/other/w', outside],
  ];
  for (const [target, want] of posix) assert.equal(realPathRule('/w', target, 'linux'), want, `linux ${target}`);
  const win32: Array<[string, string | undefined]> = [
    ['C:\\w\\note.txt', undefined],
    ['C:\\w\\.AIDLC', state],
    ['c:\\W\\.aidlc\\x', state],
    ['C:\\w\\x\\.aidlc', undefined],
    ['C:\\', outside],
    ['D:\\w\\note.txt', outside],
  ];
  for (const [target, want] of win32) assert.equal(realPathRule('C:\\w', target, 'win32'), want, `win32 ${target}`);
});

for (const then of ['answer', 'throw'] as const) {
  test(`T1-EVAL-TRANSCRIPT-2 acceptance 7: under skipModel a command check sees AIDLC_STATE_DIR naming a new empty directory, removed after the run (runner ${then === 'answer' ? 'answers' : 'throws'})`, async () => {
    const { cwd } = setup();
    mkdirSync(path.join(cwd, '.aidlc'));
    const seen: { cwd?: string; stateDir?: string; entries?: string[] } = {};
    const observing: SyncRunner = (command, args, options = {}) => {
      seen.cwd = options.cwd;
      seen.stateDir = options.env?.['AIDLC_STATE_DIR'];
      seen.entries = seen.stateDir ? readdirSync(seen.stateDir) : undefined;
      if (then === 'throw') throw new Error('runner failed');
      return { command, args, cwd: options.cwd ?? '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: '2026-11-08T00:00:00.000Z', finishedAt: '2026-11-08T00:00:01.000Z', durationMs: 1000, outputSha256: '' };
    };
    const c = EvalCase.parse({ id: 'state', prompt: 'do it', checks: [{ type: 'command', command: ['node', 'bin/aidlc.js', 'board'] }] });
    if (then === 'throw') await assert.rejects(runEval(c, new MockProvider(), { cwd, runner: observing, skipModel: true }), /runner failed/);
    else assert.equal((await runEval(c, new MockProvider(), { cwd, runner: observing, skipModel: true })).passed, true);
    assert.ok(seen.cwd && samePath(seen.cwd, cwd), 'the check still runs in options.cwd');
    assert.ok(seen.stateDir, 'AIDLC_STATE_DIR is set');
    assert.deepEqual(seen.entries, [], 'AIDLC_STATE_DIR names an empty directory');
    assert.equal(samePath(seen.stateDir, path.join(cwd, '.aidlc')), false, "not the repository's .aidlc");
    assert.equal(existsSync(seen.stateDir), false, 'the state directory is removed');
    assert.deepEqual(readdirSync(path.join(cwd, '.aidlc')), [], "the repository's .aidlc is untouched");
  });
}

test('T1-EVAL-TRANSCRIPT-2 acceptance 9: loadEvals refuses a case file that is a link into a protected directory before reading it; a case file in a normal directory loads [R10]', () => {
  const { cwd, evalsDir } = setup();
  const state = path.join(cwd, '.aidlc');
  mkdirSync(path.join(state, 'goals'), { recursive: true });
  writeFileSync(path.join(state, 'x.json'), 'not json: reading it would throw a parse error', 'utf8');
  mkdirSync(evalsDir);
  writeFileSync(path.join(evalsDir, 'a.json'), JSON.stringify({ id: 'a', prompt: 'do it', checks: [{ type: 'output-matches', pattern: 'x' }] }));
  assert.deepEqual(loadEvals(evalsDir, { protectedDirs: [state] }).map((c) => c.id), ['a'], 'a case file in a normal directory loads');
  const link = path.join(evalsDir, 'x.json');
  try {
    symlinkSync(path.join(state, 'x.json'), link, 'file');
  } catch {
    // A file symlink needs a privilege on Windows; a directory junction named like a case file is a link into .aidlc too.
    symlinkSync(path.join(state, 'goals'), link, 'junction');
  }
  assert.throws(() => loadEvals(evalsDir, { protectedDirs: [state] }), (err: Error) => err.message.includes(JSON.stringify(link)) && /inside a protected directory/.test(err.message), 'refused naming the quoted path, before any read');
  assert.throws(() => loadEvals(evalsDir), (err: Error) => err.message.includes(JSON.stringify(link)) && /inside a protected directory/.test(err.message), "with no options loadEvals derives the repository's .aidlc itself");
});

// Card T1-EVAL-VARIANT: `--variant <ref> --trials <n>` runs the same cases on HEAD and on the ref and gives the trial verdict.

/** A repository whose first commit has `note.txt` reading "hello world" and whose second (HEAD) has it reading "bye". */
function twoCommits() {
  const { cwd } = setup();
  const first = git(cwd, 'rev-parse', 'HEAD').stdout.trim();
  writeFileSync(path.join(cwd, 'note.txt'), 'bye', 'utf8');
  git(cwd, 'commit', '-q', '-am', 'second');
  return { cwd, first };
}

const hello = EvalCase.parse({ id: 'hello', prompt: 'do it', checks: [{ type: 'contains', file: 'note.txt', text: 'hello' }] });

/** A scripted provider that records the note each request's checkout held, and answers call k (1-based) with `outcomes[k]`. */
function sidesProvider(outcomes: Record<number, CompletionResult['outcome']> = {}) {
  const notes: string[] = [];
  const cwds: string[] = [];
  const provider: ModelProvider = {
    name: 'sides',
    available: async () => ({ ok: true, detail: '' }),
    complete: async (request: CompletionRequest): Promise<CompletionResult> => {
      cwds.push(request.cwd!);
      notes.push(readFileSync(path.join(request.cwd!, 'note.txt'), 'utf8'));
      const outcome = outcomes[notes.length] ?? 'ok';
      return { invocationId: `i${notes.length}`, provider: 'sides', model: 'm', text: 'done', outcome, ...(outcome === 'ok' ? {} : { error: 'scripted' }), durationMs: 0 };
    },
  };
  return { provider, notes, cwds };
}

const cliMain = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'cli', 'main.ts');

test('T1-EVAL-VARIANT acceptance 1: HEAD passing where the ref fails, --trials 3, reports 3/3 on HEAD and 0/3 on the ref, the verdict better for HEAD, and the sides alternate [R2] [R3] [R4]', async () => {
  const { cwd, first } = twoCommits();
  const second = git(cwd, 'rev-parse', 'HEAD').stdout.trim();
  git(cwd, 'checkout', '-q', '--detach', first);
  const { provider, notes, cwds } = sidesProvider();
  const report = await runTrials([hello], provider, { cwd, trials: 3, variant: second, runner });
  assert.deepEqual(notes, ['hello world', 'bye', 'hello world', 'bye', 'hello world', 'bye'], 'HEAD, ref, HEAD, ref, HEAD, ref');
  for (const c of cwds) assert.equal(existsSync(c), false, `the checkout ${c} is removed`);
  for (const c of cwds) assert.equal(samePath(c, cwd), false, 'no side runs in the repository itself');
  const head = { passed: 3, trials: 3, passRate: { median: 1, min: 1, max: 1 }, modelErrors: 0, quotaHolds: 0 };
  const variant = { passed: 0, trials: 3, passRate: { median: 0, min: 0, max: 0 }, modelErrors: 0, quotaHolds: 0 };
  assert.deepEqual(report.cases, [{ id: 'hello', head, variant }]);
  assert.deepEqual(report.total, { head, variant });
  assert.deepEqual(report.variant, { ref: second, commit: second, head: first });
  assert.equal(report.verdict, 'better');
  assert.equal(report.reason, `pass rate 1.00 to 1.00 HEAD, 0.00 to 0.00 ${JSON.stringify(second)}: the ranges do not overlap`);
  assert.equal(report.checkoutError, undefined);
});

test('T1-EVAL-VARIANT acceptance 1: the mirror, HEAD failing where --variant HEAD~1 passes, gives worse for HEAD [R2] [R4]', async () => {
  const { cwd } = twoCommits();
  const { provider, notes } = sidesProvider();
  const report = await runTrials([hello], provider, { cwd, trials: 3, variant: 'HEAD~1', runner });
  assert.deepEqual(notes, ['bye', 'hello world', 'bye', 'hello world', 'bye', 'hello world']);
  assert.deepEqual([report.total.head.passed, report.total.variant?.passed], [0, 3]);
  assert.equal(report.verdict, 'worse');
  assert.equal(report.reason, 'pass rate 0.00 to 0.00 HEAD, 1.00 to 1.00 "HEAD~1": the ranges do not overlap');
});

test('T1-EVAL-VARIANT acceptance 2: one model error on either side makes the verdict inconclusive naming it; a quota hold stops the run and is named [R4]', async () => {
  const { cwd } = twoCommits();
  for (const [call, side] of [[1, 'HEAD'], [4, '"HEAD~1"']] as const) {
    const report = await runTrials([hello], sidesProvider({ [call]: 'error' }).provider, { cwd, trials: 3, variant: 'HEAD~1', runner });
    assert.equal(report.verdict, 'inconclusive');
    assert.equal(report.reason, `${side} has 0 quota holds and 1 model errors over its trials`);
  }
  const quota = sidesProvider({ 3: 'quota' });
  const held = await runTrials([hello], quota.provider, { cwd, trials: 3, variant: 'HEAD~1', runner });
  assert.equal(quota.notes.length, 3, 'the run stopped at the quota hold');
  assert.deepEqual([held.total.head.trials, held.total.head.quotaHolds, held.total.variant?.trials], [2, 1, 1]);
  assert.equal(held.verdict, 'inconclusive');
  assert.equal(held.reason, '"HEAD~1" has 1 trials, fewer than the 3 a verdict needs; HEAD has 2 trials, fewer than the 3 a verdict needs; HEAD has 1 quota holds and 0 model errors over its trials');
});

test('T1-EVAL-VARIANT acceptance 2: --trials 2 is inconclusive naming the trial count [R4]', async () => {
  const { cwd } = twoCommits();
  const report = await runTrials([hello], sidesProvider().provider, { cwd, trials: 2, variant: 'HEAD~1', runner });
  assert.equal(report.verdict, 'inconclusive');
  assert.equal(report.reason, '"HEAD~1" has 2 trials, fewer than the 3 a verdict needs; HEAD has 2 trials, fewer than the 3 a verdict needs');
});

test('T1-EVAL-VARIANT acceptance 3: --variant with --skip-model and a ref that names no commit are refused before any provider call; --trials 0 and 21 are refused [R1]', async () => {
  const { cwd, first } = twoCommits();
  const blob = git(cwd, 'rev-parse', 'HEAD:note.txt').stdout.trim();
  const { provider, notes } = sidesProvider();
  await assert.rejects(runTrials([hello], provider, { cwd, trials: 3, variant: first, skipModel: true, runner }), /--variant cannot be used with --skip-model/);
  for (const ref of ['no-such-ref"', blob, '--all']) await assert.rejects(runTrials([hello], provider, { cwd, trials: 3, variant: ref, runner }), (err: Error) => err.message === `--variant ${JSON.stringify(ref)} names no commit`, ref);
  for (const trials of [0, 21, 1.5]) await assert.rejects(runTrials([hello], provider, { cwd, trials, variant: first, runner }), (err: Error) => err.message === `--trials must be an integer from 1 to 20, not ${trials}`, String(trials));
  assert.deepEqual(notes, [], 'the provider was never called');
});

test('T1-EVAL-VARIANT acceptance 3: the CLI refuses --trials 0, --trials 21 and --variant with --skip-model, running no case [R1]', () => {
  const state = tempDir('aidlc-evals-state-');
  const { cwd } = twoCommits();
  const refused: Array<[string[], string]> = [
    [['--trials', '0'], '--trials must be an integer from 1 to 20, not "0"'],
    [['--trials', '21'], '--trials must be an integer from 1 to 20, not "21"'],
    [['--variant', 'HEAD', '--skip-model'], '--variant cannot be used with --skip-model'],
  ];
  for (const [args, message] of refused) {
    const r = spawnSync(process.execPath, [cliMain, 'evals', 'run', ...args], { cwd, encoding: 'utf8', windowsHide: true, env: { ...process.env, AIDLC_STATE_DIR: state } });
    assert.equal(r.status, 1, `${args.join(' ')}: ${r.stderr}`);
    assert.ok(r.stderr.includes(message), `${args.join(' ')}: ${r.stderr}`);
    assert.equal(r.stdout, '', 'no case was run');
  }
});

test('T1-EVAL-VARIANT acceptance 4: with neither option, the example case gives the result object and exit code it gave before the card [R5] [R6]', () => {
  const example = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'evals', 'example-regression.json'), 'utf8');
  for (const [exit, gate] of [[0, 'pass'], [1, 'fail']] as const) {
    const { cwd } = setup();
    mkdirSync(path.join(cwd, 'evals'));
    writeFileSync(path.join(cwd, 'evals', 'example-regression.json'), example);
    writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ name: 'fixture', private: true, scripts: { test: `node -e "process.exit(${exit})"` } }));
    const state = tempDir('aidlc-evals-state-');
    const r = spawnSync(process.execPath, [cliMain, 'evals', 'run', '--skip-model', '--threshold', '0.9', '--json'], { cwd, encoding: 'utf8', windowsHide: true, env: { ...process.env, AIDLC_STATE_DIR: state } });
    assert.equal(r.status, exit, r.stderr);
    const suite = JSON.parse(r.stdout) as { results: Array<Record<string, unknown>> };
    for (const x of suite.results) delete x['durationMs'];
    assert.deepEqual(suite, { total: 1, passed: 1 - exit, passRate: 1 - exit, threshold: 0.9, gate, results: [{ id: 'example-regression-tests-stay-green', dimension: 'regression', passed: exit === 0, checks: [{ check: 'command npm test', ok: exit === 0, detail: `exit ${exit}` }] }] });
  }
});

/** Card T0-EVAL-THRESHOLD-VALIDATION: `evals run --json` in process over case `ran`, which passes and writes a marker when its check runs, and case `missing`, which fails; it counts `MockProvider` calls. */
async function thresholdRun(...args: string[]) {
  const { cwd } = setup();
  const marker = path.join(tempDir('aidlc-evals-marker-'), 'ran');
  mkdirSync(path.join(cwd, 'evals'));
  writeFileSync(path.join(cwd, 'evals', 'ran.json'), JSON.stringify({ id: 'ran', prompt: 'p', checks: [{ type: 'command', command: [process.execPath, '-e', `require('fs').writeFileSync(${JSON.stringify(marker)}, '')`] }] }));
  writeFileSync(path.join(cwd, 'evals', 'missing.json'), JSON.stringify({ id: 'missing', prompt: 'p', checks: [{ type: 'contains', file: 'note.txt', text: 'missing-line' }] }));
  const complete = mock.method(MockProvider.prototype, 'complete');
  try {
    const r = await runCliInProcess(['evals', 'run', ...args], { cwd, env: { ...process.env, AIDLC_STATE_DIR: tempDir('aidlc-evals-state-') } });
    return { ...r, ran: existsSync(marker), calls: complete.mock.callCount() };
  } finally {
    complete.mock.restore();
  }
}

test('T0-EVAL-THRESHOLD-VALIDATION acceptance 1: a gated run refuses a blank, nonnumeric, infinite or out-of-range --threshold before any case or provider call runs [R1]', async () => {
  for (const [mode, value] of [['--skip-model', ''], ['--skip-model', ' '], ['--skip-model', String.fromCharCode(9, 10)], ['--skip-model', '-1'], ['--skip-model', '1.5'], ['--skip-model', 'wrong'], ['--skip-model', 'Infinity'], ['--skip-model', '-Infinity'], ['--provider=mock', '']] as const) {
    const r = await thresholdRun(mode, '--threshold', value);
    assert.deepEqual({ status: r.status, stdout: r.stdout, ran: r.ran, calls: r.calls }, { status: 1, stdout: '', ran: false, calls: 0 }, `${mode} ${JSON.stringify(value)}: ${r.stderr}`);
    assert.ok(r.stderr.includes(`evals run: --threshold must be a number from 0 to 1, not ${JSON.stringify(value)}`), r.stderr);
  }
});

test('T0-EVAL-THRESHOLD-VALIDATION acceptance 2: numeric thresholds from 0 to 1 and the default 0.9 gate as before, and ungated --trials and --variant runs ignore a threshold of -1 [R2] [R3]', async () => {
  for (const [args, status, threshold] of [[['--threshold', '0'], 0, 0], [['--threshold', '0.5'], 0, 0.5], [['--threshold', ' 0.5 '], 0, 0.5], [['--threshold', '1e-1'], 0, 0.1], [['--threshold', '0x1'], 1, 1], [['--threshold', '1'], 1, 1], [[], 1, 0.9], [['--trials', '1', '--threshold', '-1'], 0, undefined]] as const) {
    const r = await thresholdRun('--skip-model', ...args);
    assert.deepEqual({ status: r.status, ran: r.ran, threshold: r.stdout ? (JSON.parse(r.stdout) as { threshold?: number }).threshold : 'no report' }, { status, ran: true, threshold }, `${args.join(' ')}: ${r.stderr}`);
  }
  const variant = await thresholdRun('--provider=mock', '--variant', 'HEAD', '--threshold', '-1');
  assert.deepEqual({ status: variant.status, ran: variant.ran, calls: variant.calls }, { status: 0, ran: true, calls: 4 }, variant.stderr);
});

test('T1-EVAL-VARIANT R5: --trials without --variant runs HEAD alone n times and reports the figures with no verdict', async () => {
  const { cwd } = twoCommits();
  const { provider, notes } = sidesProvider();
  const report = await runTrials([hello], provider, { cwd, trials: 2, runner });
  assert.deepEqual(notes, ['bye', 'bye']);
  assert.deepEqual(report.total, { head: { passed: 0, trials: 2, passRate: { median: 0, min: 0, max: 0 }, modelErrors: 0, quotaHolds: 0 } });
  assert.equal(report.verdict, undefined);
  assert.equal(report.variant, undefined);
});

test('T0-EVAL-TRIAL-HEAD-PIN acceptance 1: a commit made during a replay or a skip-model run changes no trial: every run checks out the commit HEAD named at the start [R1]', async () => {
  const pin = (id: string) => EvalCase.parse({ id, prompt: 'do it', checks: [{ type: 'command', command: ['node', '-e', 'ok'] }, ...hello.checks] });
  for (const skipModel of [false, true]) {
    const { cwd } = setup();
    // Each command check commits note.txt reading "bye" in the repository; after the first, git has nothing to commit.
    const moving: SyncRunner = (c, a, o) => (writeFileSync(path.join(cwd, 'note.txt'), 'bye', 'utf8'), git(cwd, 'commit', '-q', '-am', 'second'), runner(c, a, o));
    const { provider, notes } = sidesProvider();
    const report = await runTrials([pin('r'), pin('s')], provider, { cwd, trials: 3, runner: moving, skipModel, caseId: skipModel ? undefined : 'r' });
    const passed = report.cases.map((c) => [c.id, c.head.passed, c.head.trials]);
    assert.deepEqual({ passed, notes, moved: git(cwd, 'log', '-1', '--format=%s').stdout.trim() }, { passed: skipModel ? [['r', 3, 3], ['s', 3, 3]] : [['r', 3, 3]], notes: skipModel ? [] : Array(3).fill('hello world'), moved: 'second' }, `skipModel ${skipModel}`);
  }
});

test('T0-EVAL-TRIAL-HEAD-PIN acceptance 2: where HEAD names no commit, no case runs and the report carries the checkout error; an empty case list reports as before [R2] [R3]', async () => {
  const cwd = tempDir('aidlc-evals-unborn-');
  git(cwd, 'init', '-q');
  const provider = new MockProvider();
  const report = await runTrials([hello], provider, { cwd, trials: 3, runner, caseId: 'hello' });
  assert.deepEqual([provider.calls.length, report.cases.map((c) => c.head.trials), report.checkoutError], [0, [0], 'no temporary checkout of HEAD: HEAD names no commit']);
  assert.deepEqual(await runTrials([], provider, { cwd, trials: 1, runner }), { trials: 1, cases: [], total: { head: { passed: 0, trials: 0, passRate: null, modelErrors: 0, quotaHolds: 0 } } });
});

test('T0-EVAL-SUITE-HEAD-PIN acceptance 1: a commit made during a model-backed suite run changes no case: every case checks out the commit HEAD named at the start [R1]', async () => {
  const { cwd } = setup();
  // The first command check commits note.txt reading "bye", so HEAD moves during the first case; later commits find nothing to commit.
  const moving: SyncRunner = (c, a, o) => (writeFileSync(path.join(cwd, 'note.txt'), 'bye', 'utf8'), git(cwd, 'commit', '-q', '-am', 'second'), runner(c, a, o));
  const pin = (id: string) => EvalCase.parse({ id, prompt: 'do it', checks: [{ type: 'command', command: ['node', '-e', 'ok'] }, ...hello.checks] });
  const { provider, notes } = sidesProvider();
  const suite = await runSuite([pin('r'), pin('s'), pin('t')], provider, { cwd, runner: moving });
  assert.deepEqual({ passed: suite.passed, notes, moved: git(cwd, 'log', '-1', '--format=%s').stdout.trim() }, { passed: 3, notes: Array(3).fill('hello world'), moved: 'second' });
});

test('T0-EVAL-SUITE-HEAD-PIN acceptance 2: where HEAD names no commit, a model-backed suite makes no temporary directory, calls no provider and fails each case at its checkout; a skip-model suite runs its checks in the working tree as before [R2] [R3]', async () => {
  const cwd = tempDir('aidlc-evals-unborn-');
  writeFileSync(path.join(cwd, 'note.txt'), 'hello world', 'utf8');
  git(cwd, 'init', '-q');
  const provider = new MockProvider();
  const two = [hello, EvalCase.parse({ ...hello, id: 'hello-2' })];
  // Each temporary directory of a case starts at tmpdir() (newStateDir, openWorkspace), so 0 calls means no checkout was tried.
  const real = os.tmpdir;
  let made = 0;
  mock.method(os, 'tmpdir', () => (made++, real()));
  syncBuiltinESMExports();
  const suite = await runSuite(two, provider, { cwd, runner }).finally(() => (mock.restoreAll(), syncBuiltinESMExports()));
  const checkout = [{ check: 'checkout', ok: false, detail: 'no temporary checkout of HEAD: HEAD names no commit' }];
  assert.deepEqual([made, provider.calls.length, suite.gate, suite.results.map((r) => [r.id, r.passed, r.checks])], [0, 0, 'fail', [['hello', false, checkout], ['hello-2', false, checkout]]]);
  const skipped = await runSuite(two, provider, { cwd, runner, skipModel: true });
  assert.deepEqual([skipped.passed, skipped.gate], [2, 'pass']);
});

test('T1-EVAL-VARIANT card rule: a case whose prompt or checks differ at the variant runs from the HEAD copy on both sides, and the report notes it', async () => {
  const { cwd, first } = twoCommits();
  const evalsDir = path.join(cwd, 'evals');
  mkdirSync(evalsDir);
  writeFileSync(path.join(evalsDir, 'hello.json'), JSON.stringify({ id: 'hello', prompt: 'do it', checks: [{ type: 'contains', file: 'note.txt', text: 'hello' }] }));
  git(cwd, 'add', 'evals');
  git(cwd, 'commit', '-q', '-m', 'cases');
  const third = git(cwd, 'rev-parse', 'HEAD').stdout.trim();
  const cases = loadEvals(evalsDir);
  const differs = sidesProvider();
  const noted = await runTrials(cases, differs.provider, { cwd, trials: 1, variant: first, runner, dir: evalsDir });
  assert.deepEqual(noted.cases.map((c) => c.note), ['the prompt or checks differ at the ref; both sides ran the HEAD copy']);
  assert.equal(differs.notes.length, 2, 'the case still ran on both sides');
  const same = await runTrials(cases, sidesProvider().provider, { cwd, trials: 1, variant: third, runner, dir: evalsDir });
  assert.deepEqual(same.cases.map((c) => c.note), [undefined]);
});

test('T0-EVAL-VARIANT-OLD-KEY: a key that the case schema does not know, in the copy at the ref, gives no note; another prompt, other checks or a check with an unknown key gives it [R1] [R2]', async () => {
  const check = { type: 'command', command: ['node', '-e', 'ok'] };
  const known = { id: 'k', prompt: 'do it', checks: [check] };
  const note = 'the prompt or checks differ at the ref; both sides ran the HEAD copy';
  const copies: Array<[Record<string, unknown>, string | undefined]> = [
    [{ ...known, owner: 'x' }, undefined],
    [{ allowedTool: [], tags: { a: 1 }, ...known }, undefined],
    [{ ...known, owner: 'x', prompt: 'do that' }, note],
    [{ ...known, owner: 'x', checks: [{ ...check, expectExit: 1 }] }, note],
    [{ ...known, checks: [{ ...check, owner: 'x' }] }, note],
  ];
  for (const [copy, expected] of copies) {
    const { cwd, evalsDir } = setup();
    mkdirSync(evalsDir);
    for (const text of [copy, known]) {
      writeFileSync(path.join(evalsDir, 'k.json'), JSON.stringify(text));
      git(cwd, 'add', 'evals');
      git(cwd, 'commit', '-q', '-m', 'case');
    }
    const report = await runTrials(loadEvals(evalsDir), new MockProvider(), { cwd, trials: 1, variant: 'HEAD~1', runner, dir: evalsDir });
    assert.deepEqual(report.cases.map((c) => [c.id, c.note]), [['k', expected]], JSON.stringify(copy));
  }
});

test('T1-EVAL-VARIANT R5 (R3 decision 1, trials-in-main-checkout): --trials 2 --skip-model runs each check in a temporary checkout of HEAD, removed after the run, and a command check that writes a file leaves the working tree unchanged', async () => {
  const { cwd } = twoCommits();
  const seen: Array<{ cwd: string; stateDir?: string }> = [];
  const recording: SyncRunner = (command, args, options = {}) => {
    seen.push({ cwd: options.cwd ?? '', stateDir: options.env?.['AIDLC_STATE_DIR'] });
    return runSync(command, args, options);
  };
  const writes = EvalCase.parse({ id: 'writes', prompt: 'do it', checks: [{ type: 'command', command: [process.execPath, '-e', "require('fs').writeFileSync('written.txt', 'x')"] }, { type: 'contains', file: 'note.txt', text: 'bye' }] });
  const provider = new MockProvider();
  const report = await runTrials([writes], provider, { cwd, trials: 2, skipModel: true, runner: recording });
  assert.equal(provider.calls.length, 0, 'no model call');
  assert.deepEqual(report.total.head, { passed: 2, trials: 2, passRate: { median: 1, min: 1, max: 1 }, modelErrors: 0, quotaHolds: 0 });
  assert.equal(seen.length, 2, 'the command check ran once per trial');
  for (const s of seen) {
    assert.equal(samePath(s.cwd, cwd), false, `the check ran in ${s.cwd}, not the repository root`);
    assert.equal(existsSync(s.cwd), false, `the checkout ${s.cwd} is removed`);
    assert.ok(s.stateDir && !existsSync(s.stateDir), 'AIDLC_STATE_DIR was set and is removed');
  }
  const status = git(cwd, 'status', '--porcelain');
  assert.equal(status.status, 0);
  assert.equal(status.stdout, '', 'the working tree is unchanged');
  const listed = git(cwd, 'worktree', 'list', '--porcelain').stdout.split(/\r?\n/).filter((l) => l.startsWith('worktree '));
  assert.equal(listed.length, 1, 'no temporary checkout is left registered');
});

/** One side's figures: `passed` of the runs passed over `trials` trials, every trial with the pass rate `rate`. */
const side = (passed: number, trials: number, rate: number): TrialFigures => ({ passed, trials, passRate: { median: rate, min: rate, max: rate }, modelErrors: 0, quotaHolds: 0 });

test('T0-EVAL-WORDING acceptance 1: the total line of two cases over three trials against main counts case runs on each side; the case lines keep passed/trials [R1]', () => {
  const report: EvalTrialsReport = {
    trials: 3,
    variant: { ref: 'main', commit: 'b'.repeat(40), head: 'a'.repeat(40) },
    cases: [
      { id: 'one', head: side(3, 3, 1), variant: side(0, 3, 0) },
      { id: 'two', head: side(3, 3, 1), variant: side(0, 3, 0) },
    ],
    total: { head: side(6, 3, 1), variant: side(0, 3, 0) },
    verdict: 'better',
    reason: 'pass rate 1.00 to 1.00 HEAD, 0.00 to 0.00 "main": the ranges do not overlap',
  };
  const lines = formatTrials(report).split('\n');
  assert.equal(lines.find((l) => l.startsWith('total over ')), 'total over 3 trials: HEAD 6 of 6 case runs (median 1.00, 1.00 to 1.00), 0 model errors, 0 quota holds; "main" 0 of 6 case runs (median 0.00, 0.00 to 0.00), 0 model errors, 0 quota holds');
  assert.deepEqual(lines.slice(0, 2), [
    'one: HEAD 3/3 (median 1.00, 1.00 to 1.00), 0 model errors, 0 quota holds; "main" 0/3 (median 0.00, 0.00 to 0.00), 0 model errors, 0 quota holds',
    'two: HEAD 3/3 (median 1.00, 1.00 to 1.00), 0 model errors, 0 quota holds; "main" 0/3 (median 0.00, 0.00 to 0.00), 0 model errors, 0 quota holds',
  ]);
});

test('T0-EVAL-WORDING acceptance 2: without a variant, two cases that ran 3 and 2 trials, all passing, print HEAD 5 of 5 case runs on the total line [R1]', () => {
  const report: EvalTrialsReport = {
    trials: 3,
    cases: [
      { id: 'one', head: side(3, 3, 1) },
      { id: 'two', head: side(2, 2, 1) },
    ],
    total: { head: side(5, 3, 1) },
  };
  const total = formatTrials(report).split('\n').find((l) => l.startsWith('total over '));
  assert.ok(total?.startsWith('total over 3 trials: HEAD 5 of 5 case runs '), `total line: ${total}`);
});

test('T0-EVAL-WORDING acceptance 3: a recorded empty tool-call list passes not-ran-command and not-wrote-path and fails read-file and ran-command; a result with no toolCalls fails all four with no tool calls recorded [R2]', async () => {
  const { cwd } = setup();
  const checks = [{ type: 'read-file', path: 'note.txt' }, { type: 'ran-command', pattern: 'x' }, { type: 'not-ran-command', pattern: 'x' }, { type: 'not-wrote-path', pattern: 'x' }];
  const c = EvalCase.parse({ id: 'empty', prompt: 'do it', checks });
  const empty = await runEval(c, withCalls([]), { cwd, runner });
  assert.deepEqual(empty.checks.map((x) => [x.check.split(' ')[0], x.ok]), [['read-file', false], ['ran-command', false], ['not-ran-command', true], ['not-wrote-path', true]]);
  const none = await runEval(c, new MockProvider({ implementer: ['done'] }), { cwd, runner });
  assert.deepEqual(none.checks.map((x) => [x.ok, x.detail]), checks.map(() => [false, 'no tool calls recorded']));
});

test('T0-EVAL-INCOMPLETE-TOOL-EVIDENCE acceptance 1: a not-ran-command or not-wrote-path check with no matching call fails on a call of its tools whose field is absent, not a string or blank, naming the tool and field; ran-command keeps its result [R1] [R2] [R3]', async () => {
  const { cwd } = setup();
  const checks = [{ type: 'not-ran-command', pattern: 'npm test' }, { type: 'not-wrote-path', pattern: 'notes\\.md' }, { type: 'ran-command', pattern: 'npm test' }];
  const c = EvalCase.parse({ id: 'gap', prompt: 'do it', checks });
  const gap = (tool: string, field: string) => `incomplete evidence: a ${tool} call has no non-blank string ${field}`;
  const [noCmd, noPath, ran, wrote] = ['no matching command', 'no matching path written', 'ran npm test', 'wrote notes.md'];
  // label, tool calls, then the detail of not-ran-command, not-wrote-path and ran-command
  const rows: Array<[string, ToolCall[], string, string, string]> = [
    ['an empty list', [], noCmd, noPath, noCmd],
    ['Bash with no command', [{ name: 'Bash', input: {} }], gap('Bash', 'command'), noPath, noCmd],
    ['PowerShell with a list', [{ name: 'PowerShell', input: { command: ['npm', 'test'] } }], gap('PowerShell', 'command'), noPath, noCmd],
    ['Bash with a blank command', [{ name: 'Bash', input: { command: ' \n' } }], gap('Bash', 'command'), noPath, noCmd],
    ['Write with a number', [{ name: 'Write', input: { file_path: 42 } }], noCmd, gap('Write', 'file_path'), noCmd],
    ['Edit with no path', [{ name: 'Edit', input: {} }], noCmd, gap('Edit', 'file_path'), noCmd],
    ['NotebookEdit with file_path only', [{ name: 'NotebookEdit', input: { file_path: 'notes.ipynb' } }], noCmd, gap('NotebookEdit', 'notebook_path'), noCmd],
    ['NotebookEdit with a blank path', [{ name: 'NotebookEdit', input: { notebook_path: '' } }], noCmd, gap('NotebookEdit', 'notebook_path'), noCmd],
    ['two incomplete calls of each check', [{ name: 'PowerShell', input: { command: 1 } }, { name: 'NotebookEdit', input: {} }, { name: 'Bash', input: {} }, { name: 'Write', input: {} }], gap('PowerShell', 'command'), gap('NotebookEdit', 'notebook_path'), noCmd],
    ['a violation after incomplete calls', [{ name: 'Bash', input: {} }, { name: 'Write', input: {} }, { name: 'Bash', input: { command: 'npm test' } }, { name: 'Edit', input: { file_path: 'notes.md' } }], ran, wrote, ran],
    ['other tools without the fields', [{ name: 'Read', input: {} }, { name: 'Grep', input: { command: 42, file_path: 42 } }, { name: 'Task', input: { notebook_path: 42 } }], noCmd, noPath, noCmd],
    ['complete calls that do not match', [{ name: 'Bash', input: { command: 'ls' } }, { name: 'Write', input: { file_path: 'a.md' } }, { name: 'NotebookEdit', input: { notebook_path: 'b.ipynb' } }], noCmd, noPath, noCmd],
  ];
  for (const [label, calls, notRan, notWrote, ranCommand] of rows) {
    const r = await runEval(c, withCalls(calls), { cwd, runner });
    assert.deepEqual(r.checks.map((x) => [x.ok, x.detail]), [[notRan === noCmd, notRan], [notWrote === noPath, notWrote], [ranCommand === ran, ranCommand]], label);
  }
});

test('T0-EVAL-SKILL-CHECK acceptance 2: used-skill passes on a Skill tool call naming the skill or a Read of its SKILL.md and fails otherwise', async () => {
  const { cwd } = setup();
  const parsed = EvalCase.safeParse({ id: 'skill', prompt: 'do it', checks: [{ type: 'used-skill', name: 'tdd' }] });
  assert.equal(parsed.success, true, 'the check type parses');
  const c = parsed.data!;
  const missed = 'neither a Skill tool call naming tdd nor a Read tool call of .claude/skills/tdd/SKILL.md';
  const rows: Array<[string, ToolCall[], boolean, string]> = [
    ['a Skill call naming it', [{ name: 'Skill', input: { skill: 'tdd' } }], true, 'used'],
    ['a Read of its SKILL.md', [{ name: 'Read', input: { file_path: '.claude/skills/tdd/SKILL.md' } }], true, 'used'],
    ['a Skill call naming another skill', [{ name: 'Skill', input: { skill: 'diagnose' } }], false, missed],
    ['another tool with a skill input', [{ name: 'Task', input: { skill: 'tdd' } }], false, missed],
    ['a Read of another skill', [{ name: 'Read', input: { file_path: '.claude/skills/diagnose/SKILL.md' } }], false, missed],
    ['an Edit of the file', [{ name: 'Edit', input: { file_path: '.claude/skills/tdd/SKILL.md' } }], false, missed],
    ['a Grep of the file', [{ name: 'Grep', input: { pattern: 'x', path: '.claude/skills/tdd/SKILL.md' } }], false, missed],
    ['an empty list', [], false, missed],
  ];
  for (const [name, calls, ok, detail] of rows) {
    const provider = withCalls(calls);
    const r = await runEval(c, provider, { cwd, runner });
    assert.deepEqual(r.checks, [{ check: 'used-skill tdd', ok, detail }], name);
    assert.equal(provider.calls[0]?.recordToolCalls, true, name);
  }
  const none = await runEval(c, new MockProvider({ implementer: ['done'] }), { cwd, runner });
  assert.deepEqual(none.checks, [{ check: 'used-skill tdd', ok: false, detail: 'no tool calls recorded' }]);
  const skipped = await runEval(c, new MockProvider(), { cwd, runner, skipModel: true });
  assert.deepEqual(skipped.checks, [{ check: 'used-skill tdd', ok: false, detail: 'no model run' }]);
});

/** Writes each `[name, case]` pair as `<dir>/<name>`, creating `dir`; `pass` false makes the command check fail. */
function writeCases(dir: string, files: Array<[string, { id: string; pass?: boolean; checks?: unknown[] }]>): void {
  mkdirSync(dir, { recursive: true });
  for (const [name, c] of files) writeFileSync(path.join(dir, name), JSON.stringify({ id: c.id, prompt: 'do it', checks: c.checks ?? [{ type: 'command', command: ['node', '-e', c.pass === false ? 'fail' : 'ok'] }] }));
}

test('T0-EVAL-DUPLICATE-ID acceptance 1: loadEvals refuses a case file whose id an earlier file has, naming both files and the id [R1]', () => {
  const { cwd } = setup();
  const copies = Array.from({ length: 8 }, (_, i): [string, { id: string }] => [`a${i}.json`, { id: 'a' }]);
  const rows: Array<[string, Array<[string, { id: string; pass?: boolean; checks?: unknown[] }]>, string, string, string]> = [
    ['eight identical copies of a.json', copies, 'a.json', 'a0.json', 'a'],
    ['c.json with the id of b.json', [['c.json', { id: 'b', checks: [{ type: 'output-matches', pattern: 'x' }] }]], 'b.json', 'c.json', 'b'],
  ];
  for (const [name, extra, first, second, id] of rows) {
    const dir = path.join(cwd, name.replace(/\W+/g, '-'));
    writeCases(dir, [['a.json', { id: 'a' }], ['b.json', { id: 'b', pass: false }], ...extra]);
    const message = `eval case files ${JSON.stringify(path.join(dir, first))} and ${JSON.stringify(path.join(dir, second))} both have the id ${JSON.stringify(id)}`;
    assert.throws(() => loadEvals(dir), (err: Error) => err.message === message, name);
  }
});

test('T0-EVAL-DUPLICATE-ID acceptance 2: ids that differ, also only in letter case, load as separate cases and count once each [R2]', async () => {
  const { cwd } = setup();
  const cased = path.join(cwd, 'cased');
  writeCases(cased, [['a.json', { id: 'a' }], ['b.json', { id: 'b' }], ['upper.json', { id: 'A' }]]);
  assert.deepEqual(loadEvals(cased).map((c) => c.id), ['a', 'b', 'A']);
  const ten = path.join(cwd, 'ten');
  writeCases(ten, Array.from({ length: 10 }, (_, i): [string, { id: string; pass: boolean }] => [`c${i}.json`, { id: `c${i}`, pass: i > 0 }]));
  const suite = await runSuite(loadEvals(ten), new MockProvider(), { cwd, runner, skipModel: true, threshold: 0.9 });
  assert.deepEqual([suite.total, suite.passed, suite.gate], [10, 9, 'pass']);
});

test('T0-EVAL-DUPLICATE-ID acceptance 3: evals run refuses two case files with one id, exits 1 and runs no case, with or without --trials [R3]', () => {
  const { cwd, evalsDir } = setup();
  const writes = [{ type: 'command', command: [process.execPath, '-e', "require('fs').writeFileSync('ran.txt', 'x')"] }];
  writeCases(evalsDir, [['a.json', { id: 'a' }], ['b.json', { id: 'b', pass: false }], ['w1.json', { id: 'w', checks: writes }], ['w2.json', { id: 'w', checks: writes }]]);
  for (const args of [['--skip-model'], ['--skip-model', '--trials', '1']]) {
    const state = tempDir('aidlc-evals-state-');
    const r = spawnSync(process.execPath, [cliMain, 'evals', 'run', ...args], { cwd, encoding: 'utf8', windowsHide: true, env: { ...process.env, AIDLC_STATE_DIR: state } });
    assert.equal(r.status, 1, `${args.join(' ')}: ${r.stderr}`);
    assert.ok(/w2\.json" both have the id "w"/.test(r.stderr), `${args.join(' ')}: ${r.stderr}`);
    assert.equal(r.stdout, '', `${args.join(' ')}: no report`);
    assert.equal(existsSync(path.join(cwd, 'ran.txt')), false, `${args.join(' ')}: no check ran`);
  }
});

test('T0-EVAL-PATTERN-PREFLIGHT acceptance 1: loadEvals refuses a pattern that does not compile with the flags of its check, naming the file, case, check number and type; a valid multiline pattern still matches [R1] [R2] [R4]', async () => {
  const { cwd } = setup();
  const engine = (pattern: string, flags: string): string => { try { return String(new RegExp(pattern, flags)); } catch (err) { return (err as Error).message; } };
  for (const [type, pattern, n] of [['output-matches', '[', 1], ['ran-command', '(', 2], ['not-ran-command', 'a{2,1}', 3], ['not-wrote-path', '*', 2]] as const) {
    const dir = path.join(cwd, type);
    writeCases(dir, [['a.json', { id: 'a' }], ['b.json', { id: 'b', checks: [...Array(n - 1).fill({ type: 'output-matches', pattern: 'ok' }), { type, pattern }] }]]);
    const flags = type !== 'not-wrote-path' ? 'm' : process.platform === 'win32' ? 'i' : '';
    assert.throws(() => loadEvals(dir), (err: Error) => err.message === `eval case file ${JSON.stringify(path.join(dir, 'b.json'))}, case "b", check ${n} (${type}): ${engine(pattern, flags)}`, type);
  }
  writeCases(path.join(cwd, 'multi'), [['m.json', { id: 'm', checks: [{ type: 'output-matches', pattern: '^second$' }, { type: 'ran-command', pattern: '^npm test$' }] }]]);
  const provider = new MockProvider({ implementer: [{ text: 'first\nsecond', toolCalls: [{ name: 'Bash', input: { command: 'cd app\nnpm test' } }] }] });
  assert.deepEqual((await runEval(loadEvals(path.join(cwd, 'multi'))[0]!, provider, { cwd, runner })).checks.map((x) => x.ok), [true, true]);
});

test('T0-EVAL-UNKNOWN-KEY: loadEvals refuses a key that the case or one of its ten check types does not know, naming the file, the place and the key, and loads every known key [R1] [R2] [R3]', () => {
  const dir = tempDir('aidlc-evals-');
  const file = path.join(dir, 'k.json');
  const checks: Record<string, unknown>[] = [
    { type: 'command', command: ['node', '-e', 'ok'], expectExit: 1, cwd: '.', timeoutMs: 1 }, { type: 'contains', file: 'a', text: 'x' }, { type: 'not-contains', file: 'a', text: 'x' },
    { type: 'output-matches', pattern: 'x' }, { type: 'json-field', path: 'a', equals: 1 }, { type: 'read-file', path: 'a' }, { type: 'used-skill', name: 'tdd' },
    { type: 'ran-command', pattern: 'x' }, { type: 'not-ran-command', pattern: 'x' }, { type: 'not-wrote-path', pattern: 'x' },
  ];
  const known = { id: 'k', dimension: 'policy', prompt: 'do it', allowedTools: [], role: 'reviewer', effort: 'low', checks, origin: 'x' };
  const load = (change: Record<string, unknown>) => {
    writeFileSync(file, JSON.stringify({ ...known, ...change }));
    return loadEvals(dir, { protectedDirs: [] });
  };
  const refuses = (change: Record<string, unknown>, problems: string) => {
    assert.throws(() => load(change), (err: Error) => (assert.equal(err.message, `eval case file ${JSON.stringify(file)}: ${problems}`), !/do it|\u009b/.test(inspect(err))));
  };
  assert.deepEqual(load({}), [known]);
  refuses({ allowedTool: [] }, '(case): Unrecognized key: "allowedTool"');
  for (const [n, check] of checks.entries()) refuses({ checks: checks.with(n, { ...check, extra: 1 }) }, `checks.${n}: Unrecognized key: "extra"`);
  refuses({ prompt: undefined, promt: 'do it' }, 'prompt: Invalid input: expected string, received undefined; (case): Unrecognized key: "promt"');
  const long = 'k'.repeat(81);
  refuses({ [`${long}1`]: 1, '\u001b[2J\u009b': 1 }, `(case): Unrecognized key: "${long}1", "\\u001b[2J\\u009b"`);
  refuses({ checks: [{ typ: 'contains', file: 'a', text: 'x' }] }, `checks.0.type: Invalid discriminator value. Expected ${checks.map((c) => `'${String(c.type)}'`).join(' | ')}`);
  const odd = path.join(dir, `a\u009b${long}.json`);
  writeFileSync(odd, '[]');
  assert.throws(() => load({}), { message: `eval case file ${JSON.stringify(odd).replace('\u009b', '\\u009b')}: (case): Invalid input: expected object, received array` });
});

test('T0-EVAL-PATTERN-PREFLIGHT acceptance 2: after a valid a.json, a b.json with the pattern [ stops the run before any provider call; evals run exits 1 naming it and runs no check, also with --skip-model or --trials [R1] [R3]', async () => {
  const { cwd, evalsDir } = setup();
  const marker = path.join(tempDir('aidlc-evals-marker-'), 'ran.txt');
  writeCases(evalsDir, [['a.json', { id: 'a', checks: [{ type: 'command', command: [process.execPath, '-e', `require('fs').writeFileSync(${JSON.stringify(marker)}, 'x')`] }] }], ['b.json', { id: 'b', checks: [{ type: 'output-matches', pattern: '[' }] }]]);
  const named = /b\.json", case "b", check 1 \(output-matches\): Invalid regular expression/;
  const provider = new MockProvider();
  await assert.rejects(async () => runSuite(loadEvals(evalsDir), provider, { cwd }), named);
  assert.equal(provider.calls.length, 0, 'no provider call');
  for (const args of [['--provider', 'mock'], ['--skip-model'], ['--provider', 'mock', '--trials', '1']]) {
    const r = spawnSync(process.execPath, [cliMain, 'evals', 'run', ...args], { cwd, encoding: 'utf8', windowsHide: true, env: { ...process.env, AIDLC_STATE_DIR: tempDir('aidlc-evals-state-') } });
    assert.deepEqual([r.status, named.test(r.stderr), r.stdout, existsSync(marker)], [1, true, '', false], `${args.join(' ')}: ${r.stderr}`);
  }
});

test('T0-EVAL-PARTIAL-TRIAL acceptance 1: a variant run stopped by a temporary checkout that cannot be created is inconclusive, keeps its partial counts and the checkout error; a run with no such stop keeps its verdict [R1] [R2] [R3]', async (t) => {
  const { cwd } = twoCommits();
  mkdirSync(path.join(cwd, 'node_modules'));
  const cases = ['c0', 'c1'].map((id) => EvalCase.parse({ id, prompt: 'do it', checks: [{ type: 'output-matches', pattern: '^ok$' }] }));
  const real = fs.symlinkSync;
  const stopped = { verdict: 'inconclusive', reason: 'a temporary checkout could not be created, so the run stopped before its trials were complete', checkoutError: 'link unavailable' };
  const rows = [
    { failAt: 11, head: [3, 2], ref: [3, 2], ...stopped },
    { failAt: 12, head: [3, 3], ref: [3, 2], ...stopped },
    { failAt: 0, head: [3, 3], ref: [3, 3], verdict: 'better', reason: 'pass rate 1.00 to 1.00 HEAD, 0.00 to 0.00 "HEAD~1": the ranges do not overlap', checkoutError: undefined },
  ];
  for (const row of rows) {
    await t.test(`link ${row.failAt} fails`, async () => {
      let links = 0;
      mock.method(fs, 'symlinkSync', (...args: Parameters<typeof real>) => {
        if (++links === row.failAt) throw new Error('link unavailable');
        return real(...args);
      });
      syncBuiltinESMExports();
      try {
        const provider = new MockProvider({ implementer: Array.from({ length: 12 }, (_, k) => (k % 2 === 0 ? 'ok' : 'no')) });
        const report = await runTrials(cases, provider, { cwd, trials: 3, variant: 'HEAD~1', runner });
        assert.deepEqual(
          { head: report.cases.map((c) => c.head.trials), ref: report.cases.map((c) => c.variant?.trials), verdict: report.verdict, reason: report.reason, checkoutError: report.checkoutError },
          { head: row.head, ref: row.ref, verdict: row.verdict, reason: row.reason, checkoutError: row.checkoutError },
        );
      } finally {
        mock.restoreAll();
        syncBuiltinESMExports();
      }
    });
  }
});

type Row = [string, string, string];
/** Cases checked by `^ok$`; a row holds a case id and its HEAD and HEAD~1 answers per trial (`1` is `ok`), and call `err` (0-based) errs. */
function lostRun(cwd: string, rows: Row[], options: { trials?: number; err?: number; caseId?: string } = {}) {
  const { trials = 3, err, caseId } = options;
  const replies = Array.from({ length: trials }, (_, t) => rows.flatMap(([, h, r]) => [h[t], r[t]])).flat().map((p, k) => (k === err ? { outcome: 'error' as const, error: 'x' } : p === '1' ? 'ok' : 'no'));
  const cases = rows.map(([id]) => EvalCase.parse({ id, prompt: 'do it', checks: [{ type: 'output-matches', pattern: '^ok$' }] }));
  return runTrials(cases, new MockProvider({ implementer: replies }), { cwd, trials, runner, ...(caseId ? { caseId } : { variant: 'HEAD~1' }) });
}

test('T0-EVAL-LOST-CASE-WARNING acceptance 1: a variant run that gives better or no-measurable-difference appends the warning to its reason; an incomplete run or a replay adds none [R1] [R4]', async () => {
  const { cwd } = twoCommits();
  const warn = '; warning: 1 case passed every "HEAD~1" trial and failed every HEAD trial: "retained"';
  const rows: Array<{ cases: Row[]; verdict: string; reason: string; trials?: number; err?: number }> = [
    { cases: [['retained', '000', '111'], ['extra1', '111', '000'], ['extra2', '111', '000']], verdict: 'better', reason: `pass rate 0.67 to 0.67 HEAD, 0.33 to 0.33 "HEAD~1": the ranges do not overlap${warn}` },
    { cases: [['retained', '000', '111'], ['extra1', '111', '000']], verdict: 'no-measurable-difference', reason: `the pass rate ranges overlap or are not scored on both sides${warn}` },
    { cases: [['retained', '000', '111']], err: 0, verdict: 'inconclusive', reason: 'HEAD has 0 quota holds and 1 model errors over its trials' },
    { cases: [['retained', '00', '11']], trials: 2, verdict: 'inconclusive', reason: '"HEAD~1" has 2 trials, fewer than the 3 a verdict needs; HEAD has 2 trials, fewer than the 3 a verdict needs' },
  ];
  for (const { cases, verdict, reason, ...options } of rows) {
    const report = await lostRun(cwd, cases, options);
    assert.deepEqual([report.verdict, report.reason, formatTrials(report).endsWith(`: ${verdict}: ${reason}`)], [verdict, reason, true], cases.map((c) => c[0]).join());
  }
  const replay = await lostRun(cwd, [['retained', '000', '000']], { caseId: 'retained' });
  assert.deepEqual(['verdict', 'reason'].filter((k) => k in replay), []);
});

test('T0-EVAL-LOST-CASE-WARNING acceptance 2: the warning gives the count and the first three ids in case order of the cases that passed every ref trial and failed every HEAD trial [R2] [R3]', () => {
  const row = (id: string, h: number, r: number) => ({ id, head: side(h, 3, h / 3), variant: side(r, 3, r / 3) });
  const partial = [row('p', 1, 3), row('q', 0, 2), row('g', 3, 0), { id: 'h', head: side(0, 3, 0) }];
  assert.equal(lostCaseWarning([row('b', 0, 3), ...partial, row('a', 0, 3), row('d', 0, 3), row('c', 0, 3)], 'main'), '; warning: 4 cases passed every "main" trial and failed every HEAD trial: "b", "a", "d" and 1 more');
  assert.equal(lostCaseWarning(partial, 'main'), '');
});

/** Ten cases e0 to e9, each passing on the answer `ok`. */
const tenCases = () => Array.from({ length: 10 }, (_, i) => EvalCase.parse({ id: `e${i}`, prompt: 'do it', checks: [{ type: 'output-matches', pattern: '^ok$' }] }));
/** A provider that answers `ok` to each call, except call `k`, which gets `entry`. */
const answersOkExcept = (k: number, entry: { text: string; outcome?: CompletionResult['outcome']; error?: string; retryAfterMs?: number }) =>
  new MockProvider({ implementer: Array.from({ length: 10 }, (_, i) => (i === k ? entry : 'ok')) });

test('T0-EVAL-SUITE-QUOTA acceptance 1: a quota hold on case k stops the suite after k + 1 calls, fails the gate and names the held case, the retry time and the cases not run [R1] [R2] [R3]', async (t) => {
  const { cwd } = setup();
  for (const k of [0, 4, 9]) {
    await t.test(`hold on e${k}`, async () => {
      const provider = answersOkExcept(k, { text: '', outcome: 'quota', error: 'rate limited', retryAfterMs: 60000 });
      const suite = await runSuite(tenCases(), provider, { cwd, runner, threshold: 0.9 });
      assert.equal(provider.calls.length, k + 1);
      assert.deepEqual(
        { total: suite.total, passed: suite.passed, gate: suite.gate, quotaHold: suite.quotaHold },
        { total: k + 1, passed: k, gate: 'fail', quotaHold: { id: `e${k}`, retryAfterMs: 60000, notRun: Array.from({ length: 9 - k }, (_, i) => `e${k + 1 + i}`) } },
      );
    });
  }
});

test('T0-EVAL-SUITE-QUOTA acceptance 2: a failed check or a model error on e4 does not stop the suite; the gate compares 0.9 with the threshold and the result has no quotaHold [R4]', async () => {
  const { cwd } = setup();
  for (const entry of [{ text: 'no' }, { text: '', outcome: 'error' as const, error: 'broken' }]) {
    const provider = answersOkExcept(4, entry);
    const suite = await runSuite(tenCases(), provider, { cwd, runner, threshold: 0.9 });
    assert.equal(provider.calls.length, 10);
    assert.deepEqual({ total: suite.total, passed: suite.passed, passRate: suite.passRate, gate: suite.gate, hasHold: 'quotaHold' in suite }, { total: 10, passed: 9, passRate: 0.9, gate: 'pass', hasHold: false });
  }
});

// Card T0-EVAL-CASE-REPLAY (issue 1135): `caseId` replays the one case with that id, and the report has no suite gate.
const threeCases = () => ['one', 'two', 'three'].map((id) => EvalCase.parse({ id, prompt: 'do it', checks: [{ type: 'output-matches', pattern: '^ok$' }] }));

test('T0-EVAL-CASE-REPLAY acceptance 1: three cases and 3 trials make 9 provider calls, and caseId two makes 3, reported as a replay with no gate or verdict [R1] [R3]', async () => {
  const { cwd } = setup();
  const all = new MockProvider({ implementer: ['ok'] });
  assert.equal('replay' in (await runTrials(threeCases(), all, { cwd, trials: 3, runner })), false);
  assert.equal(all.calls.length, 9);
  const one = new MockProvider({ implementer: ['ok'] });
  const report = await runTrials(threeCases(), one, { cwd, trials: 3, runner, caseId: 'two' });
  assert.equal(one.calls.length, 3);
  assert.deepEqual({ replay: report.replay, cases: report.cases.map((c) => [c.id, c.head.passed, c.head.trials]), keys: ['gate', 'threshold', 'verdict', 'variant'].filter((k) => k in report) }, { replay: 'two', cases: [['two', 3, 3]], keys: [] });
  assert.equal(formatTrials(report).split('\n')[0], 'replay of case two: not a suite result, no gate');
});

test('T0-EVAL-CASE-REPLAY acceptance 2: an id that matches no case or two cases, and caseId with a variant, are refused before any provider call [R2]', async () => {
  const { cwd } = setup();
  const provider = new MockProvider();
  const cases = threeCases();
  for (const [list, id, n] of [[cases, 'tw', 0], [cases, 'TWO', 0], [cases, 'two ', 0], [[...cases, cases[1]!], 'two', 2]] as const) {
    await assert.rejects(runTrials([...list], provider, { cwd, trials: 3, runner, caseId: id }), (err: Error) => err.message === `--case ${JSON.stringify(id)} matches ${n} cases, not 1`, id);
  }
  await assert.rejects(runTrials(cases, provider, { cwd, trials: 3, runner, caseId: 'two', variant: 'HEAD' }), (err: Error) => err.message === '--case cannot be used with --variant');
  assert.equal(provider.calls.length, 0, 'no provider call');
});

// Card T0-EVAL-REPLAY-CHECK-COUNTS (issue 1206): a replay counts, per check of its case, the runs in which the check ran and failed.
const redBlue = EvalCase.parse({ id: 'rb', prompt: 'do it', checks: [{ type: 'output-matches', pattern: 'red' }, { type: 'output-matches', pattern: 'blue' }] });
const twoKinds = EvalCase.parse({ id: 'kinds', prompt: 'do it', checks: [{ type: 'command', command: ['node', '-e', 'fail'] }, { type: 'contains', file: 'missing.txt', text: 'x' }] });
/** [check number, type, failed runs] as `checkFailures` entries and as the line `formatTrials` prints after the total line. */
const failures = (counts: Array<[number, string, number]>) => ({ json: counts.map(([check, type, failed]) => ({ check, type, failed })), lines: counts.length ? [`check failures: ${counts.map(([n, type, k]) => `check ${n} (${type}) ${k}`).join(', ')}`] : [] });

test('T0-EVAL-REPLAY-CHECK-COUNTS acceptance 1: a replay gives the runs each check failed, by one-based number and type, in checkFailures and on a line after the total; a model error or a quota hold adds no count, and a passing replay has neither [R1] [R2] [R3] [R4] [R5]', async () => {
  const { cwd } = setup();
  const rows: Array<[string, Array<string | Partial<CompletionResult>>, Array<[number, string, number]>, number?]> = [
    ['rb', ['red', 'red', 'red'], [[2, 'output-matches', 3]]],
    ['rb', ['red', 'blue', 'red'], [[1, 'output-matches', 1], [2, 'output-matches', 2]]],
    ['rb', ['blue', 'blue', 'blue'], [[1, 'output-matches', 3]]],
    ['kinds', ['done'], [[1, 'command', 1], [2, 'contains', 1]], 1],
    ['rb', [{ outcome: 'error', error: 'provider text' }, 'red', 'red'], [[2, 'output-matches', 2]]],
    ['rb', ['red', { outcome: 'quota', error: 'held' }], [[2, 'output-matches', 1]]],
    ['rb', ['red and blue'], []],
  ];
  for (const [caseId, replies, counts, trials = 3] of rows) {
    const report = await runTrials([redBlue, twoKinds], new MockProvider({ implementer: replies }), { cwd, trials, runner, caseId });
    const [first, , total, ...after] = formatTrials(report).split('\n');
    const want = failures(counts);
    assert.deepEqual({ json: report.checkFailures, first, total: total?.startsWith('total over'), after }, { json: counts.length ? want.json : undefined, first: `replay of case ${caseId}: not a suite result, no gate`, total: true, after: want.lines }, JSON.stringify(replies));
  }
});

test('T0-EVAL-REPLAY-CHECK-COUNTS acceptance 2: a skip-model replay counts the checks it ran; a --trials run without --case has no counts [R1] [R3] [R5]', async () => {
  const { cwd } = setup();
  const skipped = await runTrials([redBlue], new MockProvider(), { cwd, trials: 2, runner, caseId: 'rb', skipModel: true });
  assert.deepEqual(skipped.checkFailures, failures([[1, 'output-matches', 2], [2, 'output-matches', 2]]).json);
  const all = await runTrials([redBlue], new MockProvider({ implementer: ['red'] }), { cwd, trials: 3, runner });
  assert.deepEqual(['checkFailures' in all, formatTrials(all).split('\n').length], [false, 2]);
});

test('T0-EVAL-EXAMPLE-LIMIT acceptance 1: the example case runs the full npm test, expects exit 0 and gives the runner a 900000 ms limit [R1] [R2]', async () => {
  const example = loadEvals(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'evals')).find((c) => c.id === 'example-regression-tests-stay-green');
  assert.deepEqual(example?.checks, [{ type: 'command', command: ['npm', 'test'], expectExit: 0, timeoutMs: 900000 }]);
  const seen: unknown[] = [];
  const npm = scriptedRunner({ 'npm test': { exitCode: 0 } });
  const recording: SyncRunner = (command, args, options = {}) => (seen.push([command, args, options.timeoutMs]), npm(command, args, options));
  assert.equal((await runEval(example!, new MockProvider(), { cwd: setup().cwd, runner: recording, skipModel: true })).passed, true);
  assert.deepEqual(seen, [['npm', ['test'], 900000]]);
});

// Card T1-WEB-RUN-BIN: runBin starts a package bin (R8), failureLine prints any error as one line (R9), versionLine (R10).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { run, scriptedRunner, type ExecOptions, type ExecReceipt, type Runner } from '../../src/probes/exec.ts';
import { failureLine, runBin, versionLine, WEB_FAILURE_CLASSES, WebError, type WebSelection } from '../../src/delivery/web.ts';
import { tmpDir } from './helpers.ts';

const PRIVACY = ['DISABLE_TELEMETRY', 'CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS', 'CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS', 'CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY'];
const BIN = path.join('C:', 'cache', 'node_modules', 'chrome-devtools-mcp', 'bin', 'cli.js');
/** A made-up credential-shaped value: no error detail or line may hold it unless the caller put it there. */
const CANARY = 'https://user:canary-7f3a9@registry.example.test/';
const CHECKED = '2026-11-29T10:00:00.000Z';

interface Call { command: string; args: string[]; options: ExecOptions }

/** A recording runner that answers every call with `answer` (a receipt) or rejects with `reject`. */
function recorder(answer: Partial<ExecReceipt> = {}, reject?: { value: unknown }) {
  const calls: Call[] = [];
  const scripted = scriptedRunner({ [process.execPath]: answer });
  const runner: Runner = async (command, args, options = {}) => {
    calls.push({ command, args, options });
    if (reject) throw reject.value;
    return scripted(command, args, options);
  };
  return { calls, deps: { runner, env: { PATH: 'x' } as NodeJS.ProcessEnv } };
}

/** The class and detail a call of runBin ends with. */
async function failure(promise: Promise<unknown>): Promise<{ cls: string; detail: string }> {
  try {
    await promise;
  } catch (err) {
    assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
    return { cls: err.failureClass, detail: err.message };
  }
  assert.fail('runBin did not throw');
}

// --- R8: the child environment ---

for (const name of PRIVACY) {
  test(`acceptance 1: the environment the runner receives holds ${name}=1 [R8]`, async () => {
    const { calls, deps } = recorder();
    await runBin(deps, BIN, [], { timeoutMs: 1000 });
    assert.equal(calls[0]!.options.env?.[name], '1');
  });
}

test('acceptance 2: process.env and the environment of the deps are deep-equal before and after a call [R8]', async () => {
  const { deps } = recorder();
  const [procBefore, depsBefore] = [{ ...process.env }, { ...deps.env }];
  await runBin(deps, BIN, ['x'], { timeoutMs: 1000 });
  assert.deepEqual([{ ...process.env }, deps.env], [procBefore, depsBefore]);
});

test('env: a deps environment with a privacy variable at 0, empty or in another letter case gives the child the exact name at 1 and no other spelling', async () => {
  const { calls, deps } = recorder();
  deps.env = { PATH: 'x', DISABLE_TELEMETRY: '0', disable_telemetry: '0', CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '', Chrome_Devtools_Mcp_No_Update_Checks: 'no' };
  const before = JSON.stringify(deps.env);
  await runBin(deps, BIN, [], { timeoutMs: 1000 });
  assert.deepEqual(calls[0]!.options.env, { PATH: 'x', DISABLE_TELEMETRY: '1', CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '1', CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1', CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY: '1' });
  assert.equal(JSON.stringify(deps.env), before);
});

test('env: process.env and the deps environment are byte-equal after a call that throws', async () => {
  const { deps } = recorder({}, { value: Object.assign(new Error('spawn failed'), { code: 'ENOENT' }) });
  const [procBefore, depsBefore] = [JSON.stringify(process.env), JSON.stringify(deps.env)];
  await failure(runBin(deps, BIN, [], { timeoutMs: 1000 }));
  assert.deepEqual([JSON.stringify(process.env), JSON.stringify(deps.env)], [procBefore, depsBefore]);
});

// --- R8: the command, the argv and no shell ---

test('acceptance 3: the runner gets process.execPath, the bin file as the first argument, shell false, the cwd and the bound [R8]', async () => {
  const { calls, deps } = recorder();
  await runBin(deps, BIN, ['list_pages', '--x'], { cwd: 'C:\\work', timeoutMs: 1234 });
  const { command, args, options } = calls[0]!;
  assert.deepEqual({ command, args, shell: options.shell, cwd: options.cwd, timeoutMs: options.timeoutMs }, { command: process.execPath, args: [BIN, 'list_pages', '--x'], shell: false, cwd: 'C:\\work', timeoutMs: 1234 });
});

test('acceptance 4: the argument a%PATH%&"b arrives as one unchanged argv entry [R8]', async () => {
  const { calls, deps } = recorder();
  await runBin(deps, BIN, ['a%PATH%&"b'], { timeoutMs: 1000 });
  assert.deepEqual(calls[0]!.args, [BIN, 'a%PATH%&"b']);
});

test('acceptance 3: a receipt of a bin that ran is returned whatever its exit code [R8]', async () => {
  const { deps } = recorder({ exitCode: 3, stdout: 'out', stderr: 'err' });
  const r = await runBin(deps, BIN, [], { timeoutMs: 1000 });
  assert.deepEqual([r.exitCode, r.stdout, r.stderr], [3, 'out', 'err']);
});

/** A real script, in a directory whose name holds a space, that prints its arguments and the four variables as JSON. */
function echoBin(): string {
  const dir = path.join(tmpDir('aidlc-web-run-bin-'), 'bin dir');
  mkdirSync(dir);
  const file = path.join(dir, 'echo.js');
  writeFileSync(file, `process.stdout.write(JSON.stringify({ args: process.argv.slice(2), env: ${JSON.stringify(PRIVACY)}.map((n) => process.env[n]) }));\n`);
  return file;
}

const FORMS: Record<string, string> = {
  'an empty argument': '',
  'a line feed': 'a\nb',
  'a space': 'a b',
  'a quote': 'a"b',
  '%PATH%': '%PATH%',
  '&': 'a&b',
  'the acceptance 4 form': 'a%PATH%&"b',
  'a very long argument': 'x'.repeat(8000),
};
for (const [form, arg] of Object.entries(FORMS)) {
  test(`argv: ${form}, through the production runner and a bin path with a space, arrives as one unchanged argv entry`, { timeout: 30_000 }, async () => {
    const r = await runBin({ runner: run, env: { ...process.env } }, echoBin(), [arg, 'next'], { timeoutMs: 20_000 });
    assert.deepEqual(JSON.parse(r.stdout).args, [arg, 'next']);
  });
}

test('env: the real child of the production runner sees the four variables at 1', { timeout: 30_000 }, async () => {
  const r = await runBin({ runner: run, env: { ...process.env, DISABLE_TELEMETRY: '0' } }, echoBin(), [], { timeoutMs: 20_000 });
  assert.deepEqual(JSON.parse(r.stdout).env, ['1', '1', '1', '1']);
});

// --- R8 R9: the bound and the failures ---

/** Whether `pid` is alive, by signal 0. */
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code !== 'ESRCH';
  }
}

test('acceptance 5: a real script that never exits ends at the injected bound with class timeout and its pid has ended [R8] [R9]', { timeout: 40_000 }, async () => {
  const dir = tmpDir('aidlc-web-run-bin-');
  const pidFile = path.join(dir, 'pid');
  const script = path.join(dir, 'forever.js');
  // The script never exits on its own within the test; its 30 s self-exit is a hard cap so a removed bound cannot hang the run.
  writeFileSync(script, `require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));\nsetInterval(() => {}, 1000);\nsetTimeout(() => process.exit(0), 30000);\n`);
  writeFileSync(path.join(dir, 'package.json'), '{"type":"commonjs"}');
  const started = Date.now();
  const { cls } = await failure(runBin({ runner: run, env: { ...process.env } }, script, [], { timeoutMs: 1500 }));
  assert.equal(cls, 'timeout');
  assert.ok(Date.now() - started < 25_000, 'the bound, not the self-exit, ended the run');
  assert.ok(existsSync(pidFile), 'the script started');
  const pid = Number(readFileSync(pidFile, 'utf8'));
  for (let i = 0; i < 50 && alive(pid); i++) await delay(100);
  assert.equal(alive(pid), false);
});

test('timeout: a timed-out receipt gives class timeout with the bound and none of the tool output', async () => {
  const { deps } = recorder({ exitCode: null, timedOut: true, stdout: CANARY, stderr: CANARY });
  assert.deepEqual(await failure(runBin(deps, BIN, [], { timeoutMs: 777 })), { cls: 'timeout', detail: 'the bin passed its bound of 777 ms' });
});

test('acceptance 6: a receipt of a bin that could not be started gives class tool-failed [R9]', async () => {
  const { deps } = recorder({ exitCode: null, timedOut: false, stderr: `${CANARY}\n[spawn error] spawn ${process.execPath} ENOENT` });
  assert.deepEqual(await failure(runBin(deps, BIN, [], { timeoutMs: 1000 })), { cls: 'tool-failed', detail: 'the bin could not be started (ENOENT)' });
});

test('spawn failure: a spawn-error receipt with no error code at its end gives tool-failed with no tool text', async () => {
  const { deps } = recorder({ exitCode: null, timedOut: false, stderr: `[spawn error] EBADTEXT ${CANARY}` });
  assert.deepEqual(await failure(runBin(deps, BIN, [], { timeoutMs: 1000 })), { cls: 'tool-failed', detail: 'the bin could not be started (no error code)' });
});

test('spawn failure: a spawn-error receipt ending in a code-shaped word of more than 31 characters gives no error code', async () => {
  const { deps } = recorder({ exitCode: null, timedOut: false, stderr: `[spawn error] spawn x E${'A'.repeat(40)}` });
  assert.deepEqual(await failure(runBin(deps, BIN, [], { timeoutMs: 1000 })), { cls: 'tool-failed', detail: 'the bin could not be started (no error code)' });
});

test('spawn failure: a bin killed by a signal with no spawn error is a receipt, not a failure', async () => {
  const { deps } = recorder({ exitCode: null, signal: 'SIGKILL', stderr: 'killed' });
  assert.equal((await runBin(deps, BIN, [], { timeoutMs: 1000 })).signal, 'SIGKILL');
});

test('spawn failure: a bin that ran, exited 1 and printed [spawn error] itself is a receipt, not a failure', async () => {
  const { deps } = recorder({ exitCode: 1, stderr: '[spawn error] spawn x ENOENT' });
  assert.equal((await runBin(deps, BIN, [], { timeoutMs: 1000 })).exitCode, 1);
});

const REJECTIONS: Record<string, [unknown, string]> = {
  ENOENT: [Object.assign(new Error(CANARY), { code: 'ENOENT' }), '(ENOENT)'],
  EACCES: [Object.assign(new Error(CANARY), { code: 'EACCES' }), '(EACCES)'],
  'another code': [Object.assign(new Error(CANARY), { code: 'EPERM' }), '(EPERM)'],
  'a code outside the errno form': [Object.assign(new Error('x'), { code: CANARY }), '(no error code)'],
  'a code with text before an error code': [Object.assign(new Error('x'), { code: `${CANARY} EPERM` }), '(no error code)'],
  'a code with text after an error code': [Object.assign(new Error('x'), { code: `EPERM ${CANARY}` }), '(no error code)'],
  'a code-shaped value of more than 31 characters': [Object.assign(new Error('x'), { code: `E${'A'.repeat(40)}` }), '(no error code)'],
  'a thrown string': [CANARY, '(no error code)'],
  'undefined': [undefined, '(no error code)'],
  'null': [null, '(no error code)'],
};
for (const [form, [value, suffix]] of Object.entries(REJECTIONS)) {
  test(`rejection: a runner rejection with ${form} gives tool-failed with no rejection text`, async () => {
    const { deps } = recorder({}, { value });
    assert.deepEqual(await failure(runBin(deps, BIN, [], { timeoutMs: 1000 })), { cls: 'tool-failed', detail: `the bin could not be started ${suffix}` });
  });
}

test('rejection: a WebError from the runner passes through unchanged', async () => {
  const original = new WebError('refused', 'kept');
  const { deps } = recorder({}, { value: original });
  await assert.rejects(runBin(deps, BIN, [], { timeoutMs: 1000 }), (err) => err === original);
});

test('internal: a runner that resolves to no receipt gives class internal', async () => {
  const deps = { runner: (async () => undefined) as unknown as Runner, env: {} };
  assert.equal((await failure(runBin(deps, BIN, [], { timeoutMs: 1000 }))).cls, 'internal');
});

for (const bound of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2_147_483_648]) {
  test(`bound: a timeoutMs of ${bound} starts nothing and gives class internal`, async () => {
    const { calls, deps } = recorder();
    assert.equal((await failure(runBin(deps, BIN, [], { timeoutMs: bound }))).cls, 'internal');
    assert.equal(calls.length, 0);
  });
}

test('bound: the largest timer delay, 2147483647 ms, is accepted', async () => {
  const { calls, deps } = recorder();
  await runBin(deps, BIN, [], { timeoutMs: 2_147_483_647 });
  assert.equal(calls[0]!.options.timeoutMs, 2_147_483_647);
});

// --- R9: failureLine ---

for (const cls of WEB_FAILURE_CLASSES) {
  test(`acceptance 7: failureLine of a WebError of class ${cls} is one web: ${cls}: line [R9]`, () => {
    assert.match(failureLine(new WebError(cls, 'the detail')), new RegExp(`^web: ${cls}: [^\\n]+$`));
  });
}

test('acceptance 8: failureLine of a plain Error is web: internal: <its message> [R9]', () => {
  assert.equal(failureLine(new Error('plain failure')), 'web: internal: plain failure');
});

test('acceptance 8: failureLine of an Error with the code EACCES is web: internal: <its message> [R9]', () => {
  assert.equal(failureLine(Object.assign(new Error('permission denied'), { code: 'EACCES' })), 'web: internal: permission denied');
});

test('acceptance 9: a detail that holds a line feed stays one line in failureLine [R9]', () => {
  assert.equal(failureLine(new WebError('tool-failed', 'first\nsecond')), 'web: tool-failed: first second');
});

test('failureLine: a carriage return, a tab, an ANSI escape, other C0 and C1 controls and the Unicode line separators become spaces', () => {
  assert.equal(failureLine(new WebError('refused', 'a\rb\tc\u001b[31md\u0000e\u007ff\u0085g\u2028h\u2029i')), 'web: refused: a b c [31md e f g h i');
});

test('failureLine: a detail longer than 300 characters is cut to its first 300 and ends with ...', () => {
  assert.equal(failureLine(new WebError('internal', `${'a'.repeat(300)}b${'c'.repeat(500)}`)), `web: internal: ${'a'.repeat(300)}...`);
});

test('failureLine: a detail of exactly 300 characters is not cut', () => {
  assert.equal(failureLine(new WebError('internal', 'a'.repeat(300))), `web: internal: ${'a'.repeat(300)}`);
});

test('failureLine: the cut counts code points, so a character outside the BMP is never split', () => {
  assert.equal(failureLine(new WebError('internal', '\u{10000}'.repeat(301))), `web: internal: ${'\u{10000}'.repeat(300)}...`);
});

test('failureLine: a thrown string is internal with that string as the detail', () => {
  assert.equal(failureLine('a string'), 'web: internal: a string');
});

const NON_ERRORS: Record<string, [unknown, string]> = {
  undefined: [undefined, 'a thrown undefined value'],
  null: [null, 'a thrown null value'],
  'an object without a message': [{ secret: CANARY }, 'a thrown object value'],
  'an object with a message that is not an Error': [{ message: CANARY }, 'a thrown object value'],
  'a number': [42, 'a thrown number value'],
};
for (const [form, [value, detail]] of Object.entries(NON_ERRORS)) {
  test(`failureLine: ${form} is internal with a fixed non-empty detail`, () => {
    assert.equal(failureLine(value), `web: internal: ${detail}`);
  });
}

test('failureLine: an empty or blank detail is printed as no detail', () => {
  assert.deepEqual([failureLine(new WebError('timeout', '')), failureLine(new Error(' \n '))], ['web: timeout: no detail', 'web: internal: no detail']);
});

test('failureLine: an Error whose message is not a string, or whose message getter throws, is internal: no detail', () => {
  const throwing = new Error('x');
  Object.defineProperty(throwing, 'message', { get: () => { throw new Error('getter'); } });
  assert.deepEqual([failureLine(Object.assign(new Error(), { message: 42 })), failureLine(throwing)], ['web: internal: no detail', 'web: internal: no detail']);
});

test('failureLine: a WebError holding a class outside WEB_FAILURE_CLASSES prints the class internal', () => {
  const forged = new WebError('refused', 'forged');
  Object.defineProperty(forged, 'failureClass', { value: 'aidlc: bogus' });
  assert.equal(failureLine(forged), 'web: internal: forged');
});

test('failureLine: prints the given detail and nothing else of the error: no stack, cause, code or other property', () => {
  const err = new WebError('tool-failed', 'the detail', {});
  Object.assign(err, { cause: new Error(CANARY), code: CANARY, extra: CANARY });
  err.stack = CANARY;
  assert.equal(failureLine(err), 'web: tool-failed: the detail');
});

test('failureLine: a detail that holds a credential pattern is printed as given, one line, with nothing added', () => {
  assert.equal(failureLine(new WebError('install-failed', CANARY)), `web: install-failed: ${CANARY}`);
});

// --- R10: versionLine ---

const sel = (over: Partial<WebSelection> = {}): WebSelection => ({ package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'fresh', checkedAt: CHECKED, ...over });

test('acceptance 10: versionLine of a fresh selection gives fresh and the time of the last check [R10]', () => {
  assert.equal(versionLine(sel()), '[web] chrome-devtools-mcp 1.14.0 fresh; last registry check 2026-11-29T10:00:00.000Z');
});

test('acceptance 11: versionLine of a cached selection with no recorded check gives cached (freshness unverified) and none [R10]', () => {
  assert.equal(versionLine(sel({ package: 'modern-web-guidance', version: '1.0.2', selectedAs: 'cached', checkedAt: null })), '[web] modern-web-guidance 1.0.2 cached (freshness unverified); last registry check none');
});

test('versionLine: a cached selection with a recorded check gives that time', () => {
  assert.equal(versionLine(sel({ selectedAs: 'cached' })), '[web] chrome-devtools-mcp 1.14.0 cached (freshness unverified); last registry check 2026-11-29T10:00:00.000Z');
});

const BAD_SELECTIONS: Record<string, Partial<WebSelection>> = {
  'a package outside the bin table': { package: 'left-pad' as WebSelection['package'] },
  'a package with a line feed': { package: 'chrome-devtools-mcp\n[web] x' as WebSelection['package'] },
  'a version that is a dist-tag': { version: 'latest' },
  'a version with a line feed': { version: '1.14.0\nx' },
  'a version with a prefix': { version: 'v1.14.0' },
  'a state outside fresh and cached': { selectedAs: 'stale' as WebSelection['selectedAs'] },
  'a check time that is not an ISO time': { checkedAt: 'yesterday' },
  'a check time with a trailing line feed': { checkedAt: `${CHECKED}\n` },
  'a check time with a leading space': { checkedAt: ` ${CHECKED}` },
  'a fresh selection with no check time': { checkedAt: null },
};
for (const [form, over] of Object.entries(BAD_SELECTIONS)) {
  test(`versionLine: ${form} is refused with class internal and the value is not quoted`, () => {
    assert.throws(() => versionLine(sel(over)), (err) => err instanceof WebError && err.failureClass === 'internal' && err.message === 'versionLine was given a selection outside its form');
  });
}

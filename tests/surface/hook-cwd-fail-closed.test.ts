// Card T0-HOOK-CWD-FAIL-CLOSED (issue 660): `aidlc hook` when the read of the process directory throws. On a PreToolUse event
// the call is blocked with exit 2; every other event keeps the exit 1 of main.
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { benchEnv } from '../../bench/journeys.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GONE = 'ENOENT: no such file or directory, uv_cwd';
const blockLine = (message: string) => `[aidlc hook] the hook could not decide; the tool call is blocked: ${message}`;
const PRE = '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"},"session_id":"hook-cwd"}';
const PRE_CWD_NULL = '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"},"session_id":"hook-cwd","cwd":null}';
const STOP = '{"hook_event_name":"Stop","session_id":"hook-cwd"}';
const PROMPT = '{"hook_event_name":"UserPromptSubmit","prompt":"hello","session_id":"hook-cwd"}';

/** The child environment of tests/surface/hook-entry-fail-closed.test.ts: no variable the loop reads or that changes what Node loads. */
function childEnv(extra: Record<string, string>): NodeJS.ProcessEnv {
  return benchEnv(process.env, extra);
}

/**
 * `aidlc hook <args>` in process. `process.cwd()` returns the real directory until runCliInProcess has been called (the helper
 * reads it before main runs) and throws `message` from then until the call settles.
 */
async function withoutDirectory(args: string[], input: string, message = GONE): Promise<{ status: number; stdout: string; stderr: string }> {
  const dir = tmpDir('aidlc-hook-cwd-');
  const real = process.cwd.bind(process);
  let gone = false;
  const cwd = mock.method(process, 'cwd', () => {
    if (gone) throw Object.assign(new Error(message), { code: 'ENOENT' });
    return real();
  });
  try {
    const pending = runCliInProcess(['hook', ...args], { cwd: dir, env: childEnv({ AIDLC_STATE_DIR: path.join(dir, 'state'), AIDLC_SESSION: 'hook-cwd' }), input });
    gone = true;
    return await pending;
  } finally {
    gone = false;
    cwd.mock.restore();
    rmSync(dir, { recursive: true, force: true });
  }
}

test('acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]', async () => {
  assert.deepEqual(await withoutDirectory(['auto'], PRE), { status: 2, stdout: '', stderr: blockLine(GONE) + '\n' });
});

test('acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]', async () => {
  assert.deepEqual(await withoutDirectory(['production-gate'], PRE), { status: 2, stdout: '', stderr: blockLine(GONE) + '\n' });
});

test('acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]', async () => {
  assert.deepEqual(await withoutDirectory(['no-such-guard'], PRE), { status: 2, stdout: '', stderr: blockLine(GONE) + '\n' });
});

test('acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]', async () => {
  assert.deepEqual(await withoutDirectory(['production-gate'], PRE_CWD_NULL), { status: 2, stdout: '', stderr: blockLine(GONE) + '\n' });
});

test('acceptance 2: the block line joins each kind of line break in the message with " | " [R1]', async () => {
  assert.deepEqual(await withoutDirectory(['production-gate'], PRE, 'a\r\nb\rc\nd'), { status: 2, stdout: '', stderr: blockLine('a | b | c | d') + '\n' });
});

/** A bin entry started by sh in a directory that sh removes before it replaces itself with node (not possible on Windows). */
function inRemovedDirectory(args: string[], input: string) {
  const dir = tmpDir('aidlc-hook-cwd-gone-');
  const state = tmpDir('aidlc-hook-cwd-state-');
  try {
    return spawnSync('sh', ['-c', 'cd "$1" && rmdir "$1" && shift && exec "$@"', 'sh', dir, process.execPath, path.join(root, 'bin', args[0]!), ...args.slice(1)], {
      input,
      env: childEnv({ AIDLC_STATE_DIR: state, AIDLC_SESSION: 'hook-cwd' }),
      encoding: 'utf8',
      timeout: 60_000,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(state, { recursive: true, force: true });
  }
}
const posix = { skip: process.platform === 'win32' ? 'Windows does not remove the directory of a running process' : false };

/** The message `process.cwd()` throws in a directory this process entered and removed; no other read between the change and it [R1] [R2]. */
function removedDirectoryMessage(): string {
  const start = process.cwd();
  const dir = tmpDir('aidlc-hook-cwd-read-');
  let message = '';
  try {
    process.chdir(dir);
    rmdirSync(dir);
    try {
      process.cwd();
    } catch (error) {
      message = (error as Error).message;
    }
  } finally {
    process.chdir(start);
  }
  assert.ok(message.startsWith('ENOENT: ') && message.endsWith(', uv_cwd'), `the uv_cwd message: ${JSON.stringify(message)}`);
  return message;
}
/** The message of the running Node on POSIX, read once [R1] [R4]. */
const NODE_GONE = process.platform === 'win32' ? GONE : removedDirectoryMessage();

test('acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]', posix, () => {
  const r = inRemovedDirectory(['aidlc.js', 'hook', 'auto'], PRE);
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: blockLine(NODE_GONE) + '\n' });
});

test('acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]', posix, () => {
  const r = inRemovedDirectory(['aidlc.js', 'hook', 'production-gate'], PRE);
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: blockLine(NODE_GONE) + '\n' });
});

test('acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]', async () => {
  assert.deepEqual(await withoutDirectory(['verify-before-done'], STOP), { status: 1, stdout: '', stderr: `aidlc: ${GONE}\n` });
});

test('acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]', async () => {
  assert.deepEqual(await withoutDirectory(['route-new-work'], PROMPT), { status: 1, stdout: '', stderr: `aidlc: ${GONE}\n` });
});

test('acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]', async () => {
  assert.deepEqual(await withoutDirectory(['auto'], STOP), { status: 1, stdout: '', stderr: `aidlc: ${GONE}\n` });
});

test('acceptance 4: aidlc hook production-gate exits 2 on stdin that is no JSON (card T0-HOOK-UNREADABLE-EVENT)', async () => {
  assert.deepEqual(await withoutDirectory(['production-gate'], 'not json'), { status: 2, stdout: '', stderr: blockLine('the hook event is not a JSON object') + '\n' });
});

test('acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]', async () => {
  const named = tmpDir('aidlc-hook-cwd-named-');
  try {
    const withCwd = JSON.stringify({ ...JSON.parse(PRE), cwd: named });
    assert.deepEqual(await withoutDirectory(['production-gate'], withCwd), { status: 0, stdout: '', stderr: '' });
  } finally {
    rmSync(named, { recursive: true, force: true });
  }
});

test('acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]', posix, () => {
  const r = inRemovedDirectory(['aidlc-hook.js'], PRE);
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: blockLine(NODE_GONE) + '\n' });
});

test('acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]', posix, () => {
  const r = inRemovedDirectory(['aidlc.js', 'hook', 'verify-before-done'], STOP);
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 1, stdout: '', stderr: `aidlc: ${NODE_GONE}\n` });
});

test('acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]', posix, () => {
  const keep = tmpDir('aidlc-hook-cwd-keep-');
  try {
    const r = inRemovedDirectory(['aidlc.js', '-C', keep, 'hook', 'production-gate'], PRE);
    assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: `aidlc: --cwd ${JSON.stringify(keep)}: the process working directory could not be read (ENOENT); start aidlc in an existing directory\n` });
  } finally {
    rmSync(keep, { recursive: true, force: true });
  }
});

// Card T0-CWD-REFUSAL-TEXT (issue 667, point 2): with -C, a process directory that cannot be read is refused as such.
const cwdRefusal = (value: string, code: string) =>
  `aidlc: --cwd ${JSON.stringify(value)}: the process working directory could not be read (${code}); start aidlc in an existing directory\n`;

/**
 * `aidlc <args>` in process, `PWD` naming nothing. `process.chdir` is wrapped: the real change runs, and the change into the test
 * directory arms `process.cwd` to throw `error` until the next change (the helper's change back), so the read in main throws.
 */
async function withUnreadableDirectory(
  args: (dir: string) => string[],
  input: string,
  error: Error = Object.assign(new Error(GONE), { code: 'ENOENT' }),
): Promise<{ status: number; stdout: string; stderr: string }> {
  const dir = tmpDir('aidlc-cwd-refusal-');
  const realChdir = process.chdir.bind(process);
  const realCwd = process.cwd.bind(process);
  let armed = false;
  const chdir = mock.method(process, 'chdir', (to: string) => {
    realChdir(to);
    armed = to === dir;
  });
  const cwd = mock.method(process, 'cwd', () => {
    if (armed) throw error;
    return realCwd();
  });
  try {
    const env = childEnv({ AIDLC_STATE_DIR: path.join(dir, 'state'), AIDLC_SESSION: 'hook-cwd', PWD: path.join(dir, 'no-such-pwd') });
    return await runCliInProcess(args(dir), { cwd: dir, env, input });
  } finally {
    armed = false;
    cwd.mock.restore();
    chdir.mock.restore();
    rmSync(dir, { recursive: true, force: true });
  }
}

test('acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]', async () => {
  let value = '';
  const r = await withUnreadableDirectory((dir) => ['-C', (value = dir), 'hook', 'production-gate'], PRE);
  assert.deepEqual(r, { status: 2, stdout: '', stderr: cwdRefusal(value, 'ENOENT') });
});

test('acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]', async () => {
  let value = '';
  const r = await withUnreadableDirectory((dir) => ['-C', (value = dir), 'hook', 'production-gate'], PRE, Object.assign(new Error('EACCES: permission denied, uv_cwd'), { code: 'EACCES' }));
  assert.deepEqual(r, { status: 2, stdout: '', stderr: cwdRefusal(value, 'EACCES') });
});

test('acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]', async () => {
  const r = await withUnreadableDirectory((dir) => (mkdirSync(path.join(dir, 'sub')), ['-C', 'sub', 'hook', 'auto']), PRE);
  assert.deepEqual(r, { status: 2, stdout: '', stderr: cwdRefusal('sub', 'ENOENT') });
});

test('acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]', async () => {
  let value = '';
  const r = await withUnreadableDirectory((dir) => ['-C', (value = dir), 'hook', 'verify-before-done'], STOP);
  assert.deepEqual(r, { status: 2, stdout: '', stderr: cwdRefusal(value, 'ENOENT') });
});

test('acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]', async () => {
  let value = '';
  const r = await withUnreadableDirectory((dir) => ['-C', (value = dir), 'spec', 'validate', 'spec.md'], '');
  assert.deepEqual(r, { status: 1, stdout: '', stderr: cwdRefusal(value, 'ENOENT') });
});

test('acceptance 2: an error with no code is refused with (unreadable) [R1]', async () => {
  let value = '';
  const r = await withUnreadableDirectory((dir) => ['-C', (value = dir), 'hook', 'production-gate'], PRE, new Error('no code'));
  assert.deepEqual(r, { status: 2, stdout: '', stderr: cwdRefusal(value, 'unreadable') });
});

const valueRows: { name: string; value: (dir: string) => string; win32?: true }[] = [
  { name: 'an empty value', value: () => '' },
  { name: 'a whitespace-only value', value: () => '  ' },
  { name: 'a path that names nothing', value: (dir) => path.join(dir, 'nothing-here') },
  { name: 'a path that names a file', value: (dir) => (writeFileSync(path.join(dir, 'a-file'), ''), path.join(dir, 'a-file')) },
  { name: 'a drive-relative value', value: () => 'C:wt', win32: true },
  { name: 'a network path without a share', value: () => '\\\\x', win32: true },
];
for (const row of valueRows) {
  const skip = row.win32 && process.platform !== 'win32' ? 'a Windows path form' : false;
  test(`acceptance 3: ${row.name} for -C is refused naming the process directory, which is read first [R2]`, { skip }, async () => {
    let value = '';
    const r = await withUnreadableDirectory((dir) => ['-C', (value = row.value(dir)), 'hook', 'production-gate'], PRE);
    assert.deepEqual(r, { status: 2, stdout: '', stderr: cwdRefusal(value, 'ENOENT') });
  });
}

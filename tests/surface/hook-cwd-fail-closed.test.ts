// Card T0-HOOK-CWD-FAIL-CLOSED (issue 660): `aidlc hook` when the read of the process directory throws. On a PreToolUse event
// the call is blocked with exit 2; every other event keeps the exit 1 of main.
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    const upper = k.toUpperCase();
    if (upper.startsWith('AIDLC_') || ['CLAUDE_CODE_SESSION_ID', 'RELEASE_APPROVAL', 'NODE_OPTIONS', 'NODE_COMPILE_CACHE'].includes(upper)) continue;
    env[k] = v;
  }
  return { ...env, ...extra };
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

test('acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]', posix, () => {
  const r = inRemovedDirectory(['aidlc.js', 'hook', 'auto'], PRE);
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: blockLine(GONE) + '\n' });
});

test('acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]', posix, () => {
  const r = inRemovedDirectory(['aidlc.js', 'hook', 'production-gate'], PRE);
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: blockLine(GONE) + '\n' });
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

test('acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]', async () => {
  assert.deepEqual(await withoutDirectory(['production-gate'], 'not json'), { status: 1, stdout: '', stderr: `aidlc: ${GONE}\n` });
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
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: blockLine(GONE) + '\n' });
});

test('acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]', posix, () => {
  const r = inRemovedDirectory(['aidlc.js', 'hook', 'verify-before-done'], STOP);
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 1, stdout: '', stderr: `aidlc: ${GONE}\n` });
});

test('acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]', posix, () => {
  const keep = tmpDir('aidlc-hook-cwd-keep-');
  try {
    const r = inRemovedDirectory(['aidlc.js', '-C', keep, 'hook', 'production-gate'], PRE);
    assert.deepEqual({ status: r.status, stdout: r.stdout, startsWithRefusal: r.stderr.startsWith('aidlc: --cwd ') }, { status: 2, stdout: '', startsWithRefusal: true }, r.stderr);
  } finally {
    rmSync(keep, { recursive: true, force: true });
  }
});

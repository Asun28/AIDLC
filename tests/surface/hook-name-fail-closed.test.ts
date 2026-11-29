// Card T0-HOOK-NAME-FAIL-CLOSED (issue 597): a config load of runHook that throws on a PreToolUse event blocks the tool
// call (exit 2) for every guard name, so `aidlc hook <name>` blocks as the dispatcher does; every other event keeps its result.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dispatchHook } from '../../src/hooks/entry.ts';
import { DEFAULT_HOOK_CONFIG, HOOK_NAMES, runHook, type HookEvent } from '../../src/hooks/index.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** A `cwd` that is not a string: `path.resolve` in the config load throws on it. */
const cwd = {} as unknown as string;
const event: HookEvent = { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'npm test' }, cwd };
const blockLine = (name: string, message: string) => `[aidlc hook] ${name} could not decide; the tool call is blocked: ${message}`;
const entryBlockLine = (message: string) => `[aidlc hook] the hook could not decide; the tool call is blocked: ${message}`;

function resolveMessage(value: unknown): string {
  try {
    path.resolve(value as string);
  } catch (err) {
    return (err as Error).message;
  }
  throw new Error('path.resolve did not throw');
}

function withDir<T>(fn: (dir: string) => T): T {
  const dir = tmpDir('aidlc-hook-name-fail-closed-');
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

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

function runHookEntry(name: string, stdin: string) {
  return withDir((dir) =>
    spawnSync(process.execPath, [path.join(root, 'bin', 'aidlc.js'), 'hook', name], {
      cwd: dir,
      input: stdin,
      env: childEnv({ AIDLC_STATE_DIR: path.join(dir, 'state'), AIDLC_SESSION: 'hook-name' }),
      encoding: 'utf8',
      windowsHide: true,
      timeout: 60_000,
    }),
  );
}

for (const name of HOOK_NAMES) {
  test(`acceptance 1: runHook('${name}') blocks a PreToolUse event whose config load throws [R1]`, () => {
    assert.deepEqual(runHook(name, event, { cwd, env: {} }), { exitCode: 2, stderr: blockLine(name, resolveMessage({})) });
  });
}

test('acceptance 2: the block line joins each kind of line break in the load message with " | " [R1]', () => {
  const broken = 'a\r\nb\rc\nd';
  const BrokenName = class {};
  Object.defineProperty(BrokenName, 'name', { value: broken });
  const value = new BrokenName() as unknown as string;
  const thrown = resolveMessage(value);
  assert.ok(thrown.includes(broken), thrown);
  assert.deepEqual(runHook('production-gate', { ...event, cwd: value }, { cwd: value, env: {} }), {
    exitCode: 2,
    stderr: blockLine('production-gate', thrown.replace(broken, 'a | b | c | d')),
  });
});

test('acceptance 3: aidlc hook production-gate exits 2 with the block line on that event [R1]', () => {
  const r = runHookEntry('production-gate', '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"},"session_id":"hook-name","cwd":{}}');
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 2, stdout: '', stderr: blockLine('production-gate', resolveMessage({})) + '\n' });
});

test('acceptance 4: runHook(verify-before-done) still throws the load error on a Stop event [R2]', () => {
  assert.throws(() => runHook('verify-before-done', { hook_event_name: 'Stop', cwd }, { cwd, env: {} }), { name: 'TypeError', message: resolveMessage({}) });
});

test('acceptance 4: runHook(route-new-work) still throws the load error on a UserPromptSubmit event [R2]', () => {
  const prompt: HookEvent = { hook_event_name: 'UserPromptSubmit', prompt: 'Add a reporting dashboard feature with charts to the admin portal', cwd };
  assert.throws(() => runHook('route-new-work', prompt, { cwd, env: {} }), { name: 'TypeError', message: resolveMessage({}) });
});

test('acceptance 4: runHook(production-gate) still throws the load error on an event with no hook_event_name [R2]', () => {
  const { hook_event_name: _omitted, ...unnamed } = event;
  assert.throws(() => runHook('production-gate', unnamed, { cwd, env: {} }), { name: 'TypeError', message: resolveMessage({}) });
});

test('acceptance 4: aidlc hook verify-before-done still exits 1 with "aidlc: <message>" on a Stop event [R2]', () => {
  const r = runHookEntry('verify-before-done', '{"hook_event_name":"Stop","session_id":"hook-name","cwd":{}}');
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 1, stdout: '', stderr: `aidlc: ${resolveMessage({})}\n` });
});

test('acceptance 4: aidlc hook route-new-work still exits 1 with "aidlc: <message>" on a UserPromptSubmit event [R2]', () => {
  const r = runHookEntry('route-new-work', '{"hook_event_name":"UserPromptSubmit","prompt":"Add a reporting dashboard feature with charts to the admin portal","session_id":"hook-name","cwd":{}}');
  assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 1, stdout: '', stderr: `aidlc: ${resolveMessage({})}\n` });
});

test('acceptance 5: dispatchHook keeps the entry block line on that event [R3]', () => {
  assert.deepEqual(dispatchHook(event, { env: {} }), { exitCode: 2, stderr: entryBlockLine(resolveMessage({})) });
});

test('acceptance 5: runHook given a config loads none and decides the event [R3]', () => {
  assert.deepEqual(runHook('production-gate', event, { cwd, env: {}, config: DEFAULT_HOOK_CONFIG }), { exitCode: 0 });
});

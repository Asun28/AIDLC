// Card T0-HOOK-ENTRY-FAIL-CLOSED (issue 544): a throw in the hook entry outside a guard blocks a PreToolUse call (exit 2)
// through both hook entries; on any other event it behaves as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dispatchHook } from '../../src/hooks/entry.ts';
import type { HookEvent } from '../../src/hooks/index.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const blockLine = (message: string) => `[aidlc hook] the hook could not decide; the tool call is blocked: ${message}`;
/** ToPrimitive on this value throws a TypeError, so `String(tool_name)` in `hookNamesFor` throws. */
const poisoned = { toString: 1, valueOf: 1 } as unknown as string;
const poisonedMessage = (): string => {
  try {
    String(poisoned);
  } catch (err) {
    return (err as Error).message;
  }
  throw new Error('String() did not throw');
};

function withDir<T>(fn: (dir: string) => T): T {
  const dir = tmpDir('aidlc-hook-entry-fail-closed-');
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The child environment without any variable the loop reads or that changes what Node loads. */
function childEnv(extra: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    const upper = k.toUpperCase();
    if (upper.startsWith('AIDLC_') || ['CLAUDE_CODE_SESSION_ID', 'RELEASE_APPROVAL', 'NODE_OPTIONS', 'NODE_COMPILE_CACHE'].includes(upper)) continue;
    env[k] = v;
  }
  return { ...env, ...extra };
}

function runEntry(args: string[], cwd: string, state: string, stdin: string) {
  return spawnSync(process.execPath, [path.join(root, 'bin', args[0]!), ...args.slice(1)], {
    cwd,
    input: stdin,
    env: childEnv({ AIDLC_STATE_DIR: state, AIDLC_SESSION: 'hook-entry' }),
    encoding: 'utf8',
    windowsHide: true,
    timeout: 60_000,
  });
}

test('acceptance 1: dispatchHook blocks a PreToolUse event whose tool_name cannot be made a string [R1]', () => {
  withDir((cwd) => {
    const event: HookEvent = { hook_event_name: 'PreToolUse', tool_name: poisoned, tool_input: { command: 'npm test' }, cwd };
    assert.deepEqual(dispatchHook(event, { cwd, env: { AIDLC_STATE_DIR: path.join(cwd, 'state') } }), { exitCode: 2, stderr: blockLine(poisonedMessage()) });
  });
});

test('acceptance 2: bin/aidlc-hook.js and aidlc hook auto exit 2 on that event in a git repository [R1]', () => {
  withDir((dir) => {
    const repo = path.join(dir, 'repo');
    const state = path.join(dir, 'state');
    const init = spawnSync('git', ['init', '-q', repo], { encoding: 'utf8', windowsHide: true });
    assert.equal(init.status, 0, init.stderr);
    const stdin = `{"hook_event_name":"PreToolUse","tool_name":{"toString":1,"valueOf":1},"tool_input":{"command":"npm test"},"session_id":"hook-entry","cwd":${JSON.stringify(repo)}}`;
    for (const args of [['aidlc-hook.js'], ['aidlc.js', 'hook', 'auto']]) {
      const r = runEntry(args, repo, state, stdin);
      assert.equal(r.status, 2, `${args.join(' ')}: ${r.stderr}`);
      assert.equal(r.stdout, '', args.join(' '));
      assert.equal(r.stderr, blockLine(poisonedMessage()) + '\n', args.join(' '));
    }
  });
});

test('acceptance 2 (R3 F1): bin/aidlc-hook.js exits 2 on a PreToolUse event whose repository lookup settlement throws [R1]', () => {
  withDir((dir) => {
    let message = '';
    try {
      path.resolve({} as unknown as string);
    } catch (err) {
      message = (err as Error).message;
    }
    assert.notEqual(message, '', 'path.resolve({}) did not throw');
    const r = runEntry(['aidlc-hook.js'], dir, path.join(dir, 'state'), '{"hook_event_name":"PreToolUse","tool_name":"Read","session_id":"hook-entry","cwd":{}}');
    assert.equal(r.status, 2, r.stderr);
    assert.equal(r.stdout, '');
    assert.equal(r.stderr, blockLine(message) + '\n');
  });
});

test('acceptance 3: a config load that throws on a PreToolUse Bash event blocks, line breaks joined by " | " [R1]', () => {
  withDir((cwd) => {
    const event: HookEvent = { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'npm test' }, cwd };
    const loadConfig = (message: string) => () => {
      throw new Error(message);
    };
    const env = { AIDLC_STATE_DIR: path.join(cwd, 'state') };
    assert.deepEqual(dispatchHook(event, { cwd, env, loadConfig: loadConfig('no config') }), { exitCode: 2, stderr: blockLine('no config') });
    assert.deepEqual(dispatchHook(event, { cwd, env, loadConfig: loadConfig('a\nb') }), { exitCode: 2, stderr: blockLine('a | b') });
    assert.deepEqual(dispatchHook(event, { cwd, env, loadConfig: loadConfig('a\r\nb\rc') }), { exitCode: 2, stderr: blockLine('a | b | c') });
  });
});

test('acceptance 4: the same throw on a UserPromptSubmit or Stop event escapes dispatchHook, and the hook entry exits 0 on Stop [R2]', () => {
  withDir((dir) => {
    const env = { AIDLC_STATE_DIR: path.join(dir, 'state') };
    const loadConfig = () => {
      throw new Error('no config');
    };
    const prompt: HookEvent = { hook_event_name: 'UserPromptSubmit', prompt: 'Add a reporting dashboard feature with charts to the admin portal', cwd: dir };
    assert.throws(() => dispatchHook(prompt, { cwd: dir, env, loadConfig }), { message: 'no config' });
    assert.throws(() => dispatchHook({ hook_event_name: 'Stop', cwd: dir }, { cwd: dir, env, loadConfig }), { message: 'no config' });
    // A cwd that is not a string makes the config load throw on Stop; the entry names the error and exits 0, as before.
    const r = runEntry(['aidlc-hook.js'], dir, path.join(dir, 'state'), '{"hook_event_name":"Stop","session_id":"hook-entry","cwd":{}}');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^\[aidlc hook\] (?!the hook could not decide).+\n$/);
  });
});

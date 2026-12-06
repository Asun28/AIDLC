// Card T0-EXEC-CMD-ARGV (issue 630): request text never reaches cmd.exe through argv.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ClaudeCodeProvider } from '../../src/providers/claude-code.ts';
import { OperationBinding, lookupOperation } from '../../src/delivery/ops.ts';
import type { ExecOptions, ExecReceipt, Runner, SyncRunner } from '../../src/probes/exec.ts';
import { cleanup, tmpDir } from './helpers.ts';

const win = process.platform === 'win32';
type Call = { command: string; args: string[]; options?: ExecOptions };

function receipt(command: string, args: string[], stdout: string): ExecReceipt {
  const at = '2026-11-30T00:00:00.000Z';
  return { command, args, cwd: '.', exitCode: 0, signal: null, timedOut: false, stdout, stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '' };
}

function recordingRunner(calls: Call[], stdout = '{"result":"done"}'): Runner {
  return async (command, args, options) => {
    calls.push({ command, args, options });
    return receipt(command, args, stdout);
  };
}

function recordingSyncRunner(calls: Call[]): SyncRunner {
  return (command, args, options) => {
    calls.push({ command, args, options });
    return receipt(command, args, 'state: SUCCEEDED');
  };
}

test('complete passes shell: false to its runner in json mode', async () => {
  const calls: Call[] = [];
  await new ClaudeCodeProvider({ runner: recordingRunner(calls) }).complete({ role: 'implementer', system: 's', prompt: 'p', effort: 'medium' });
  assert.equal(calls[0]?.options?.shell, false);
});

test('complete passes shell: false to its runner in stream mode', async () => {
  const calls: Call[] = [];
  const stdout = '{"type":"result","result":"done"}\n';
  await new ClaudeCodeProvider({ runner: recordingRunner(calls, stdout) }).complete({ role: 'implementer', system: 's', prompt: 'p', effort: 'medium', recordToolCalls: true });
  assert.equal(calls[0]?.options?.shell, false);
});

const injectedPrompt = '" & echo.RAN>marker & echo "';

test('win32: a .cmd binary is refused with an error naming the binary and cmd.exe', { skip: !win }, async (t) => {
  const dir = tmpDir('aidlc-cmd-argv-');
  t.after(() => cleanup(dir));
  const binary = path.join(dir, 'claude-wrapper.cmd');
  writeFileSync(binary, '@echo off\r\necho {"result":"done"}\r\n');
  const calls: Call[] = [];
  const result = await new ClaudeCodeProvider({ binary, runner: recordingRunner(calls) }).complete({ role: 'implementer', system: 's', prompt: injectedPrompt, effort: 'medium', cwd: dir });
  assert.deepEqual({ outcome: result.outcome, namesBinary: result.error?.includes(binary), namesCmd: result.error?.includes('cmd.exe'), calls: calls.length }, { outcome: 'error', namesBinary: true, namesCmd: true, calls: 0 });
});

test('win32: a .cmd binary with the default runner writes no marker', { skip: !win }, async (t) => {
  const dir = tmpDir('aidlc-cmd-argv-');
  t.after(() => cleanup(dir));
  const binary = path.join(dir, 'claude-wrapper.cmd');
  writeFileSync(binary, '@echo off\r\necho {"result":"done"}\r\n');
  await new ClaudeCodeProvider({ binary }).complete({ role: 'implementer', system: 's', prompt: injectedPrompt, effort: 'medium', cwd: dir, timeoutMs: 30_000 });
  assert.equal(existsSync(path.join(dir, 'marker')), false);
});

for (const [binary, expected] of [
  ['C:\\tools\\claude.bat', 0],
  ['npm', 0],
  ['claude', 1],
  ['C:\\tools\\claude.exe', 1],
] as const) {
  test(`win32: binary ${binary} makes ${expected} runner call(s)`, { skip: !win }, async () => {
    const calls: Call[] = [];
    await new ClaudeCodeProvider({ binary, runner: recordingRunner(calls) }).complete({ role: 'implementer', system: 's', prompt: 'p', effort: 'medium' });
    assert.equal(calls.length, expected);
  });
}

test('win32: a .cmd binary with forwardEffort and CLAUDE_CODE_EFFORT_LEVEL set is refused for cmd.exe first', { skip: !win }, async () => {
  const calls: Call[] = [];
  const binary = 'C:\\tools\\wrapper.cmd';
  const result = await new ClaudeCodeProvider({ binary, forwardEffort: true, runner: recordingRunner(calls) }).complete({ role: 'implementer', system: 's', prompt: 'p', effort: 'medium', env: { CLAUDE_CODE_EFFORT_LEVEL: 'high' } });
  assert.deepEqual({ outcome: result.outcome, namesBinary: result.error?.includes(binary), namesCmd: result.error?.includes('cmd.exe'), calls: calls.length }, { outcome: 'error', namesBinary: true, namesCmd: true, calls: 0 });
});

test('complete with claude, forwardEffort and CLAUDE_CODE_EFFORT_LEVEL set still returns the effort error', async () => {
  const calls: Call[] = [];
  const result = await new ClaudeCodeProvider({ forwardEffort: true, runner: recordingRunner(calls) }).complete({ role: 'implementer', system: 's', prompt: 'p', effort: 'medium', env: { CLAUDE_CODE_EFFORT_LEVEL: 'high' } });
  assert.deepEqual({ outcome: result.outcome, effortError: result.error?.startsWith('CLAUDE_CODE_EFFORT_LEVEL is set'), calls: calls.length }, { outcome: 'error', effortError: true, calls: 0 });
});

const unbound = OperationBinding.parse({ role: 'deploy', command: ['deploy-tool'] });

test('lookupOperation refuses an invalid id before it reads the missing status lookup', () => {
  const looked = lookupOperation(unbound, 'bad id', '.');
  assert.deepEqual({ status: looked.status, refused: looked.detail.includes('status lookup not run') }, { status: 'UNKNOWN', refused: true });
});

test('lookupOperation with a valid id and no status lookup still reports no status lookup bound', () => {
  assert.deepEqual(lookupOperation(unbound, 'dep-1', '.'), { status: 'UNKNOWN', detail: 'no status lookup bound for this operation role' });
});

const binding = OperationBinding.parse({ role: 'deploy', command: ['deploy-tool'], statusLookup: ['deploy-tool', 'status', '{id}'], successPattern: 'SUCCEEDED' });

for (const [label, id] of [
  ['a quote and ampersands', 'dep-1"&echo.RAN&"'],
  ['a percent variable', 'x-%OS%-y'],
  ['a space', 'a b'],
  ['a trailing line feed', 'dep-1\n'],
  ['a replacement pattern', '$&'],
  ['the empty string', ''],
  ['201 characters', 'a'.repeat(201)],
] as const) {
  test(`lookupOperation refuses an id with ${label} before any process starts`, () => {
    const calls: Call[] = [];
    const looked = lookupOperation(binding, id, '.', recordingSyncRunner(calls));
    assert.deepEqual({ calls: calls.length, status: looked.status, refused: looked.detail.includes('status lookup not run') }, { calls: 0, status: 'UNKNOWN', refused: true });
  });
}

for (const [label, id] of [
  ['a plain id', 'dep-1'],
  ['every allowed punctuation mark', 'a.b:c/d@e+f_g'],
  ['200 characters', 'a'.repeat(200)],
] as const) {
  test(`lookupOperation passes ${label} into argv unchanged`, () => {
    const calls: Call[] = [];
    lookupOperation(binding, id, '.', recordingSyncRunner(calls));
    assert.deepEqual(calls.map((c) => [c.command, ...c.args]), [['deploy-tool', 'status', id]]);
  });
}

test('win32: a .cmd status tool with an injected id and the default runner writes no marker', { skip: !win }, (t) => {
  const dir = tmpDir('aidlc-cmd-argv-');
  t.after(() => cleanup(dir));
  const tool = path.join(dir, 'status-tool.cmd');
  writeFileSync(tool, '@echo off\r\necho state: SUCCEEDED\r\n');
  const cmdBinding = OperationBinding.parse({ role: 'deploy', command: ['deploy-tool'], statusLookup: [tool, '{id}'], successPattern: 'SUCCEEDED' });
  lookupOperation(cmdBinding, 'dep-1"&echo.RAN>marker&"', dir);
  assert.equal(existsSync(path.join(dir, 'marker')), false);
});

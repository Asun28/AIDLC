// Card T0-HOOK-STDIN-EOF (issue 623): the hook entries read the event to the end of stdin with no time limit, so a
// PreToolUse event that arrives late or in parts still reaches the guards through all three entries.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readStdin } from '../../src/hooks/entry.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MARK = '[test preload] stdin reader attached';
const DELAY_MS = 3_000;

/** The child environment without any variable the loop reads or that changes what Node loads, in every letter case. */
function childEnv(extra: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    const upper = k.toUpperCase();
    if (upper.startsWith('AIDLC_') || ['CLAUDE_CODE_SESSION_ID', 'RELEASE_APPROVAL', 'NODE_OPTIONS', 'NODE_COMPILE_CACHE'].includes(upper)) continue;
    env[k] = v;
  }
  return { ...env, ...extra };
}

/** A temporary git repository, a state directory and a preload that prints MARK on stderr once a stdin reader is attached. */
function fixture(): { repo: string; state: string; preload: string } {
  const dir = tmpDir('aidlc-hook-stdin-');
  const repo = path.join(dir, 'repo');
  const state = path.join(dir, 'state');
  mkdirSync(repo);
  mkdirSync(state);
  const init = spawnSync('git', ['init', '-q'], { cwd: repo, encoding: 'utf8', windowsHide: true });
  assert.equal(init.status, 0, init.stderr);
  const preload = path.join(dir, 'preload.mjs');
  writeFileSync(
    preload,
    `let marked = false;\nprocess.stdin.on('newListener', (name) => {\n  if (marked || (name !== 'data' && name !== 'readable')) return;\n  marked = true;\n  process.stderr.write(${JSON.stringify(MARK + '\n')});\n});\n`,
  );
  return { repo, state, preload };
}

type Run = { status: number | null; stdout: string; stderr: string };

/**
 * Starts `bin/<args[0]>` with the preload and, once the reader is attached, calls `feed` with a writer. The exit code is
 * always asserted by the caller: an early exit or an EPIPE only stops the remaining writes. The child is ended in `finally`.
 */
async function runEntry(args: string[], fx: ReturnType<typeof fixture>, feed: (write: (text: string, end?: boolean) => void) => Promise<void>): Promise<Run> {
  const child = spawn(process.execPath, ['--import', pathToFileURL(fx.preload).href, path.join(root, 'bin', args[0]!), ...args.slice(1)], {
    cwd: fx.repo,
    env: childEnv({ AIDLC_STATE_DIR: fx.state, AIDLC_SESSION: 'hook-stdin' }),
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });
  try {
    let stdout = '';
    let stderr = '';
    let exited = false;
    child.stdin.on('error', () => {
      /* EPIPE after an early exit: the exit code below decides */
    });
    let attached!: () => void;
    const onAttach = new Promise<void>((resolve) => (attached = resolve));
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString('utf8')));
    child.stderr.on('data', (d: Buffer) => {
      stderr += d.toString('utf8');
      if (stderr.includes(MARK)) attached();
    });
    const closed = new Promise<number | null>((resolve) => child.on('close', (code) => resolve(code)));
    child.on('exit', () => {
      exited = true;
      attached();
    });
    const write = (text: string, end = false): void => {
      if (exited || child.stdin.destroyed) return;
      if (end) child.stdin.end(text);
      else child.stdin.write(text);
    };
    await onAttach;
    await feed(write);
    const kill = setTimeout(() => child.kill(), 60_000);
    const status = await closed;
    clearTimeout(kill);
    return { status, stdout, stderr: stderr.split(MARK + '\n').join('') };
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const ENTRIES = [['aidlc-hook.js'], ['aidlc.js', 'hook', 'auto'], ['aidlc.js', 'hook', 'protect-git']];

function bashEvent(repo: string): string {
  return JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git reset --hard HEAD~1' }, cwd: repo, session_id: 'hook-stdin' });
}

/** Writes the first 20 bytes at once and the rest with the end of stdin DELAY_MS later. */
const inTwoParts = (text: string) => async (write: (t: string, end?: boolean) => void) => {
  write(text.slice(0, 20));
  await sleep(DELAY_MS);
  write(text.slice(20), true);
};

function assertProtectGitBlock(r: Run, label: string): void {
  assert.equal(r.status, 2, `${label}: ${r.stderr}`);
  assert.equal(r.stdout, '', label);
  assert.match(r.stderr, /git reset --hard/, label);
}

test('acceptance 1: bin/aidlc-hook.js blocks a PreToolUse event written in two parts 3 s apart [R1]', async () => {
  const fx = fixture();
  const r = await runEntry(['aidlc-hook.js'], fx, inTwoParts(bashEvent(fx.repo)));
  assertProtectGitBlock(r, 'aidlc-hook.js');
});

// One test per entry, so a failure through one entry never hides the result of another (R3 decision 1, F1).
for (const args of ENTRIES.slice(1)) {
  test(`acceptance 2: ${args.slice(1).join(' ')} blocks the same split event [R1]`, async () => {
    const fx = fixture();
    const r = await runEntry(args, fx, inTwoParts(bashEvent(fx.repo)));
    assertProtectGitBlock(r, args.join(' '));
  });
}

for (const args of ENTRIES) {
  test(`acceptance 3: an event whose first byte arrives 3 s after the reader is attached blocks through ${args.join(' ')} [R1]`, async () => {
    const fx = fixture();
    const r = await runEntry(args, fx, async (write) => {
      await sleep(DELAY_MS);
      write(bashEvent(fx.repo), true);
    });
    assertProtectGitBlock(r, args.join(' '));
  });
}

for (const args of ENTRIES) {
  test(`acceptance 3: the event written whole blocks through ${args.join(' ')} [R3]`, async () => {
    const fx = fixture();
    const r = await runEntry(args, fx, async (write) => write(bashEvent(fx.repo), true));
    assertProtectGitBlock(r, args.join(' '));
  });
}

test('acceptance 3: a Stop event written in two parts 3 s apart exits 0 with no output [R3]', async () => {
  const fx = fixture();
  const stop = JSON.stringify({ hook_event_name: 'Stop', cwd: fx.repo, session_id: 'hook-stdin' });
  const r = await runEntry(['aidlc-hook.js'], fx, inTwoParts(stop));
  assert.deepEqual(r, { status: 0, stdout: '', stderr: '' });
});

test('acceptance 4: readStdin resolves with the chunk before a stream error [R1]', async () => {
  const stream = new PassThrough();
  const read = readStdin(stream);
  stream.write('{"a":');
  await sleep(10);
  stream.destroy(new Error('read failed'));
  assert.equal(await read, '{"a":');
});

test('acceptance 4: readStdin resolves with the empty string on an error before any chunk [R1]', async () => {
  const stream = new PassThrough();
  const read = readStdin(stream);
  stream.destroy(new Error('read failed'));
  assert.equal(await read, '');
});

test('acceptance 4: readStdin resolves with {} at once on a terminal [R2]', async () => {
  const stream = Object.assign(new PassThrough(), { isTTY: true });
  assert.equal(await readStdin(stream), '{}');
});

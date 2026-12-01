// Card T0-DOCTOR-HOOK-ACTIVITY: `aidlc doctor` prints `hookActivity`, whether a hook event of this session reached the hook
// entry in the current or the previous minute, read from the session's heartbeat marker.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { renewSessionCardLeases, type HookEvent } from '../../src/hooks/index.ts';
import { hookActivityReport, type HookMarker } from '../../src/probes/hook-wiring.ts';
import { cleanup, tmpDir } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';

const NOW = '2026-11-30T10:00:30.000Z';
/** The minute window of NOW, floor(ms / 60 000), as R3 defines it. */
const C = Math.floor(Date.parse(NOW) / 60_000);
const MINUTE = 60_000;
const report = (marker: HookMarker, over: Partial<Parameters<typeof hookActivityReport>[0]> = {}): string =>
  hookActivityReport({ session: 's1', hasLeases: true, marker, now: NOW, windowMs: MINUTE, ...over });
const RECENT = 'recent: a hook event of this session reached the hook entry in the current or the previous minute; whether a guard ran for this call is not shown';

test('R2: no session is unavailable, even with no leases directory and an unreadable marker', () => {
  assert.equal(report({ code: 'EACCES' }, { session: undefined, hasLeases: false }), 'unavailable: not a Claude Code session');
});

test('R2: a state without a leases directory is unavailable, even with an unreadable marker', () => {
  assert.equal(report({ code: 'EACCES' }, { hasLeases: false }), 'unavailable: no lease directory yet');
});

test('R2: a read error is unreadable with its code', () => {
  assert.equal(report({ code: 'EISDIR' }), 'unreadable: EISDIR');
});

test('R2: an absent marker is none', () => {
  assert.equal(report(null), 'none: no hook event recorded for this session');
});

for (const [label, text] of [['x', 'x'], ['an empty text', ''], ['12.5', '12.5'], ['-5', '-5'], ['a number with a space before it', ` ${C}`], ['a number of 20 digits', '12345678901234567890']] as const) {
  test(`R2: the marker text ${label} is invalid`, () => {
    assert.equal(report({ text }), 'invalid: the marker holds no minute window');
  });
}

test('R3: a marker of the current window is recent', () => {
  assert.equal(report({ text: String(C) }), RECENT);
});

test('R3: a marker of the previous window is recent', () => {
  assert.equal(report({ text: String(C - 1) }), RECENT);
});

test('R3: a marker two windows back is older, 2 minute windows behind', () => {
  assert.equal(report({ text: String(C - 2) }), 'older: the recorded window of this session is 2 minute windows behind the current one');
});

test('R3: a marker one window ahead is invalid, later than now', () => {
  assert.equal(report({ text: String(C + 1) }), 'invalid: the marker is later than now');
});

/** The marker text renewSessionCardLeases writes for an event at `at`. */
function markerWrittenAt(at: string): HookMarker {
  const cwd = tmpDir('aidlc-activity-');
  const state = path.join(cwd, 'state');
  mkdirSync(path.join(state, 'leases'), { recursive: true });
  try {
    renewSessionCardLeases({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status' }, session_id: 's1' }, cwd, { AIDLC_STATE_DIR: state }, at);
    return { text: readFileSync(path.join(state, 'heartbeat', sha16('s1')), 'utf8') };
  } finally {
    cleanup(cwd);
  }
}

for (const [at, expected] of [['2026-11-30T10:01:00.000Z', 'recent:'], ['2026-11-30T10:01:59.999Z', 'recent:'], ['2026-11-30T10:02:00.000Z', 'older:']] as const) {
  test(`R3 minute boundary: a marker written at 10:00:59.999Z read at ${at} is ${expected}`, () => {
    assert.ok(report(markerWrittenAt('2026-11-30T10:00:59.999Z'), { now: at }).startsWith(expected));
  });
}

const sha16 = (session: string): string => createHash('sha256').update(session).digest('hex').slice(0, 16);
const DOCTOR_KEYS = ['node', 'git', 'gh', 'pwsh', 'repository', 'config', 'shipPath', 'stateDir', 'interruptedWrites', 'strayProcesses', 'cards', 'deliveryOps', 'provider', 'session', 'workingTree', 'baseSync', 'hookCommand', 'hookActivity', 'lessonRetirements'];

/** Every file under `dir`, by relative path, with its bytes. */
function files(dir: string): Map<string, string> {
  const all = readdirSync(dir, { recursive: true }) as string[];
  return new Map(all.filter((rel) => statSync(path.join(dir, rel)).isFile()).sort().map((rel) => [rel, readFileSync(path.join(dir, rel)).toString('base64')]));
}

/**
 * After one PreToolUse event of session s1 reached `renewSessionCardLeases`, the `hookActivity` of `aidlc doctor --json`
 * run with `sessionEnv`; checks the marker path, the key order, the state files and the exit code without the marker.
 */
async function doctorActivity(sessionEnv: NodeJS.ProcessEnv): Promise<string> {
  const cwd = tmpDir('aidlc-activity-');
  const state = path.join(cwd, 'state');
  mkdirSync(path.join(state, 'leases'), { recursive: true });
  // The default identity a used state holds: without it, doctor's `session` line (as on main) writes it on the first call with no session variable.
  writeFileSync(path.join(state, 'session-default'), 'default-0123abcd\n');
  try {
    const event: HookEvent = { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status' }, session_id: 's1' };
    renewSessionCardLeases(event, cwd, { AIDLC_STATE_DIR: state });
    const marker = path.join(state, 'heartbeat', sha16('s1'));
    assert.ok(existsSync(marker), 'the hook call wrote the marker of s1');
    const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: state, ...sessionEnv };
    for (const name of ['AIDLC_SESSION', 'CLAUDE_CODE_SESSION_ID']) if (!(name in sessionEnv)) delete env[name];
    const before = files(state);
    const r = await runCliInProcess(['doctor', '--json'], { cwd, env });
    assert.deepEqual(files(state), before, 'doctor wrote nothing under the state directory');
    const json = JSON.parse(r.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(json), DOCTOR_KEYS);
    rmSync(marker);
    assert.equal((await runCliInProcess(['doctor', '--json'], { cwd, env })).status, r.status, 'the exit code does not depend on the marker');
    return String(json['hookActivity']);
  } finally {
    cleanup(cwd);
  }
}

test('R4: doctor with CLAUDE_CODE_SESSION_ID s1 reads the marker of s1 as recent', { timeout: 300_000 }, async () => {
  assert.match(await doctorActivity({ CLAUDE_CODE_SESSION_ID: 's1' }), /^recent:/);
});

test('R4: doctor with CLAUDE_CODE_SESSION_ID s2 reads no marker, none', { timeout: 300_000 }, async () => {
  assert.match(await doctorActivity({ CLAUDE_CODE_SESSION_ID: 's2' }), /^none:/);
});

test('R4: AIDLC_SESSION s1 wins over CLAUDE_CODE_SESSION_ID s2, recent', { timeout: 300_000 }, async () => {
  assert.match(await doctorActivity({ AIDLC_SESSION: 's1', CLAUDE_CODE_SESSION_ID: 's2' }), /^recent:/);
});

test('R4: doctor with neither session variable is unavailable', { timeout: 300_000 }, async () => {
  assert.equal(await doctorActivity({}), 'unavailable: not a Claude Code session');
});

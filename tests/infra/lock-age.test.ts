/**
 * Card T0-LOCK-AGE (issue 620): a lock whose pid is running and whose `at=` time is more than 60 s before the lock clock is
 * refused by `updateJson` and listed by doctor with its age, as a pid that may be a reused one. Every other lock keeps its
 * text. The clock is the seam `setLockClockForTests`; `process.kill` is stubbed, so no test depends on a real pid.
 */
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { statePathsFromRoot } from '../../src/state/paths.ts';
import { StoreError, interruptedWritesReport, setLockClockForTests, updateJson } from '../../src/state/store.ts';
import { cleanup, ensureStatePaths, tmpDir } from './helpers.ts';

/** Answers of the stubbed `process.kill`: 6161 runs, 5151 runs and may not be signalled, every other pid is gone. */
const LIVE = 6161;
const EPERM_PID = 5151;
const DEAD = 999999999;
const AT = '2026-09-11T10:00:00.000Z';
const T = Date.parse(AT);
const DAY = 86_400_000;
const STORED = '{"id":"x"}';
const REL = 'leases/l.json.lock';
const OWNER_UNKNOWN = 'lock, owner unknown; delete it only once no aidlc command is running on this state directory';

const dirs: string[] = [];
after(() => {
  for (const dir of dirs) cleanup(dir);
});

const errno = (code: string): Error => Object.assign(new Error(`${code}: simulated`), { code });

/** Run `body` with the lock clock at `now` and `process.kill` stubbed; both are restored in a finally. */
function at<T>(now: number, body: () => T): T {
  const real = process.kill;
  process.kill = ((pid: number) => {
    if (pid === LIVE) return true;
    if (pid === EPERM_PID) throw errno('EPERM');
    throw errno('ESRCH');
  }) as typeof process.kill;
  setLockClockForTests(() => now);
  try {
    return body();
  } finally {
    setLockClockForTests(undefined);
    process.kill = real;
  }
}

/** Every file under `dir` with its bytes. */
function snapshot(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (abs: string, rel: string): void => {
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const next = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(path.join(abs, entry.name), next);
      else out[next] = readFileSync(path.join(abs, entry.name), 'latin1');
    }
  };
  walk(dir, '');
  return out;
}

interface Outcome {
  refusal: string;
  doctor: 'none' | string[];
  entered: boolean;
  unchanged: boolean;
}

/** A record with the lock text `owner`, refused by `updateJson`, and a state directory with the same lock, read by doctor. */
function inspect(owner: string, now: number): [Outcome, string] {
  const dir = tmpDir();
  dirs.push(dir);
  const record = path.join(dir, 'rec.json');
  writeFileSync(record, STORED, 'utf8');
  writeFileSync(`${record}.lock`, owner, 'utf8');
  const root = path.join(dir, 'state');
  ensureStatePaths(statePathsFromRoot(root));
  writeFileSync(path.join(root, ...REL.split('/')), owner, 'utf8');
  const before = snapshot(dir);
  let entered = false;
  let refusal = '';
  const doctor = at(now, () => {
    try {
      updateJson(record, z.unknown(), () => {
        entered = true;
        return { id: 'y' };
      }, { timeoutMs: 1 });
    } catch (err) {
      assert.ok(err instanceof StoreError && err.code === 'LOCKED', String(err));
      refusal = err.message;
    }
    return interruptedWritesReport(statePathsFromRoot(root));
  });
  return [{ refusal, doctor, entered, unchanged: JSON.stringify(snapshot(dir)) === JSON.stringify(before) }, record];
}

const mainLive = (owner: string, record: string): string => `LOCKED: locked by another writer (${owner}); run the command again (${record})`;
const aged = (pid: number, seconds: number, p: string): string => `the lock is ${seconds} s old and pid ${pid} may be a reused one; delete ${p} only once no aidlc command is running on this state directory, then run the command again`;
const agedRefusal = (owner: string, pid: number, seconds: number, record: string): string => `LOCKED: locked by another writer (${owner}); ${aged(pid, seconds, `${record}.lock`)} (${record})`;
const agedEntry = (pid: number, seconds: number): string => `${JSON.stringify(REL)}: lock, pid ${pid} is running, but ${aged(pid, seconds, JSON.stringify(REL))}`;

describe('a running pid whose lock is older than 60 s [R1] [R2] [R4]', () => {
  const owner = (pid: number): string => `pid=${pid} at=${AT} nonce=x`;

  it('at 60,000 ms the refusal and doctor are as on main', () => {
    const [o, record] = inspect(owner(LIVE), T + 60_000);
    assert.deepEqual(o, { refusal: mainLive(owner(LIVE), record), doctor: 'none', entered: false, unchanged: true });
  });

  it('at 60,001 ms both name the age, 60 s, and the reused pid', () => {
    const [o, record] = inspect(owner(LIVE), T + 60_001);
    assert.deepEqual(o, { refusal: agedRefusal(owner(LIVE), LIVE, 60, record), doctor: [agedEntry(LIVE, 60)], entered: false, unchanged: true });
  });

  it('three days after the lock time the age is 259200 s', () => {
    const [o, record] = inspect(owner(LIVE), T + 3 * DAY);
    assert.deepEqual(o, { refusal: agedRefusal(owner(LIVE), LIVE, 259200, record), doctor: [agedEntry(LIVE, 259200)], entered: false, unchanged: true });
  });

  it('a pid that may not be signalled (EPERM) counts as running', () => {
    const [o, record] = inspect(owner(EPERM_PID), T + 60_001);
    assert.deepEqual(o, { refusal: agedRefusal(owner(EPERM_PID), EPERM_PID, 60, record), doctor: [agedEntry(EPERM_PID, 60)], entered: false, unchanged: true });
  });
});

describe('every other lock keeps main text, three days after the lock time [R1] [R3]', () => {
  const now = T + 3 * DAY;
  const live = (owner: string) => (record: string) => ({ refusal: mainLive(owner, record), doctor: 'none' as const });
  const rows: Array<[string, string, (record: string) => { refusal: string; doctor: 'none' | string[] }]> = [
    ['no at=', `pid=${LIVE} nonce=x`, live(`pid=${LIVE} nonce=x`)],
    ['at=old', `pid=${LIVE} at=old nonce=x`, live(`pid=${LIVE} at=old nonce=x`)],
    ['a date without a time', `pid=${LIVE} at=2026-09-11 nonce=x`, live(`pid=${LIVE} at=2026-09-11 nonce=x`)],
    ['a day that does not exist', `pid=${LIVE} at=2026-02-30T00:00:00.000Z nonce=x`, live(`pid=${LIVE} at=2026-02-30T00:00:00.000Z nonce=x`)],
    ['xat= is not at a word boundary', `pid=${LIVE} xat=${AT} nonce=x`, live(`pid=${LIVE} xat=${AT} nonce=x`)],
    ['the first at= is taken', `pid=${LIVE} at=old at=${AT} nonce=x`, live(`pid=${LIVE} at=old at=${AT} nonce=x`)],
    ['a time followed by other characters', `pid=${LIVE} at=${AT}x nonce=x`, live(`pid=${LIVE} at=${AT}x nonce=x`)],
    ['a time 1 ms after the clock', `pid=${LIVE} at=${new Date(now + 1).toISOString()} nonce=x`, live(`pid=${LIVE} at=${new Date(now + 1).toISOString()} nonce=x`)],
    ['a dead pid', `pid=${DEAD} at=${AT} nonce=x`, (record) => ({
      refusal: `LOCKED: ${record}.lock is locked by pid ${DEAD}, which is no longer running; delete ${record}.lock only once pid ${DEAD} is confirmed dead, then run the command again (${record})`,
      doctor: [`${JSON.stringify(REL)}: lock, pid ${DEAD} is no longer running; delete ${JSON.stringify(REL)} only once pid ${DEAD} is confirmed dead, then run the command again`],
    })],
    ['no usable pid', `pid=0 at=${AT} nonce=x`, (record) => ({ refusal: mainLive(`pid=0 at=${AT} nonce=x`, record), doctor: [`${JSON.stringify(REL)}: ${OWNER_UNKNOWN}`] })],
  ];
  for (const [name, owner, expected] of rows) {
    it(name, () => {
      const [o, record] = inspect(owner, now);
      assert.deepEqual(o, { ...expected(record), entered: false, unchanged: true });
    });
  }
});

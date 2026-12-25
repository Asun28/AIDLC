/**
 * Card T0-JOURNAL-APPEND-LOCK: `Journal.append` reads the head and appends under one lock per journal file
 * (`<journal file>.append.lock`, taken through `updateJson` on a record path that is never written), so appenders in
 * separate processes keep one hash chain, and every way the lock refuses leaves the journal as it was.
 */
import { after, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs, { existsSync, mkdirSync, readFileSync, realpathSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Journal, resolveSessionId, setActorForTests, sha256 } from '../../src/state/journal.ts';
import { hostName } from '../../src/state/paths.ts';
import { StoreError } from '../../src/state/store.ts';
import { actor, cleanup, tmpDir } from './helpers.ts';

const CHILD = path.join(path.dirname(fileURLToPath(import.meta.url)), 'journal-lock.child.ts');
const ME = actor('lock-test', 4242);
/** A fixed owner time for lock files the test writes. */
const AT = '2026-11-11T00:00:00.000Z';
/** A pid no platform has (pid 1 is init on Linux, alive and unsignallable). */
const DEAD_PID = 999999999;

type FsName = 'readFileSync' | 'openSync' | 'appendFileSync' | 'truncateSync' | 'mkdirSync' | 'renameSync';

/** Route one `node:fs` function through `wrap` while `body` runs (the ESM binding of a builtin follows the CJS export after a sync). */
function throughFs<T>(name: FsName, wrap: (real: (...args: unknown[]) => unknown, args: unknown[]) => unknown, body: () => T): T {
  const target = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = target[name]!;
  target[name] = (...args: unknown[]) => wrap(real, args);
  syncBuiltinESMExports();
  try {
    return body();
  } finally {
    target[name] = real;
    syncBuiltinESMExports();
  }
}

/** The outcome of `body`: its value, or the error it threw. */
function settle<T>(body: () => T): { value?: T; error?: unknown } {
  try {
    return { value: body() };
  } catch (error) {
    return { error };
  }
}

/** Run `body` counting the lock waits (`Atomics.wait`, the 10 ms sleep between two exclusive creates of `updateJson`). */
function countingWaits<T>(body: () => T): { result: { value?: T; error?: unknown }; waits: number } {
  const real = Atomics.wait;
  let waits = 0;
  Atomics.wait = ((...args: Parameters<typeof Atomics.wait>) => {
    waits++;
    return real(...args);
  }) as typeof Atomics.wait;
  try {
    return { result: settle(body), waits };
  } finally {
    Atomics.wait = real;
  }
}

/** Run `body` pushing `wait` onto `trace` at each lock wait (`Atomics.wait`), as `countingWaits` counts them. */
function tracingWaits<T>(trace: string[], body: () => T): { result: { value?: T; error?: unknown } } {
  const real = Atomics.wait;
  Atomics.wait = ((...args: Parameters<typeof Atomics.wait>) => {
    trace.push('wait');
    return real(...args);
  }) as typeof Atomics.wait;
  try {
    return { result: settle(body) };
  } finally {
    Atomics.wait = real;
  }
}

const eperm = (): Error => Object.assign(new Error('EPERM: operation not permitted, open'), { code: 'EPERM', syscall: 'open' });
const errno = (code: string): Error => Object.assign(new Error(`${code}: simulated`), { code });
const isLocked = (err: unknown): boolean => err instanceof StoreError && err.code === 'LOCKED';
const textOf = (file: string): string | undefined => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
const lockOf = (j: Journal): string => `${j.file}.append.lock`;
const recordOf = (j: Journal): string => `${j.file}.append`;

/** The environment of a child appender: its own session, and no test-runner context. */
function childEnv(session: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_SESSION: session };
  delete env['NODE_TEST_CONTEXT'];
  return env;
}

interface ChildReport {
  returned: number;
  thrown: Array<{ code: string; syscall: string; file: string }>;
}

/** Run one child appender to its exit; resolves once the process has closed, whatever it did. */
function runChild(file: string, count: number, session: string): Promise<{ status: number | null; stdout: string; stderr: string; error?: Error }> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CHILD, file, String(count)], { env: childEnv(session), timeout: 300_000, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let error: Error | undefined;
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString('utf8')));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString('utf8')));
    child.on('error', (err) => (error = err));
    child.on('close', (status) => resolve({ status, stdout, stderr, error }));
  });
}

/** A thrown append the card allows, with nothing appended: `LOCKED`, or the EPERM of the exclusive create of an absent lock path. */
function allowedRefusal(t: ChildReport['thrown'][number], lockName: string): boolean {
  return t.code === 'LOCKED' || (t.code === 'EPERM' && t.syscall === 'open' && t.file === lockName);
}

describe('T0-JOURNAL-APPEND-LOCK: Journal.append under one per-journal lock', () => {
  const dir = tmpDir();
  after(() => {
    cleanup(dir);
    setActorForTests(undefined);
  });
  let n = 0;
  /** A fresh journal in the test directory holding `events` NOTE events. */
  const journalWith = (events: number): Journal => {
    const j = new Journal(path.join(dir, `j${++n}.jsonl`));
    for (let i = 0; i < events; i++) j.append({ type: 'NOTE', actor: ME, data: { i } });
    return j;
  };

  it('four processes appending to one journal keep one hash chain [R1] [R2]', async () => {
    const j = new Journal(path.join(dir, 'contended.jsonl'));
    const results = await Promise.all([0, 1, 2, 3].map((i) => runChild(j.file, 150, `lock-child-${i}`)));
    const reports = results.map((r, i) => {
      assert.equal(r.error, undefined, `child ${i} started: ${String(r.error)}`);
      assert.equal(r.status, 0, `child ${i}: ${r.stderr}`);
      return JSON.parse(r.stdout.trim()) as ChildReport;
    });
    const returned = reports.reduce((sum, r) => sum + r.returned, 0);
    const thrown = reports.flatMap((r) => r.thrown);
    assert.deepEqual(thrown.filter((t) => !allowedRefusal(t, path.basename(lockOf(j)))), [], 'every thrown append is LOCKED or the absent-path EPERM');
    assert.equal(returned + thrown.length, 600, 'every append returned or threw');
    const v = j.verify();
    assert.deepEqual(v.problems, [], 'the chain verifies');
    assert.equal(v.ok, true);
    assert.equal(v.events, returned, 'every returned append is in the chain, and no refused one');
    assert.ok(returned >= 300, `at least 300 appends returned (${returned}; refused: ${JSON.stringify(thrown)})`);
    assert.equal(existsSync(lockOf(j)), false, 'no lock is left');
    assert.equal(existsSync(recordOf(j)), false, 'the lock record is never written');
  });

  it('an append started while another holds the lock between its head read and its append is refused [R1] [R2]', () => {
    const j = journalWith(3);
    let readHead: number | undefined;
    let child: ReturnType<typeof spawnSync> | undefined;
    // The head read of append A: the journal as A read it is returned, and the child starts before A appends.
    const event = throughFs('readFileSync', (real, args) => {
      const content = real(...args);
      if (child === undefined && String(args[0]) === j.file) {
        const lines = String(content).split('\n').filter((l) => l.trim());
        readHead = (JSON.parse(lines.at(-1)!) as { seq: number }).seq;
        child = spawnSync(process.execPath, [CHILD, j.file, '1'], { env: childEnv('lock-child-interleave'), encoding: 'utf8', timeout: 120_000, windowsHide: true });
      }
      return content;
    }, () => j.append({ type: 'NOTE', actor: ME, data: { a: true } }));
    assert.ok(child, 'the child ran during the head read');
    assert.equal(child.status, 0, String(child.stderr));
    const report = JSON.parse(String(child.stdout).trim()) as ChildReport;
    assert.deepEqual({ returned: report.returned, codes: report.thrown.map((t) => t.code) }, { returned: 0, codes: ['LOCKED'] }, 'the child waited out its deadline and appended nothing');
    assert.equal(readHead, 2);
    assert.equal(event.seq, readHead + 1, "A's event follows the head A read");
    const v = j.verify();
    assert.deepEqual(v.problems, []);
    assert.equal(v.events, 4);
  });

  it('a held journal lock refuses with LOCKED after the deadline and is left in place [R2] [R5] [R7]', () => {
    const j = journalWith(2);
    const before = readFileSync(j.file, 'utf8');
    const live = `pid=${process.pid} at=${AT} nonce=0badc0de`;
    writeFileSync(lockOf(j), live, 'utf8');
    // The clock is the boundary: Date is mocked and each exclusive create of the lock moves it 100 ms on, so the deadline is
    // reached by counted attempts, not by elapsed time.
    const T = Date.parse('2026-11-11T12:00:00.000Z');
    let creates = 0;
    const attempt = () => {
      creates = 0;
      mock.timers.enable({ apis: ['Date'], now: T });
      try {
        return settle(() => throughFs('openSync', (real, args) => {
          if (String(args[0]) === lockOf(j) && args[1] === 'wx') mock.timers.setTime(T + ++creates * 100);
          return real(...args);
        }, () => j.append({ type: 'NOTE', actor: ME })));
      } finally {
        mock.timers.reset();
      }
    };
    const refused = attempt();
    assert.ok(isLocked(refused.error), `LOCKED: ${String(refused.error)}`);
    assert.equal(creates, 20, 'retried until the clock reached the 2 s deadline (20 creates of 100 ms), and not refused before');
    const message = (refused.error as Error).message;
    // T0-LOCK-AGE: the refusal's clock is T + 2 s, 43202 s after the lock time AT, and the pid is running, so the age is named.
    assert.equal(message, `LOCKED: locked by another writer (${live}); the lock is 43202 s old and pid ${process.pid} may be a reused one; delete ${lockOf(j)} only once no aidlc command is running on this state directory, then run the command again (${recordOf(j)})`);
    assert.ok(message.includes(`(${recordOf(j)})`), `the record path is named: ${message}`);
    assert.equal(readFileSync(j.file, 'utf8'), before, 'the journal is byte for byte unchanged');
    assert.equal(textOf(lockOf(j)), live, 'the live lock keeps its text');
    // R7: the readers take no lock, so they answer while it is held.
    assert.deepEqual({ exists: j.exists(), events: j.readAll().length, head: j.head().seq, verified: j.verify().ok, filtered: j.filter(() => true).length }, { exists: true, events: 2, head: 1, verified: true, filtered: 2 });

    const dead = `pid=${DEAD_PID} at=${AT} nonce=dead`;
    writeFileSync(lockOf(j), dead, 'utf8');
    const crashed = attempt();
    assert.ok(isLocked(crashed.error), `LOCKED: ${String(crashed.error)}`);
    assert.equal(creates, 20, 'a dead owner is waited out to the same deadline');
    const lock = lockOf(j);
    assert.ok((crashed.error as Error).message.includes(`${lock} is locked by pid ${DEAD_PID}, which is no longer running; delete ${lock} only once pid ${DEAD_PID} is confirmed dead, then run the command again`), (crashed.error as Error).message);
    assert.equal(textOf(lock), dead, "the dead owner's lock stays until the operator deletes it");
    assert.equal(readFileSync(j.file, 'utf8'), before);
    unlinkSync(lock);
  });

  it('an EPERM on the lock path is retried while the path exists, and while it is absent is retried twice and then propagates [R2] [T0-LOCK-EPERM-RETRY R1]', () => {
    const j = journalWith(1);
    const lock = lockOf(j);
    // Another writer's lock is being deleted: its path exists until the deletion completes after the second refusal.
    writeFileSync(lock, `pid=${process.pid} at=${AT} nonce=deleting`, 'utf8');
    let failures = 2;
    let creates = 0;
    const present = countingWaits(() => throughFs('openSync', (real, args) => {
      if (String(args[0]) === lock && args[1] === 'wx') {
        creates++;
        if (failures-- > 0) throw eperm();
        if (existsSync(lock)) unlinkSync(lock);
      }
      return real(...args);
    }, () => j.append({ type: 'NOTE', actor: ME })));
    assert.equal(present.result.value?.seq, 1, `then the lock was taken and the event appended: ${String(present.result.error)}`);
    assert.deepEqual({ creates, waits: present.waits }, { creates: 3, waits: 2 }, 'the create was retried after each EPERM, with a wait before each retry');
    assert.equal(existsSync(lock), false);

    // Absent path: the order of creates and waits, not elapsed time, shows that it propagates at the third refusal.
    const before = readFileSync(j.file, 'utf8');
    const trace: string[] = [];
    const absent = tracingWaits(trace, () => throughFs('openSync', (real, args) => {
      if (String(args[0]) === lock && args[1] === 'wx') {
        trace.push('create');
        throw eperm();
      }
      return real(...args);
    }, () => j.append({ type: 'NOTE', actor: ME })));
    assert.equal((absent.result.error as NodeJS.ErrnoException | undefined)?.code, 'EPERM', `the EPERM propagates: ${String(absent.result.error)}`);
    assert.deepEqual(trace, ['create', 'wait', 'create', 'wait', 'create'], 'two retries after a wait each, then the third refusal propagates with no wait for the deadline');
    assert.equal(readFileSync(j.file, 'utf8'), before, 'the journal is unchanged');
    assert.equal(existsSync(lock), false);
  });

  it('a malformed head releases the journal lock [R3]', () => {
    for (const bad of ['not json', '{"seq":"x"}']) {
      const j = journalWith(2);
      const good = readFileSync(j.file, 'utf8');
      writeFileSync(j.file, `${good}${bad}\n`, 'utf8');
      const thrown = settle(() => j.append({ type: 'NOTE', actor: ME }));
      assert.ok(thrown.error !== undefined && !isLocked(thrown.error), `${bad}: the head read's error is rethrown: ${String(thrown.error)}`);
      assert.equal(existsSync(lockOf(j)), false, `${bad}: no lock file is left`);
      writeFileSync(j.file, good, 'utf8');
      assert.equal(j.append({ type: 'NOTE', actor: ME }).seq, 2, `${bad}: the next append takes the lock`);
      assert.equal(j.verify().ok, true);
    }
  });

  it('T0-LOCK-DUMMY-READ-DROP: a file at the lock record path refuses no append, stays as it was and leaves no lock [R1]', async (t) => {
    const rows: Array<[string, (record: string) => void, (record: string) => void]> = [
      ['not JSON', (record) => writeFileSync(record, '{', 'utf8'), (record) => assert.equal(readFileSync(record, 'utf8'), '{', 'the record keeps its bytes')],
      ['a directory', (record) => mkdirSync(record), (record) => assert.equal(statSync(record).isDirectory(), true, 'the record stays a directory')],
    ];
    for (const [name, put, kept] of rows) {
      await t.test(name, () => {
        const j = journalWith(1);
        put(recordOf(j));
        assert.equal(j.append({ type: 'NOTE', actor: ME }).seq, 1);
        assert.equal(j.verify().ok, true);
        kept(recordOf(j));
        assert.equal(existsSync(lockOf(j)), false, 'no lock file is left');
      });
    }
  });

  it('a failed append releases the journal lock (regression control) [R3]', () => {
    const j = journalWith(2);
    let failed = false;
    const thrown = settle(() => throughFs('appendFileSync', (real, args) => {
      if (!failed && String(args[0]) === j.file) {
        failed = true;
        throw errno('EIO');
      }
      return real(...args);
    }, () => j.append({ type: 'NOTE', actor: ME })));
    assert.equal((thrown.error as NodeJS.ErrnoException | undefined)?.code, 'EIO');
    assert.equal(existsSync(lockOf(j)), false, 'no lock file is left');
    assert.equal(j.append({ type: 'NOTE', actor: ME }).seq, 2, 'the next append returns the next seq');
    const v = j.verify();
    assert.deepEqual(v.problems, []);
    assert.equal(v.events, 3);
  });

  /** The outcome of an append whose write leaves the bytes `part` makes of its text and then throws ENOSPC. */
  const cutAppend = (j: Journal, part: (text: Buffer) => Buffer) => {
    let left: Buffer = Buffer.alloc(0);
    let whole = false;
    const thrown = settle(() => throughFs('appendFileSync', (real, args) => {
      const text = Buffer.from(String(args[1]));
      left = part(text);
      whole = left.length >= text.length - 1;
      real(args[0], left);
      throw errno('ENOSPC');
    }, () => j.append({ type: 'NOTE', actor: ME, data: { note: '證據' } })));
    return { left: left.toString('utf8'), whole, message: (thrown.error as Error).message };
  };

  it('T0-JOURNAL-SHORT-APPEND acceptance 1: a failed append removes only the incomplete event that it left, and the next append goes on [R1] [R2] [R3] [R4] [R7]', () => {
    const rows: Array<[string, (text: Buffer) => Buffer]> = [['no byte', (t) => t.subarray(0, 0)], ['one byte', (t) => t.subarray(0, 1)], ['a part of a character', (t) => t.subarray(0, t.indexOf(0xe8) + 1)], ['all but the last brace', (t) => t.subarray(0, -2)], ['all but the line feed', (t) => t.subarray(0, -1)], ['the whole event', (t) => t]];
    for (const lineFeed of ['\n', '']) for (const [name, part] of rows) {
      const j = journalWith(1);
      j.append({ type: 'NOTE', actor: ME, data: { note: '證據' } });
      const before = textOf(j.file)!.trimEnd() + lineFeed;
      writeFileSync(j.file, before);
      const { left, whole, message } = cutAppend(j, part);
      assert.deepEqual([message, textOf(j.file)], ['ENOSPC: simulated', whole ? before + left : before], name);
      assert.equal(j.append({ type: 'NOTE', actor: ME }).seq, whole ? 3 : 2, name);
      assert.deepEqual([j.verify().problems, j.readAll().length, /^\n|\n\n/.test(textOf(j.file)!)], [[], whole ? 4 : 3, false], name);
    }
    const absent = settle(() => throughFs('appendFileSync', () => { throw errno('EACCES'); }, () => new Journal(path.join(dir, 'never-made.jsonl')).append({ type: 'NOTE', actor: ME })));
    assert.equal((absent.error as Error).message, 'EACCES: simulated', 'a journal that the append did not make');
  });

  it('T0-JOURNAL-SHORT-APPEND acceptance 2: bytes that are no part of the event stay, a failed removal is reported, and the malformed journal refuses by its non-blank line [R2] [R5] [R6] [R7]', () => {
    const j = journalWith(2);
    writeFileSync(j.file, `\n${textOf(j.file)}`);
    const before = textOf(j.file)!;
    assert.equal(throughFs('truncateSync', () => { throw errno('EIO'); }, () => cutAppend(j, (t) => t.subarray(0, 9))).message, `APPEND_CLEANUP_FAILED: the append failed (ENOSPC: simulated), and a part of its event may stay after byte ${Buffer.byteLength(before)} (EIO: simulated) (${j.file})`);
    writeFileSync(j.file, before);
    assert.equal(cutAppend(j, () => Buffer.from('other')).message, 'ENOSPC: simulated');
    for (const use of [() => j.readAll(), () => j.head(), () => j.append({ type: 'NOTE', actor: ME })]) assert.match((settle<unknown>(use).error as Error).message, /^MALFORMED_JSON: non-blank line 3: .+\.jsonl\)$/);
    assert.deepEqual([j.verify().problems[0]!.line, textOf(j.file)], [3, `${before}other`]);
  });

  it('an append reached from inside another append of the same process is refused [R4]', () => {
    const j = new Journal(path.join(dir, 'nested.jsonl'));
    let inner: { value?: unknown; error?: unknown } | undefined;
    const outer = throughFs('appendFileSync', (real, args) => {
      if (inner === undefined && String(args[0]) === j.file) inner = settle(() => j.append({ type: 'NOTE', actor: ME, data: { inner: true } }));
      return real(...args);
    }, () => j.append({ type: 'NOTE', actor: ME, data: { outer: true } }));
    assert.ok(inner && isLocked(inner.error), `the inner append is refused with LOCKED: ${String(inner?.error)}`);
    assert.equal(outer.seq, 0, 'the outer append succeeds');
    assert.deepEqual(j.readAll().map((e) => e.data), [{ outer: true }], 'the journal holds one event');
  });

  it('T0-DEFAULT-SESSION-RACE acceptance 1: starts that all find no token, or a blank one, make one token from the host and the state directory, and a reader sees it whole [R1] [R2] [R3] [R4]', () => {
    const ask = (root: string, create?: boolean) => resolveSessionId({ AIDLC_STATE_DIR: root }, dir, create).session;
    const root = path.join(dir, 'Race');
    const file = path.join(root, 'session-default');
    const link = path.join(dir, 'race-link');
    for (const text of [undefined, '', ' \n']) {
      if (text !== undefined) writeFileSync(file, text);
      assert.deepEqual([ask(root, false), existsSync(root), existsSync(file) ? readFileSync(file, 'utf8') : undefined], ['', text !== undefined, text], 'without create, no session and no write');
      let first: string | undefined;
      let reader: string | undefined;
      // The other start runs whole after this one found no token, and a reader runs while this one writes its own.
      const second = throughFs('mkdirSync', (real, args) => {
        if (first === undefined && String(args[0]) === root) {
          first = '';
          first = ask(root);
        }
        return real(...args);
      }, () => throughFs('renameSync', (real, args) => {
        if (first) reader = ask(root, false);
        return real(...args);
      }, () => ask(root)));
      assert.deepEqual([first, reader, readFileSync(file, 'utf8'), ask(root)], [second, second, `${second}\n`, second], 'both starts, a reader and a later start have the stored token');
      assert.equal(second, `default-${sha256(JSON.stringify([hostName(), realpathSync.native(root)])).slice(0, 8)}`);
      if (text === undefined) symlinkSync(root, link, 'junction');
      unlinkSync(file);
      assert.equal(ask(link), second, 'a link to the directory');
    }
    writeFileSync(file, 'default-0a1b2c3d');
    assert.equal(throughFs('renameSync', () => assert.fail('a stored token is not written again'), () => ask(root)), 'default-0a1b2c3d');
    assert.equal(readFileSync(file, 'utf8'), 'default-0a1b2c3d');
    unlinkSync(file);
    const refuse = () => { throw Object.assign(new Error('EIO: rename'), { code: 'EIO' }); };
    assert.equal(throughFs('renameSync', refuse, () => ask(root)), `s-${process.pid}`, 'a token that cannot be written');
    mkdirSync(file);
    assert.equal(ask(root), `s-${process.pid}`, 'a token file that cannot be read');
  });

  it('the actor is resolved before the lock and ts is read inside it [R1] [R7]', () => {
    const stateDir = path.join(dir, 'fresh-state');
    const j = new Journal(path.join(dir, 'actor.jsonl'));
    const keys = ['AIDLC_SESSION', 'CLAUDE_CODE_SESSION_ID', 'AIDLC_STATE_DIR'] as const;
    const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
    const order: string[] = [];
    try {
      delete process.env['AIDLC_SESSION'];
      delete process.env['CLAUDE_CODE_SESSION_ID'];
      process.env['AIDLC_STATE_DIR'] = stateDir;
      setActorForTests(undefined);
      throughFs('renameSync', (real, args) => {
        if (path.basename(String(args[1])) === 'session-default') order.push('session-default');
        return real(...args);
      }, () =>
        throughFs('openSync', (real, args) => {
          if (String(args[0]) === lockOf(j) && args[1] === 'wx') order.push('lock');
          return real(...args);
        }, () => j.append({ type: 'NOTE' })));
    } finally {
      for (const k of keys) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
      setActorForTests(undefined);
    }
    assert.deepEqual(order, ['session-default', 'lock'], 'session-default is written before the lock file is created');
    assert.equal(existsSync(recordOf(j)), false);
    // The clock is the boundary: Date is mocked, so each append reads the time the test sets.
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-11-11T12:00:00.000Z') });
    try {
      for (let i = 0; i < 10; i++) {
        mock.timers.setTime(Date.parse('2026-11-11T12:00:00.000Z') + i * 1_000);
        j.append({ type: 'NOTE', actor: ME, data: { i } });
        assert.equal(existsSync(recordOf(j)), false, `after append ${i + 1} no record file exists`);
      }
      const ts = j.readAll().slice(1).map((e) => e.ts);
      assert.deepEqual(ts, Array.from({ length: 10 }, (_, i) => new Date(Date.parse('2026-11-11T12:00:00.000Z') + i * 1_000).toISOString()), 'ten appends without ts carry the readings in the order of seq');

      // ts is read after the lock is taken: the clock advances when the lock file's exclusive create succeeds, and the
      // event carries the reading taken after that advance.
      const k = journalWith(1);
      mock.timers.setTime(Date.parse('2026-11-11T13:00:00.000Z'));
      let acquired = false;
      const event = throughFs('openSync', (real, args) => {
        const fd = real(...args);
        if (!acquired && String(args[0]) === lockOf(k) && args[1] === 'wx') {
          acquired = true;
          mock.timers.setTime(Date.parse('2026-11-11T13:00:05.000Z'));
        }
        return fd;
      }, () => k.append({ type: 'NOTE', actor: ME }));
      assert.ok(acquired, 'the lock was taken');
      assert.equal(event.ts, '2026-11-11T13:00:05.000Z', 'the ts is the reading after the lock was taken');
    } finally {
      mock.timers.reset();
    }
  });

  it('an implicit ts is the clock as read, earlier than the head included, and an explicit ts is recorded as given [R1]', () => {
    const j = new Journal(path.join(dir, 'clock.jsonl'));
    // The clock is the boundary: Date is mocked, so each append reads the time the test sets.
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-11-11T12:00:00.000Z') });
    const at = (iso: string, data: Record<string, unknown>, ts?: string) => {
      mock.timers.setTime(Date.parse(iso));
      return j.append({ type: 'NOTE', actor: ME, data, ...(ts ? { ts } : {}) }).ts;
    };
    try {
      assert.equal(at('2026-11-11T12:00:00.000Z', { c: 'no head' }), '2026-11-11T12:00:00.000Z', 'no head: the first event takes the reading');
      assert.equal(at('2026-11-11T12:05:00.000Z', { c: 'clock later' }), '2026-11-11T12:05:00.000Z', 'the clock reads later than the head: recorded as read');
      assert.equal(at('2026-11-11T11:59:00.000Z', { c: 'clock earlier' }), '2026-11-11T11:59:00.000Z', 'the clock reads earlier than the head: recorded as read, with no adjustment');
      assert.equal(at('2026-11-11T11:59:00.000Z', { c: 'equal' }), '2026-11-11T11:59:00.000Z', 'equal readings: the same ts');
      assert.equal(at('2026-11-11T12:06:00.000Z', { c: 'explicit' }, '2026-11-11T11:00:00.000Z'), '2026-11-11T11:00:00.000Z', 'an explicit ts is recorded as given');
    } finally {
      mock.timers.reset();
    }
    // verify() checks seq, prevHash and the hashes, not the order of ts: this chain, whose ts decreases twice, verifies.
    const v = j.verify();
    assert.deepEqual(v.problems, []);
    assert.equal(v.events, 5);
  });
});

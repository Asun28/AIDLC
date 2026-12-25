/**
 * Atomic, schema-validated JSON persistence.
 *
 * Writes go to a temporary sibling and are renamed into place so a reader never observes a
 * half-written record. A leftover temporary file is evidence of an interrupted write and is
 * reported, never silently adopted (plan v5 MS5: "acquire/update it atomically and recover
 * interrupted writes").
 */
import { closeSync, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeSync } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { ZodType } from 'zod';
import type { Dirent } from 'node:fs';
import type { StatePaths } from './paths.ts';

export class StoreError extends Error {
  readonly code: string;
  readonly file: string;
  constructor(code: string, file: string, message: string) {
    super(`${code}: ${message} (${file})`);
    this.code = code;
    this.file = file;
  }
}

/** The codes a store read fails with; anything else is UNREADABLE, so no error text (which may quote a record) is printed. */
const STORE_READ_CODES = new Set(['READ_FAILED', 'MALFORMED_JSON', 'SCHEMA_VIOLATION']);

export function readErrorCode(err: unknown): string {
  return err instanceof StoreError && STORE_READ_CODES.has(err.code) ? err.code : 'UNREADABLE';
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(sortKeys(value), null, 2);
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = (value as Record<string, unknown>)[key];
      if (v !== undefined) out[key] = sortKeys(v);
    }
    return out;
  }
  return value;
}

export function tempName(file: string): string {
  return `${file}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`;
}

/** The clock and the wait of `repeatRefused`; tests replace them, undefined restores `Date.now` and `sleepSync`. */
let renameRetry: { now: () => number; wait: (ms: number) => void } | undefined;
export function setRenameRetryForTests(seam: { now: () => number; wait: (ms: number) => void } | undefined): void {
  renameRetry = seam;
}

/** The clock of a lock's age; tests replace it, undefined restores `Date.now()` read at each call. */
let lockClock: (() => number) | undefined;
export function setLockClockForTests(now: (() => number) | undefined): void {
  lockClock = now;
}

/** The lock order, outermost first: a section takes no lock whose rank stands before the rank of a section it runs in. */
export const LOCK_ORDER = ['intake', 'goal lease', 'goal record', 'card run', 'card lease', 'journal'] as const;
export interface HeldLock { file: string; rank?: (typeof LOCK_ORDER)[number] }
let lockObserver: ((lock: HeldLock, held: readonly HeldLock[]) => void) | undefined;
const heldLocks: HeldLock[] = [];
/** Tests set it to see each lock before its first create, with the sections open in this process, outermost first; undefined turns it off. */
export function setLockObserverForTests(observer: typeof lockObserver): void {
  lockObserver = observer;
}

/** Codes Windows gives while another process holds the file open; repeated for up to `RENAME_RETRY_MS`. */
const RENAME_REFUSED = new Set(['EPERM', 'EACCES', 'EBUSY']);
const RENAME_RETRY_MS = 2_000;

/**
 * Run `step`, the rename of a write or the release of a lock, repeating a refusal (`RENAME_REFUSED`) after waits of 5, 10, 20, 40 and 80 ms,
 * then 100 ms each, as `scripts/build.ts` does. Any other error, or a refusal whose next wait would pass 2 s from the first try, is thrown.
 */
function repeatRefused(step: () => void): void {
  const now = renameRetry?.now ?? Date.now;
  const wait = renameRetry?.wait ?? sleepSync;
  const deadline = now() + RENAME_RETRY_MS;
  for (let delay = 5; ; delay = Math.min(delay * 2, 100)) {
    try {
      step();
      return;
    } catch (err) {
      if (!RENAME_REFUSED.has((err as NodeJS.ErrnoException | null)?.code ?? '') || now() + delay > deadline) throw err;
      wait(delay);
    }
  }
}

/** Write `text` to `file` atomically. Returns the bytes written; a count other than its UTF-8 length throws SHORT_WRITE before the rename. */
export function atomicWriteText(file: string, text: string): number {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = tempName(file);
  const fd = openSync(tmp, 'w');
  try {
    const bytes = writeSync(fd, text, null, 'utf8');
    const all = Buffer.byteLength(text, 'utf8');
    if (bytes !== all) throw new StoreError('SHORT_WRITE', file, `short write, ${bytes} of ${all} bytes, so the file was not replaced; check the free disk space`);
    try {
      fsyncSync(fd);
    } catch {
      /* fsync is best effort on some filesystems */
    }
    closeSync(fd);
    repeatRefused(() => renameSync(tmp, file));
    return bytes;
  } catch (err) {
    try {
      closeSync(fd);
    } catch {
      /* already closed */
    }
    try {
      unlinkSync(tmp);
    } catch {
      /* nothing to clean */
    }
    throw err;
  }
}

export function atomicWriteJson(file: string, value: unknown): number {
  return atomicWriteText(file, stableStringify(value) + '\n');
}

/**
 * Read and validate a JSON record. A file that is not there (its read fails with the code ENOENT) returns undefined; any
 * other failure to read it throws READ_FAILED, and invalid content throws MALFORMED_JSON or SCHEMA_VIOLATION.
 */
export function readJson<T>(file: string, schema: ZodType<T>): T | undefined {
  return readRecord(file, schema)?.data;
}

/** A JSON object: a string and a list have indexes, not fields. */
const isFields = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** `readJson`, with the record as stored beside the parsed one, which lacks the keys that `schema` does not know. */
function readRecord<T>(file: string, schema: ZodType<T>): { data: T; stored: unknown } | undefined {
  let raw: string;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException | null)?.code === 'ENOENT') return undefined;
    throw new StoreError('READ_FAILED', file, (err as Error).message);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new StoreError('MALFORMED_JSON', file, (err as Error).message);
  }
  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new StoreError('SCHEMA_VIOLATION', file, result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  return { data: result.data, stored: parsed };
}

/**
 * The names in a directory. A directory that is not there (its listing fails with the code ENOENT) has none; any other
 * failure to list it throws READ_FAILED naming the directory.
 */
export function readDirNames(dir: string): string[] {
  try {
    return readdirSync(dir);
  } catch (err) {
    if ((err as NodeJS.ErrnoException | null)?.code === 'ENOENT') return [];
    throw new StoreError('READ_FAILED', dir, (err as Error).message);
  }
}

/** Detect leftover temporary files from interrupted writes in a directory; a directory that cannot be listed throws READ_FAILED (`readDirNames`). */
export function findInterruptedWrites(dir: string): string[] {
  return readDirNames(dir)
    .filter((name) => /\.tmp-\d+-[a-f0-9]{8}$/.test(name))
    .map((name) => path.join(dir, name));
}

/** Remove interrupted temporary files; the durable record is whatever was renamed last. */
export function recoverInterruptedWrites(dir: string): string[] {
  const found = findInterruptedWrites(dir);
  for (const file of found) {
    try {
      unlinkSync(file);
    } catch {
      /* ignore */
    }
  }
  return found;
}

/**
 * Create a file exclusively; returns false if it exists, or is being deleted (Windows refuses that create with EPERM while the path exists).
 * A write that throws, or stores a count other than the UTF-8 length of `text` (SHORT_WRITE), is refused, and the file stays with its name taken.
 * A caller whose cut file would refuse later commands gives `deletable`, the condition for a deletion by hand: the file is then removed, or named with that condition (CREATE_CLEANUP_FAILED).
 */
export function createExclusive(file: string, text: string, deletable?: string): boolean {
  mkdirSync(path.dirname(file), { recursive: true });
  let fd: number;
  try {
    fd = openSync(file, 'wx');
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'EEXIST' || (code === 'EPERM' && present(file))) return false;
    throw err;
  }
  try {
    const bytes = writeSync(fd, text, null, 'utf8');
    const all = Buffer.byteLength(text, 'utf8');
    if (bytes !== all) throw new StoreError('SHORT_WRITE', file, `short write, ${bytes} of ${all} bytes; check the free disk space`);
  } catch (err) {
    let own: { dev: bigint; ino: bigint } | undefined;
    try {
      if (deletable !== undefined) {
        // While `fd` is open, no other file has its `dev` and `ino`: a file that replaced this one stays, unless it does so after this check. An `ino` of 0 proves nothing.
        own = fstatSync(fd, { bigint: true });
        const named = lstatSync(file, { bigint: true });
        if (own.ino === 0n || named.dev !== own.dev || named.ino !== own.ino) throw new Error('it may be the file of another writer');
        unlinkSync(file);
      }
    } catch (left) {
      if (own === undefined || (left as NodeJS.ErrnoException).code !== 'ENOENT') throw new StoreError('CREATE_CLEANUP_FAILED', file, `${(err as Error).message}; the cut file may stay (${(left as Error).message}); delete it only once ${deletable}`);
    } finally {
      try { closeSync(fd); } catch { /* the error of the write stands */ }
    }
    throw err;
  }
  try {
    fsyncSync(fd);
  } catch {
    /* best effort */
  }
  closeSync(fd);
  return true;
}

/**
 * One section of the exclusive lock file of `file` (`<file>.lock`, created with `wx` and naming its process): `body` runs
 * under it, receives the owner text and the lock path, and its result or error is the section's. The deadline (`timeoutMs`, default
 * 2 s) is checked after every wait and before the next create, so a wait that overran it never runs `body` on a lock
 * freed meanwhile. After a create reports a held lock, the waiter refuses with `LOCKED` at the deadline, unless reading the
 * lock owner fails. An exclusive create refused with EPERM while the lock path is absent is retried after the same wait at
 * most twice; the third such refusal, or one after whose wait the deadline has passed, is thrown as that EPERM, and any
 * other error of the create is thrown at once. No lock is ever removed but by the writer that created it: a lock whose owner process
 * is gone is refused like any other, naming the file and the process id for the operator. The release repeats a refusal (`repeatRefused`) and removes only this
 * section's lock, and neither it nor an unreadable lock replaces the result or error of `body`. The lock is not reentrant: nested sections take the intake lock first (card T0-INTAKE-LOCK), then the goal lease lock, then
 * the goal record lock (card T1-GOAL-UPDATE), then the card-run lock, then the card lease lock (card T0-TAKEOVER-DONE-RACE:
 * `card takeover` runs inside a goal lease section), and the journal lock last.
 */
export function withLock<R>(file: string, body: (owner: string, lock: string) => R, opts: { timeoutMs?: number; rank?: HeldLock['rank'] } = {}): R {
  const taken: HeldLock = { file, rank: opts.rank };
  lockObserver?.(taken, [...heldLocks]);
  const lock = `${file}.lock`;
  const owner = `pid=${process.pid} at=${new Date().toISOString()} nonce=${randomBytes(4).toString('hex')}`;
  const deadline = Date.now() + (opts.timeoutMs ?? 2_000);
  let refusals = 0;
  for (;;) {
    let refusal: { error: unknown } | undefined;
    try {
      if (createExclusive(lock, owner, 'no aidlc command is running on this state directory')) break;
    } catch (err) {
      const { code, syscall } = err as NodeJS.ErrnoException;
      if (code !== 'EPERM' || syscall !== 'open' || ++refusals > 2) throw err;
      refusal = { error: err };
    }
    sleepSync(10);
    if (Date.now() >= deadline) throw refusal ? refusal.error : locked(file, lock);
  }
  heldLocks.push(taken);
  try {
    return body(owner, lock);
  } finally {
    heldLocks.pop();
    try {
      repeatRefused(() => { if (readFileSync(lock, 'utf8') === owner) unlinkSync(lock); });
    } catch {
      /* the outcome of body stands; a lock left behind is refused with its process id named until the operator removes it */
    }
  }
}

/**
 * The one read-modify-write of a record, in one `withLock` section of `file`: `change` receives the record as stored, parsed
 * by `schema`, and the record it returns is written atomically; a change that throws, or returns the record it received or
 * nothing, writes nothing. The write is ownership-checked (a writer whose lock changed hands refuses with `LOCK_LOST`) and
 * runs inside `within` when given, so a caller holds another lock until the record is on disk; `read` and `write` replace its own.
 * A top-level field of the stored record that the parsed one lacks is of a later version of aidlc: the write keeps it as stored, and
 * neither `change` nor the result holds it. A field of the parsed record that `change` leaves out is not written. Only the record that
 * `change` returns is written when the caller gives its own `read`, as for a lease, when the stored, the parsed or the changed record is
 * not an object, or when `dropUnknown` is set: for a change that starts a new record, or whose digest covers only the fields that
 * `schema` knows.
 */
export function updateJson<T>(file: string, schema: ZodType<T>, change: (current: T | undefined) => T | undefined, opts: { timeoutMs?: number; within?: (write: () => void) => void; rank?: HeldLock['rank']; read?: () => T | undefined; write?: (next: T) => void; dropUnknown?: boolean } = {}): T | undefined {
  return withLock(file, (owner, lock) => {
    const record = opts.read ? undefined : readRecord(file, schema);
    const current = opts.read ? opts.read() : record?.data;
    const stored = opts.dropUnknown ? undefined : record?.stored;
    const unknown = isFields(stored) && isFields(current) ? Object.entries(stored).filter(([key]) => !Object.hasOwn(current, key)) : [];
    const next = change(current);
    if (next === undefined || next === current) return current;
    const write = (): void => {
      // A lock this writer cannot read is still its own: no other writer removes a lock.
      let holder: string | undefined = owner;
      try {
        holder = readLockOwner(lock);
      } catch {
        /* unreadable: kept as this writer's */
      }
      if (holder !== owner) throw new StoreError('LOCK_LOST', file, `the lock changed hands during the update (${holder ?? 'lock gone'}); nothing written, run the command again`);
      if (opts.write) opts.write(next); else atomicWriteJson(file, isFields(next) ? { ...Object.fromEntries(unknown), ...next } : next);
    };
    if (opts.within) opts.within(write);
    else write();
    return next;
  }, opts);
}

/**
 * The refusal of a lock another writer holds. A lock naming a process that is no longer running (a crashed writer) is named
 * with its file and process id, so the operator can delete it once that process is confirmed dead; it is never removed here.
 * A lock whose process is running and which is more than 60 s old is named with its age, as its pid may be a reused one.
 */
function locked(file: string, lock: string): StoreError {
  const holder = readLockOwner(lock);
  const pid = lockPid(holder);
  if (pid !== undefined && !processAlive(pid)) return new StoreError('LOCKED', file, `${lock} is locked by pid ${pid}, which is no longer running; ${staleLockAction(lock, pid)}`);
  const old = pid === undefined ? undefined : oldLockClause(holder, lock, pid);
  if (old !== undefined) return new StoreError('LOCKED', file, `locked by another writer (${holder}); ${old}`);
  return new StoreError('LOCKED', file, `locked by another writer (${holder ?? 'unknown owner'}); run the command again`);
}

/** A lock older than this, whose process is running, is named with its age, as its pid may be a reused one. */
const OLD_LOCK_MS = 60_000;

/**
 * The age in ms of a lock, read from its owner text once: the lock clock minus the time of the first `at=<non-space run>`
 * at a word boundary, undefined when the run is not a time that `toISOString` gives back exactly.
 */
function lockAgeMs(holder: string | undefined): number | undefined {
  const run = /\bat=(\S+)/.exec(holder ?? '')?.[1];
  if (run === undefined) return undefined;
  const time = Date.parse(run);
  if (!Number.isFinite(time) || new Date(time).toISOString() !== run) return undefined;
  return (lockClock ? lockClock() : Date.now()) - time;
}

/**
 * For a lock whose process `pid` is running: when the lock is more than 60 s old, the clause that names its age and what
 * the operator does (`lock` named as the caller quotes it); otherwise undefined. Age never removes a lock.
 */
function oldLockClause(holder: string | undefined, lock: string, pid: number): string | undefined {
  const age = lockAgeMs(holder);
  if (age === undefined || age <= OLD_LOCK_MS) return undefined;
  return `the lock is ${Math.floor(age / 1000)} s old and pid ${pid} may be a reused one; delete ${lock} only once no aidlc command is running on this state directory, then run the command again`;
}

/** A process id, kept only when it is a positive integer. */
function usablePid(digits: string | undefined): number | undefined {
  const pid = Number(digits);
  return Number.isInteger(pid) && pid > 0 ? pid : undefined;
}

/** The usable process id in a lock's owner text: the first `pid=<digits>` at a word boundary. */
function lockPid(holder: string | undefined): number | undefined {
  return usablePid(/\bpid=(\d+)/.exec(holder ?? '')?.[1]);
}

/** What the operator does with a lock whose process is gone; `lock` is named as the caller quotes it. */
function staleLockAction(lock: string, pid: number): string {
  return `delete ${lock} only once pid ${pid} is confirmed dead, then run the command again`;
}

/** Block the thread for `ms` (a lock retry between two synchronous file operations). */
function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/** Whether a path exists, a file Windows is still deleting included (its stat fails with EPERM); any other stat failure propagates. */
function present(file: string): boolean {
  try {
    statSync(file);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return false;
    if (code === 'EPERM') return true;
    throw err;
  }
}

/** Whether a process is still running (a process this one may not signal counts as running). */
export function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** The owner text of a lock file, undefined when it is gone; any other read failure propagates. */
function readLockOwner(lock: string): string | undefined {
  try {
    return readFileSync(lock, 'utf8').trim() || 'unknown owner';
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw err;
  }
}

/** The `.json` files of a directory, sorted by name; a directory that cannot be listed throws READ_FAILED (`readDirNames`). */
export function listJsonFiles(dir: string): string[] {
  return readDirNames(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => path.join(dir, name));
}

const TEMP_NAME = /\.tmp-(\d+)-[a-f0-9]{8}$/;
const MANIFEST_TEMP_NAME = /^manifest\.json\.tmp-(\d+)-[a-f0-9]{8}$/;
const STATE_DIRS = ['goals', 'releases', 'leases', 'review-queue', 'operations', 'journal', 'incidents', 'heartbeat'] as const;

/**
 * Stale lock files, leftover atomic-write temporary files and unreadable entries of the state directory, as `none` or one
 * entry per path (its relative path JSON-quoted, then the finding), sorted by relative path. Reads only: it takes no lock,
 * opens no temporary file, enters nothing below a goal directory and never throws.
 */
export function interruptedWritesReport(paths: StatePaths): 'none' | string[] {
  const found: Array<[string, string]> = [];
  const codeOf = (err: unknown): string => {
    const code = (err as NodeJS.ErrnoException | null)?.code;
    return typeof code === 'string' ? code : 'UNREADABLE';
  };
  /** The entries of a directory, undefined (and an entry for any failure but ENOENT) when it cannot be listed. */
  const list = (rel: string, dir: string): Dirent[] | undefined => {
    try {
      return readdirSync(dir, { withFileTypes: true });
    } catch (err) {
      if (codeOf(err) !== 'ENOENT') found.push([rel, 'unreadable, ' + codeOf(err)]);
      return undefined;
    }
  };
  const scan = (rel: string, dir: string, evidence: boolean): void => {
    for (const entry of list(rel, dir) ?? []) {
      const name = entry.name;
      const lock = evidence ? name === 'manifest.json.lock' : name.endsWith('.lock');
      const temp = lock ? null : (evidence ? MANIFEST_TEMP_NAME : TEMP_NAME).exec(name);
      if (!lock && !temp) continue;
      const own = `${rel}/${name}`;
      if (!entry.isFile()) {
        found.push([own, 'unreadable, not a regular file']);
      } else if (temp) {
        const pid = usablePid(temp[1]);
        if (pid === undefined) found.push([own, 'temp, no usable pid']);
        else if (!processAlive(pid)) found.push([own, `temp, pid ${pid} is no longer running`]);
      } else {
        try {
          const holder = readLockOwner(path.join(dir, name));
          const pid = lockPid(holder);
          if (pid === undefined) found.push([own, 'lock, owner unknown; delete it only once no aidlc command is running on this state directory']);
          else if (!processAlive(pid)) found.push([own, `lock, pid ${pid} is no longer running; ${staleLockAction(JSON.stringify(own), pid)}`]);
          else {
            const old = oldLockClause(holder, JSON.stringify(own), pid);
            if (old !== undefined) found.push([own, `lock, pid ${pid} is running, but ${old}`]);
          }
        } catch (err) {
          found.push([own, 'unreadable, ' + codeOf(err)]);
        }
      }
    }
  };
  try {
    readdirSync(paths.root, { withFileTypes: true });
  } catch (err) {
    return codeOf(err) === 'ENOENT' ? 'none' : ['".": unreadable, ' + codeOf(err)];
  }
  const dirs: Record<(typeof STATE_DIRS)[number], string> = { goals: paths.goals, releases: paths.releases, leases: paths.leases, 'review-queue': paths.reviewQueue, operations: paths.operations, journal: paths.journal, incidents: paths.incidents, heartbeat: path.join(paths.root, 'heartbeat') };
  for (const name of STATE_DIRS) scan(name, dirs[name], false);
  for (const [parent, parentDir] of [['cards', paths.cards], ['evidence', paths.evidence]] as const) {
    for (const goal of list(parent, parentDir) ?? []) if (goal.isDirectory()) scan(`${parent}/${goal.name}`, path.join(parentDir, goal.name), parent === 'evidence');
  }
  if (found.length === 0) return 'none';
  return found.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([rel, text]) => `${JSON.stringify(rel)}: ${text}`);
}

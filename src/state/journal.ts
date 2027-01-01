/**
 * Hash-chained, append-only journal (LC12 / plan §5 "Evidence and probes").
 *
 * Every event carries the previous event's hash and its own hash over the canonical JSON of
 * the event without `hash`. `verifyJournal` recomputes the chain and reports the first break,
 * a sequence gap, or a malformed line. The journal records runtime facts; the accepted plan
 * and cards remain the requirement authority.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, truncateSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ActorIdentity, JournalEvent, JournalEventType, nowIso } from '../core/types.ts';
import { ENV_NAMES } from '../core/env-name.ts';
import { StoreError, atomicWriteText, canonicalJson, withLock } from './store.ts';
import { canonical, hostName, resolveStatePaths } from './paths.ts';

export const GENESIS_HASH = '0'.repeat(64);

export function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

let cachedActor: ActorIdentity | undefined;

/**
 * Session identity precedence (MS1): `AIDLC_SESSION` (one value per window/session, the explicit
 * override) > the Claude Code session (`CLAUDE_CODE_SESSION_ID`, which Claude Code exports to every
 * Bash and PowerShell subprocess) > the repository's default session token. The default token is created once under the state directory and shared by
 * every process that does not set a session, which is the plan's interim single-controller mode;
 * `aidlc doctor` warns about it. A hook process acts as the `session_id` of the hook event instead
 * (`hooks/index.ts`, `hookSession`): that is the same Claude Code session. With `create` false the session is '' in place of a new default token.
 */
export function resolveSessionId(env: NodeJS.ProcessEnv = process.env, cwd: string = process.cwd(), create = true): { session: string; source: 'env' | 'claude' | 'default' } {
  const own = env[ENV_NAMES.session];
  if (own) return { session: own, source: 'env' };
  const claude = env[ENV_NAMES.claudeSession];
  if (claude) return { session: claude, source: 'claude' };
  try {
    const root = resolveStatePaths(cwd, env).root;
    const file = path.join(root, 'session-default');
    if (existsSync(file)) {
      const id = readFileSync(file, 'utf8').trim();
      if (id) return { session: id, source: 'default' };
    }
    if (!create) return { session: '', source: 'default' };
    mkdirSync(root, { recursive: true });
    // Processes that all find no token, or a blank one, make the same token, so no lock is needed.
    const id = `default-${sha256(JSON.stringify([hostName(), canonical(root)])).slice(0, 8)}`;
    atomicWriteText(file, id + '\n');
    return { session: id, source: 'default' };
  } catch {
    return { session: `s-${process.pid}`, source: 'default' };
  }
}

/** Identity of this process: session id, pid and process start time (pid + start identify the process instance). */
export function currentActor(env: NodeJS.ProcessEnv = process.env): ActorIdentity {
  if (cachedActor) return cachedActor;
  const startMs = Date.now() - Math.round(process.uptime() * 1000);
  const { session } = resolveSessionId(env);
  cachedActor = ActorIdentity.parse({
    session,
    pid: process.pid,
    processStart: new Date(startMs).toISOString(),
    host: hostName(),
  });
  return cachedActor;
}

export function setActorForTests(actor: ActorIdentity | undefined): void {
  cachedActor = actor;
}

export interface AppendInput {
  type: JournalEventType;
  goalId?: string;
  cardId?: string;
  generation?: number;
  data?: Record<string, unknown>;
  actor?: ActorIdentity;
  ts?: string;
}

export interface JournalVerification {
  ok: boolean;
  events: number;
  head: string;
  problems: Array<{ line: number; problem: string }>;
}

/** Whether the decoded JSON `value` holds, at any depth, the key `canonicalJson` drops, which no event hash covers. */
const holdsUnhashedKey = (value: unknown): boolean => typeof value === 'object' && value !== null && (Object.hasOwn(value, '__proto__') || Object.values(value).some(holdsUnhashedKey));

export class Journal {
  readonly file: string;

  constructor(file: string) {
    this.file = file;
  }

  static forGoal(journalDir: string, goalId: string): Journal {
    return new Journal(path.join(journalDir, `${goalId}.jsonl`));
  }

  static host(journalDir: string): Journal {
    return new Journal(path.join(journalDir, '_host.jsonl'));
  }

  exists(): boolean {
    return existsSync(this.file);
  }

  /** Every event of the journal, each line parsed; a journal file that cannot be read throws READ_FAILED (`readRawLines`). */
  readAll(): JournalEvent[] {
    return this.readRawLines().map((line, idx) => this.parseLine(line, idx + 1));
  }

  /** The event of non-blank line `n`, counted as `verify` counts it; a line that is not JSON throws MALFORMED_JSON naming the file and `n`. */
  private parseLine(line: string, n: number): JournalEvent {
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch (err) {
      throw new StoreError('MALFORMED_JSON', this.file, `non-blank line ${n}: ${(err as Error).message}`);
    }
    return JournalEvent.parse(value);
  }

  /** The bytes of the journal file. A file that is not there (its read fails with the code ENOENT) has none; any other failure to read it throws READ_FAILED naming the file. */
  private readBytes(): Buffer {
    try {
      return readFileSync(this.file);
    } catch (err) {
      if ((err as NodeJS.ErrnoException | null)?.code === 'ENOENT') return Buffer.alloc(0);
      throw new StoreError('READ_FAILED', this.file, (err as Error).message);
    }
  }

  /** The non-blank lines of the journal file, for verification (does not throw on malformed lines). */
  private readRawLines(bytes: Buffer = this.readBytes()): string[] {
    return bytes.toString('utf8').split('\n').filter((l) => l.trim().length > 0);
  }

  head(): { seq: number; hash: string } {
    return this.headOf(this.readRawLines());
  }

  private headOf(lines: string[]): { seq: number; hash: string } {
    const last = lines[lines.length - 1];
    if (!last) return { seq: -1, hash: GENESIS_HASH };
    const parsed = this.parseLine(last, lines.length);
    return { seq: parsed.seq, hash: parsed.hash };
  }

  /**
   * Read the head and append one event in one section of the journal lock (`<file>.append.lock`, through `withLock` on the
   * record path `<file>.append`, which is never written), so appenders in separate processes keep one chain. The actor is
   * resolved before the lock (it may write `session-default`); `ts` is the clock as read inside the section, recorded as
   * read even when the clock moved back, and an `input.ts` the caller passes is recorded as given. The journal lock is the
   * innermost lock: a caller takes any other lock first, and an append reached from inside another append waits and is
   * refused with `LOCKED`. A held lock refuses after the 2 s deadline with `LOCKED` (a lock file that cannot be read at that
   * moment gives its read error instead) and nothing is appended; an error of the head read or the append (after `removePart`) is rethrown once
   * `withLock` has ended the section as it ends any section that throws. A lock file left behind for any reason refuses
   * later appends until an operator removes it.
   */
  append(input: AppendInput): JournalEvent {
    return withLock(`${this.file}.append`, this.section(input, (before) => this.headOf(this.readRawLines(before))), { rank: 'journal' });
  }

  /** The body of the section of `append` and `seal`, with the actor resolved: `headFor` gives the head from the bytes read inside the section, or throws to refuse. */
  private section(input: AppendInput, headFor: (before: Buffer) => { seq: number; hash: string }): () => JournalEvent {
    mkdirSync(path.dirname(this.file), { recursive: true });
    const actor = input.actor ?? currentActor();
    return () => {
      const before = this.readBytes();
      const { seq, hash: prevHash } = headFor(before);
      const body = {
        seq: seq + 1,
        ts: input.ts ?? nowIso(),
        type: input.type,
        goalId: input.goalId,
        cardId: input.cardId,
        generation: input.generation,
        actor,
        data: input.data ?? {},
        prevHash,
      };
      // The hash covers the event as `verify` reads it from its line: JSON values, without the keys the schema drops.
      const stored = JournalEvent.omit({ hash: true }).parse(JSON.parse(JSON.stringify(body)));
      const line = JSON.stringify({ ...stored, hash: sha256(canonicalJson(stored)) });
      const event = this.parseLine(line, seq + 2);
      // A last event with no line feed after it gets one first, so the two do not share a line.
      const text = `${before.length > 0 && before.at(-1) !== 10 ? '\n' : ''}${line}\n`;
      try {
        appendFileSync(this.file, text, 'utf8');
      } catch (err) {
        this.removePart(before.length, Buffer.from(text), err as Error);
        throw err;
      }
      return event;
    };
  }

  /**
   * Append one `MANIFEST_SEALED` event of `goalId` as `append` does, when the journal as read inside the section holds at least one event,
   * verifies, names `goalId` in every event, and `accept` then answers `true` for those events. Anything else is refused with `SEAL_REFUSED`,
   * a promise too, which is not awaited; a throw of `accept` is rethrown; nothing is appended. `accept` runs inside the section, so it takes no lock.
   */
  seal(goalId: string, input: Omit<AppendInput, 'type'>, accept: (events: JournalEvent[]) => boolean): JournalEvent {
    const refuse = (why: string): never => { throw new StoreError('SEAL_REFUSED', this.file, why); };
    if (goalId.trim() === '' || input.goalId !== goalId) refuse('the goal id is blank or is not the goal id of the seal event');
    const { cardId, generation, data, actor = currentActor(), ts } = input;
    // The hash covers the values as the line stores them: JSON values, without the keys the schema drops.
    const values: unknown = JSON.parse(JSON.stringify({ cardId, generation, data, actor: ActorIdentity.parse(actor), ts }));
    if (holdsUnhashedKey(values)) refuse('the seal event holds a __proto__ key, which its hash leaves out');
    const stored = JournalEvent.partial().parse(values);
    return withLock(`${this.file}.append`, this.section({ ...stored, type: 'MANIFEST_SEALED', goalId }, (before) => {
      const lines = this.readRawLines(before);
      const { problems, head } = this.verifyLines(lines);
      if (problems[0]) refuse(`non-blank line ${problems[0].line}: ${problems[0].problem}`);
      const events = lines.map((line, idx) => this.parseLine(line, idx + 1));
      // The chain check reads decoded events, so the whole file must be the bytes that an append writes for them; only the last line feed may be missing.
      const text = events.map((e) => JSON.stringify(e)).join('\n');
      if (!before.equals(Buffer.from(before.at(-1) === 10 ? `${text}\n` : text)) || holdsUnhashedKey(events)) refuse('the journal is not stored as an append writes it, or holds a __proto__ key, which the hash leaves out');
      if (events.length === 0 || events.some((e) => e.goalId !== goalId)) refuse(`the journal is empty or holds an event that does not name goal ${goalId}`);
      const answer: unknown = accept(events);
      if (answer !== true) {
        void Promise.allSettled([answer]); // handles the rejection of a promise, which would end the process
        refuse('the caller did not accept the journal with true');
      }
      return { seq: lines.length - 1, hash: head };
    }), { rank: 'journal' });
  }

  /** After a failed append of `text` at byte `length`, in its section: remove the start of `text` it left, unless only the last line feed is missing. That whole event, other bytes and every byte before `length` stay. */
  private removePart(length: number, text: Buffer, cause: Error): void {
    try {
      const left = this.readBytes().subarray(length);
      if (left.length > 0 && left.length < text.length - 1 && left.equals(text.subarray(0, left.length))) truncateSync(this.file, length);
    } catch (err) {
      throw new StoreError('APPEND_CLEANUP_FAILED', this.file, `the append failed (${cause.message}), and a part of its event may stay after byte ${length} (${(err as Error).message})`);
    }
  }

  verify(): JournalVerification {
    return this.verifyLines(this.readRawLines());
  }

  private verifyLines(lines: string[]): JournalVerification {
    const problems: Array<{ line: number; problem: string }> = [];
    let prevHash = GENESIS_HASH;
    let expectedSeq = 0;
    let head = GENESIS_HASH;
    lines.forEach((line, idx) => {
      let obj: unknown;
      try {
        obj = JSON.parse(line);
      } catch {
        problems.push({ line: idx + 1, problem: 'malformed JSON' });
        return;
      }
      const parsed = JournalEvent.safeParse(obj);
      if (!parsed.success) {
        problems.push({ line: idx + 1, problem: `schema: ${parsed.error.issues[0]?.message ?? 'invalid'}` });
        return;
      }
      const ev = parsed.data;
      if (ev.seq !== expectedSeq) problems.push({ line: idx + 1, problem: `sequence gap: expected ${expectedSeq}, found ${ev.seq}` });
      if (ev.prevHash !== prevHash) problems.push({ line: idx + 1, problem: 'previous hash mismatch' });
      const { hash, ...rest } = ev;
      const recomputed = sha256(canonicalJson(rest));
      if (recomputed !== hash) problems.push({ line: idx + 1, problem: 'event hash mismatch (altered content)' });
      prevHash = hash;
      head = hash;
      expectedSeq = ev.seq + 1;
    });
    return { ok: problems.length === 0, events: lines.length, head, problems };
  }

  filter(predicate: (event: JournalEvent) => boolean): JournalEvent[] {
    return this.readAll().filter(predicate);
  }
}

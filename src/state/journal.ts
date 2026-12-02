/**
 * Hash-chained, append-only journal (LC12 / plan §5 "Evidence and probes").
 *
 * Every event carries the previous event's hash and its own hash over the canonical JSON of
 * the event without `hash`. `verifyJournal` recomputes the chain and reports the first break,
 * a sequence gap, or a malformed line. The journal records runtime facts; the accepted plan
 * and cards remain the requirement authority.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';
import { ActorIdentity, JournalEvent, JournalEventType, nowIso } from '../core/types.ts';
import { StoreError, canonicalJson, readJson, withLock } from './store.ts';
import { hostName, resolveStatePaths } from './paths.ts';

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
 * (`hooks/index.ts`, `hookSession`): that is the same Claude Code session.
 */
export function resolveSessionId(env: NodeJS.ProcessEnv = process.env, cwd: string = process.cwd()): { session: string; source: 'env' | 'claude' | 'default' } {
  if (env['AIDLC_SESSION']) return { session: env['AIDLC_SESSION'], source: 'env' };
  const claude = env['CLAUDE_CODE_SESSION_ID'];
  if (claude) return { session: claude, source: 'claude' };
  try {
    const root = resolveStatePaths(cwd, env).root;
    const file = path.join(root, 'session-default');
    if (existsSync(file)) {
      const id = readFileSync(file, 'utf8').trim();
      if (id) return { session: id, source: 'default' };
    }
    mkdirSync(root, { recursive: true });
    const id = `default-${randomBytes(4).toString('hex')}`;
    writeFileSync(file, id + '\n', 'utf8');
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
    return this.readRawLines().map((line) => JournalEvent.parse(JSON.parse(line)));
  }

  /**
   * The non-blank lines of the journal file, for verification (does not throw on malformed lines). A file that is not there
   * (its read fails with the code ENOENT) has none; any other failure to read it throws READ_FAILED naming the file.
   */
  private readRawLines(): string[] {
    let text: string;
    try {
      text = readFileSync(this.file, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException | null)?.code === 'ENOENT') return [];
      throw new StoreError('READ_FAILED', this.file, (err as Error).message);
    }
    return text.split('\n').filter((l) => l.trim().length > 0);
  }

  head(): { seq: number; hash: string } {
    const lines = this.readRawLines();
    const last = lines[lines.length - 1];
    if (!last) return { seq: -1, hash: GENESIS_HASH };
    const parsed = JournalEvent.parse(JSON.parse(last));
    return { seq: parsed.seq, hash: parsed.hash };
  }

  /**
   * Read the head and append one event in one section of the journal lock (`<file>.append.lock`, through `withLock` on the
   * record path `<file>.append`, which is never written), so appenders in separate processes keep one chain. The actor is
   * resolved before the lock (it may write `session-default`); `ts` is the clock as read inside the section, recorded as
   * read even when the clock moved back, and an `input.ts` the caller passes is recorded as given. The journal lock is the
   * innermost lock: a caller takes any other lock first, and an append reached from inside another append waits and is
   * refused with `LOCKED`. A held lock refuses after the 2 s deadline with `LOCKED` (a lock file that cannot be read at that
   * moment gives its read error instead) and nothing is appended; an error of the head read or the append is rethrown once
   * `withLock` has ended the section as it ends any section that throws. A lock file left behind for any reason refuses
   * later appends until an operator removes it.
   */
  append(input: AppendInput): JournalEvent {
    mkdirSync(path.dirname(this.file), { recursive: true });
    const actor = input.actor ?? currentActor();
    let event: JournalEvent | undefined;
    const record = `${this.file}.append`;
    withLock(record, () => {
      readJson(record, z.unknown()); // never written, and read so that a file there that is not JSON refuses the append
      const { seq, hash: prevHash } = this.head();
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
      const hash = sha256(canonicalJson(body));
      event = JournalEvent.parse({ ...body, hash });
      appendFileSync(this.file, JSON.stringify(event) + '\n', 'utf8');
    }, { rank: 'journal' });
    return event!;
  }

  verify(): JournalVerification {
    const lines = this.readRawLines();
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

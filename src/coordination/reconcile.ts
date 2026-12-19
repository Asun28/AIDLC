/**
 * Operation reconciliation (plan v5 LC4, MS2, Q18).
 *
 * Before an external mutation its intent is recorded durably. After interruption or a lost
 * response the recorded operation and the actual target are queried before deciding what
 * remains. An exactly-once outcome cannot be assumed from an exit code: use a provider
 * idempotency key or unambiguous reconciliation; otherwise the unattended path stops.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { OperationRecord, nowIso, type OperationKind, type OperationStatus } from '../core/types.ts';
import { StoreError, atomicWriteJson, listJsonFiles, readDirNames, readJson, updateJson } from '../state/store.ts';

export interface OperationIntent {
  kind: OperationKind;
  goalId: string;
  cardId?: string;
  releaseAttempt?: string;
  target: string;
  candidateDigest?: string;
  idempotencyKey?: string;
  ownerGeneration: number;
  timeoutMs: number;
  effects?: string[];
  externallyVisible?: boolean;
}

/** Statuses of an operation that has no result yet: it must be reconciled before a new mutation. */
export const OPEN_OPERATION_STATUSES: readonly OperationStatus[] = Object.freeze(['intended', 'issued', 'running', 'UNKNOWN']);
/** Open statuses of an operation past its intent: it was issued, or its outcome is unknown. */
export const OPEN_PAST_INTENT_STATUSES: readonly OperationStatus[] = Object.freeze(['issued', 'running', 'UNKNOWN']);

export type LookupResult = { status: 'succeeded' | 'failed' | 'running' | 'cancelled'; providerOperationId?: string; evidenceRef?: string; error?: string } | { status: 'UNKNOWN'; detail: string };

export class OperationLedger {
  readonly dir: string;
  private readonly lock: { timeoutMs?: number };

  /** `lockTimeoutMs` is the wait of each update for a held record lock; left out, it is the default of `withLock` (2 s). */
  constructor(dir: string, options: { lockTimeoutMs?: number } = {}) {
    this.dir = dir;
    this.lock = { timeoutMs: options.lockTimeoutMs };
  }

  private file(id: string): string {
    return path.join(this.dir, `${id}.json`);
  }

  get(id: string): OperationRecord | undefined {
    return readJson(this.file(id), OperationRecord);
  }

  list(filter: Partial<Pick<OperationRecord, 'goalId' | 'cardId' | 'status' | 'kind'>> = {}): OperationRecord[] {
    return listJsonFiles(this.dir)
      .map((f) => readJson(f, OperationRecord))
      .filter((r): r is OperationRecord => Boolean(r))
      .filter((r) => Object.entries(filter).every(([k, v]) => v === undefined || (r as Record<string, unknown>)[k] === v))
      .sort((a, b) => a.intentRecordedAt.localeCompare(b.intentRecordedAt));
  }

  /**
   * Every record of the operation ledger, read strictly: each listed `.json` entry is read and parsed, and one that cannot be
   * fails the read with a store error (`OperationLedger.list` drops a listed entry whose read finds no entry, such as a link to
   * nothing). A directory that does not exist (ENOENT) is an empty ledger; any other listing error (ENOTDIR, EACCES) fails the read.
   */
  listStrict(): OperationRecord[] {
    const records = readDirNames(this.dir)
      .filter((name) => name.endsWith('.json'))
      .map((name) => {
        const file = path.join(this.dir, name);
        let parsed: unknown;
        try {
          parsed = JSON.parse(readFileSync(file, 'utf8'));
        } catch (err) {
          throw new StoreError(err instanceof SyntaxError ? 'MALFORMED_JSON' : 'READ_FAILED', file, (err as Error).message);
        }
        const result = OperationRecord.safeParse(parsed);
        if (!result.success) throw new StoreError('SCHEMA_VIOLATION', file, result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
        return result.data;
      });
    return records.sort((a, b) => a.intentRecordedAt.localeCompare(b.intentRecordedAt) || a.id.localeCompare(b.id));
  }

  /** LC4: durably record intent BEFORE issuing. Returns the record whose id is the fencing token. */
  recordIntent(intent: OperationIntent, now: string = nowIso()): OperationRecord {
    // Every read parses every file, so one invalid record would stop all of them: it never reaches the ledger.
    const record = OperationRecord.parse({
      id: `op-${now.replace(/[-:.TZ]/g, '').slice(0, 14)}-${randomUUID().slice(0, 8)}`,
      kind: intent.kind,
      goalId: intent.goalId,
      cardId: intent.cardId,
      releaseAttempt: intent.releaseAttempt,
      target: intent.target,
      candidateDigest: intent.candidateDigest,
      idempotencyKey: intent.idempotencyKey,
      ownerGeneration: intent.ownerGeneration,
      intentRecordedAt: now,
      status: 'intended',
      timeoutMs: intent.timeoutMs,
      effects: intent.effects ?? [],
      externallyVisible: intent.externallyVisible ?? true,
    });
    atomicWriteJson(this.file(record.id), record);
    return record;
  }

  markIssued(id: string, providerOperationId: string | undefined, now: string = nowIso()): OperationRecord {
    return this.update(id, { status: 'issued', issuedAt: now, providerOperationId });
  }

  markRunning(id: string, now: string = nowIso()): OperationRecord {
    return this.update(id, { status: 'running', issuedAt: this.get(id)?.issuedAt ?? now });
  }

  markResult(id: string, status: Exclude<OperationStatus, 'intended' | 'issued' | 'running'>, extra: { evidenceRef?: string; error?: string } = {}, now: string = nowIso()): OperationRecord {
    return this.update(id, { status, finishedAt: now, evidenceRef: extra.evidenceRef, error: extra.error });
  }

  /** Query recorded operation + actual target; UNKNOWN stays explicit when the provider cannot resolve it. */
  reconcile(id: string, lookup: (record: OperationRecord) => LookupResult, now: string = nowIso()): OperationRecord {
    const record = this.mustGet(id);
    if (['succeeded', 'failed', 'cancelled'].includes(record.status)) return record;
    const result = lookup(record);
    if (result.status === 'UNKNOWN') return this.update(id, { status: 'UNKNOWN', reconciledAt: now, error: result.detail }, true);
    if (result.status === 'running') return this.update(id, { status: 'running', reconciledAt: now, providerOperationId: result.providerOperationId ?? record.providerOperationId }, true);
    return this.update(id, { status: result.status, reconciledAt: now, finishedAt: now, providerOperationId: result.providerOperationId ?? record.providerOperationId, evidenceRef: result.evidenceRef, error: result.error }, true);
  }

  /** Operations that must be reconciled before any new mutation is admitted. */
  unresolved(goalId: string, cardId?: string): OperationRecord[] {
    return this.list({ goalId }).filter((r) => (cardId ? r.cardId === cardId : true) && OPEN_OPERATION_STATUSES.includes(r.status));
  }

  /** Whether an equivalent externally visible operation already exists (idempotency guard). */
  findDuplicate(intent: OperationIntent): OperationRecord | undefined {
    return this.list({ goalId: intent.goalId, kind: intent.kind }).find(
      (r) => r.target === intent.target && r.candidateDigest === intent.candidateDigest && !['failed', 'cancelled'].includes(r.status) && (intent.idempotencyKey ? r.idempotencyKey === intent.idempotencyKey : true),
    );
  }

  /** One `updateJson` section of the record. The operation lock is a leaf: the change takes no other lock. */
  private update(id: string, patch: Partial<OperationRecord>, keepSettled = false): OperationRecord {
    return updateJson(this.file(id), OperationRecord, (record) => {
      if (!record) throw new Error(`unknown operation ${id}`);
      if (keepSettled && !OPEN_OPERATION_STATUSES.includes(record.status)) return record;
      return OperationRecord.parse({ ...record, ...patch });
    }, this.lock)!;
  }

  private mustGet(id: string): OperationRecord {
    const r = this.get(id);
    if (!r) throw new Error(`unknown operation ${id}`);
    return r;
  }
}

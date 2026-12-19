/**
 * Shared atomic claims with ownership generations and fencing (plan v5 MS1, MS2, MS5).
 *
 * A lease is a record under the canonical state directory visible to every participating local
 * session, written only under its lock file (`updateJson`). It records owner session/process identity, operation,
 * expiry/heartbeat and a monotonically advancing generation. Takeover after expiry requires
 * the caller to reconcile the old owner's in-flight operations first (MS2); the generation
 * then advances and any later write carrying the stale generation is fenced.
 *
 * This coordinates sessions on one machine sharing one state directory. It does not claim to
 * enforce an account limit across uncoordinated machines (MS5).
 */
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { ActorIdentity, DEFAULT_LEASE_TTL_MS, Lease, addMs, leaseLive, nowIso, sameLeaseOwner } from '../core/types.ts';
import { atomicWriteJson, readDirNames, readJson, updateJson } from '../state/store.ts';
import { currentActor } from '../state/journal.ts';
import { shortKey } from '../state/paths.ts';

export { DEFAULT_LEASE_TTL_MS };

export type ClaimResult =
  | { status: 'acquired'; lease: Lease }
  | { status: 'renewed'; lease: Lease }
  | { status: 'held'; lease: Lease; expired: false }
  | { status: 'expired'; lease: Lease; expired: true };

export interface ReconcileReport {
  /** The old owner's operations were verified finished (or explicitly recorded UNKNOWN). */
  reconciled: boolean;
  unresolvedOperations: string[];
  note?: string;
}

export class LeaseStore {
  readonly dir: string;
  private readonly lock: { timeoutMs?: number };

  constructor(dir: string, lock: { timeoutMs?: number } = {}) {
    this.dir = dir;
    this.lock = lock;
  }

  /**
   * One lease section: `change` receives the record under the lease's lock (`updateJson`); every lease write goes through it.
   * `within`, when given, runs the write and is `updateJson`'s: a caller does more after the write lands, still under the lock.
   * The lock is always that of `file`. A released record goes to `releasedFile`, then `file` is removed; any other goes to `file`.
   */
  update(resourceKey: string, change: (existing: Lease | undefined) => Lease | undefined, within?: (write: () => void) => void): Lease | undefined {
    const write = (next: Lease): void => {
      if (!next.released) return void atomicWriteJson(this.file(resourceKey), next);
      atomicWriteJson(this.releasedFile(resourceKey), next);
      rmSync(this.file(resourceKey), { force: true });
    };
    return updateJson(this.file(resourceKey), Lease, change, { ...this.lock, within, rank: resourceKey.startsWith('goal:') ? 'goal lease' : resourceKey.startsWith('card:') ? 'card lease' : undefined, read: () => this.read(resourceKey), write });
  }

  file(resourceKey: string): string {
    return path.join(this.dir, `${shortKey(resourceKey)}.json`);
  }

  /** Where the last released record of a key is stored: `<dir>/released/<hash>.json`. */
  releasedFile(resourceKey: string): string {
    return path.join(this.dir, 'released', `${shortKey(resourceKey)}.json`);
  }

  /** The record at the top-level file when it exists, else the released one. */
  read(resourceKey: string): Lease | undefined {
    return readJson(this.file(resourceKey), Lease) ?? readJson(this.releasedFile(resourceKey), Lease);
  }

  /** Try to claim or renew. Never takes over silently. With `sameOperation`, a lease of the same owner for another operation is held or expired as another owner's is. */
  claim(resourceKey: string, options: { ttlMs?: number; operation?: string; sameOperation?: boolean; actor?: ActorIdentity; now?: string } = {}): ClaimResult {
    const actor = options.actor ?? currentActor();
    const now = options.now ?? nowIso();
    const ttl = options.ttlMs ?? DEFAULT_LEASE_TTL_MS;
    let result: ClaimResult | undefined;
    this.update(resourceKey, (existing) => {
      if (!existing || existing.released) {
        result = { status: 'acquired', lease: { resourceKey, generation: existing ? existing.generation + 1 : 0, owner: actor, operation: options.operation, acquiredAt: now, heartbeatAt: now, expiresAt: addMs(now, ttl), released: false } };
      } else if (sameLeaseOwner(existing.owner, actor) && (!options.sameOperation || existing.operation === options.operation)) {
        result = { status: 'renewed', lease: { ...existing, operation: options.operation ?? existing.operation, heartbeatAt: now, expiresAt: addMs(now, ttl) } };
      } else {
        result = Date.parse(existing.expiresAt) < Date.parse(now) ? { status: 'expired', lease: existing, expired: true } : { status: 'held', lease: existing, expired: false };
      }
      return result.lease;
    });
    return result!;
  }

  /** MS2: take over an expired lease only after reconciliation of the old owner's effects. */
  takeover(resourceKey: string, reconcile: (old: Lease) => ReconcileReport, options: { ttlMs?: number; operation?: string; actor?: ActorIdentity; now?: string } = {}): { lease: Lease; report: ReconcileReport } {
    let report: ReconcileReport | undefined;
    const lease = this.update(resourceKey, (existing) => {
      const step = this.takeoverRecord(resourceKey, existing, reconcile, options);
      report = step.report;
      return step.lease;
    })!;
    return { lease, report: report! };
  }

  /** The takeover step over `existing`, writing nothing: its `successor`, then `reconcile` of the old record, which must report it reconciled. */
  takeoverRecord(resourceKey: string, existing: Lease | undefined, reconcile: (old: Lease) => ReconcileReport, options: { ttlMs?: number; operation?: string; actor?: ActorIdentity; now?: string } = {}): { lease: Lease; report: ReconcileReport } {
    const lease = this.successor(resourceKey, existing, options);
    const report = reconcile(existing!);
    if (!report.reconciled) throw new Error(`takeover refused: old owner effects not reconciled (${report.unresolvedOperations.join(',') || report.note || 'unknown'})`);
    return { lease, report };
  }

  /** The record a takeover writes over `existing`: the next generation, owned by the acting session. A missing lease and a live lease of another session refuse. */
  successor(resourceKey: string, existing: Lease | undefined, options: { ttlMs?: number; operation?: string; actor?: ActorIdentity; now?: string } = {}): Lease {
    const actor = options.actor ?? currentActor();
    const now = options.now ?? nowIso();
    if (!existing) throw new Error(`no lease to take over for ${resourceKey}`);
    if (leaseLive(existing, now) && !sameLeaseOwner(existing.owner, actor)) {
      throw new Error(`lease for ${resourceKey} is still held by ${existing.owner.session} until ${existing.expiresAt}; expiry alone does not prove the owner stopped`);
    }
    return { resourceKey, generation: existing.generation + 1, owner: actor, operation: options.operation, acquiredAt: now, heartbeatAt: now, expiresAt: addMs(now, options.ttlMs ?? DEFAULT_LEASE_TTL_MS), released: false };
  }

  heartbeat(resourceKey: string, generation: number, options: { ttlMs?: number; actor?: ActorIdentity; now?: string } = {}): Lease {
    const actor = options.actor ?? currentActor();
    const now = options.now ?? nowIso();
    return this.update(resourceKey, (existing) => {
      if (!existing) throw new FencedError(resourceKey, generation, 'lease missing');
      if (existing.released) throw new FencedError(resourceKey, generation, 'lease released');
      if (existing.generation !== generation || !sameLeaseOwner(existing.owner, actor)) throw new FencedError(resourceKey, generation, `current generation ${existing.generation} owned by ${existing.owner.session}`);
      return { ...existing, heartbeatAt: now, expiresAt: addMs(now, options.ttlMs ?? DEFAULT_LEASE_TTL_MS) };
    })!;
  }

  release(resourceKey: string, generation: number, actor: ActorIdentity = currentActor()): void {
    this.update(resourceKey, (existing) => {
      if (existing && (existing.generation !== generation || !sameLeaseOwner(existing.owner, actor))) throw new FencedError(resourceKey, generation, 'cannot release a lease you do not own');
      return existing && { ...existing, released: true };
    });
  }

  /** Fence check: a mutation may commit only under the current generation of a live lease. */
  fence(resourceKey: string, generation: number, actor: ActorIdentity = currentActor(), now: string = nowIso()): void {
    const existing = this.read(resourceKey);
    if (!existing || existing.released) throw new FencedError(resourceKey, generation, 'no live lease');
    if (existing.generation !== generation) throw new FencedError(resourceKey, generation, `stale generation; current is ${existing.generation}`);
    if (!sameLeaseOwner(existing.owner, actor)) throw new FencedError(resourceKey, generation, `owned by ${existing.owner.session}`);
    if (Date.parse(existing.expiresAt) < Date.parse(now)) throw new FencedError(resourceKey, generation, 'lease expired; renew or reconcile before mutating');
  }

  /** Every lease file of the directory that parses, skipping one that cannot be read or parsed; a directory that cannot be listed throws READ_FAILED (`readDirNames`). */
  list(): Lease[] {
    const out: Lease[] = [];
    for (const name of readDirNames(this.dir)) {
      if (!name.endsWith('.json')) continue;
      try {
        const parsed = Lease.safeParse(JSON.parse(readFileSync(path.join(this.dir, name), 'utf8')));
        if (parsed.success) out.push(parsed.data);
      } catch {
        /* skip malformed */
      }
    }
    return out;
  }
}

export class FencedError extends Error {
  readonly resourceKey: string;
  readonly generation: number;
  constructor(resourceKey: string, generation: number, detail: string) {
    super(`fenced: ${resourceKey}@${generation}: ${detail}`);
    this.resourceKey = resourceKey;
    this.generation = generation;
  }
}

/** Resource keys are scoped by canonical repository/resource identity (MS1), never by window path. */
export const resourceKeys = {
  goal: (repoKey: string, goalId: string) => `goal:${repoKey}:${goalId}`,
  card: (repoKey: string, cardId: string) => `card:${repoKey}:${cardId.toLowerCase()}`,
  integration: (repoKey: string, base: string) => `integration:${repoKey}:${base.toLowerCase()}`,
  environment: (env: string) => `env:${env.toLowerCase()}`,
  database: (db: string) => `db:${db.toLowerCase()}`,
  reviewPool: (pool: string) => `review-pool:${pool.toLowerCase()}`,
  writerCap: (hostKey: string) => `writers:${hostKey}`,
};

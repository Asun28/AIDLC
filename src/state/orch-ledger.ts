/**
 * The orch ledger record `STATE/orch/ledger.json` (spec R16): the claims, holds, verdicts and unholds of `aidlc orch`.
 * Each change is one `updateJson` section under `<file>.lock`. The lock is a leaf: the section takes no other lock,
 * and its callers start it holding none. The caller passes the session and the time.
 */
import path from 'node:path';
import { OrchLedger, type OrchClaim } from '../core/types.ts';
import { readJson, updateJson } from './store.ts';

/** The empty ledger, frozen at each level; an absent file reads as a fresh copy, so no two reads share an array. */
export const EMPTY_ORCH_LEDGER: { readonly [K in keyof OrchLedger]: readonly OrchLedger[K][number][] } = Object.freeze({ claims: Object.freeze([]), holds: Object.freeze([]), verdicts: Object.freeze([]), unholds: Object.freeze([]) });
const emptyLedger = (): OrchLedger => ({ claims: [], holds: [], verdicts: [], unholds: [] });

/** The name of the failing check, or undefined when the change may go ahead. */
export type LedgerCheck = (ledger: OrchLedger) => string | undefined;
export type LedgerResult<T> = { ok: true; value: T } | { ok: false; failed: string };

export function orchLedgerFile(stateRoot: string): string {
  return path.join(stateRoot, 'orch', 'ledger.json');
}

/** The stored ledger, or the empty ledger when the file is absent; a record the schema refuses throws the `StoreError` of `readJson`. */
export function readOrchLedger(file: string): OrchLedger {
  return readJson(file, OrchLedger) ?? emptyLedger();
}

/**
 * One section: `step` runs on the ledger read and returns the name of its failed condition, or the next ledger and the value;
 * `check` runs only after `step` passes. A failure, or a step that returns the ledger it read, writes nothing. The next ledger
 * is parsed with `OrchLedger` before the write, so a record the schema refuses throws and is never written (spec R16).
 */
function section<T>(file: string, check: LedgerCheck, step: (ledger: OrchLedger) => string | { ledger: OrchLedger; value: T }): LedgerResult<T> {
  let result!: LedgerResult<T>;
  updateJson(file, OrchLedger, (current) => {
    const ledger = current ?? emptyLedger();
    const next = step(ledger);
    if (typeof next === 'string') {
      result = { ok: false, failed: next };
      return current;
    }
    const failed = check(ledger);
    if (failed !== undefined) {
      result = { ok: false, failed };
      return current;
    }
    result = { ok: true, value: next.value };
    return next.ledger === ledger ? current : OrchLedger.parse(next.ledger);
  });
  return result;
}

/** The index of the latest claim of `item`, or the first failed of `generation`, `ended` and `session` (skipped when undefined). */
function latestClaim(ledger: OrchLedger, item: string, generation: number, session: string | undefined): number | string {
  const index = ledger.claims.findLastIndex((c) => c.item === item);
  const claim = ledger.claims[index];
  if (claim?.generation !== generation) return 'generation';
  if (claim.ended) return 'ended';
  return session !== undefined && claim.session !== session ? 'session' : index;
}

/** The ledger with the claim at `index` replaced by `value`. */
const withClaim = (ledger: OrchLedger, index: number, value: OrchClaim) => ({ ledger: { ...ledger, claims: ledger.claims.map((c, i) => (i === index ? value : c)) }, value });

/** Records a claim of `item` at 1 plus the claims of the item already recorded, when `check` passes on the stored ledger (spec R18). */
export function recordClaim(file: string, claim: Pick<OrchClaim, 'item' | 'cards' | 'session' | 'at'>, check: LedgerCheck): LedgerResult<OrchClaim> {
  return section(file, check, (ledger) => {
    const generation = 1 + ledger.claims.filter((c) => c.item === claim.item).length;
    const value: OrchClaim = { item: claim.item, cards: claim.cards, session: claim.session, at: claim.at, generation, goals: {} };
    return { ledger: { ...ledger, claims: [...ledger.claims, value] }, value };
  });
}

/** Binds `card` to `goal` in the latest claim of `item`, held by `session` at `generation` (spec R23, R41); a binding already recorded writes nothing. */
export function bindClaim(file: string, bind: { item: string; card: string; goal: string; generation: number; session: string }, check: LedgerCheck): LedgerResult<OrchClaim> {
  return section(file, check, (ledger) => {
    const index = latestClaim(ledger, bind.item, bind.generation, bind.session);
    if (typeof index === 'string') return index;
    const claim = ledger.claims[index]!;
    if (!claim.cards.includes(bind.card)) return 'member';
    const bound = claim.goals[bind.card];
    if (bound !== undefined) return bound === bind.goal ? { ledger, value: claim } : 'bound';
    return withClaim(ledger, index, { ...claim, goals: { ...claim.goals, [bind.card]: bind.goal } });
  });
}

/** Ends the latest claim of `item` at `generation`, by its session, or by any session with a `force` reason (spec R25). */
export function releaseClaim(file: string, release: { item: string; generation: number; session: string; at: string; force?: string }, check: LedgerCheck): LedgerResult<OrchClaim> {
  return section(file, check, (ledger) => {
    const index = latestClaim(ledger, release.item, release.generation, release.force === undefined ? release.session : undefined);
    if (typeof index === 'string') return index;
    if (release.force !== undefined && !/\S/.test(release.force)) return 'reason';
    const ended = { at: release.at, by: release.session, cause: 'release' as const, ...(release.force === undefined ? {} : { reason: release.force }) };
    return withClaim(ledger, index, { ...ledger.claims[index]!, ended });
  });
}

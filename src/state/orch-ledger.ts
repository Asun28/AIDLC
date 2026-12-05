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

/** One section: `check` runs on the ledger read, and a failed check returns the record as read, so nothing is written. */
function section<T>(file: string, check: LedgerCheck, change: (ledger: OrchLedger) => { ledger: OrchLedger; value: T }): LedgerResult<T> {
  let result!: LedgerResult<T>;
  updateJson(file, OrchLedger, (current) => {
    const ledger = current ?? emptyLedger();
    const failed = check(ledger);
    if (failed !== undefined) {
      result = { ok: false, failed };
      return current;
    }
    const next = change(ledger);
    result = { ok: true, value: next.value };
    return next.ledger;
  });
  return result;
}

/** Records a claim of `item` at 1 plus the claims of the item already recorded, when `check` passes on the stored ledger (spec R18). */
export function recordClaim(file: string, claim: Pick<OrchClaim, 'item' | 'cards' | 'session' | 'at'>, check: LedgerCheck): LedgerResult<OrchClaim> {
  return section(file, check, (ledger) => {
    const generation = 1 + ledger.claims.filter((c) => c.item === claim.item).length;
    const value: OrchClaim = { item: claim.item, cards: claim.cards, session: claim.session, at: claim.at, generation, goals: {} };
    return { ledger: { ...ledger, claims: [...ledger.claims, value] }, value };
  });
}

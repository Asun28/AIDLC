/**
 * The orch ledger record `STATE/orch/ledger.json` (spec R16): the claims, holds, verdicts and unholds of `aidlc orch`.
 * Each change is one `updateJson` section under `<file>.lock`. The lock is a leaf: the section takes no other lock,
 * and its callers start it holding none. The caller passes the session and the time.
 */
import path from 'node:path';
import { OrchLedger, type OrchClaim, type OrchHold, type OrchUnhold, type OrchVerdict } from '../core/types.ts';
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
 * One section: `step` runs on the ledger read and returns the name of its failed condition, or the function that makes the next ledger
 * and the value; `check` runs only after `step` passes, and that function only after `check` passes, so a `session` given as a getter
 * and only recorded is read for an admitted change alone. A failure, or a next ledger that is the one read, writes nothing. The next ledger
 * is parsed with `OrchLedger` before the write, so a record the schema refuses throws and is never written (spec R16).
 */
function section<T>(file: string, check: LedgerCheck, step: (ledger: OrchLedger) => string | (() => { ledger: OrchLedger; value: T })): LedgerResult<T> {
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
    const { ledger: changed, value } = next();
    result = { ok: true, value };
    return changed === ledger ? current : OrchLedger.parse(changed);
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
  return section(file, check, (ledger) => () => {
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
    if (bound !== undefined) return bound === bind.goal ? () => ({ ledger, value: claim }) : 'bound';
    return () => withClaim(ledger, index, { ...claim, goals: { ...claim.goals, [bind.card]: bind.goal } });
  });
}

/** Ends the latest claim of `item` at `generation`, by its session, or by any session with a `force` reason (spec R25). */
export function releaseClaim(file: string, release: { item: string; generation: number; session: string; at: string; force?: string }, check: LedgerCheck): LedgerResult<OrchClaim> {
  return section(file, check, (ledger) => {
    const index = latestClaim(ledger, release.item, release.generation, release.force === undefined ? release.session : undefined);
    if (typeof index === 'string') return index;
    if (release.force !== undefined && !/\S/.test(release.force)) return 'reason';
    return () => withClaim(ledger, index, { ...ledger.claims[index]!, ended: { at: release.at, by: release.session, cause: 'release', ...(release.force === undefined ? {} : { reason: release.force }) } });
  });
}

/** The ledger with a hold on each card of `hold.cards` that has none, and the latest claim of `hold.item` ended by `cause` when it has no end (spec R26, R32). */
function withHolds(ledger: OrchLedger, hold: { item: string; cards: string[]; reason: string; session: string; at: string }, cause: 'hold' | 'disagree'): { ledger: OrchLedger; value: OrchHold[] } {
  const value = hold.cards.filter((card) => !ledger.holds.some((h) => h.card === card)).map((card) => ({ card, item: hold.item, reason: hold.reason, by: hold.session, at: hold.at }));
  const index = ledger.claims.findLastIndex((c) => c.item === hold.item);
  const claim = ledger.claims[index];
  const claims = claim === undefined || claim.ended ? ledger.claims : withClaim(ledger, index, { ...claim, ended: { at: hold.at, by: hold.session, cause, reason: hold.reason } }).ledger.claims;
  if (value.length === 0 && claims === ledger.claims) return { ledger, value };
  return { ledger: { ...ledger, claims, holds: [...ledger.holds, ...value] }, value };
}

/** Holds each card of `cards` that has no hold and ends the latest claim of `item`, when `check` passes; returns the holds added (spec R26). */
export function holdItem(file: string, hold: { item: string; cards: string[]; reason: string; session: string; at: string }, check: LedgerCheck): LedgerResult<OrchHold[]> {
  return section(file, check, (ledger) => () => withHolds(ledger, { ...hold }, 'hold'));
}

/** Removes the hold of `card` and records the unhold; a card with no hold fails `not-held` before `check` (spec R27). */
export function unholdCard(file: string, unhold: { card: string; reason: string; session: string; at: string }, check: LedgerCheck): LedgerResult<OrchUnhold> {
  return section(file, check, (ledger) => {
    if (!ledger.holds.some((h) => h.card === unhold.card)) return 'not-held';
    return () => {
      const value = { card: unhold.card, reason: unhold.reason, by: unhold.session, at: unhold.at };
      return { ledger: { ...ledger, holds: ledger.holds.filter((h) => h.card !== unhold.card), unholds: [...ledger.unholds, value] }, value };
    };
  });
}

/** The verdict of `item` at the generation of its latest claim, live or ended, or undefined (spec R35). */
export function latestVerdict(ledger: OrchLedger, item: string): OrchVerdict | undefined {
  const claim = ledger.claims.findLast((c) => c.item === item);
  return claim && ledger.verdicts.find((v) => v.item === item && v.generation === claim.generation);
}

/**
 * Records the verdict on the latest claim of `item` at `generation`, held live by `session`, when `check` passes (spec R31); a
 * disagreement also holds the cards of the claim and ends it (R32). A verdict stored for that generation is returned first,
 * with no write and no claim condition or check (R35 before R37).
 */
export function recordVerdict(file: string, verdict: { item: string; generation: number; verdict: OrchVerdict['verdict']; reason: string; session: string; at: string }, check: LedgerCheck): LedgerResult<OrchVerdict> {
  let replay = false;
  return section(file, (ledger) => (replay ? undefined : check(ledger)), (ledger) => {
    const stored = latestVerdict(ledger, verdict.item);
    if (stored?.generation === verdict.generation) { replay = true; return () => ({ ledger, value: stored }); }
    const index = latestClaim(ledger, verdict.item, verdict.generation, verdict.session);
    if (typeof index === 'string') return index;
    const value = { item: verdict.item, generation: verdict.generation, verdict: verdict.verdict, reason: verdict.reason, by: verdict.session, at: verdict.at };
    const next = { ...ledger, verdicts: [...ledger.verdicts, value] };
    return () => ({ ledger: verdict.verdict === 'disagree' ? withHolds(next, { ...verdict, cards: ledger.claims[index]!.cards }, 'disagree').ledger : next, value });
  });
}

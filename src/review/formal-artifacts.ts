// The files a formal review (R3) leaves under a card's `.review/` directory: the stem rule of an invocation, the names of
// its reservation, result envelope and failure marker, the card's canonical verdict, the write of a retained record, the
// writes of the canonical verdict and the result envelope, the read of an R3 JSON file, and the check of a result envelope
// against its review invocation.
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseVerdict, type FindingSnapshot } from '../core/review-policy.ts';
import { PreReviewOutcome, RunStatus, type Card, type ReviewInvocation, type Verdict } from '../core/types.ts';
import { atomicWriteJson } from '../state/store.ts';
import type { PanelResult } from './pre-review.ts';

/** The file stem of the n-th formal review invocation of a card: `<card>.r3.<n>.<8 hex>`. */
export function formalStem(cardId: string, n: number): string {
  return `${cardId}.r3.${n}.${randomUUID().slice(0, 8)}`;
}

/** The reservation retained at dispatch: what the reviewer receives. */
export function reservationPath(reviewDir: string, stem: string): string {
  return path.join(reviewDir, `${stem}.reservation.json`);
}

/** The result envelope of the invocation, written atomically once the reviewer answered. */
function resultPath(reviewDir: string, stem: string): string {
  return path.join(reviewDir, `${stem}.result.json`);
}

/** The failure marker of a dispatch that failed before the reviewer ran. */
export function failedMarkerPath(reviewDir: string, stem: string): string {
  return path.join(reviewDir, `${stem}.failed.json`);
}

/** The canonical verdict document of the card, which the ship paths read. */
export function canonicalPath(reviewDir: string, cardId: string): string {
  return path.join(reviewDir, `${cardId}.json`);
}

/** Write a retained record as two-space indented JSON with a final newline, keys in their insertion order. */
export function writeRetainedJson(file: string, record: Record<string, unknown>): void {
  writeFileSync(file, JSON.stringify(record, null, 2) + '\n', 'utf8');
}

/**
 * The canonical verdict document the ship paths read (`.review/<card>.json`), written atomically and naming the decision
 * it publishes; an advisory block is published as a consistent pass with every finding under `advisory`.
 */
export function publishCanonical(card: Card, reviewDir: string, verdict: Verdict, advisoryBlock: boolean, invocationId: string, hash: string | undefined, reviewer: string): void {
  const canonical = advisoryBlock
    ? { ...verdict, verdict: 'pass' as const, reasons: [], axes: { spec: { verdict: 'pass' as const, reasons: [] }, standards: { verdict: 'pass' as const, reasons: [] } }, advisory: [...new Set([...verdict.reasons, ...(verdict.axes?.spec?.reasons ?? []), ...(verdict.axes?.standards?.reasons ?? [])])] }
    : verdict;
  atomicWriteJson(canonicalPath(reviewDir, card.id), { ...canonical, reviewer, invocationId, policy_hash: hash });
}

/** The 17 fields of a formal result that its envelope is written from (the card runner's `FormalResult` carries them). */
export interface EnvelopeSource {
  invocationId: string;
  fileStem: string;
  reviewDir: string;
  candidateSha: string;
  candidateDigest: string;
  changedPaths?: string[];
  seen: Record<string, FindingSnapshot>;
  policyHash?: string;
  deltaPaths?: string[];
  at: string;
  verdict?: Verdict;
  advisory: string[];
  verdictRef?: string;
  logRef?: string;
  durationMs: number;
  receiptSha256: string;
  holdUntil?: string;
}

/** The result envelope of a formal review, written atomically, naming the pool request it was admitted under. */
export function publishEnvelope(r: EnvelopeSource, key: string, seq: number, outcome: PanelResult['outcome'], runStatus: PanelResult['runStatus'], reasons: string[], retryAfterMs: number | undefined): void {
  // The verdict the decision was classified from travels inside the envelope: a recovery classifies from it alone.
  atomicWriteJson(resultPath(r.reviewDir, r.fileStem), { invocationId: r.invocationId, candidateSha: r.candidateSha, candidateDigest: r.candidateDigest, at: r.at, key, seq, outcome, runStatus, reasons, retryAfterMs, holdUntil: r.holdUntil, advisory: r.advisory, verdict: r.verdict, verdictRef: r.verdictRef, logRef: r.logRef, durationMs: r.durationMs, receiptSha256: r.receiptSha256, changedPaths: r.changedPaths, seen: r.seen, policyHash: r.policyHash, deltaPaths: r.deltaPaths });
}

/** The parsed JSON of an R3 file as it is; `undefined` when the file is missing or its read or parse throws. */
export function readJsonDoc(file: string): Record<string, unknown> | undefined {
  try {
    return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The result envelope as published, when it is complete, bound to this reservation and consistent with itself; undefined
 * otherwise. Bound: the invocation, the candidate digest and the candidate sha the reservation pinned. Complete: the pool
 * request key the review was admitted under and the snapshot the reviewer received. Consistent: an outcome and a run
 * status of their enums that agree (a decision ran to success, a no-verdict or a hold did not), and a decided outcome
 * carrying the verdict it was classified from, that verdict agreeing with it, a non-decided one carrying none.
 */
function completeEnvelope(doc: Record<string, unknown> | undefined, pending: ReviewInvocation): { outcome: PanelResult['outcome']; runStatus: PanelResult['runStatus']; reasons: string[]; at: string; retryAfterMs?: number; holdUntil?: string; advisory: string[]; durationMs: number; receiptSha256: string; changedPaths?: string[]; seen: Record<string, FindingSnapshot>; key: string; seq?: number; verdict?: Verdict; policyHash?: string; deltaPaths?: string[] } | undefined {
  if (!doc) return undefined;
  const outcome = doc['outcome'];
  const runStatus = doc['runStatus'];
  const at = doc['at'];
  const key = doc['key'];
  const seen = doc['seen'];
  if (doc['invocationId'] !== pending.invocationId) return undefined;
  if (doc['candidateDigest'] !== pending.candidateDigest) return undefined;
  if (doc['candidateSha'] !== (pending.candidateSha ?? pending.candidateDigest)) return undefined;
  if (typeof key !== 'string' || !key) return undefined;
  if (typeof seen !== 'object' || seen === null || Array.isArray(seen)) return undefined;
  // The hash the envelope names must be the reservation's: a recovered result never claims another applied policy; an
  // envelope from before the field names none and recovers under the reserved hash.
  const policyHash = typeof doc['policyHash'] === 'string' ? doc['policyHash'] : undefined;
  if (policyHash !== undefined && pending.policyHash !== undefined && policyHash !== pending.policyHash) return undefined;
  if (typeof outcome !== 'string' || !PreReviewOutcome.options.includes(outcome as PreReviewOutcome)) return undefined;
  if (typeof runStatus !== 'string' || !RunStatus.options.includes(runStatus as RunStatus) || typeof at !== 'string' || !Array.isArray(doc['reasons'])) return undefined;
  const decided = outcome === 'pass' || outcome === 'block';
  if (decided ? runStatus !== 'success' : runStatus === 'success') return undefined;
  // A decided outcome carries the verdict it was classified from, and that verdict agrees with it; a non-decided outcome
  // carries none. Anything else is an inconsistent artifact, never a decision.
  const verdict = doc['verdict'] !== undefined ? parseVerdict(doc['verdict']) : undefined;
  if (decided) {
    if (!verdict || verdict.verdict !== outcome) return undefined;
  } else if (doc['verdict'] !== undefined) return undefined;
  return {
    verdict,
    outcome: outcome as PanelResult['outcome'],
    runStatus: runStatus as PanelResult['runStatus'],
    reasons: (doc['reasons'] as unknown[]).filter((r): r is string => typeof r === 'string'),
    at,
    retryAfterMs: typeof doc['retryAfterMs'] === 'number' ? doc['retryAfterMs'] : undefined,
    holdUntil: typeof doc['holdUntil'] === 'string' ? doc['holdUntil'] : undefined,
    advisory: Array.isArray(doc['advisory']) ? (doc['advisory'] as unknown[]).filter((r): r is string => typeof r === 'string') : [],
    durationMs: typeof doc['durationMs'] === 'number' ? doc['durationMs'] : 0,
    receiptSha256: typeof doc['receiptSha256'] === 'string' ? doc['receiptSha256'] : '',
    changedPaths: Array.isArray(doc['changedPaths']) ? (doc['changedPaths'] as unknown[]).filter((r): r is string => typeof r === 'string') : undefined,
    seen: seen as Record<string, FindingSnapshot>,
    key,
    seq: typeof doc['seq'] === 'number' ? doc['seq'] : undefined,
    policyHash,
    deltaPaths: Array.isArray(doc['deltaPaths']) ? (doc['deltaPaths'] as unknown[]).filter((r): r is string => typeof r === 'string') : undefined,
  };
}

/** The result envelope `<stem>.result.json` of a review directory, when `completeEnvelope` accepts it for the review invocation; undefined otherwise. */
export function readCompleteEnvelope(reviewDir: string, stem: string, pending: ReviewInvocation): ReturnType<typeof completeEnvelope> {
  return completeEnvelope(readJsonDoc(resultPath(reviewDir, stem)), pending);
}

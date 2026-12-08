// The files a formal review (R3) leaves under a card's `.review/` directory: the stem rule of an invocation, the names of
// its reservation, result envelope and failure marker, the card's canonical verdict, the write of a retained record, the
// writes of the canonical verdict and the result envelope, and the read of an R3 JSON file.
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { FindingSnapshot } from '../core/review-policy.ts';
import type { Card, Verdict } from '../core/types.ts';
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
export function resultPath(reviewDir: string, stem: string): string {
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

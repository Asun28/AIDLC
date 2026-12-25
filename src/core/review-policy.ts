/**
 * Review policy (plan v5 §5 "Build, review and retries", R20-R25).
 *
 * - Substantive allowance: an initial decision plus one subsequent decision for a repaired
 *   candidate. With a command reviewer (cards T1-EFF-R3-PROGRESS, T0-R3-STOP-DISPUTED) a block
 *   from decision 2 on is STOP/review only when it re-raises a finding the author disputed, or as
 *   the fourth decision (MAX_R3_DECISIONS); any other block gets another repair round. A
 *   ship-path reviewer keeps the second-block stop. A required review beyond the allowance is
 *   STOP/review.
 * - Missing / malformed / stale verdicts never pass. Initial dispatch plus one retry total
 *   across script and driver; the script's internal retry consumes it.
 * - Verified quota / admission holds are WAIT, not a code defect and not a decision.
 * - Deduplicate by invocation identity, not by verdict file count. The installed script's
 *   own counter is tracked separately and never rewritten.
 * - An introduced defect must be fixed within scope or reverted; never deferred as a nit.
 */
import { createHash } from 'node:crypto';
import { detectQuotaHold, quotaOutput } from './parse-guard.ts';
import { credentialKind, DisputeKind, FINDING_CLASS_MAX, FINDING_CLASS_PATTERN, MAX_NO_VERDICT_RETRIES, MAX_R3_DECISIONS, MAX_SUBSTANTIVE_REVIEW_DECISIONS, RunStatus, type CardRun, type PreReviewOutcome, type ProjectTier, type FindingDisposition, type FindingRuling, type FindingSeverity, type FindingStage, type ReviewFinding, type ReviewInvocation, type ReviewLedger, type Verdict } from './types.ts';

export type ReviewOutcomeClass = 'pass' | 'block-defect' | 'block-advisory' | 'no-verdict' | 'quota-hold' | 'routed-skip';

export interface ClassifiedVerdict {
  outcome: ReviewOutcomeClass;
  /** True only when a spec-axis block should stop the ship (Tier S with spec block, or required gate block). */
  mergeBlocking: boolean;
  runStatus: Verdict['run_status'];
  reasons: string[];
  stale: boolean;
}

export interface ClassifyOptions {
  /** HEAD sha of the candidate that was supposed to be reviewed. */
  candidateSha?: string;
  /** Project tier of the card; only Tier S spec blocks are merge-blocking in advisory mode. */
  tier?: ProjectTier;
  /** ReviewGate 'required' makes every block merge-blocking. */
  gateRequired?: boolean;
  /** The receipt of the reviewer process, read for a verified quota hold by the stream rule of `quotaOutput`. */
  receipt?: { exitCode: number | null; stdout: string; stderr: string };
}

/**
 * A verdict document as the readers of a verdict file or of a reviewer's output take it. `parseVerdict` drops a
 * `run_status` member outside its five values, and a verdict without one reads as a review that completed; here such
 * a member is kept as `malformed`, so a status no reader knows is never success. A document without the member is
 * read as `parseVerdict` reads it.
 */
export function parseVerdictDocument(raw: unknown): Verdict | undefined {
  const verdict = parseVerdict(raw);
  if (!verdict || verdict.run_status !== undefined) return verdict;
  return Object.hasOwn(raw as object, 'run_status') ? { ...verdict, run_status: 'malformed' } : verdict;
}

/** Parse a raw verdict document. Returns undefined when it does not satisfy the enforced field. */
export function parseVerdict(raw: unknown): Verdict | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const v = raw as Record<string, unknown>;
  if (v['verdict'] !== 'pass' && v['verdict'] !== 'block') return undefined; // case-sensitive enum, like the scaffold
  const reasons = Array.isArray(v['reasons']) ? v['reasons'].filter((r): r is string => typeof r === 'string') : [];
  const out: Verdict = { verdict: v['verdict'], reasons };
  if (typeof v['sha'] === 'string') out.sha = v['sha'];
  if (typeof v['branch'] === 'string') out.branch = v['branch'];
  if (typeof v['run_status'] === 'string' && RunStatus.safeParse(v['run_status']).success) {
    out.run_status = v['run_status'] as Verdict['run_status'];
  }
  const axes = v['axes'];
  if (axes && typeof axes === 'object') {
    const a = axes as Record<string, unknown>;
    const pick = (k: string) => {
      const ax = a[k];
      if (!ax || typeof ax !== 'object') return undefined;
      const av = (ax as Record<string, unknown>)['verdict'];
      if (av !== 'pass' && av !== 'block') return undefined;
      const ar = (ax as Record<string, unknown>)['reasons'];
      return { verdict: av as 'pass' | 'block', reasons: Array.isArray(ar) ? ar.filter((r): r is string => typeof r === 'string') : [] };
    };
    out.axes = { spec: pick('spec'), standards: pick('standards') };
  }
  const rs = v['routed_skip'];
  if (rs && typeof rs === 'object') {
    const r = rs as Record<string, unknown>;
    out.routed_skip = {
      predicate: String(r['predicate'] ?? ''),
      reason: String(r['reason'] ?? ''),
      changed_paths: Array.isArray(r['changed_paths']) ? r['changed_paths'].map(String) : [],
    };
  }
  return out;
}

export function classifyVerdict(verdict: Verdict | undefined, options: ClassifyOptions = {}): ClassifiedVerdict {
  const quota = detectQuotaHold(options.receipt && quotaOutput(options.receipt));
  const held = `via ${quota.via}: ${quota.evidence}`;
  if (!verdict) {
    if (quota.hold) return { outcome: 'quota-hold', mergeBlocking: false, runStatus: 'tool_error', reasons: ['verified reviewer admission/quota hold', held], stale: false };
    return { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: ['missing or malformed verdict; never pass'], stale: false };
  }
  const stale = Boolean(options.candidateSha && verdict.sha && verdict.sha !== options.candidateSha);
  if (stale) return { outcome: 'no-verdict', mergeBlocking: false, runStatus: verdict.run_status ?? 'no_output', reasons: ['stale verdict sha'], stale: true };
  if (verdict.run_status && verdict.run_status !== 'success') return { outcome: quota.hold ? 'quota-hold' : 'no-verdict', mergeBlocking: false, runStatus: verdict.run_status, reasons: quota.hold ? [...verdict.reasons, held] : verdict.reasons, stale: false };
  if (verdict.routed_skip && verdict.verdict === 'pass') return { outcome: 'routed-skip', mergeBlocking: false, runStatus: 'success', reasons: [verdict.routed_skip.reason], stale: false };
  if (verdict.verdict === 'pass') return { outcome: 'pass', mergeBlocking: false, runStatus: 'success', reasons: [], stale: false };
  const specBlock = verdict.axes?.spec?.verdict === 'block' || (!verdict.axes && verdict.verdict === 'block');
  const mergeBlocking = Boolean(options.gateRequired) || (specBlock && (options.tier === undefined || options.tier === 'S'));
  return {
    outcome: mergeBlocking ? 'block-defect' : 'block-advisory',
    mergeBlocking,
    runStatus: 'success',
    reasons: verdict.reasons,
    stale: false,
  };
}

/** A copy of an R3 verdict bound to the candidate and card: an absent or empty sha and an absent branch take theirs, and the run status is the reviewer run's. With no sha in either, the copy has no sha key. */
export function bindVerdict(verdict: Verdict, candidateSha: string | undefined, cardId: string, runStatus: RunStatus): Verdict {
  const bound: Verdict = { ...verdict, sha: verdict.sha || candidateSha, branch: verdict.branch ?? cardId, run_status: runStatus };
  if (bound.sha === undefined) delete bound.sha;
  return bound;
}

/** The no-verdict of an R3 verdict bound to another branch than the card's; `undefined` when the branch is the card's. */
export function staleBranchVerdict(verdict: Verdict, cardId: string): ClassifiedVerdict | undefined {
  if (verdict.branch === cardId) return undefined;
  return { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: [`stale verdict branch ${verdict.branch}`], stale: true };
}

/** The stale no-verdict of a bound R3 verdict: another sha is stale on its sha and its branch is not read; else another branch is stale on its branch. */
export function staleVerdict(verdict: Verdict, candidateSha: string, cardId: string): ClassifiedVerdict | undefined {
  const sha = classifyVerdict(verdict, { candidateSha });
  return sha.stale ? sha : staleBranchVerdict(verdict, cardId);
}

export type LedgerDecision =
  | { action: 'proceed-merge' }
  | { action: 'review-fix'; remainingDecisions: number }
  | { action: 'retry-review'; retriesLeft: number }
  | { action: 'wait-quota'; retryAfterMs?: number }
  | { action: 'stop-review'; detail: string };

/**
 * Record one reviewer invocation outcome in the ledger and decide the next action. `repeated` is a command reviewer's
 * list of the findings this decision re-raises (`repeatedFindings`, card T1-EFF-R3-PROGRESS); absent for a ship-path
 * reviewer and a base-sync decision, which keep the second-block stop. `admitted` is the decision count a continuation admits
 * (`admittedDecisions`, card T1-CONTINUE-CORE): a command reviewer's block compares with it in place of MAX_R3_DECISIONS.
 */
export function recordReviewOutcome(
  ledger: ReviewLedger,
  invocation: Omit<ReviewInvocation, 'outcome' | 'runStatus'>,
  classified: ClassifiedVerdict,
  verdict: Verdict | undefined,
  scriptCounterDelta = 0,
  repeated?: string[],
  admitted?: number,
): { ledger: ReviewLedger; decision: LedgerDecision } {
  const record: ReviewInvocation = {
    ...invocation,
    outcome:
      classified.outcome === 'pass' || classified.outcome === 'routed-skip'
        ? 'pass'
        : classified.outcome === 'block-defect' || classified.outcome === 'block-advisory'
          ? 'block'
          : classified.outcome === 'quota-hold'
            ? 'quota-hold'
            : 'no-verdict',
    runStatus: classified.runStatus,
  };
  const existing = ledger.invocations.find((i) => i.invocationId === invocation.invocationId);
  if (existing) {
    // Duplicate by invocation identity: idempotent replay; a recorded stop is returned as it was recorded. A replay whose outcome
    // or merge-blocking flag differs from its record is refused: nothing is recorded and it never proceeds (issue 1230).
    if (existing.stopReview) return { ledger, decision: { action: 'stop-review', detail: existing.stopReview } };
    if (existing.outcome !== record.outcome || (existing.mergeBlocking !== undefined && existing.mergeBlocking !== classified.mergeBlocking)) {
      return { ledger, decision: { action: 'stop-review', detail: `conflicting replay of review invocation ${existing.invocationId}: it reports ${classified.outcome}; its record holds ${existing.outcome}${existing.mergeBlocking ? ' (merge-blocking)' : ''}` } };
    }
    return { ledger, decision: decideFromLedger(ledger, classified, repeated, invocation.decision, admitted) };
  }
  const next: ReviewLedger = {
    ...ledger,
    invocations: [...ledger.invocations, record],
    scriptCounter: ledger.scriptCounter + scriptCounterDelta,
    lastVerdict: verdict ?? ledger.lastVerdict,
  };
  // A fresh pass for a candidate that already passed (CI rerun on the same digest) is the same decision, not a new one.
  const repeatedPass = record.outcome === 'pass' && ledger.invocations.some((i) => i.candidateDigest === invocation.candidateDigest && i.outcome === 'pass');
  const substantive = !repeatedPass && (classified.outcome === 'pass' || classified.outcome === 'block-defect' || classified.outcome === 'block-advisory');
  if (substantive) {
    next.substantiveDecisions = ledger.substantiveDecisions + 1;
    if (classified.outcome === 'block-defect') next.substantiveBlocks = ledger.substantiveBlocks + 1;
  }
  if (classified.outcome === 'no-verdict') next.noVerdictRetriesUsed = ledger.noVerdictRetriesUsed + 1;
  const decision = decideFromLedger(next, classified, repeated, record.decision, admitted);
  // A stopping decision records its detail, so a commit that only lands as history (a newer candidate superseded it) still
  // stops the card with that detail at the next assessment, and admission refuses another decision (card T1-EFF-R3-PROGRESS-2).
  if (decision.action === 'stop-review') {
    const stopReview = decision.detail;
    next.invocations = next.invocations.map((i) => (i === record ? { ...record, stopReview } : i));
  }
  return { ledger: next, decision };
}

/**
 * The review allowance of a card run is spent: an unlifted recorded stop, or the reviewer mode's counters at their limits.
 * `admitted` is `admittedDecisions(run.continuations)` (card T0-REVIEW-EXHAUSTED-CORE).
 */
export function reviewExhausted(run: Pick<CardRun, 'review' | 'state'>, commandReviewer: boolean, admitted: number | undefined): boolean {
  if (run.review.invocations.some((i) => i.stopReview && !i.stopLifted)) return true;
  const { substantiveBlocks: blocks, substantiveDecisions: decisions, noVerdictRetriesUsed: retries } = run.review;
  const fixing = run.state === 'REVIEW_FIX' && blocks > 0;
  if (commandReviewer) return retries > MAX_NO_VERDICT_RETRIES || (fixing && decisions >= (admitted ?? MAX_R3_DECISIONS));
  return blocks >= MAX_SUBSTANTIVE_REVIEW_DECISIONS || retries > MAX_NO_VERDICT_RETRIES || (fixing && decisions >= MAX_SUBSTANTIVE_REVIEW_DECISIONS);
}

/**
 * The decision a ship-path reviewer's standing invocation gives again when the same artifact is replayed: the rule of a fresh
 * recording applied to the stored ledger, with nothing recorded (card T0-SHIP-REPLAY-DECISION).
 */
export function decideStanding(ledger: ReviewLedger, classified: ClassifiedVerdict): LedgerDecision {
  return decideFromLedger(ledger, classified);
}

const ORDINALS = ['first', 'second', 'third', 'fourth'];
const ordinal = (n: number): string => ORDINALS[n - 1] ?? `${n}th`;

function decideFromLedger(ledger: ReviewLedger, classified: ClassifiedVerdict, repeated?: string[], dispatched?: number, admitted?: number): LedgerDecision {
  switch (classified.outcome) {
    case 'pass':
    case 'routed-skip':
    case 'block-advisory':
      return { action: 'proceed-merge' };
    case 'quota-hold':
      return { action: 'wait-quota' };
    case 'no-verdict': {
      // The first no-verdict counts as the dispatch; one retry total across script and driver.
      const retriesLeft = MAX_NO_VERDICT_RETRIES + 1 - ledger.noVerdictRetriesUsed;
      if (retriesLeft > 0) return { action: 'retry-review', retriesLeft };
      return { action: 'stop-review', detail: 'no verdict after initial dispatch plus one retry; preserve raw evidence' };
    }
    case 'block-defect': {
      if (repeated) {
        // A command reviewer (cards T1-EFF-R3-PROGRESS, T0-R3-STOP-DISPUTED): from decision 2 on, a re-raised finding the
        // author disputed is the maker/checker deadlock and stops for a ruling; any other block gets another repair round, up
        // to the fourth decision. The repeat is judged at the decision number the reviewer was dispatched with and the cap at
        // the decisions recorded (card T1-EFF-R3-PROGRESS-2).
        if ((dispatched ?? ledger.substantiveDecisions) >= 2 && repeated.length) {
          return { action: 'stop-review', detail: `${ordinal(ledger.substantiveBlocks)} substantive block re-raised unresolved finding(s) ${repeated.join(', ')}` };
        }
        // A continuation's admitted count replaces the cap in both directions (card T1-CONTINUE-CORE).
        const cap = admitted ?? MAX_R3_DECISIONS;
        if (ledger.substantiveDecisions >= cap) {
          const allowance = admitted === undefined ? `the ${MAX_R3_DECISIONS}-decision allowance for repairs` : `the continuation's admitted count of ${admitted} decisions`;
          return { action: 'stop-review', detail: `${ordinal(ledger.substantiveDecisions)} decision blocked: ${allowance} is used` };
        }
        return { action: 'review-fix', remainingDecisions: cap - ledger.substantiveDecisions };
      }
      if (ledger.substantiveBlocks >= MAX_SUBSTANTIVE_REVIEW_DECISIONS) return { action: 'stop-review', detail: 'second substantive block' };
      if (ledger.substantiveDecisions >= MAX_SUBSTANTIVE_REVIEW_DECISIONS) {
        return { action: 'stop-review', detail: 'a further required review exceeds the two-decision allowance' };
      }
      return { action: 'review-fix', remainingDecisions: MAX_SUBSTANTIVE_REVIEW_DECISIONS - ledger.substantiveDecisions };
    }
    default:
      return { action: 'stop-review', detail: 'unclassified review outcome' };
  }
}

/** Dedupe key for shared review admission (MS3); the ship's request adds the stage `ship`, which no formal request has (card T0-SHIP-REQUEST-STAGE). */
export function reviewRequestKey(parts: { repository: string; candidateDigest: string; base: string; policyVersion: string; reviewer: string; stage?: string }): string {
  return [parts.repository, parts.candidateDigest, parts.base, parts.policyVersion, parts.reviewer, ...(parts.stage ? [parts.stage] : [])].map((p) => p.trim().toLowerCase()).join('|');
}

const R3_PREFIX = 'r3:';
/** The R3 invocation id of a reservation file stem: `r3:<stem>`. */
export function r3InvocationId(stem: string): string { return `${R3_PREFIX}${stem}`; }
/** The reservation file stem of an R3 invocation id, or undefined for an id without the `r3:` prefix. */
export function r3Stem(invocationId: string): string | undefined { return invocationId.startsWith(R3_PREFIX) ? invocationId.slice(R3_PREFIX.length) : undefined; }
/** The evidence id of the R3 decision of a reservation file stem: `r3-<stem>`. */
export function r3EvidenceId(stem: string): string { return `r3-${stem}`; }
/** The R2 reservation id, also the round's file stem: `<card>.pre.<cycle>.<round>.<attempt>.<nonce>`. */
export function preReviewReservationId(cardId: string, cycle: number, round: number, attempt: number, nonce: string): string { return `${cardId}.pre.${cycle}.${round}.${attempt}.${nonce}`; }
/** The attempt part of an R2 reservation id (its second-to-last part), or undefined for an id without a dot. */
export function preReviewAttempt(reservationId: string | undefined): string | undefined { return reservationId?.split('.').at(-2); }
/** The evidence id of an R2 round: `pre-review-<cycle>-<round>-<attempt>`. */
export function preReviewEvidenceId(cycle: number, round: number, attempt: number | string): string { return `pre-review-${cycle}-${round}-${attempt}`; }

/** A finding disposition marker stable across replays (used for idempotent issue creation). */
export function findingMarker(cardId: string, prNumber: number | undefined, sha: string, reason: string): string {
  const slug = reason
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return `aidlc-finding:${cardId}:${prNumber ?? 'nopr'}:${sha.slice(0, 12)}:${slug}`;
}

export interface FollowupFinding {
  /** The id of the recorded finding; absent on an advisory reason no finding repeats. */
  id?: string;
  text: string;
}

/**
 * The follow-up findings of a card run (card T1-REVIEW-FOLLOWUP-CORE), in this order: the advisory reasons of its formal
 * invocations that decided, its advisory formal findings, and its findings deferred by a ruling that names no issue. Entries
 * with the same trimmed text are one, at the first position with the first id any of them has; blank texts are left out.
 */
export function followupFindings(run: Pick<CardRun, 'review' | 'findings'>): FollowupFinding[] {
  const byText = new Map<string, FollowupFinding>();
  const add = (reason: string, id?: string): void => {
    const text = reason.trim();
    if (!text) return;
    const entry = byText.get(text) ?? { text };
    if (id !== undefined && entry.id === undefined) entry.id = id;
    byText.set(text, entry);
  };
  for (const i of run.review.invocations) if (i.outcome === 'pass' || i.outcome === 'block') for (const reason of i.advisory ?? []) add(reason);
  for (const f of run.findings) if (f.stage === 'formal' && f.advisory === true) add(f.reason, f.id);
  for (const f of run.findings) if (f.ruling?.decision === 'deferred' && f.ruling.issue === undefined) add(f.reason, f.id);
  return [...byText.values()];
}

/**
 * The body of the follow-up issue of a card (card T1-REVIEW-FOLLOWUP-CORE). A reviewer wrote the texts, so each is kept to one
 * list item on one line, with a zero-width space after an `@` that would mention a name; the marker is the last line. A text
 * with a match under `credentialKind` is withheld: its line names the pattern, and the card run record keeps the text
 * (card T0-FOLLOWUP-SECRET-CHECK).
 */
export function followupIssueBody(cardId: string, prNumber: number | undefined, sha: string, findings: readonly FollowupFinding[], marker: string): string {
  const oneLine = (text: string): string => text.replace(/\s+/g, ' ').replace(/@(?=[A-Za-z0-9])/g, '@\u200B');
  const items = findings.map((f) => {
    const kind = credentialKind(f.text);
    const text = kind === undefined ? oneLine(f.text) : `text withheld (credential pattern: ${kind}); the card run record holds it.`;
    return `- ${f.id === undefined ? '' : `${f.id}: `}${text}`;
  });
  return [`Review follow-ups of card ${cardId}, PR ${prNumber === undefined ? 'none' : `#${prNumber}`}, candidate ${sha}.`, '', ...items, '', marker, ''].join('\n');
}

// ---------------------------------------------------------------------------
// Review findings: identity, dispositions, re-raises (T1-REVIEW-FINDINGS)
// ---------------------------------------------------------------------------

/** `re:F<n>` (a space after the colon is accepted) anywhere in a reason names the prior finding it re-raises. */
const FINDING_REFERENCE = /\bre:\s?(F\d+)\b/i;

/** `@ <path>[:line[-line]]`: the path is any run of non-space characters (dot-leading and non-ASCII included) up to an optional `:line`. */
export const FINDING_LOCATION = /@\s*([^\s@:]+)(?::(\d+)(?:-(\d+))?)?/u;

export function findingReference(reason: string): string | undefined {
  const m = FINDING_REFERENCE.exec(reason);
  return m ? m[1]!.toUpperCase() : undefined;
}

/** The changed file a reason cites, normalised to posix separators without a leading `./`. */
export function findingLocation(reason: string): string | undefined {
  const m = FINDING_LOCATION.exec(reason);
  if (!m) return undefined;
  const file = m[1]!.replace(/\\/g, '/').replace(/^\.\//, '');
  return /[\p{L}\p{N}]/u.test(file) ? file : undefined;
}

/** The location a reason cites: the file of `findingLocation` and the digit strings of the first location's `:n` or `:n-m` as written. */
export function findingCitation(reason: string): { file: string; from: string | undefined; to: string | undefined } | undefined {
  const file = findingLocation(reason), m = FINDING_LOCATION.exec(reason);
  return file && m ? { file, from: m[2], to: m[3] } : undefined;
}

/**
 * A reason tagged `[question]` or `[suggestion]` is advisory in both stages: never a block, whatever else it carries (R10). The
 * tag counts only where the output contract puts it: opening the reason (after the axis tag if any), or opening the text after
 * the `@ <file:line>:` location. A path or prose that merely contains the bracket text is no tag, so a cited block is never
 * downgraded by its wording. One severity tag (`[P0]`, `[P1]`, `[P2]`) may open the reason or follow the axis tag, in the
 * position `findingSeverity` reads (white space required after the axis tag), and stand before the rest (card
 * T1-REVIEW-SEVERITY); `[standards][P2] [suggestion]` is no tag, as on main.
 */
export const ADVISORY_TAG = /^\s*(?:(?:\[(?:spec|standards)\]\s+)?\[P[012]\]\s*|\[(?:spec|standards)\]\s*)?(?:[^@\n]*?@\s*[^\s@:]+(?::\d+(?:-\d+)?)?\s*:\s*)?\[(?:question|suggestion)\]/i;

/** A severity tag opening a reason, or directly after its axis tag and white space (card T1-REVIEW-SEVERITY). */
const SEVERITY_TAG = /^\s*(?:\[(?:spec|standards)\]\s+)?\[(P[012])\]/i;

/**
 * The severity a block reason states (card T1-REVIEW-SEVERITY): the `[P0]`, `[P1]` or `[P2]` tag in its position, in any
 * case; a reason without one, or with one elsewhere, is P1. Recorded and counted only: no gate, allowance or verdict reads it.
 */
export function findingSeverity(reason: string): FindingSeverity {
  return (SEVERITY_TAG.exec(reason)?.[1]?.toUpperCase() as FindingSeverity | undefined) ?? 'P1';
}

/** `(class: <slug>)` anywhere in a reason, the keyword in any case with at most one space after the colon; the first group decides. */
export const FINDING_CLASS_TAG = /\(class: ?([^)]*)\)/i;

/** True when a reason opens with the `[spec]` axis tag, in any case and after any leading space. */
export function specAxisReason(reason: string): boolean {
  return /^\s*\[spec\]/i.test(reason);
}

/** The defect class a reason names (card T1-REVIEW-CLASS-SWEEP); a malformed slug names none, and a `[question]` or `[suggestion]` reason carries none. */
export function findingClass(reason: string): string | undefined {
  if (ADVISORY_TAG.test(reason)) return undefined;
  const slug = FINDING_CLASS_TAG.exec(reason)?.[1];
  return slug !== undefined && slug.length <= FINDING_CLASS_MAX && FINDING_CLASS_PATTERN.test(slug) ? slug : undefined;
}

/** The opening axis tag and severity tag a reason may carry, in the positions `findingSeverity` reads them, or an axis tag alone. */
const LEADING_TAGS = /^\s*(?:(?:\[(?:spec|standards)\]\s+)?\[P[012]\]|\[(?:spec|standards)\])/i;
/** The most lines of a cited range an identity reads, from its first line. */
const IDENTITY_MAX_LINES = 40;

/**
 * The identity of a finding (card T1-FINDING-IDENTITY): the first 16 hex characters of sha256 over `<file>\n<category>\n<text>`.
 * `file` is `findingLocation`; the range is the `:n` or `:n-m` of the same location, cut to 40 lines from `n`; `category` is
 * `findingClass`, else the leading number of the text between the opening tags and the location (the dimension), else empty;
 * `text` is the lines `readLines` returns, each trimmed with inner white space collapsed, blank lines dropped. Undefined
 * without a file, a line, readable lines or text. Recorded and counted only: `re:F<n>` stays the only link between findings.
 */
export function findingIdentity(reason: string, readLines: (file: string, from: number, to: number) => string[] | undefined): string | undefined {
  const c = findingCitation(reason), file = c?.file;
  if (!file || c?.from === undefined) return undefined;
  const from = Number(c.from), to = Math.min(Number(c.to ?? c.from), from + IDENTITY_MAX_LINES - 1);
  const lines = readLines(file, from, to);
  if (!lines) return undefined;
  const text = lines.map((l) => l.trim().replace(/\s+/g, ' ')).filter((l) => l.length > 0).join('\n');
  if (!text) return undefined;
  const category = findingClass(reason) ?? findingDimension(reason) ?? '';
  return createHash('sha256').update(`${file}\n${category}\n${text}`).digest('hex').slice(0, 16);
}

/**
 * The dimension a reason names (card T0-REVIEW-AREA-TABLE): the leading digit string of the text between the opening tags
 * (`LEADING_TAGS`) and the first location, or the end of the reason; undefined otherwise. Kept as written: `06` keeps its identity.
 */
export function findingDimension(reason: string): string | undefined {
  const head = reason.slice(0, FINDING_LOCATION.exec(reason)?.index);
  return /^\s*(\d+)/.exec(head.slice(LEADING_TAGS.exec(head)?.[0].length ?? 0))?.[1];
}

/** One area of the `## Review areas` section of REVIEW.md: its name and the dimensions that report under it. */
export interface ReviewArea { name: string; dimensions: readonly number[] }

/** The seven review areas of REVIEW.md in its order; `tests/core/review-policy.test.ts` holds this table equal to both copies. */
export const REVIEW_AREAS: readonly ReviewArea[] = [
  { name: 'Security and data privacy', dimensions: [2] },
  { name: 'Code quality and maintainability', dimensions: [8, 16] },
  { name: 'Architecture and system design', dimensions: [3, 13, 15] },
  { name: 'Testing and verification', dimensions: [6, 11] },
  { name: 'Performance and scalability', dimensions: [18] },
  { name: 'Reliability and observability', dimensions: [9, 10, 12, 17, 19] },
  { name: 'PR hygiene and documentation (including scope)', dimensions: [1, 4, 5, 7, 14] },
];

/** The area of a reason without a dimension, or with one no area holds. */
export const UNCLASSIFIED_AREA = 'unclassified';

/** The name of the area whose dimensions hold the base-10 number of `findingDimension`, else `unclassified`. */
export function findingArea(reason: string): string {
  const n = Number(findingDimension(reason)); // a digit string reads in base 10; no digit string reads as NaN, which no area holds
  return REVIEW_AREAS.find((a) => a.dimensions.includes(n))?.name ?? UNCLASSIFIED_AREA;
}

/** The reasons of a decision by area: the seven areas in order, then `unclassified`, each with its reasons in the order given. */
export function areaReport(reasons: readonly string[]): { area: string; reasons: string[] }[] {
  return [...REVIEW_AREAS.map((a) => a.name), UNCLASSIFIED_AREA].map((area) => ({ area, reasons: reasons.filter((r) => findingArea(r) === area) }));
}

/** The `file:line` a reason cites: the normalised file of `findingLocation` with the line range the reason gives. */
function findingSite(reason: string): string | undefined {
  const c = findingCitation(reason);
  return c && c.file + (c.from === undefined ? '' : `:${c.from}`) + (c.to === undefined ? '' : `-${c.to}`);
}

/** One defect class of a block: the ids of its open findings and the sites they cite. */
export interface BlockClass {
  class: string;
  ids: string[];
  sites: string[];
}

/**
 * The classes of a block's findings (`findingsOfBlock`), in first-raised order: each open finding with a class adds its id
 * and every site its raising and re-raise reasons cite, once each. A disputed, resolved, advisory (never a merge bar) or
 * class-less finding adds nothing.
 */
export function blockClasses(findings: ReviewFinding[]): BlockClass[] {
  const out: BlockClass[] = [];
  for (const f of findings) {
    if (!f.class || f.advisory || f.disposition === 'disputed' || f.resolvedAt) continue;
    let entry = out.find((c) => c.class === f.class);
    if (!entry) out.push((entry = { class: f.class, ids: [], sites: [] }));
    entry.ids.push(f.id);
    for (const reason of [f.reason, ...f.reraised.map((r) => r.reason)]) {
      const site = findingSite(reason);
      if (site && !entry.sites.includes(site)) entry.sites.push(site);
    }
  }
  return out;
}

/** The text a formal repair narration appends for the classes of its block (R11); empty for a block without a class. */
export function classRepairText(classes: BlockClass[]): string {
  if (!classes.length) return '';
  const list = classes.map((c) => `${c.class} (${c.ids.join(', ')}${c.sites.length ? ` at ${c.sites.join(', ')}` : ''})`).join('; ');
  return ` Defect classes of this block: ${list}. Fix every site of each class inside the card's allow_paths, not only the cited lines; leave a site outside allow_paths unchanged and dispute a re-raise that cites one.`;
}

export interface RecordFindingsInput {
  stage: FindingStage;
  cycle?: number;
  round: number;
  candidateSha?: string;
  at: string;
  /** A decided outcome (pass or block) resolves the stage's open findings the round did not re-raise; anything else records nothing. */
  outcome: PreReviewOutcome;
  /** The cited block reasons, as the aggregated verdict carries them (a panel tags each with ` (<perspective>)`). */
  reasons: string[];
  /** Panel angle names: a trailing `(<name>)` on a reason is the angle that raised it. */
  perspectives?: string[];
  /** The block was advisory (never a merge bar): its findings are recorded and marked, the ship proceeds. */
  advisory?: boolean;
  /**
   * The findings as the reviewer received them at dispatch (id -> disposition, dispute count, revision). A
   * re-raise answered the dispute the snapshot showed; a finding absent from the snapshot was raised after
   * dispatch and is never resolved by this round; a finding whose revision moved after dispatch keeps that
   * later change (the round neither resets nor resolves it). Absent = the current findings are the snapshot;
   * an empty object = the reviewer received no findings (a ship-path reviewer).
   */
  seen?: Record<string, FindingSnapshot>;
  /** The angle that wrote each reason, from the structured panel result; takes precedence over a trailing `(<angle>)` tag. */
  perspectiveByReason?: Record<string, string>;
  /** The identity of each reason (`findingIdentity`, card T1-FINDING-IDENTITY), set on the finding the reason creates; a re-raise keeps the finding's own. */
  identities?: Record<string, string>;
  /** Paths of the delta since the candidate the stage last reviewed (empty when the candidate is unchanged); absent on a first round. A new finding citing a file outside it is a first-round miss. */
  deltaPaths?: string[];
}

/** One finding as a reviewer received it at dispatch. */
export interface FindingSnapshot {
  disposition: FindingDisposition;
  disputes: number;
  revision: number;
  resolved: boolean;
}

/** Every finding of the run as a reviewer receives it, resolved ones included (a re-raise may reopen them). */
export function snapshotFindings(findings: ReviewFinding[]): Record<string, FindingSnapshot> {
  return Object.fromEntries(findings.map((f) => [f.id, { disposition: f.disposition, disputes: f.disputes.length, revision: f.revision, resolved: Boolean(f.resolvedAt) }]));
}

/** Ordering of rounds within a stage: pre-review rounds by (cycle, round), formal decisions by number. */
function roundKey(stage: FindingStage, cycle: number | undefined, round: number): number {
  return stage === 'pre' ? (cycle ?? 0) * 1_000_000 + round : round;
}

/** The latest round of `stage` that raised or re-raised the finding. */
function lastRoundOf(f: ReviewFinding, stage: FindingStage): number {
  const keys = [...(f.stage === stage ? [roundKey(stage, f.cycle, f.round)] : []), ...f.reraised.filter((r) => r.stage === stage).map((r) => roundKey(stage, r.cycle, r.round))];
  return keys.length ? Math.max(...keys) : -1;
}

export interface RecordFindingsResult {
  findings: ReviewFinding[];
  /** Ids of the new findings, in reason order. */
  raised: string[];
  /** Ids of the prior findings this round re-raised. */
  reraised: string[];
  /** Ids resolved by this round (same stage, open or disputed, not re-raised). */
  resolved: string[];
}

const nextFindingId = (findings: ReviewFinding[]): string => `F${findings.reduce((n, f) => Math.max(n, Number(f.id.slice(1)) || 0), 0) + 1}`;

/**
 * Record the findings of one round or decision. Each cited reason without a known `re:F<n>` reference
 * becomes a new finding; a reason that references a prior finding is a re-raise of it (the finding
 * returns to open unless it changed after dispatch; the dispute history stays). A decided round resolves
 * the stage's other open or disputed findings it received, unchanged since. Rounds without a verdict
 * change nothing.
 */
export function recordFindings(findings: ReviewFinding[], input: RecordFindingsInput): RecordFindingsResult {
  if (input.outcome !== 'pass' && input.outcome !== 'block') return { findings, raised: [], reraised: [], resolved: [] };
  // References resolve against the findings the reviewer received (the dispatched snapshot), never against ids this
  // round allocates nor against findings added while it was in flight.
  const seen = input.seen ?? snapshotFindings(findings);
  const known = new Set(Object.keys(seen).filter((id) => findings.some((f) => f.id === id)));
  // A finding whose revision moved after dispatch (a dispute recorded or withdrawn, another round's re-raise) keeps that change: this round never saw it.
  const changedSince = (f: ReviewFinding) => !(f.id in seen) || seen[f.id]!.revision !== f.revision;
  const perspectiveOf = (reason: string) => input.perspectiveByReason?.[reason] ?? input.perspectives?.find((p) => reason.trimEnd().endsWith(`(${p})`));
  const thisRound = roundKey(input.stage, input.cycle, input.round);
  let next = findings.map((f) => ({ ...f }));
  const raised: string[] = [];
  const reraised: string[] = [];
  for (const reason of input.reasons) {
    const ref = findingReference(reason);
    if (ref && known.has(ref)) {
      const before = findings.find((f) => f.id === ref)!;
      const prior = next.find((f) => f.id === ref)!;
      if (!reraised.includes(prior.id)) reraised.push(prior.id);
      // Every re-raise reason is kept with its angle; the dispute it answered is the one the dispatched snapshot showed.
      const received = seen[prior.id];
      prior.reraised = [...prior.reraised, { stage: input.stage, cycle: input.cycle, round: input.round, candidateSha: input.candidateSha, at: input.at, reason, perspective: perspectiveOf(reason), answeredDispute: received?.disposition === 'disputed' && received.disputes > 0 ? received.disputes - 1 : undefined, sawDisputes: received?.disputes ?? 0 }];
      // A re-raise reopens the finding (a resolved one included) unless it changed after dispatch.
      if (!changedSince(before)) {
        prior.disposition = 'open';
        prior.resolvedAt = undefined;
      }
      prior.revision = before.revision + 1;
      // A tagged re-raise names the class of a finding that has none; an existing class is never replaced.
      const cls = findingClass(reason);
      if (cls && !prior.class) prior.class = cls;
      continue;
    }
    const id = nextFindingId(next);
    const finding: ReviewFinding = { id, stage: input.stage, cycle: input.cycle, round: input.round, perspective: perspectiveOf(reason), reason, file: findingLocation(reason), severity: findingSeverity(reason), candidateSha: input.candidateSha, raisedAt: input.at, disposition: 'open', disputes: [], reraised: [], revision: 0 };
    const cls = findingClass(reason);
    if (cls) finding.class = cls;
    const identity = input.identities?.[reason];
    if (identity) finding.identity = identity;
    if (input.advisory) finding.advisory = true;
    if (input.deltaPaths && (!finding.file || !input.deltaPaths.includes(finding.file))) finding.outsideDelta = true;
    next = [...next, finding];
    raised.push(id);
  }
  const resolved: string[] = [];
  for (const f of next) {
    // The stage owns a finding it raised or re-raised: an R2 finding re-raised by R3 decision 1 is R3's to resolve at decision 2.
    const ofStage = f.stage === input.stage || f.reraised.some((r) => r.stage === input.stage);
    if (!ofStage || f.resolvedAt || raised.includes(f.id) || reraised.includes(f.id)) continue;
    const before = findings.find((x) => x.id === f.id)!;
    // Only a finding the reviewer received, unchanged since, and raised or re-raised in a strictly earlier round of the stage is resolved.
    if (changedSince(before) || lastRoundOf(before, input.stage) >= thisRound) continue;
    f.resolvedAt = input.at;
    f.revision = before.revision + 1;
    resolved.push(f.id);
  }
  return { findings: next, raised, reraised, resolved };
}

/**
 * The findings a re-raise repeats, fixed at dispatch from the record locked at reservation (cards T1-EFF-R3-PROGRESS-2,
 * T0-R3-STOP-DISPUTED): the findings the reviewer received that carry a dispute in that snapshot, whatever their disposition
 * since. Re-raising one is the repeat that stops R3 for a ruling, the maker/checker deadlock: the author said no and the
 * reviewer said it again. An undisputed re-raise is a repair that missed a site, so it gets a repair round. Nothing recorded
 * after the dispatch changes the set.
 */
export function heldFindings(findings: ReviewFinding[], seen: Record<string, FindingSnapshot>): string[] {
  return findings.filter((f) => (seen[f.id]?.disputes ?? 0) > 0).map((f) => f.id);
}

/**
 * The findings the R3 decision before `decision` raised or re-raised. They reach the `decision` prompt even after an R2 pass
 * resolved them, so a re-raise can cite them (cards T1-EFF-R3-PROGRESS-2, T0-R3-STOP-DISPUTED); this alone does not hold them.
 */
export function previousDecisionFindings(findings: ReviewFinding[], decision: number): string[] {
  return findings
    .filter((f) => {
      const last = Math.max(f.stage === 'formal' ? f.round : 0, ...f.reraised.filter((r) => r.stage === 'formal').map((r) => r.round));
      return last > 0 && last >= decision - 1;
    })
    .map((f) => f.id);
}

/** The held findings a decision's cited reasons re-raise (`re:F<n>`, resolved as `recordFindings` resolves it), once each, in reason order. */
export function repeatedFindings(reasons: string[], held: string[]): string[] {
  const out: string[] = [];
  for (const reason of reasons) {
    const ref = findingReference(reason);
    if (ref && held.includes(ref) && !out.includes(ref)) out.push(ref);
  }
  return out;
}

const findingOrThrow = (findings: ReviewFinding[], id: string): ReviewFinding => {
  const f = findings.find((x) => x.id === id.toUpperCase());
  if (!f) throw new Error(`no finding ${id} on this card run (aidlc review findings <card> lists them)`);
  return f;
};

/**
 * Whether a re-raise recorded since the latest dispute came from a round that received every dispute of the finding
 * so far (`afterReraises` on the dispute marks where those re-raises start). A later re-raise from a round that
 * received none, completing late, never revokes it.
 */
function receivedEveryDispute(f: ReviewFinding): boolean {
  const since = f.disputes.at(-1)?.afterReraises ?? 0;
  return f.reraised.slice(since).some((r) => (r.sawDisputes ?? (r.answeredDispute !== undefined ? r.answeredDispute + 1 : 0)) >= f.disputes.length);
}

/** Rounds of mutual non-acceptance: distinct disputes a reviewer received and answered with a re-raise (a withdrawn dispute never reached a reviewer). */
export function nonAcceptanceRounds(f: ReviewFinding): number {
  return new Set(f.reraised.map((r) => r.answeredDispute).filter((i): i is number => i !== undefined)).size;
}

/** Findings disputed twice and re-raised twice: two rounds of mutual non-acceptance, a human ruling. */
export function deadlockedFindings(findings: ReviewFinding[]): ReviewFinding[] {
  return findings.filter((f) => nonAcceptanceRounds(f) >= 2);
}

/** Findings re-raised after a dispute at least once. */
export function contestedFindings(findings: ReviewFinding[]): ReviewFinding[] {
  return findings.filter((f) => nonAcceptanceRounds(f) >= 1);
}

const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** One sentence naming the deadlocked findings, empty when there are none. */
export function describeDeadlock(findings: ReviewFinding[]): string {
  const dead = deadlockedFindings(findings);
  if (!dead.length) return '';
  return `deadlock: ${dead.map((f) => `${f.id} (${JSON.stringify(f.reason)}) disputed ${times(nonAcceptanceRounds(f))} and re-raised ${times(nonAcceptanceRounds(f))}`).join('; ')}; human ruling needed`;
}

/** One sentence naming the findings re-raised after a dispute, empty when there are none. */
export function describeContested(findings: ReviewFinding[]): string {
  const contested = contestedFindings(findings);
  if (!contested.length) return '';
  return contested.map((f) => `${f.id} re-raised after the author's dispute (${JSON.stringify(f.reason)})`).join('; ');
}

/**
 * The author disputes an open finding with a note. A second dispute needs a re-raise in between; a
 * finding disputed twice and re-raised twice is a deadlock that only a human ruling settles.
 */
export function disputeFinding(findings: ReviewFinding[], id: string, note: string, at: string, kind: DisputeKind = 'wrong'): ReviewFinding[] {
  const f = findingOrThrow(findings, id);
  if (!note.trim()) throw new Error(`a dispute needs a note: why ${f.id} does not hold`);
  if (f.resolvedAt) throw new Error(`${f.id} is resolved (no later round re-raised it); nothing to dispute`);
  if (f.disposition === 'disputed') throw new Error(`${f.id} is already disputed; wait for the next round to answer it`);
  if (nonAcceptanceRounds(f) >= 2) throw new Error(`${f.id} was disputed twice and re-raised twice: a human ruling is needed, not a third dispute`);
  // One dispute per re-raise that received the previous one, a withdrawn dispute included: the next dispute waits for a
  // reviewer who received every dispute so far to re-raise the finding. A re-raise by a round dispatched before the
  // dispute received none of it and opens no second dispute.
  if (f.disputes.length && !receivedEveryDispute(f)) throw new Error(`${f.id} was already disputed since the last re-raise that received it (a withdrawn dispute counts); a second dispute needs a re-raise in between`);
  return findings.map((x) => (x.id === f.id ? { ...x, disposition: 'disputed' as const, disputes: [...x.disputes, { at, note: note.trim(), afterReraises: x.reraised.length, kind }], revision: x.revision + 1 } : x));
}

/** The `--kind` of a dispute (card T1-REVIEW-RESPONSES): `wrong` when absent; any other value than the three kinds throws. */
export function parseDisputeKind(value: string | undefined): DisputeKind {
  if (value === undefined) return 'wrong';
  const parsed = DisputeKind.safeParse(value);
  if (!parsed.success) throw new Error(`unknown dispute kind '${value}': --kind is one of ${DisputeKind.options.join(', ')}`);
  return parsed.data;
}

/** The response a dispute records; a dispute recorded before card T1-REVIEW-RESPONSES has no kind and reads as `wrong`. */
export function disputeKindOf(dispute: { kind?: DisputeKind } | undefined): DisputeKind {
  return dispute?.kind ?? 'wrong';
}

/** The author withdraws a dispute: the finding returns to open; the note stays in the history. */
export function acceptFinding(findings: ReviewFinding[], id: string): ReviewFinding[] {
  const f = findingOrThrow(findings, id);
  if (f.resolvedAt) throw new Error(`${f.id} is resolved (no later round re-raised it); nothing to withdraw`);
  if (f.disposition !== 'disputed') throw new Error(`${f.id} is not disputed; nothing to withdraw`);
  return findings.map((x) => (x.id === f.id ? { ...x, disposition: 'open' as const, revision: x.revision + 1 } : x));
}

/** The findings a pre-review round raised or re-raised (rounds are numbered per cycle). */
export function findingsOfRound(findings: ReviewFinding[], round: { stage: FindingStage; cycle?: number; round: number }): ReviewFinding[] {
  const inRound = (stage: FindingStage, cycle: number | undefined, n: number) => stage === round.stage && n === round.round && (stage === 'formal' || (cycle ?? 0) === (round.cycle ?? 0));
  return findings.filter((f) => inRound(f.stage, f.cycle, f.round) || f.reraised.some((r) => inRound(r.stage, r.cycle, r.round)));
}

/** The findings a stage raised or re-raised on one candidate; the formal stage is keyed this way, never by a run-wide decision counter. */
export function findingsOfCandidate(findings: ReviewFinding[], stage: FindingStage, candidateSha: string): ReviewFinding[] {
  return findings.filter((f) => (f.stage === stage && f.candidateSha === candidateSha) || f.reraised.some((r) => r.stage === stage && r.candidateSha === candidateSha));
}

/** The flags of `aidlc review rule` as a ruling without its time (card T1-REVIEW-RULE-2, R1); each refusal names the flag. */
export function parseRuling(o: { reject?: boolean; defer?: boolean; by?: string; reason?: string; issue?: string }): Omit<FindingRuling, 'at'> {
  if (Boolean(o.reject) === Boolean(o.defer)) throw new Error('a ruling takes exactly one of --reject and --defer');
  if (!o.by?.trim()) throw new Error('--by is blank: name who rules');
  if (!o.reason?.trim()) throw new Error('--reason is blank: say why');
  if (o.issue !== undefined && !o.defer) throw new Error('--issue is given only with --defer');
  if (o.issue !== undefined && !(/^\d+$/.test(o.issue) && Number(o.issue) > 0 && Number.isSafeInteger(Number(o.issue)))) throw new Error('--issue is digits only, above 0');
  return { by: o.by.trim(), decision: o.defer ? 'deferred' : 'rejected', reason: o.reason.trim(), ...(o.issue !== undefined ? { issue: Number(o.issue) } : {}) };
}

/**
 * The owner rules on a finding of the R3 decision that stopped the card (card T1-REVIEW-RULE-2, R2): the latest formal invocation
 * with `stopReview`. Each condition that does not hold throws; only the finding's `ruling` and `revision` change, its disposition stays.
 * A finding that holds a ruling throws too, unless the given ruling has its decision and issue and every merge-blocking finding of
 * that decision holds a ruling: then `run.findings` is returned unchanged.
 */
export function ruleFinding(run: Pick<CardRun, 'state' | 'stop' | 'review' | 'candidate' | 'findings'>, id: string, ruling: FindingRuling): ReviewFinding[] {
  if (run.state !== 'STOP' || run.stop?.reason !== 'review') throw new Error(`the card run ${run.state === 'STOP' ? `is stopped for ${run.stop?.reason ?? 'no recorded reason'}` : `is in ${run.state}`}, not stopped for review: a ruling needs a card that R3 stopped`);
  const stopping = stoppingDecision(run.review);
  if (!stopping) throw new Error('no R3 decision of the run carries stopReview that no ruling has lifted: this stop for review has no finding to rule on');
  if (run.candidate?.digest !== stopping.candidateDigest) throw new Error(`the run's candidate digest ${run.candidate?.digest ?? '(none)'} is not that of the stopping decision (${stopping.candidateDigest})`);
  const f = findingOrThrow(run.findings, id);
  if (!stopping.candidateSha || !findingsOfCandidate(run.findings, 'formal', stopping.candidateSha).includes(f)) throw new Error(`${f.id} is not a finding the stopping decision raised or re-raised`);
  if (f.advisory) throw new Error(`${f.id} is advisory: it blocks no merge and takes no ruling`);
  if (f.resolvedAt) throw new Error(`${f.id} is resolved (no later decision re-raised it); nothing to rule on`);
  if (f.ruling) {
    // Issue 906: the recorded ruling given again changes no finding; the caller lifts the stop when no merge-blocking finding of the decision is unruled.
    const same = f.ruling.decision === ruling.decision && f.ruling.issue === ruling.issue;
    if (!same || mergeBlockingFindings(run.findings, stopping).some((x) => !x.ruling)) throw new Error(`${f.id} is already ruled (${f.ruling.decision}${f.ruling.issue ? `, issue ${f.ruling.issue}` : ''}); a ruling is not withdrawn or changed`);
    return run.findings;
  }
  return run.findings.map((x) => (x === f ? { ...x, ruling, revision: x.revision + 1 } : x));
}

/** The decision that stops the card for a ruling: the latest invocation with `stopReview` that no ruling has lifted (`stopLifted`, card T1-REVIEW-RULE-SHIP R3). */
export function stoppingDecision(ledger: ReviewLedger): ReviewInvocation | undefined {
  return ledger.invocations.filter((i) => i.stopReview && !i.stopLifted).at(-1);
}

/** The findings of a decision that bar the merge until ruled: the ones it raised or re-raised that are neither advisory nor resolved. */
function mergeBlockingFindings(findings: ReviewFinding[], decision: ReviewInvocation): ReviewFinding[] {
  return decision.candidateSha ? findingsOfCandidate(findings, 'formal', decision.candidateSha).filter((f) => !f.advisory && !f.resolvedAt) : [];
}

/**
 * The lift (card T1-REVIEW-RULE-SHIP, R1 and R2): once `findings`, as a ruling leaves them, hold no unruled merge-blocking finding of
 * the stopping decision, the ledger with `stopLifted` on that decision and one ruled pass appended for its candidate digest and sha, with that pass and the ids of the ruled findings.
 * No counter moves. Undefined while a finding of that decision is unruled, so the stop stays.
 */
export function liftRuledStop(ledger: ReviewLedger, findings: ReviewFinding[], at: string, by: string): { review: ReviewLedger; pass: ReviewInvocation; ruled: string[] } | undefined {
  const stopping = stoppingDecision(ledger);
  const blocking = stopping ? mergeBlockingFindings(findings, stopping) : [];
  if (!stopping || !blocking.length || blocking.some((f) => !f.ruling)) return undefined;
  const pass: ReviewInvocation = { invocationId: `ruling:${stopping.invocationId}`, candidateDigest: stopping.candidateDigest, candidateSha: stopping.candidateSha, base: stopping.base, policyVersion: stopping.policyVersion, reviewer: `ruling:${by}`, requestedAt: at, outcome: 'pass', ruled: true };
  return { review: { ...ledger, invocations: [...ledger.invocations.map((i) => (i === stopping ? { ...i, stopLifted: { at, by } } : i)), pass] }, pass, ruled: blocking.map((f) => f.id) };
}

/** A pre-review round (cycle + round) or the formal decisions on one candidate. */
export type BlockSelector = { stage: 'pre'; cycle?: number; round: number } | { stage: 'formal'; candidateSha: string };

/** The findings a block raised or re-raised, by selector. */
export function findingsOfBlock(findings: ReviewFinding[], block: BlockSelector): ReviewFinding[] {
  return block.stage === 'pre' ? findingsOfRound(findings, block) : findingsOfCandidate(findings, 'formal', block.candidateSha);
}

/**
 * Same-candidate rule: a candidate that a round blocked is re-reviewed unchanged only when every finding
 * of that block is disputed, so the reviewer receives new information and never the same snapshot twice.
 */
export function rerunAllowed(findings: ReviewFinding[], block: BlockSelector): { allowed: boolean; open: string[] } {
  const open = findingsOfBlock(findings, block)
    .filter((f) => f.disposition !== 'disputed' && !f.resolvedAt)
    .map((f) => f.id);
  return { allowed: open.length === 0, open };
}

/** The ledgers of a card run as a stale-write check reads them. */
export interface LedgerView {
  review: ReviewLedger;
  preReview: { rounds: Array<{ reservationId?: string; cycle: number; round: number; requestedAt: string; outcome: string }>; handoffs: Array<{ cycle: number; candidateDigest: string }> };
}

/**
 * Why a write computed from an earlier read of the run is stale: the persisted ledgers carry an entry the writer's
 * copy lacks, an entry the writer still holds as pending that was decided meanwhile (a reservation and its decision
 * share one id), a pending entry the writer holds that the persisted ledgers no longer carry (a reservation released
 * or abandoned meanwhile; a reservation is only ever created by the reservation transaction, never by a snapshot
 * write), or a decision counter the write would regress. The writer re-runs its command on the current record instead
 * of dropping, undoing, resurrecting or overwriting the entry.
 */
export function staleLedger(persisted: LedgerView, mine: LedgerView): string | undefined {
  const roundKeyOf = (r: LedgerView['preReview']['rounds'][number]) => r.reservationId ?? `${r.cycle}:${r.round}:${r.requestedAt}`;
  for (const i of persisted.review.invocations) {
    const m = mine.review.invocations.find((x) => x.invocationId === i.invocationId);
    if (!m) return `review invocation ${i.invocationId}`;
    if (i.outcome !== 'pending' && m.outcome === 'pending') return `the decision of review invocation ${i.invocationId}`;
  }
  for (const r of persisted.preReview.rounds) {
    const m = mine.preReview.rounds.find((x) => roundKeyOf(x) === roundKeyOf(r));
    if (!m) return `pre-review round ${r.cycle}/${r.round} (${roundKeyOf(r)})`;
    if (r.outcome !== 'pending' && m.outcome === 'pending') return `the outcome of pre-review round ${r.cycle}/${r.round} (${roundKeyOf(r)})`;
  }
  const handoff = persisted.preReview.handoffs.find((h) => !mine.preReview.handoffs.some((m) => m.cycle === h.cycle && m.candidateDigest === h.candidateDigest));
  if (handoff) return `residual hand-off of cycle ${handoff.cycle}`;
  const phantomInvocation = mine.review.invocations.find((m) => m.outcome === 'pending' && !persisted.review.invocations.some((i) => i.invocationId === m.invocationId));
  if (phantomInvocation) return `the release of review invocation ${phantomInvocation.invocationId}`;
  const phantomRound = mine.preReview.rounds.find((m) => m.outcome === 'pending' && !persisted.preReview.rounds.some((r) => roundKeyOf(r) === roundKeyOf(m)));
  if (phantomRound) return `the release of pre-review round ${phantomRound.cycle}/${phantomRound.round} (${roundKeyOf(phantomRound)})`;
  for (const counter of ['substantiveDecisions', 'substantiveBlocks', 'noVerdictRetriesUsed'] as const) {
    if (mine.review[counter] < persisted.review[counter]) return `review counter ${counter} (${persisted.review[counter]})`;
  }
  return undefined;
}

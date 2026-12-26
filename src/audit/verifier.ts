/**
 * Independent audit verifier (plan v5 LC12, Q12).
 *
 * Levels reported honestly:
 *  - `recorded`: a journal exists and parses.
 *  - `traceable`: the chain verifies, every mutation intent has a result or explicit UNKNOWN,
 *    delegated work carries invocation ids, and closure references resolve.
 *  - `independently-verified`: additionally the sealed manifest verifies and names a final candidate digest, retained
 *    artifacts match their digests, and every entry of a candidate-bound kind names a candidate digest, compared with the
 *    digests of its card's succeeded merges when the journal records one, otherwise with `finalCandidateDigest` only when
 *    supplied and not empty (the CLI supplies the manifest's; card T0-AUDIT-BINDING).
 *  - `BLOCKED/capability`: the host cannot provide a capture boundary for the declared
 *    model/tool inventory; the narrower observed level is reported with the exact prerequisite.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { Journal } from '../state/journal.ts';
import { CANDIDATE_BOUND_KINDS, EARLIER_CANDIDATE_KIND, fileSha256, type EvidenceStore, type Manifest } from './manifest.ts';
import type { OperationLedger } from '../coordination/reconcile.ts';
import type { GitProbe } from '../probes/git.ts';
import type { GhProbe } from '../probes/gh.ts';
import { ShippedFacts, mergeIntentOperation, operationIdOf, succeededResult, type JournalEvent } from '../core/types.ts';

export type AuditLevel = 'none' | 'recorded' | 'traceable' | 'independently-verified';

export interface AuditFinding {
  severity: 'block' | 'warn';
  code: string;
  detail: string;
}

export interface AuditReport {
  goalId: string;
  level: AuditLevel;
  claimedFullyAudited: boolean;
  fullyAuditedStatus: 'not-claimed' | 'verified' | 'BLOCKED/capability';
  prerequisite?: string;
  findings: AuditFinding[];
  journal: { events: number; head: string; ok: boolean };
  manifest?: { sealed: boolean; sealOk: boolean; entries: number };
  checkedAt: string;
}

export interface VerifierInput {
  goalId: string;
  journal: Journal;
  operations?: OperationLedger;
  evidence?: EvidenceStore;
  manifest?: Manifest;
  /** Whether the host captured model turns / tool calls for the declared inventory (existing-host prerequisite). */
  hostCaptureBoundary?: { present: boolean; detail: string };
  finalCandidateDigest?: string;
  /** The probes that re-derive the facts journaled with each merge (card T1-AUDIT-FACTS); `base` is the ref a merge must be on. */
  probes?: { git: GitProbe; gh: GhProbe; cwd: string; base: string; repository?: string };
  now: string;
}

// The merge digests of a card: the distinct candidate digests of its merge intents that have a succeeded result or
// reconciliation of the same operation and card, in the order of their first intent (card T0-AUDIT-BINDING).
export function mergeDigests(events: JournalEvent[], card: string): string[] {
  const succeeded = (operationId: string) => events.some((e) => succeededResult(e) && operationIdOf(e.data) === operationId && e.cardId === card);
  const digests: string[] = [];
  for (const e of events) {
    const operationId = mergeIntentOperation(e);
    const digest = e.data['candidateDigest'];
    if (operationId !== undefined && e.cardId === card && typeof digest === 'string' && digest && !digests.includes(digest) && succeeded(operationId)) digests.push(digest);
  }
  return digests;
}

/**
 * Why `aidlc evidence retain` refuses an entry, or undefined (card T0-RETAIN-STALE-CANDIDATE): the entry `verifyAudit` reports as
 * EVIDENCE_STALE_CANDIDATE through the merges of its card (a candidate-bound kind, one or more merge digests, a digest that is none of
 * them). An absent or empty digest or card is not checked, as in the verifier; `events` is called only for such a kind with both.
 */
export function staleCandidateRefusal(entry: { id: string; kind: string; candidateDigest?: string; cardId?: string }, events: () => JournalEvent[]): string | undefined {
  if (!CANDIDATE_BOUND_KINDS.includes(entry.kind) || !entry.candidateDigest || !entry.cardId) return undefined;
  const merged = mergeDigests(events(), entry.cardId);
  if (!merged.length || merged.includes(entry.candidateDigest)) return undefined;
  return `evidence ${entry.id} of the candidate-bound kind ${entry.kind} names candidate ${entry.candidateDigest}, and ${entry.cardId} merged ${merged.join(', ')}: aidlc audit verify blocks such an entry (EVIDENCE_STALE_CANDIDATE). Evidence of a merged candidate takes its digest as --candidate; a file of an earlier candidate takes --kind ${EARLIER_CANDIDATE_KIND}`;
}

/** The fields of a journaled ambition assessment that AMBITION_TARGET_DROPPED reads; a payload without them is unassessed (card T0-AMBITION-TARGET-DROPPED). */
const Assessed = z.object({ binding: z.object({ goalId: z.string(), generation: z.number(), revision: z.number(), requestHash: z.string() }), targets: z.array(z.object({ id: z.string(), disposition: z.string() })) });

export function verifyAudit(input: VerifierInput): AuditReport {
  const findings: AuditFinding[] = [];
  const chain = input.journal.verify();
  if (!chain.ok) for (const p of chain.problems) findings.push({ severity: 'block', code: 'JOURNAL_CHAIN', detail: `line ${p.line}: ${p.problem}` });
  const events = chain.ok ? input.journal.readAll() : [];

  // Mutation intents must have results or explicit UNKNOWN.
  if (input.operations) {
    const recorded = new Set<unknown>();
    for (const op of input.operations.list({ goalId: input.goalId })) {
      recorded.add(op.id);
      if (['intended', 'issued', 'running'].includes(op.status)) findings.push({ severity: 'block', code: 'OP_UNRESOLVED', detail: `operation ${op.id} (${op.kind}) has no result; reconcile before closing` });
      if (op.status === 'UNKNOWN') findings.push({ severity: 'warn', code: 'OP_UNKNOWN', detail: `operation ${op.id} outcome remains UNKNOWN (explicit)` });
      const intentEvent = events.find((e) => e.type === 'OPERATION_INTENT' && operationIdOf(e.data) === op.id);
      if (!intentEvent) findings.push({ severity: 'block', code: 'OP_INTENT_MISSING', detail: `operation ${op.id} has no OPERATION_INTENT journal event` });
    }
    // Each writer stores the record before it journals the intent, and the ledger is read after the journal, so an intent without a record has lost it.
    for (const id of new Set(events.filter((e) => e.type === 'OPERATION_INTENT').map((e) => operationIdOf(e.data)))) {
      if (typeof id !== 'string' || recorded.has(id)) continue;
      const status = events.findLast((e) => (e.type === 'OPERATION_RESULT' || e.type === 'OPERATION_RECONCILED') && operationIdOf(e.data) === id)?.data['status'];
      if (status === 'UNKNOWN') findings.push({ severity: 'warn', code: 'OP_UNKNOWN', detail: `operation ${id} outcome remains UNKNOWN (explicit), and its record is missing` });
      else if (!['succeeded', 'failed', 'cancelled'].includes(status as string)) findings.push({ severity: 'block', code: 'OP_RECORD_MISSING', detail: `operation ${id} has no record, and its last status in the journal is ${status == null ? 'absent' : typeof status === 'string' && status ? status : 'no text'}` });
    }
  }

  // Delegated work must carry invocation ids.
  for (const e of events) {
    if (e.type === 'CARD_DISPATCHED' && !e.data['invocationId'] && !e.data['childRef']) {
      findings.push({ severity: 'block', code: 'TRACE_MISSING', detail: `event #${e.seq} (${e.type}) lacks invocationId/childRef` });
    }
  }

  // Ambition targets (card T0-AMBITION-TARGET-DROPPED): a projection that leaves out or defers a within-scope target of the latest
  // assessed, not failed plan before it with the same binding gives one advisory warning.
  const plans = new Map<string, { seq: number; within: string[] }>();
  for (const e of events) {
    const assessed = e.type === 'CARDS_PROJECTED' || (e.type === 'PLAN_INVOKED' && e.data['failed'] !== true) ? Assessed.safeParse(e.data['assessment']).data : undefined;
    if (!assessed) continue;
    // The parse keeps the four binding fields in schema order, so equal bindings give equal keys.
    const key = JSON.stringify(assessed.binding), plan = plans.get(key);
    const within = assessed.targets.filter((t) => t.disposition === 'within-scope').map((t) => t.id);
    if (e.type === 'PLAN_INVOKED') plans.set(key, { seq: e.seq, within });
    const dropped = e.type === 'CARDS_PROJECTED' && plan ? new Set(plan.within.filter((id) => !within.includes(id))).size : 0;
    if (dropped) findings.push({ severity: 'warn', code: 'AMBITION_TARGET_DROPPED', detail: `CARDS_PROJECTED #${e.seq} drops or defers ${dropped} within-scope target(s) of PLAN_INVOKED #${plan!.seq}` });
  }

  // Terminal accounting: work counts against the latest disposition journaled before it. A user-authorised re-admission ends
  // a terminal disposition: the resume takeover (it links from an earlier generation and moves to a later one) and the
  // extension of a time stop (GOAL_STATE from STOP to CARDS in the generation of a GOAL_STOPPED for time). The same event ends
  // a stop for review only when it carries `ruling` with the card id and `by`, as the lifting `aidlc review rule` writes it
  // (card T1-REVIEW-RULE-GOAL-2); without it the event re-admits nothing after a stop for review. It ends a stop for review,
  // ci or auth when it carries `continuation` with the card id and `by` (cards T1-CONTINUE-AUDIT, T0-CONTINUE-AUTH-STOP). A lease takeover
  // re-admits nothing, and work of a generation below the highest one a resume moved to is a late wakeup of a stopped
  // generation. The chain check guarantees the events are in sequence order. A recovered attempt (`completed: true`, card
  // T0-JOURNAL-FAULT-EVENTS) counts at `startedAt`, the write that committed it, against the last disposition of its generation.
  const generationOf = (e: { generation?: number }) => e.generation ?? 0;
  const committedBefore = (e: (typeof events)[number], at: string | undefined): boolean => (e.type === 'ATTEMPT_STARTED' || e.type === 'CARD_DISPATCHED') && e.data['completed'] === true && typeof e.data['startedAt'] === 'string' && at !== undefined && Date.parse(e.data['startedAt']) < Date.parse(at);
  let terminal: (typeof events)[number] | undefined;
  let resumedGeneration: number | undefined;
  let afterTerminal = 0;
  const lastDisposition = new Map<number, string>();
  const carries = (data: Record<string, unknown>, key: 'ruling' | 'continuation'): boolean => {
    const record = data[key] as { cardId?: unknown; by?: unknown } | null | undefined;
    return typeof record === 'object' && record !== null && typeof record.cardId === 'string' && typeof record.by === 'string';
  };
  // The adoption of a card the stop names, whatever the stop reason (card T0-ADOPT-MERGE-STOPPED-GOAL): a string cardId in the
  // stop's `cards` and a positive integer pr. No MERGE_ADOPTED is required before it: a failed append leaves that event owed.
  const adopts = (stop: Record<string, unknown>, data: Record<string, unknown>): boolean => {
    const record = data['adoption'] as { cardId?: unknown; pr?: unknown } | null | undefined;
    const cards = stop['cards'];
    return typeof record === 'object' && record !== null && typeof record.cardId === 'string' && Array.isArray(cards) && cards.includes(record.cardId) && Number.isInteger(record.pr) && (record.pr as number) > 0;
  };
  const ends = (stop: Record<string, unknown>, data: Record<string, unknown>): boolean => {
    const reason = stop['reason'];
    return reason === 'time' || (reason === 'review' && carries(data, 'ruling')) || ((reason === 'review' || reason === 'ci' || reason === 'auth') && carries(data, 'continuation')) || adopts(stop, data);
  };
  for (const e of events) {
    if (e.type === 'GOAL_DONE' || e.type === 'GOAL_STOPPED') {
      terminal = e;
      lastDisposition.set(generationOf(e), e.ts);
    } else if (e.type === 'GOAL_TAKEOVER' && typeof e.data['linkedFrom'] === 'string') {
      resumedGeneration = Math.max(resumedGeneration ?? 0, generationOf(e));
      if (terminal && generationOf(e) > generationOf(terminal)) terminal = undefined;
    } else if (e.type === 'GOAL_STATE' && e.data['from'] === 'STOP' && e.data['to'] === 'CARDS' && terminal?.type === 'GOAL_STOPPED' && ends(terminal.data, e.data) && generationOf(e) === generationOf(terminal)) terminal = undefined;
    else if (['CARD_DISPATCHED', 'OPERATION_ISSUED', 'ATTEMPT_STARTED'].includes(e.type) && (terminal || (resumedGeneration !== undefined && generationOf(e) < resumedGeneration)) && !committedBefore(e, lastDisposition.get(generationOf(e)))) afterTerminal += 1;
  }
  if (afterTerminal) findings.push({ severity: 'block', code: 'WORK_AFTER_TERMINAL', detail: `${afterTerminal} mutation event(s) after terminal disposition` });

  // Merge facts (cards T1-AUDIT-FACTS and T1-AUDIT-FACTS-2). A card is shipped when a merge intent of the card has a succeeded
  // result or reconciliation; the facts are read only from the result its one writer journals (OPERATION_RESULT of the intent's
  // card and operation, status succeeded) and never from narration. Each card counts the facts git or gh answered; a shipped
  // card whose merge result carries no facts is FACT_MISSING.
  const merges = new Map<unknown, string | undefined>();
  for (const e of events) {
    const operationId = mergeIntentOperation(e);
    if (operationId !== undefined) merges.set(operationId, e.cardId);
  }
  const rederived = new Map<string, number>();
  const withFacts = new Set<string>();
  for (const e of events) {
    const card = merges.get(operationIdOf(e.data));
    if (!card || e.cardId !== card || !succeededResult(e)) continue;
    const facts = e.type === 'OPERATION_RESULT' ? ShippedFacts.safeParse(e.data).data : undefined;
    if (facts) withFacts.add(card);
    rederived.set(card, (rederived.get(card) ?? 0) + (facts ? rederive(card, facts, input.probes, findings) : 0));
  }
  for (const card of rederived.keys()) if (!withFacts.has(card)) findings.push({ severity: 'warn', code: 'FACT_MISSING', detail: `${card}: its merge result carries no facts` });
  const noFacts = [...rederived].filter(([, n]) => n === 0).map(([card]) => card);

  // 'evidence retain' writes the manifest before the event that names its id, so the stored manifest, read after the journal, lists each id that is not lost. Other writers journal no id.
  const retained = [...new Set(events.filter((e) => e.type === 'EVIDENCE_RETAINED').map((e) => e.data['id']))].filter((id) => typeof id === 'string');
  if (input.evidence && (retained.length || events.some((e) => e.type === 'MANIFEST_SEALED'))) {
    const stored = input.evidence.read();
    const lost = retained.filter((id) => !stored?.entries.some((e) => e.id === id)).map((id) => id || '""').join(', ');
    if (!stored) findings.push({ severity: 'block', code: 'MANIFEST_MISSING', detail: `the journal records ${lost ? `the retained evidence ${lost}` : 'a seal'}, and the goal has no manifest.json` });
    else if (lost) findings.push({ severity: 'block', code: 'MANIFEST_ENTRY_MISSING', detail: `the journal records retained evidence that the manifest does not list: ${lost}` });
  }

  // Manifest / artifacts.
  let manifestInfo: AuditReport['manifest'];
  if (input.manifest && input.evidence) {
    const sealOk = input.evidence.verifySeal(input.manifest);
    manifestInfo = { sealed: Boolean(input.manifest.seal), sealOk, entries: input.manifest.entries.length };
    if (!input.manifest.seal) findings.push({ severity: 'warn', code: 'MANIFEST_UNSEALED', detail: 'manifest not sealed' });
    else if (!sealOk) findings.push({ severity: 'block', code: 'MANIFEST_SEAL', detail: 'manifest seal does not verify (altered after sealing)' });
    if (input.manifest.seal && !input.manifest.finalCandidateDigest) findings.push({ severity: 'warn', code: 'MANIFEST_UNBOUND', detail: `manifest of ${input.manifest.goalId} is sealed without a final candidate digest` });
    if (input.manifest.journalHead && input.manifest.journalHead !== chain.head) {
      // Events after the seal are acceptable only when none of them is a mutation; closure bookkeeping may follow a seal.
      const sealedAt = events.find((e) => e.hash === input.manifest!.journalHead)?.seq;
      const after = sealedAt === undefined ? events : events.filter((e) => e.seq > sealedAt);
      const mutating = after.filter((e) => ['CARD_DISPATCHED', 'OPERATION_ISSUED', 'ATTEMPT_STARTED', 'REVIEW_DECIDED', 'CI_RERUN', 'RELEASE_STATE', 'CARD_RESULT'].includes(e.type));
      if (sealedAt === undefined || mutating.length) findings.push({ severity: 'block', code: 'MANIFEST_STALE', detail: sealedAt === undefined ? 'manifest journal head is not in the journal' : `${mutating.length} mutation event(s) after the seal (${mutating.map((e) => e.type).join(',')})` });
      else findings.push({ severity: 'warn', code: 'MANIFEST_TRAILING', detail: `${after.length} non-mutating event(s) after the seal` });
    }
    for (const entry of input.manifest.entries) {
      const file = path.join(input.evidence.dir, entry.path);
      if (!existsSync(file)) findings.push({ severity: 'block', code: 'ARTIFACT_MISSING', detail: `${entry.id}: ${entry.path} missing` });
      else if (fileSha256(file) !== entry.sha256) findings.push({ severity: 'block', code: 'ARTIFACT_ALTERED', detail: `${entry.id}: digest mismatch` });
      if (!CANDIDATE_BOUND_KINDS.includes(entry.kind)) continue;
      const digest = entry.candidateDigest;
      if (!digest) {
        findings.push({ severity: 'warn', code: 'EVIDENCE_UNBOUND', detail: `${entry.id} (${entry.kind}) names no candidate digest` });
        continue;
      }
      const merged = entry.cardId ? mergeDigests(events, entry.cardId) : [];
      if (merged.length && !merged.includes(digest)) {
        findings.push({ severity: 'block', code: 'EVIDENCE_STALE_CANDIDATE', detail: `${entry.id} is bound to candidate ${digest.slice(0, 12)}, ${entry.cardId} merged ${merged.map((d) => d.slice(0, 12)).join(', ')}` });
      } else if (!merged.length && input.finalCandidateDigest && digest !== input.finalCandidateDigest) {
        findings.push({ severity: 'block', code: 'EVIDENCE_STALE_CANDIDATE', detail: `${entry.id} is bound to candidate ${digest.slice(0, 12)}, final is ${input.finalCandidateDigest.slice(0, 12)}` });
      }
    }
  }

  const blocks = findings.filter((f) => f.severity === 'block');
  let level: AuditLevel = 'none';
  if (chain.events > 0) level = 'recorded';
  if (chain.events > 0 && chain.ok && !blocks.some((b) => ['OP_UNRESOLVED', 'OP_INTENT_MISSING', 'OP_RECORD_MISSING', 'TRACE_MISSING', 'WORK_AFTER_TERMINAL', 'JOURNAL_CHAIN'].includes(b.code))) level = 'traceable';
  if (level === 'traceable' && manifestInfo?.sealed && manifestInfo.sealOk && !blocks.some((b) => b.code.startsWith('ARTIFACT') || b.code.startsWith('MANIFEST') || b.code === 'EVIDENCE_STALE_CANDIDATE' || b.code === 'FACT_MISMATCH') && !findings.some((f) => f.code === 'MANIFEST_UNBOUND' || f.code === 'EVIDENCE_UNBOUND')) level = 'independently-verified';

  let fullyAuditedStatus: AuditReport['fullyAuditedStatus'] = 'not-claimed';
  let prerequisite: string | undefined;
  if (input.hostCaptureBoundary) {
    if (input.hostCaptureBoundary.present && level === 'independently-verified' && noFacts.length === 0) fullyAuditedStatus = 'verified';
    else {
      fullyAuditedStatus = 'BLOCKED/capability';
      const host = !input.hostCaptureBoundary.present ? `host capture boundary missing: ${input.hostCaptureBoundary.detail}` : level !== 'independently-verified' ? `audit level is ${level}; resolve blocking findings` : '';
      prerequisite = [host, noFacts.length ? `no re-derived fact for shipped card(s): ${noFacts.join(', ')}` : ''].filter(Boolean).join('; ');
    }
  }
  return {
    goalId: input.goalId,
    level,
    claimedFullyAudited: Boolean(input.hostCaptureBoundary),
    fullyAuditedStatus,
    prerequisite,
    findings,
    journal: { events: chain.events, head: chain.head, ok: chain.ok },
    manifest: manifestInfo,
    checkedAt: input.now,
  };
}

/**
 * Re-derives one card's merge facts from git and gh (card T1-AUDIT-FACTS) and returns how many git or gh answered: a
 * disagreement is a FACT_MISMATCH block naming the card, the fact and both values; a fact neither answers is FACT_UNVERIFIED.
 */
function rederive(card: string, facts: ShippedFacts, probes: VerifierInput['probes'], findings: AuditFinding[]): number {
  let answered = 0;
  const check = (fact: string, recorded: string, derived: string | undefined, source: 'git' | 'gh') => {
    if (derived === undefined) return void findings.push({ severity: 'warn', code: 'FACT_UNVERIFIED', detail: `${card} ${fact}: recorded ${recorded}, not re-derived (${source})` });
    answered += 1;
    if (derived !== recorded) findings.push({ severity: 'block', code: 'FACT_MISMATCH', detail: `${card} ${fact}: recorded ${recorded}, re-derived ${derived}` });
  };
  const onBase = probes?.git.contains(probes.cwd, probes.base, facts.mergeSha);
  check('mergeSha object type', 'commit', probes?.git.objectType(probes.cwd, facts.mergeSha), 'git');
  check('tree', facts.tree, probes?.git.treeOf(probes.cwd, facts.mergeSha), 'git');
  check(`mergeSha on ${probes?.base ?? 'the base'}`, 'ancestor', onBase === undefined ? undefined : onBase ? 'ancestor' : 'not an ancestor', 'git');
  let pr: Record<string, unknown> | null | undefined;
  try {
    pr = probes?.repository ? probes.gh.prFacts(probes.repository, facts.pr, probes.cwd) : undefined;
  } catch {
    pr = undefined;
  }
  // A field gh answers is one of the expected type or an explicit null ('none', a mismatch); an absent field or one of another
  // type answers nothing (R3 decision 2 F2).
  const field = (value: unknown, type: 'string' | 'number') => (value === null ? 'none' : typeof value === type ? String(value) : undefined);
  const commit = pr?.['mergeCommit'];
  check(`pr ${facts.pr} state`, 'MERGED', field(pr?.['state'], 'string'), 'gh');
  check('mergeSha', facts.mergeSha, commit === null ? 'none' : field((commit as { oid?: unknown } | undefined)?.oid, 'string'), 'gh');
  check('headSha', facts.headSha, field(pr?.['headRefOid'], 'string'), 'gh');
  check('pr', String(facts.pr), field(pr?.['number'], 'number'), 'gh');
  return answered;
}

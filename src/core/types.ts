/**
 * Core domain types and persisted schemas for the AI-native SDLC loop.
 *
 * Everything that is written to disk has a zod schema so that a stale, hand-edited or
 * partially written record is refused rather than silently trusted (plan v5 §5: "if records
 * are lost, recover verified evidence or STOP; do not invent a clean start").
 *
 * Naming follows the v5 plan: request sizes (T0-bugfix/T0/T1/T2), goal/card/release states,
 * STOP reasons, LC1 delivery targets, MS1-MS5 coordination, MA1-MA3 model policy.
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Primitive helpers
// ---------------------------------------------------------------------------

/** ISO-8601 UTC timestamp as produced by `new Date().toISOString()`. */
export const IsoTimestamp = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/, 'expected ISO-8601 UTC timestamp');
export type IsoTimestamp = z.infer<typeof IsoTimestamp>;

/** Card id as machine-checked by the scaffold: `T<stage>-<UPPER-KEBAB>`. */
export const CARD_ID_REGEX = /^T\d+-[A-Z0-9]+(-[A-Z0-9]+)*$/;
export const CardId = z.string().regex(CARD_ID_REGEX, 'card id must match ^T\\d+-[A-Z0-9]+(-[A-Z0-9]+)*$');
export type CardId = z.infer<typeof CardId>;

export const Sha256Hex = z.string().regex(/^[a-f0-9]{64}$/, 'expected lowercase sha256 hex');
export type Sha256Hex = z.infer<typeof Sha256Hex>;

// ---------------------------------------------------------------------------
// Request classification (plan §3)
// ---------------------------------------------------------------------------

export const RequestSize = z.enum(['T0-bugfix', 'T0', 'T1', 'T2']);
export type RequestSize = z.infer<typeof RequestSize>;

export const RequestKind = z.enum([
  'bugfix', // one narrow reproducible defect
  'change', // one narrow behaviour change
  'feature', // module/feature, usually 2-5 cards
  'system', // new system / major architecture
  'card-execute', // execute an existing card id
  'card-amendment', // modify an old card (text or contract)
  'issue', // qualified issue reference
  'incident', // alert / observed regression
  'release', // explicit package / staging / production request
  'migration', // explicit data migration operation
]);
export type RequestKind = z.infer<typeof RequestKind>;

/** LC1 delivery targets. Development is the default; everything else is opt-in. */
export const DeliveryTarget = z.enum(['development', 'package', 'staging', 'production', 'migration', 'operations']);
export type DeliveryTarget = z.infer<typeof DeliveryTarget>;

/** LC1: a disabled stage is `not_requested`, never PASS / FAIL / missing. */
export const StageStatus = z.enum(['not_requested', 'pending', 'pass', 'fail', 'unknown']);
export type StageStatus = z.infer<typeof StageStatus>;

export const Module = z.enum(['router', 'card-loop', 'arc', 'release', 'migrate']);
export type Module = z.infer<typeof Module>;

/** Project-level tier computed by the scaffold from allow_paths; distinct from request size. */
export const ProjectTier = z.enum(['S', '1', '0']);
export type ProjectTier = z.infer<typeof ProjectTier>;

export const RoutingResult = z.object({
  size: RequestSize,
  sizeSource: z.enum(['explicit', 'inferred']),
  kind: RequestKind,
  target: DeliveryTarget,
  targetSource: z.enum(['explicit', 'default']),
  cardCount: z.union([z.number().int().nonnegative(), z.literal('unknown')]),
  modules: z.array(Module),
  nextModule: Module,
  /** Companion skills the route calls for (tdd, diagnose, grilling, merge-conflicts); the directives carry them. */
  skills: z.array(z.string()).default([]),
  dataImpact: z.boolean(),
  impactEscalation: z.string().optional(),
  ambiguity: z.string().optional(),
  reasons: z.array(z.string()),
});
export type RoutingResult = z.infer<typeof RoutingResult>;

// ---------------------------------------------------------------------------
// States (plan §5 / §6)
// ---------------------------------------------------------------------------

export const GoalState = z.enum(['PLAN', 'CARDS', 'RUN', 'WAIT', 'VERIFY_ARC', 'DELIVER', 'CLOSE', 'DONE', 'STOP']);
export type GoalState = z.infer<typeof GoalState>;
/** A goal takes no more work when it is terminal or in DONE or STOP (card T0-GOAL-READMIT-FINISHED, issue 541). */
export const goalFinished = (goal: { terminal: boolean; state: string }): boolean =>
  goal.terminal || ['DONE', 'STOP'].includes(goal.state);

/**
 * A goal the orch, status, card-goal, claims and sweep readers count as ended: terminal, or in DONE whatever `terminal` holds
 * (issue 796). Without a `state` it is `terminal` alone. A STOP goal that is not terminal is open.
 */
export const goalEnded = (goal: { terminal: boolean; state?: string }): boolean => goal.terminal || goal.state === 'DONE';

export const CardState = z.enum(['PREPARE', 'BUILD', 'SHIP', 'REVIEW_FIX', 'WAIT', 'CLOSE', 'DONE', 'STOP']);
export type CardState = z.infer<typeof CardState>;

export const ReleaseState = z.enum([
  'PREPARE',
  'STAGE',
  'CHECKPOINT',
  'APPLY',
  'OBSERVE',
  'RECOVER',
  'CLOSE',
  'DONE',
  'WAIT',
  'STOP',
]);
export type ReleaseState = z.infer<typeof ReleaseState>;

export const StopReason = z.enum([
  'card',
  'capability',
  'scope', // Not selected as a new reason by built-in loop decisions. Accepted in caller-supplied or persisted STOP records and propagated, journaled and displayed by generic STOP handling.
  'risk',
  'frozen', // Not selected as a new reason by built-in loop decisions. Accepted in caller-supplied or persisted STOP records and propagated, journaled and displayed by generic STOP handling. GLOBAL_REASONS (src/core/stop.ts) holds it, so makeStop defaults its global to true.
  'checkpoint',
  'review',
  'tool',
  'ci',
  'auth',
  'time',
  'arc-verify',
  'release-config',
  'release-auth',
  'release-health',
  'migration', // Not selected as a new reason by built-in loop decisions. Accepted in caller-supplied or persisted STOP records and propagated, journaled and displayed by generic STOP handling.
  'rollback-auth',
  'audit',
  'ownership',
  'cancelled',
]);
export type StopReason = z.infer<typeof StopReason>;

export const StopRecord = z.object({
  reason: StopReason,
  detail: z.string(),
  nextAction: z.string(),
  /** true when the condition is a global prohibition/capture failure, false when one branch is blocked. */
  global: z.boolean(),
  at: IsoTimestamp,
  unresolvedOperations: z.array(z.string()).default([]),
  /** The stopped card runs a goal stop of `aidlc next` names, in the order of its next action; absent on every other stop (card T0-ADOPT-MERGE-STOPPED-GOAL). */
  cards: z.array(CardId).optional(),
});
export type StopRecord = z.infer<typeof StopRecord>;

// ---------------------------------------------------------------------------
// Actor / identity
// ---------------------------------------------------------------------------

export const ActorIdentity = z.object({
  session: z.string().min(1),
  pid: z.number().int().nonnegative(),
  /** Process start time; pid + start together identify a process instance. */
  processStart: IsoTimestamp,
  host: z.string().min(1),
});
export type ActorIdentity = z.infer<typeof ActorIdentity>;

// ---------------------------------------------------------------------------
// Cards (scaffold-compatible projection of the accepted plan)
// ---------------------------------------------------------------------------

export const CardStatus = z.enum(['todo', 'in-progress', 'in-review', 'merged']);
export type CardStatus = z.infer<typeof CardStatus>;

export const CardDiagnosis = z.object({
  root_cause: z.string(),
  same_class: z.string().optional(),
});

export const Card = z.object({
  id: CardId,
  title: z.string().min(1),
  status: CardStatus,
  branch: z.string().min(1),
  worktree: z.string().min(1),
  allow_paths: z.array(z.string().min(1)).min(1),
  dod_command: z.string().min(1),
  dod_exit: z.number().int().default(0),
  review_gate: z.string().optional(),
  acceptance: z.array(z.string()).default([]),
  requirements: z.array(z.string()).optional(),
  depends_on: z.array(CardId).default([]),
  parallelizable_with: z.array(CardId).default([]),
  plan_ref: z.string().optional(),
  budget: z.number().int().positive().optional(),
  tier: ProjectTier.optional(),
  sweep: z.string().optional(),
  forbid: z.array(z.string()).optional(),
  non_goals: z.array(z.string()).optional(),
  diagnosis: CardDiagnosis.optional(),
  dod_assert: z.string().optional(),
  hygiene: z.string().optional(),
  doc_sync: z.string().optional(),
  superseded_by: z.string().optional(),
  /** Who approved a `src/` card with a budget over the size limit, and why (card T0-CARD-SIZE). */
  size_exception: z.string().optional(),
  /** aidlc extension: explicit non-TDD exemption (documentation / pure config cards). */
  tdd: z.boolean().default(true),
  /** aidlc extension: shared interface definition / freeze card; runs alone before dependents. */
  freeze: z.boolean().default(false),
  /** aidlc extension: migration phase this card implements, if any. */
  migration_phase: z.enum(['expand', 'deploy', 'backfill', 'verify', 'contract']).optional(),
  /** aidlc extension: shared resources (ports, databases, builds) beyond allow_paths. */
  resources: z.array(z.string()).default([]),
});
export type Card = z.infer<typeof Card>;

// ---------------------------------------------------------------------------
// Review (scaffold verdict.schema.json compatible)
// ---------------------------------------------------------------------------

export const VerdictValue = z.enum(['pass', 'block']);
export const RunStatus = z.enum(['success', 'timeout', 'no_output', 'malformed', 'tool_error']);
export type RunStatus = z.infer<typeof RunStatus>;

const Axis = z.object({ verdict: VerdictValue, reasons: z.array(z.string()).default([]) });

/**
 * One acceptance item as a review angle accounted for it: the item number, whether the candidate supports it, and the
 * implementation and test the angle names. An entry that does not satisfy this shape is no entry at all; the item it
 * meant falls to `unaccounted` unless another entry covers it. The Codex output schema (`VERDICT_SCHEMA`) is frozen
 * and never carries the list, so only a prompt-contract reviewer reports one.
 */
export const CoverageEntry = z.object({
  item: z.number().int().positive(),
  status: z.enum(['supported', 'violated', 'unknown']),
  impl: z.string().optional(),
  test: z.string().optional(),
});
export type CoverageEntry = z.infer<typeof CoverageEntry>;

/** The coverage entries of one pre-review round joined per acceptance item; retained, never read for a decision. */
export const RoundCoverage = z.object({
  /** Acceptance items on the card the round reviewed. */
  expected: z.number().int().nonnegative(),
  /** Items at least one angle reported a well-formed entry for. */
  accounted: z.number().int().nonnegative().default(0),
  /** Items no angle reported, ascending. */
  unaccounted: z.array(z.number().int().positive()).default([]),
  /** Items one angle called supported and another violated, ascending. */
  conflicted: z.array(z.number().int().positive()).default([]),
  /** Items a passing angle marked violated, ascending. */
  inconsistent: z.array(z.number().int().positive()).default([]),
  /** Entries outside the acceptance list or repeated for one item by one angle; counted, never joined. */
  malformed: z.number().int().nonnegative().default(0),
  /** The angles that reported a coverage list, in panel order. */
  angles: z.array(z.string()).default([]),
});
export type RoundCoverage = z.infer<typeof RoundCoverage>;

export const Verdict = z.object({
  verdict: VerdictValue,
  reasons: z.array(z.string()).default([]),
  axes: z.object({ spec: Axis.optional(), standards: Axis.optional() }).optional(),
  sha: z.string().optional(),
  branch: z.string().optional(),
  run_status: RunStatus.optional(),
  /** One entry per acceptance item, from an angle asked for coverage (`preReview.coverage: shadow`); absent everywhere else. */
  coverage: z.array(CoverageEntry).optional(),
  routed_skip: z
    .object({ predicate: z.string(), reason: z.string(), changed_paths: z.array(z.string()).default([]) })
    .optional(),
});
export type Verdict = z.infer<typeof Verdict>;

export const PreReviewOutcome = z.enum(['pass', 'block', 'no-verdict', 'quota-hold']);
export type PreReviewOutcome = z.infer<typeof PreReviewOutcome>;

/** A round record's outcome: the decided outcomes, or `pending` while the round is in flight (reserved before dispatch). */
export const PreReviewRoundOutcome = z.enum([...PreReviewOutcome.options, 'pending']);
export type PreReviewRoundOutcome = z.infer<typeof PreReviewRoundOutcome>;

export const EffortLevel = z.enum(['low', 'medium', 'high', 'xhigh', 'max']);
export type EffortLevel = z.infer<typeof EffortLevel>;
/** The effort a formal reviewer runs at; `low` is not offered for R3. */
export const ReviewEffortLevel = EffortLevel.exclude(['low']);
export type ReviewEffortLevel = z.infer<typeof ReviewEffortLevel>;

/** One angle of a concurrent review panel (bugs, security, compliance, or a custom focus). */
export const PerspectiveRecord = z.object({
  name: z.string().min(1),
  outcome: PreReviewOutcome,
  runStatus: RunStatus.optional(),
  reasons: z.array(z.string()).default([]),
  durationMs: z.number().int().nonnegative().default(0),
  verdictRef: z.string().optional(),
  receiptSha256: z.string().optional(),
  /** The angle reran on `preReview.fallback` after its primary run ended without a verdict: the fallback, the level `{effort}` expanded to, and the primary run's status and receipt (card T1-EFF-R2-ANGLE-FALLBACK). */
  fallback: z.object({ reviewer: z.string().min(1), effort: ReviewEffortLevel.optional(), primaryRunStatus: RunStatus, primaryReceiptSha256: z.string().min(1) }).optional(),
});
export type PerspectiveRecord = z.infer<typeof PerspectiveRecord>;
/** How a formal reviewer's `{effort}` placeholder is chosen per candidate (src/core/review-effort.ts). */
export const ReviewEffortPolicy = z.object({
  default: ReviewEffortLevel.default('medium'),
  /** `high` when the candidate's added plus deleted lines reach `minChangedLines` or a changed path matches a `paths` glob. */
  high: z.object({ minChangedLines: z.number().int().min(0), paths: z.array(z.string()).default([]) }).optional(),
  /** `xhigh` on the same test as `high`, checked before it (card T0-R2-FALLBACK). */
  xhigh: z.object({ minChangedLines: z.number().int().min(0), paths: z.array(z.string()).default([]) }).optional(),
}).superRefine((policy, ctx) => {
  // The rule selects `high`; above a default of `xhigh` or `max` it would lower the level for the larger or riskier candidate.
  if (policy.high && (policy.default === 'xhigh' || policy.default === 'max')) {
    ctx.addIssue({ code: 'custom', path: ['high'], message: `effort.high would lower the level below the default ${policy.default}: drop the high rule or lower the default` });
  }
  if (policy.xhigh && policy.default === 'max') {
    ctx.addIssue({ code: 'custom', path: ['xhigh'], message: 'effort.xhigh would lower the level below the default max: drop the xhigh rule or lower the default' });
  }
});
export type ReviewEffortPolicy = z.infer<typeof ReviewEffortPolicy>;

export const ReviewInvocation = z.object({
  invocationId: z.string().min(1),
  candidateDigest: z.string().min(1),
  base: z.string().min(1),
  policyVersion: z.string().min(1),
  reviewer: z.string().min(1),
  requestedAt: IsoTimestamp,
  outcome: PreReviewRoundOutcome,
  runStatus: RunStatus.optional(),
  verdictRef: z.string().optional(),
  /** Quota hold reported by a command-run reviewer: no new decision before this time. */
  holdUntil: IsoTimestamp.optional(),
  /** A block that stops the ship (required gate, or a Tier-S spec block); an advisory block proceeds. Absent on records written before it existed. */
  mergeBlocking: z.boolean().optional(),
  /** The committed sha the decision was bound to (the digest also covers uncommitted inputs). */
  candidateSha: z.string().optional(),
  /** sha256 of the review policy text the decision applied: the prompt's policy section for a command decision, the `policy_hash` the verdict document names for a ship-path one (absent when the document names none, and on records written before the field existed). */
  policyHash: z.string().optional(),
  /** Digest of the verdict document a ship-path reviewer wrote; a re-read of the same artifact is the same decision. */
  artifactDigest: z.string().optional(),
  /** The level `{effort}` expanded to for this decision; absent when the reviewer's argv carried no `{effort}`, and on records written before the field. */
  effort: ReviewEffortLevel.optional(),
  /** A base-sync decision: the one decision past the allowance a base-sync candidate gets from `formalReview.baseSync`. */
  baseSync: z.boolean().optional(),
  /** The timeout of the reviewer the decision was dispatched to; a pending decision is reconciled against it. Absent on records written before the field (card T0-R3-RECONCILE-TIMEOUT). */
  timeoutMs: z.number().int().positive().optional(),
  /** The R3 decision number the reviewer was dispatched with; repeat detection reads it, never the count at completion (card T1-EFF-R3-PROGRESS). */
  decision: z.number().int().positive().optional(),
  /** The findings this decision's re-raise repeats, fixed at dispatch from the locked record: the ones the author disputed (cards T1-EFF-R3-PROGRESS-2, T0-R3-STOP-DISPUTED). */
  held: z.array(z.string()).optional(),
  /** The detail of a decision that stopped the card for a ruling, kept on its record: a commit superseded by a newer candidate still stops the card with it, and no further decision is admitted (card T1-EFF-R3-PROGRESS-2). */
  stopReview: z.string().min(1).optional(),
  /** The advisory reasons the decision retained (a command or ship-path decision that retained at least one); absent otherwise and on records written before card T1-REVIEW-PRE-EXISTING. */
  advisory: z.array(z.string()).optional(),
  /** The one second pass of a card run: this R3 ran with matched rules, no delta and no advisory notes (card T1-R3-SECOND-PASS). */
  secondPass: z.boolean().optional(),
  /** On the stopping decision: the owner's rulings settled its last merge-blocking finding, so the runner no longer reads `stopReview` as a recorded stop (card T1-REVIEW-RULE-SHIP). */
  stopLifted: z.object({ at: IsoTimestamp, by: z.string().min(1) }).optional(),
  /** A pass by ruling, not a reviewer decision: appended by the lift for the candidate of the stopping decision, with reviewer `ruling:<by>`; it moves no counter and gets no second pass (card T1-REVIEW-RULE-SHIP). */
  ruled: z.boolean().optional(),
});
export type ReviewInvocation = z.infer<typeof ReviewInvocation>;

export const ReviewLedger = z.object({
  /** Valid substantive decisions (initial + one for a repaired candidate; up to MAX_R3_DECISIONS for a command reviewer's repairs). */
  substantiveDecisions: z.number().int().nonnegative().default(0),
  substantiveBlocks: z.number().int().nonnegative().default(0),
  /** The installed script's own enforced counter, tracked separately and never rewritten. */
  scriptCounter: z.number().int().nonnegative().default(0),
  /** Initial dispatch plus one retry total across script and driver. */
  noVerdictRetriesUsed: z.number().int().nonnegative().default(0),
  invocations: z.array(ReviewInvocation).default([]),
  lastVerdict: Verdict.optional(),
});
export type ReviewLedger = z.infer<typeof ReviewLedger>;

// Pre-review (R2): a bounded second-model review before the ship. Rounds are counted per R3 cycle
// (the number of substantive R3 blocks at the time), so an R3 block restarts the cycle and a pass does not.
export const PreReviewRound = z.object({
  round: z.number().int().positive(),
  cycle: z.number().int().nonnegative(),
  reviewer: z.string().min(1),
  candidateDigest: z.string().min(1),
  candidateSha: z.string().optional(),
  requestedAt: IsoTimestamp,
  durationMs: z.number().int().nonnegative().default(0),
  outcome: PreReviewRoundOutcome,
  runStatus: RunStatus.optional(),
  reasons: z.array(z.string()).default([]),
  verdictRef: z.string().optional(),
  receiptSha256: z.string().optional(),
  /** Quota hold: no new round before this time; the hold never counts as a decision. */
  holdUntil: IsoTimestamp.optional(),
  /** The level `{effort}` expanded to for the reviewer that ran; absent when its argv carried no `{effort}` (card T0-R2-FALLBACK). */
  effort: ReviewEffortLevel.optional(),
  /** The timeout the round was dispatched with, recorded when a fallback is configured; a round in flight expires on it (card T0-R2-FALLBACK-3). */
  timeoutMs: z.number().int().positive().optional(),
  /** The fallback's timeout, recorded when the round's angles without a verdict may rerun on it; a round in flight expires on both (card T1-EFF-R2-ANGLE-FALLBACK). */
  fallbackTimeoutMs: z.number().int().positive().optional(),
  /** Concurrent angles of a panel round. */
  perspectives: z.array(PerspectiveRecord).optional(),
  /** The reservation id of the dispatch (the retention file stem); a pending record is replaced by the decided one under it. */
  reservationId: z.string().optional(),
  /** sha256 of the review policy text the round applied. */
  policyHash: z.string().optional(),
  /** Reasons the round reported that never block (uncited, or tagged `[question]` or `[suggestion]`); handed to the formal review. Absent on records written before it existed. */
  advisory: z.array(z.string()).optional(),
  /** The acceptance coverage the round's angles reported, joined per item. Absent when the round asked for none. */
  coverage: RoundCoverage.optional(),
});
export type PreReviewRound = z.infer<typeof PreReviewRound>;

export const PreReviewLedger = z.object({
  rounds: z.array(PreReviewRound).default([]),
  /** Residual hand-offs to R3 (exhausted rounds under `onExhausted: ship`), one per cycle and candidate. */
  handoffs: z.array(z.object({ cycle: z.number().int().nonnegative(), candidateDigest: z.string().min(1), at: IsoTimestamp })).default([]),
});
export type PreReviewLedger = z.infer<typeof PreReviewLedger>;

// Review findings: one record per cited block reason, with a stable id (`F<n>`, sequential per card run)
// that later rounds reference with `re:F<n>`. Dispositions are the author's recorded answers; a re-raise
// by a later round returns the finding to open; a decided later round of the same stage that does not
// re-raise it resolves it.
export const FindingStage = z.enum(['pre', 'formal']);
export type FindingStage = z.infer<typeof FindingStage>;

export const FindingDisposition = z.enum(['open', 'disputed']);
export type FindingDisposition = z.infer<typeof FindingDisposition>;

/** The author's response a dispute records (card T1-REVIEW-RESPONSES); every reader takes an absent kind as `wrong`. */
export const DisputeKind = z.enum(['wrong', 'intentional', 'not-worth-fixing']);
export type DisputeKind = z.infer<typeof DisputeKind>;

/** A defect class slug (card T1-REVIEW-CLASS-SWEEP): lowercase letters and digits in dash-separated runs, at most FINDING_CLASS_MAX characters. */
export const FINDING_CLASS_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const FINDING_CLASS_MAX = 40;
export const FindingClass = z.string().max(FINDING_CLASS_MAX).regex(FINDING_CLASS_PATTERN);

/** The mutation operators of `src/review/mutant-gen.ts` (card T1-VERIFY-MUTANT-GEN), in run order. */
export const MutationOperator = z.enum(['drop-statement', 'force-true', 'force-false', 'negate-equality', 'swap-logic', 'drop-not', 'boundary', 'flip-boolean']);
export type MutationOperator = z.infer<typeof MutationOperator>;
export const MUTATION_OPERATORS: readonly MutationOperator[] = MutationOperator.options;

/** The marker of a running `aidlc card mutants` (card T1-VERIFY-MUTANTS): `applied` is present only while a mutant is on disk. */
export const MutantPending = z.object({
  schemaVersion: z.literal(1),
  cardId: z.string(),
  candidateSha: z.string(),
  applied: z
    .object({
      file: z.string(),
      originalBase64: z.string(),
      originalSha256: z.string(),
      mutantSha256: z.string(),
    })
    .optional(),
});
export type MutantPending = z.infer<typeof MutantPending>;

export const MutantOutcome = z.enum(['killed', 'survived', 'timeout']);
export type MutantOutcome = z.infer<typeof MutantOutcome>;

export const MutantResult = z.object({
  file: z.string(),
  line: z.number().int().positive(),
  column: z.number().int().positive(),
  operator: MutationOperator,
  original: z.string(),
  mutated: z.string(),
  outcome: MutantOutcome,
  exitCode: z.number().int().nullable(),
  durationMs: z.number().nonnegative(),
});
export type MutantResult = z.infer<typeof MutantResult>;

/** The report of `aidlc card mutants` (card T1-VERIFY-MUTANTS), bound to the candidate commit; advisory, no gate reads it. */
export const MutantReport = z.object({
  schemaVersion: z.literal(1),
  cardId: z.string(),
  candidateSha: z.string(),
  base: z.string(),
  dodCommand: z.string(),
  operators: z.array(MutationOperator),
  max: z.number().int().positive(),
  timeoutMs: z.number().int().positive(),
  baselineDurationMs: z.number().nonnegative(),
  generated: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  totals: z.object({
    killed: z.number().int().nonnegative(),
    survived: z.number().int().nonnegative(),
    timeout: z.number().int().nonnegative(),
  }),
  startedAt: IsoTimestamp,
  finishedAt: IsoTimestamp,
  mutants: z.array(MutantResult),
});
export type MutantReport = z.infer<typeof MutantReport>;

/** One run of a repro argv in a temporary checkout of `sha`: its exit code (null without one) and whether the timeout ended it. */
export const ReproRun = z.object({ sha: z.string().min(1), exitCode: z.number().int().nullable(), timedOut: z.boolean() });
export type ReproRun = z.infer<typeof ReproRun>;

/**
 * The author's repro of a finding (`aidlc review repro`, card T1-FINDING-REPRO-2): the argv run at the reviewed candidate, with
 * each of `files` taken from the current candidate, and at the current candidate. `reproduced` is true only when the run at
 * the reviewed candidate exited non-zero and the run at the current candidate exited 0. Evidence only: no gate reads it.
 */
export const FindingRepro = z.object({
  argv: z.array(z.string()).min(1),
  files: z.array(z.string()),
  reviewed: ReproRun,
  current: ReproRun,
  at: IsoTimestamp,
  reproduced: z.boolean(),
});
export type FindingRepro = z.infer<typeof FindingRepro>;

/** The owner's ruling on a finding of the R3 decision that stopped the card (`aidlc review rule`, card T1-REVIEW-RULE-2): `rejected`, the finding does not hold; `deferred`, it holds and is left to follow-up work, with the issue number when given. */
export const FindingRuling = z.object({ at: IsoTimestamp, by: z.string().min(1), decision: z.enum(['rejected', 'deferred']), reason: z.string().min(1), issue: z.number().int().positive().optional() });
export type FindingRuling = z.infer<typeof FindingRuling>;

/** The severity tag of a block reason (card T1-REVIEW-SEVERITY); no gate reads it. */
export const FindingSeverity = z.enum(['P0', 'P1', 'P2']);
export type FindingSeverity = z.infer<typeof FindingSeverity>;

export const ReviewFinding = z.object({
  id: z.string().regex(/^F\d+$/),
  stage: FindingStage,
  /** Pre-review cycle (the R3 blocks so far when the round ran); absent on formal findings. */
  cycle: z.number().int().nonnegative().optional(),
  /** Pre-review round or formal decision number that raised it. */
  round: z.number().int().positive(),
  perspective: z.string().optional(),
  reason: z.string().min(1),
  /** The changed file the reason cites (`@ file[:line]`). */
  file: z.string().optional(),
  /** The defect class a `(class: <slug>)` tag named, on the raising reason or on the first tagged re-raise; absent on records written before card T1-REVIEW-CLASS-SWEEP. */
  class: FindingClass.optional(),
  /** `findingSeverity` of the raising reason, kept on a re-raise; absent on records written before card T1-REVIEW-SEVERITY. */
  severity: FindingSeverity.optional(),
  /** `findingIdentity` of the raising reason over the candidate commit, kept on a re-raise; formal findings only, absent when the cited lines could not be read and on records written before card T1-FINDING-IDENTITY. Never links findings. */
  identity: z.string().regex(/^[0-9a-f]{16}$/).optional(),
  candidateSha: z.string().optional(),
  raisedAt: IsoTimestamp,
  disposition: FindingDisposition.default('open'),
  /**
   * The author's disputes in order; `afterReraises` is the re-raise count when the dispute was recorded, `kind` the
   * response (card T1-REVIEW-RESPONSES), optional with no default so a dispute recorded before it is written back as it was.
   */
  disputes: z.array(z.object({ at: IsoTimestamp, note: z.string().min(1), afterReraises: z.number().int().nonnegative().default(0), kind: DisputeKind.optional() })).default([]),
  reraised: z
    .array(
      z.object({
        stage: FindingStage,
        cycle: z.number().int().nonnegative().optional(),
        round: z.number().int().positive(),
        candidateSha: z.string().optional(),
        at: IsoTimestamp,
        reason: z.string(),
        /** The panel angle that wrote this re-raise; one round may re-raise a finding from several angles. */
        perspective: z.string().optional(),
        /** Index of the dispute the reviewer received and answered; absent when the finding was open in the dispatched snapshot. */
        answeredDispute: z.number().int().nonnegative().optional(),
        /** How many disputes of the finding the round received at dispatch (a re-raise from a round dispatched before a dispute received none of it). */
        sawDisputes: z.number().int().nonnegative().optional(),
      }),
    )
    .default([]),
  /** Set by the first decided later round of the same stage that did not re-raise it. */
  resolvedAt: IsoTimestamp.optional(),
  /** Raised by an advisory block (standards-only without a required gate): retained, never a merge bar. */
  advisory: z.boolean().optional(),
  /** Raised by a later round of its stage on a file the delta since the last reviewed candidate did not touch (every new finding when that delta is empty): a first-round miss. */
  outsideDelta: z.boolean().optional(),
  /** Bumped by every change (dispute, withdrawal, re-raise, resolution); a round compares it with the revision it received. */
  revision: z.number().int().nonnegative().default(0),
  /** The latest `aidlc review repro` of the finding; a later repro replaces it. Absent on records written before card T1-FINDING-REPRO-2. */
  repro: FindingRepro.optional(),
  /** The owner's ruling; a ruled finding keeps its disposition. Absent on an unruled finding and on records written before card T1-REVIEW-RULE-2. */
  ruling: FindingRuling.optional(),
});
export type ReviewFinding = z.infer<typeof ReviewFinding>;

/** DoD evidence a review block cleared, kept for the candidate it was bound to; reused when the unchanged candidate is re-reviewed. */
export const BlockedReceipt = z.object({
  dodReceipt: z.string().min(1),
  candidateDigest: z.string().min(1),
  stage: FindingStage,
  cycle: z.number().int().nonnegative().optional(),
  round: z.number().int().positive().optional(),
  candidateSha: z.string().optional(),
});
export type BlockedReceipt = z.infer<typeof BlockedReceipt>;

// ---------------------------------------------------------------------------
// CI
// ---------------------------------------------------------------------------

/** security: a red secret or security scan; never rerun, STOP/risk. */
export const CiFailureClass = z.enum(['code-defect', 'transient', 'unknown', 'security']);
export type CiFailureClass = z.infer<typeof CiFailureClass>;

export const CiRerun = z.object({
  runId: z.string().min(1),
  attempt: z.number().int().positive(),
  candidate: z.string().min(1),
  requestedAt: IsoTimestamp,
  /** Persisted before the request; a lost response still consumes the allowance. */
  outcome: z.enum(['requested', 'queued', 'in_progress', 'success', 'failure', 'lost', 'cancelled']),
  reconciledAt: IsoTimestamp.optional(),
});

export const CiLedger = z.object({
  reruns: z.array(CiRerun).default([]),
});
export type CiLedger = z.infer<typeof CiLedger>;

// ---------------------------------------------------------------------------
// Effort / model policy (MA1-MA3)
// ---------------------------------------------------------------------------

export const Role = z.enum(['planner', 'implementer', 'investigator', 'reviewer', 'release-specialist']);
export type Role = z.infer<typeof Role>;

export const RoleProfile = z.object({
  role: Role,
  provider: z.string().min(1),
  model: z.string().min(1),
  /** Reserved (audit item F27): `resolveRoleProfile` (src/core/roles.ts) never sets it and no code in src reads it. A stored value is kept when the goal is read and saved again, and never selects a model version. */
  modelVersion: z.string().optional(),
  supportedEfforts: z.array(EffortLevel).min(1),
  tools: z.array(z.string()).default([]),
  contextLimit: z.number().int().positive().optional(),
  pool: z.string().min(1),
  readOnly: z.boolean().default(false),
  /** Result of the representative role check, if run. */
  roleCheck: z.enum(['passed', 'failed', 'not-run']).default('not-run'),
  /** Reserved (audit item F27): `resolveRoleProfile` never sets it and no code in src reads it; it is not the reviewer fallback of aidlc.config.json (`preReview.fallback`, `formalReview.fallback`). A stored value is kept when the goal is read and saved again, and never selects a fallback. */
  fallback: z.string().optional(),
});
export type RoleProfile = z.infer<typeof RoleProfile>;

export const NotCountedReason = z.enum(['expected-red', 'quota', 'admission-hold', 'tool-outage', 'env-setup', 'review-disputed']);
export type NotCountedReason = z.infer<typeof NotCountedReason>;

/**
 * The card's DoD as `card attempt --outcome success` ran it in the card worktree (card T1-DOD-RECORD). A record only: no
 * state, outcome, allowance, stop or SHIP rule reads it; it binds the review proof of a success. `commit` and `clean` come from the candidate probe of the
 * same call and are absent when no probe read them; `exitCode` is null when the receipt has none and on a timeout.
 */
export const LoopDod = z.discriminatedUnion('ran', [
  z.object({
    ran: z.literal(true),
    /** The shell that ran the DoD (card T0-DOD-SCAFFOLD-SHELL); absent on a record written before that card. */
    shell: z.enum(['pwsh', 'platform']).optional(),
    command: z.string(),
    worktree: z.string(),
    /** The Python virtualenv the DoD ran with (card T0-DOD-VENV); absent when neither root held one, and on older records. */
    virtualenv: z.string().optional(),
    commit: z.string().optional(),
    clean: z.boolean().optional(),
    exitCode: z.number().int().nullable(),
    timedOut: z.boolean(),
    expectedExit: z.number().int(),
    timeoutMs: z.number().int().positive(),
    durationMs: z.number().nonnegative(),
    outputSha256: z.string(),
    outputTail: z.string(),
  }),
  z.object({ ran: z.literal(false), command: z.string(), reason: z.enum(['no-worktree', 'no-directory']) }),
]);
export type LoopDod = z.infer<typeof LoopDod>;

export const Attempt = z.object({
  n: z.number().int().positive(),
  effort: EffortLevel,
  startedAt: IsoTimestamp,
  finishedAt: IsoTimestamp.optional(),
  outcome: z.enum(['success', 'fail', 'not-counted', 'running']),
  notCountedReason: NotCountedReason.optional(),
  /** Normalised failure cause used for the same-cause-twice rule. */
  cause: z.string().optional(),
  evidence: z.string().optional(),
  progress: z.boolean().default(false),
  checksGained: z.array(z.string()).default([]),
  checksLost: z.array(z.string()).default([]),
  nextHypothesis: z.string().optional(),
  /** The DoD the loop ran on a recorded success (card T1-DOD-RECORD); absent on records written before it. */
  loopDod: LoopDod.optional(),
  /** The `ATTEMPT_FINISHED` key that names the files of a success; absent when it wrote none. */
  artifactKey: z.string().optional(),
});
export type Attempt = z.infer<typeof Attempt>;

export const EffortEpisode = z.object({
  taskId: z.string().min(1),
  role: Role,
  baseline: EffortLevel,
  ladder: z.array(EffortLevel).min(1),
  attempts: z.array(Attempt).default([]),
  escalationUsed: z.boolean().default(false),
  terminal: z
    .enum(['succeeded', 'same-cause-stop', 'exhausted', 'escalation-unavailable', 'escalation-failed'])
    .optional(),
});
export type EffortEpisode = z.infer<typeof EffortEpisode>;

// ---------------------------------------------------------------------------
// Deadlines (plan §1 authority and limits)
// ---------------------------------------------------------------------------

export const Deadlines = z.object({
  createdAt: IsoTimestamp,
  /** Admission deadline for the whole goal (3h one-card, 12h multi-card arc). */
  goalDeadline: IsoTimestamp,
  /** Extension is explicit and recorded; a delayed approval never extends. */
  extensions: z
    .array(z.object({ at: IsoTimestamp, by: z.string(), newDeadline: IsoTimestamp, reason: z.string() }))
    .default([]),
  graceMs: z.number().int().nonnegative().default(() => RECONCILE_GRACE_MS),
});
export type Deadlines = z.infer<typeof Deadlines>;

// ---------------------------------------------------------------------------
// Authorization (LC6)
// ---------------------------------------------------------------------------

export const AuthorizationKind = z.enum(['development', 'plan-checkpoint', 'staging', 'production', 'recovery']);
export type AuthorizationKind = z.infer<typeof AuthorizationKind>;

export const AuthorizationRecord = z.object({
  id: z.string().min(1),
  kind: AuthorizationKind,
  grantedBy: z.string().min(1),
  grantedAt: IsoTimestamp,
  expiresAt: IsoTimestamp.optional(),
  /** Host/project permission record this approval refers to. */
  ref: z.string().optional(),
  goalRevision: z.number().int().nonnegative().optional(),
  /** The goal generation the record was granted in; absent on records written before card T0-PROD-GATE-GENERATION. */
  goalGeneration: z.number().int().nonnegative().optional(),
  candidateDigest: z.string().optional(),
  sourceSha: z.string().optional(),
  configDigest: z.string().optional(),
  environment: z.string().optional(),
  operations: z.array(z.string()).default([]),
  migrations: z.array(z.string()).default([]),
  evidenceRefs: z.array(z.string()).default([]),
  recoveryTarget: z.string().optional(),
  /** Recovery pre-authorization specifics (LC6 §2). */
  recovery: z
    .object({
      eligibleBaseline: z.string(),
      healthTrigger: z.string(),
      procedure: z.string(),
      migrationCompatibility: z.string(),
      windowMs: z.number().int().positive(),
      budget: z.string().optional(),
      owner: z.string(),
    })
    .optional(),
});
export type AuthorizationRecord = z.infer<typeof AuthorizationRecord>;

// ---------------------------------------------------------------------------
// Operations (LC4: durable intent before external mutation)
// ---------------------------------------------------------------------------

export const OperationKind = z.enum([
  'deploy',
  'migrate',
  'backfill',
  'rollback',
  'restore',
  'ci-rerun',
  'review',
  'merge',
  'tag',
  'publish',
  'package',
  'other',
]);
export type OperationKind = z.infer<typeof OperationKind>;

export const OperationStatus = z.enum(['intended', 'issued', 'running', 'succeeded', 'failed', 'UNKNOWN', 'cancelled']);
export type OperationStatus = z.infer<typeof OperationStatus>;

export const OperationRecord = z.object({
  id: z.string().min(1),
  kind: OperationKind,
  goalId: z.string().min(1),
  cardId: z.string().optional(),
  releaseAttempt: z.string().optional(),
  target: z.string().min(1),
  candidateDigest: z.string().optional(),
  idempotencyKey: z.string().optional(),
  providerOperationId: z.string().optional(),
  ownerGeneration: z.number().int().nonnegative(),
  intentRecordedAt: IsoTimestamp,
  issuedAt: IsoTimestamp.optional(),
  finishedAt: IsoTimestamp.optional(),
  reconciledAt: IsoTimestamp.optional(),
  status: OperationStatus,
  timeoutMs: z.number().int().positive(),
  effects: z.array(z.string()).default([]),
  externallyVisible: z.boolean().default(true),
  evidenceRef: z.string().optional(),
  error: z.string().optional(),
});
export type OperationRecord = z.infer<typeof OperationRecord>;

// ---------------------------------------------------------------------------
// Evidence
// ---------------------------------------------------------------------------

export const EvidenceRef = z.object({
  id: z.string().min(1),
  kind: z.enum([
    'dod-receipt',
    'red-receipt',
    'review-verdict',
    'ci-run',
    'pr',
    'merge',
    'test-output',
    'health',
    'deploy',
    'migration',
    'recovery',
    'screenshot',
    'invocation',
    'artifact',
    'other',
  ]),
  path: z.string().optional(),
  sha256: Sha256Hex.optional(),
  candidateDigest: z.string().optional(),
  environment: z.string().optional(),
  createdAt: IsoTimestamp,
  note: z.string().optional(),
});
export type EvidenceRef = z.infer<typeof EvidenceRef>;

// ---------------------------------------------------------------------------
// Card run (durable per-card execution record)
// ---------------------------------------------------------------------------

export const CandidateInfo = z.object({
  sha: z.string().min(1),
  dirty: z.boolean(),
  untracked: z.array(z.string()).default([]),
  /** sha256 over sha + status + relevant input manifest; the review/CI dedupe key component. */
  digest: z.string().min(1),
  /**
   * A base-sync candidate (T0-BASE-SYNC-REVIEW): recorded by the successful attempt that cleared a merge-conflict repair,
   * the merge of a moved base, and by the successful attempt that repairs a base-sync candidate no R3 decision has decided
   * yet (an R2 block after the merge), since the base moved all the same. Also recorded by a successful attempt whose probed
   * candidate merges a base commit cleanly into the candidate R3 last passed, once the R3 allowance is used (T0-BASE-SYNC-CLEAN-MERGE).
   * A probed candidate whose commits after such a merge change only the card file is one too (T0-BASE-SYNC-CLEAN-MERGE-2).
   */
  baseSync: z.boolean().optional(),
});
export type CandidateInfo = z.infer<typeof CandidateInfo>;

export const PrInfo = z.object({
  number: z.number().int().positive(),
  url: z.string().optional(),
  state: z.enum(['OPEN', 'MERGED', 'CLOSED']),
  headRefOid: z.string().optional(),
  baseRefName: z.string().optional(),
  mergedAt: IsoTimestamp.optional(),
  mergeCommit: z.string().optional(),
});
export type PrInfo = z.infer<typeof PrInfo>;

/** The facts of a verified merge, read from gh and git and journaled with its OPERATION_RESULT (card T1-AUDIT-FACTS). */
const GitOid = z.string().regex(/^[0-9a-f]{40}$/, 'expected a lowercase SHA-1 git object id');
export const ShippedFacts = z.object({ headSha: GitOid, mergeSha: GitOid, tree: GitOid, pr: z.number().int().positive() });
export type ShippedFacts = z.infer<typeof ShippedFacts>;

/**
 * A decision event a card-run write owes to the goal journal (card T0-JOURNAL-FAULT-EVENTS): the write that commits the
 * decision records it, and the command appends it after that write; an append that did not land is made by the next
 * `card next`, `card attempt`, `review pre` or `review r3` on the card. `FINDING_RULED` is the event the ruling write of
 * `aidlc review rule` owes (card T1-REVIEW-RULE-2). `CARD_STATE` is the event the write recording the continuation of a
 * stopped run owes (card T1-CONTINUE-REVIEW), and `NOTE` the event the write recording the amendment of a started card
 * owes (card T1-CARD-AMEND) (card T1-OWED-EVENT-TYPES). `FINDING_DISPUTED` and `FINDING_ACCEPTED` are the events the disposition
 * writes of `aidlc review dispute` and `aidlc review accept` owe (card T0-FINDING-EVENTS-OWED). `OPERATION_RECONCILED` is the event the
 * settling write of `aidlc card ci-reconcile` owes (card T0-CI-RERUN-ATTEMPT).
 */
export const OwedEvent = z.object({
  key: z.string().min(1),
  type: z.enum(['CARD_DISPATCHED', 'ATTEMPT_STARTED', 'ATTEMPT_FINISHED', 'PRE_REVIEW_DECIDED', 'REVIEW_DECIDED', 'OPERATION_RESULT', 'FINDING_DISPUTED', 'FINDING_ACCEPTED', 'FINDING_RULED', 'MERGE_ADOPTED', 'CARD_STATE', 'NOTE', 'CI_RERUN', 'OPERATION_RECONCILED']),
  generation: z.number().int().nonnegative(),
  data: z.record(z.string(), z.unknown()),
});
export type OwedEvent = z.infer<typeof OwedEvent>;

/**
 * An event a goal write owes to the goal journal (card T1-GOAL-OWED): the write records it, and the command appends it after
 * that write, in the same section of the goal lock; an append that did not land is made by the next goal command that writes
 * the goal, or by `aidlc next`. `cardId` is the card of a `CARD_RESULT`.
 */
export const GoalOwedEvent = OwedEvent.extend({
  type: z.enum(['GOAL_STATE', 'GOAL_STOPPED', 'GOAL_DONE', 'GOAL_REVISED', 'PLAN_ACCEPTED', 'PLAN_INVOKED', 'CARDS_PROJECTED', 'AUTHORIZATION_GRANTED', 'CARD_RESULT', 'RELEASE_STATE', 'NOTE']),
  cardId: z.string().optional(),
});
export type GoalOwedEvent = z.infer<typeof GoalOwedEvent>;

/** A repository path as git prints it: relative, forward slashes, no empty, `.` or `..` segment. */
const RepoPath = z.string().refine((p) => !p.includes('\\') && !/^[A-Za-z]:/.test(p) && !p.split('/').some((s) => s === '' || s === '.' || s === '..'), 'expected a relative repository path: forward slashes, no drive, no empty, . or .. segment');
/** One expected defect site of a reviewer bench bug case: a cited line within `window` lines of `line` is a hit. */
const ReviewBenchSite = z.strictObject({ file: RepoPath, line: z.number().int().positive(), window: z.number().int().min(0).max(50), class: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'expected a lowercase kebab-case class') });
const reviewBenchFields = {
  id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, 'expected letters, digits, dot, underscore or dash'),
  candidate: GitOid,
  base: GitOid,
  card: z.strictObject({ id: CardId, path: RepoPath }),
  confirmed: z.boolean(),
  confirmedBy: z.string().regex(/\S/, 'must not be blank').optional(),
  origin: z.string().regex(/\S/, 'must not be blank'),
  note: z.string().optional(),
};
/** A reviewer bench case under `evals/review/` (card T1-REVIEW-BENCH): a bug case with its expected sites, or a clean case. */
export const ReviewBenchCase = z
  .discriminatedUnion('kind', [z.strictObject({ kind: z.literal('bug'), ...reviewBenchFields, expected: z.array(ReviewBenchSite).min(1) }), z.strictObject({ kind: z.literal('clean'), ...reviewBenchFields })])
  .refine((c) => !c.confirmed || c.confirmedBy !== undefined, { message: 'a confirmed case names confirmedBy', path: ['confirmedBy'] });
export type ReviewBenchCase = z.infer<typeof ReviewBenchCase>;

/**
 * A recorded act that lifts a stop for review, ci or auth and lets the run go on (cards T1-CONTINUE-CORE, T0-CONTINUE-AUTH-STOP):
 * who, when and why, the lifted stop, and for a review stop `decisions`, the further R3 decisions admitted, and `admits`, the
 * decision count the run may reach.
 */
export const Continuation = z.object({
  at: IsoTimestamp,
  by: z.string().min(1),
  reason: z.string().min(1),
  stop: z.object({ reason: z.enum(['review', 'ci', 'auth']), detail: z.string(), at: IsoTimestamp }),
  decisions: z.number().int().nonnegative().optional(),
  admits: z.number().int().nonnegative().optional(),
});
export type Continuation = z.infer<typeof Continuation>;

/** The contract fields of a card, in the order `src/core/contract.ts` digests and reports them (card T1-CARD-CONTRACT-2). */
export const CONTRACT_FIELDS = ['requirements', 'acceptance', 'allow_paths', 'forbid', 'non_goals', 'dod_command', 'dod_exit', 'budget', 'tdd'] as const;
export const ContractField = z.enum(CONTRACT_FIELDS);
export type ContractField = z.infer<typeof ContractField>;

/** One amendment of a run's card: who, when, why, the new card revision, the fields that changed and the evidence they invalidated. */
export const CardAmendment = z.object({ at: IsoTimestamp, by: z.string().min(1), reason: z.string().min(1), revision: z.number().int().nonnegative(), changed: z.array(ContractField), invalidated: z.array(z.enum(['dod', 'review'])) });
export type CardAmendment = z.infer<typeof CardAmendment>;

/** Where a card's base is read and shipped: the local branch (`local`) or the origin remote (`remote`). */
export const ShipMode = z.enum(['local', 'remote']);
export type ShipMode = z.infer<typeof ShipMode>;

export const CardRun = z.object({
  goalId: z.string().min(1),
  cardId: CardId,
  /** Creation provenance (audit item F27): set by name only in `GoalController.ensureCardRun` when it creates the run, from the goal's `cardRevisions` entry for the card (0 without one); a raw `card-result` patch can replace it like any field the loop does not own. Nothing in src reads it. Required: a run stored without it does not parse. */
  cardRevision: z.number().int().nonnegative(),
  /** Creation provenance (audit item F27): set by name only in `GoalController.ensureCardRun` when it creates the run, from the goal's `generation`; a raw `card-result` patch can replace it like any field the loop does not own. Nothing in src reads it. Required: a run stored without it does not parse. */
  goalGeneration: z.number().int().nonnegative(),
  state: CardState,
  /** Fixed no later than the first PREPARE; never reset. */
  startedAt: IsoTimestamp,
  deadline: IsoTimestamp,
  ownerGeneration: z.number().int().nonnegative().optional(),
  worktree: z.string().optional(),
  branch: z.string().optional(),
  base: z.object({ ref: z.string(), oid: z.string().optional() }).optional(),
  mode: ShipMode.default('remote'),
  candidate: CandidateInfo.optional(),
  pr: PrInfo.optional(),
  /** The last publish step of `aidlc review r3` (card T1-SHIP-PUBLISH-WIRE): the pull request number, or the failure text, and the receipt of a clean scan. Nothing reads it. */
  publish: z.object({ at: IsoTimestamp, head: z.string(), prNumber: z.number().int().positive().optional(), error: z.string().optional(), scan: z.object({ base: z.string().min(1), head: z.string().min(1) }).optional() }).optional(),
  review: ReviewLedger.prefault({}),
  preReview: PreReviewLedger.prefault({}),
  /** Every cited block reason of this run, with its disposition and re-raise history. */
  findings: z.array(ReviewFinding).default([]),
  /** Bumped by every write under the card-run lock; a snapshot write must carry the persisted value (compare-and-set). Runs written before the field parse at 0. */
  revision: z.number().int().nonnegative().default(0),
  /** The DoD receipt the last review block cleared, bound to its candidate; restored when that candidate is re-reviewed unchanged. */
  blockedReceipt: BlockedReceipt.optional(),
  ci: CiLedger.prefault({}),
  effort: EffortEpisode.optional(),
  redReceipt: z.string().optional(),
  dodReceipt: z.string().optional(),
  mergeVerified: z.boolean().default(false),
  /** A run without a closure record has the `followups` step open; a stored closure without the key was written before the step and has it done (card T1-REVIEW-FOLLOWUP-ISSUE-2). */
  closure: z.preprocess(
    (stored) => (stored === undefined ? { followups: false } : typeof stored === 'object' && stored !== null && !Array.isArray(stored) && !('followups' in stored) ? { ...stored, followups: true } : stored),
    z.object({
      metadata: z.boolean().default(false),
      docSync: z.boolean().default(false),
      findings: z.boolean().default(false),
      evidence: z.boolean().default(false),
      cleanup: z.boolean().default(false),
      /** A lesson line appended to docs/LESSONS.md or a recorded reason to skip; `--all` never asserts it. Always false by default: a run persisted as DONE before the predicate existed stays DONE through the state evidence, not through this default. */
      lessons: z.boolean().default(false),
      /** The follow-up issue of the run is recorded, or why there is none (`card close --followups` and `--skip-followups`). */
      followups: z.boolean(),
    }),
  ),
  /** The follow-up issue the `followups` step recorded, or null when it filed none (card T1-REVIEW-FOLLOWUP-ISSUE-2). */
  followupIssue: z.number().int().positive().refine(Number.isSafeInteger, 'not a safe integer').nullable().optional(),
  /** Why the `followups` step filed no issue. */
  followupNote: z.string().min(1).optional(),
  /** The one issue submission of the run, stored before the request: while it is stored no other submission is made. */
  followupPending: z.object({ repository: z.string().min(1), marker: z.string().min(1), at: IsoTimestamp, by: z.string().min(1) }).optional(),
  evidence: z.array(EvidenceRef).default([]),
  stop: StopRecord.optional(),
  /** The continuations of this run, oldest first (card T1-CONTINUE-CORE); a run written before the field has none. */
  continuations: z.array(Continuation).default([]),
  /** The SHA-256 of each contract field of the card when `ensureCardRun` created the run (card T1-CARD-CONTRACT-2); a run created before the field has none. */
  contract: z.record(ContractField, z.string()).optional(),
  /** The amendments of the run's card, oldest first; a run written before the field has none. */
  amendments: z.array(CardAmendment).default([]),
  blocker: z.string().optional(),
  /** A ship-side setback awaiting repair (merge conflict, rejected RED receipt); cleared by the next successful attempt (a failed repair keeps it, and with it the rejected receipt) so a resumed worker still gets the skill and the detail. */
  pendingRepair: z.object({ kind: z.enum(['merge-conflict', 'red-missing', 'withdrawn']), detail: z.string(), at: IsoTimestamp, rejectedReceipt: z.string().optional(), /** The candidate a `withdrawn` repair replaces: the repair's success must record another one (card T0-CANDIDATE-WITHDRAW). */ candidateDigest: z.string().optional() }).optional(),
  /** The decision events written to this run and owed to the goal journal until it holds them (card T0-JOURNAL-FAULT-EVENTS); a run written before the field has none. */
  journalOwed: z.array(OwedEvent).optional(),
  /** A pending CI wait on PR `pr` for one candidate (card T0-SHIP-CI-WAIT): while `candidateSha` and `candidateDigest` are the run's candidate, `card next` selects WAIT in place of SHIP. Loop-owned: no raw patch sets it, and no code creates it yet. */
  ciWait: z.object({ pr: z.number().int().positive(), candidateSha: z.string().min(1), candidateDigest: z.string().min(1), base: z.string().min(1), ownerGeneration: z.number().int().nonnegative(), queued: z.literal(true).optional() }).optional(),
  /** The last deadline move of an extension, written with the move (card T0-EXTEND-DURABLE-INTENT): `key` is `<goal>:<card>:deadline:<to>`, unjournaled while the goal journal holds no `NOTE` with it as `eventKey`; a run written before the field has none. */
  deadlineMove: z.object({ key: z.string().min(1), from: IsoTimestamp, to: IsoTimestamp, by: z.string() }).optional(),
  updatedAt: IsoTimestamp,
});
export type CardRun = z.infer<typeof CardRun>;

// ---------------------------------------------------------------------------
// Release attempt (LC4/LC5)
// ---------------------------------------------------------------------------

export const ReleaseAttempt = z.object({
  id: z.string().min(1),
  goalId: z.string().min(1),
  generation: z.number().int().nonnegative(),
  target: DeliveryTarget,
  environment: z.string().optional(),
  database: z.string().optional(),
  state: ReleaseState,
  candidateDigest: z.string().optional(),
  sourceSha: z.string().optional(),
  configDigest: z.string().optional(),
  /** Reserved (audit item F27): no code in src sets or reads it by name. A stored value (a hand edit, or a raw `aidlc report --result release-result` patch) is kept when the attempt is read and saved again, and never names a recovery target. */
  previousHealthyRelease: z.string().optional(),
  /** Reserved (audit item F27): no code in src sets or reads it by name. A stored value (a hand edit, or a raw `aidlc report --result release-result` patch) is kept when the attempt is read and saved again, and never establishes authority. */
  authorizationRef: z.string().optional(),
  ownerGeneration: z.number().int().nonnegative().optional(),
  steps: z
    .array(
      z.object({
        name: z.string(),
        status: z.enum(['pending', 'running', 'succeeded', 'failed', 'UNKNOWN', 'skipped']),
        operationId: z.string().optional(),
      }),
    )
    .default([]),
  operations: z.array(z.string()).default([]),
  healthWindow: z.object({ from: IsoTimestamp, to: IsoTimestamp }).optional(),
  healthResult: z.enum(['PASS', 'BREACH', 'INSUFFICIENT_DATA']).optional(),
  disposition: z.enum(['delivered', 'recovered', 'failed', 'pending']).default('pending'),
  /** Reserved (audit item F27): no code in src sets or reads it by name. A stored value (a hand edit, or a raw `aidlc report --result release-result` patch) is kept when the attempt is read and saved again, and links no attempt and names no recovery target. */
  linkedAttempt: z.string().optional(),
  startedAt: IsoTimestamp,
  deadline: IsoTimestamp,
  evidence: z.array(EvidenceRef).default([]),
  stop: StopRecord.optional(),
  /** The last deadline move of an extension, written with the move (card T0-RELEASE-DEADLINE-EXTEND): `key` is `<goal>:<attempt>:deadline:<to>`, unjournaled while the goal journal holds no `NOTE` with it as `eventKey`. */
  deadlineMove: z.object({ key: z.string().min(1), from: IsoTimestamp, to: IsoTimestamp, by: z.string() }).optional(),
  updatedAt: IsoTimestamp,
});
export type ReleaseAttempt = z.infer<typeof ReleaseAttempt>;

// ---------------------------------------------------------------------------
// Goal (durable, versioned requirement + runtime record)
// ---------------------------------------------------------------------------

export const RequestSource = z.enum(['natural-language', 'card', 'issue', 'incident', 'bug-evidence']);

export const GoalRequest = z.object({
  text: z.string().min(1),
  source: RequestSource,
  ref: z.string().optional(),
  repository: z.string().optional(),
  explicitSize: RequestSize.optional(),
  explicitTarget: DeliveryTarget.optional(),
  affectedSurfaces: z.array(z.string()).default([]),
});
export type GoalRequest = z.infer<typeof GoalRequest>;

export const GoalRevision = z.object({
  revision: z.number().int().nonnegative(),
  at: IsoTimestamp,
  reason: z.string(),
  request: GoalRequest,
  supersededCards: z.record(z.string(), z.string()).default({}),
  removedCards: z.array(z.string()).default([]),
});
export type GoalRevision = z.infer<typeof GoalRevision>;

export const GoalCounters = z.object({
  planningInvocations: z.number().int().nonnegative().default(0),
  integrationRepairCycles: z.number().int().nonnegative().default(0),
});
export type GoalCounters = z.infer<typeof GoalCounters>;

export const Goal = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  /** Execution generation; advanced on takeover / fresh continuation. */
  generation: z.number().int().nonnegative(),
  /** Current accepted requirement revision. */
  revision: z.number().int().nonnegative(),
  revisions: z.array(GoalRevision).min(1),
  repository: z.string().min(1),
  routing: RoutingResult,
  target: DeliveryTarget,
  stages: z.record(DeliveryTarget, StageStatus),
  state: GoalState,
  deadlines: Deadlines,
  authorizations: z.array(AuthorizationRecord).default([]),
  cards: z.array(CardId).default([]),
  cardRevisions: z.record(z.string(), z.number().int().nonnegative()).default({}),
  /** Intent file relative to the main checkout, recorded at intake; PLAN lists its open questions. */
  intentRef: z.string().optional(),
  planRef: z.string().optional(),
  projectionRef: z.string().optional(),
  counters: GoalCounters.prefault({}),
  roleProfiles: z.array(RoleProfile).default([]),
  maxWorkers: z.number().int().min(1).max(2).default(2),
  reviewPool: z.string().default('default'),
  evidence: z.array(EvidenceRef).default([]),
  stop: StopRecord.optional(),
  terminal: z.boolean().default(false),
  linkedFrom: z.string().optional(),
  /** The writes of this record after its first, counted by the store; `GoalStore.saveGoal` refuses a snapshot with another count. */
  writes: z.number().int().nonnegative().default(0),
  /** The events of the last write, owed to the goal journal until it holds them (card T1-GOAL-OWED); absent when that write owed none. */
  journalOwed: z.array(GoalOwedEvent).optional(),
  createdAt: IsoTimestamp,
  updatedAt: IsoTimestamp,
});
export type Goal = z.infer<typeof Goal>;

// ---------------------------------------------------------------------------
// Journal events (hash-chained, append-only)
// ---------------------------------------------------------------------------

export const JournalEventType = z.enum([
  'GOAL_CREATED',
  'GOAL_ROUTED',
  'GOAL_REVISED',
  'GOAL_STATE',
  'GOAL_STOPPED',
  'GOAL_DONE',
  'GOAL_TAKEOVER',
  'PLAN_INVOKED',
  'PLAN_ACCEPTED',
  'CARDS_PROJECTED',
  'CARD_STATE',
  'CARD_DISPATCHED',
  'CARD_RESULT',
  'ATTEMPT_STARTED',
  'ATTEMPT_FINISHED',
  'REVIEW_REQUESTED',
  'REVIEW_ADMITTED',
  'REVIEW_DECIDED',
  'REVIEW_HOLD',
  'PRE_REVIEW_DECIDED',
  'FINDING_DISPUTED',
  'FINDING_ACCEPTED',
  'FINDING_RULED',
  'CI_CLASSIFIED',
  'CI_RERUN',
  'OPERATION_INTENT',
  'OPERATION_ISSUED',
  'OPERATION_RESULT',
  'OPERATION_RECONCILED',
  'RELEASE_STATE',
  'HEALTH_EVALUATED',
  'AUTHORIZATION_GRANTED',
  'AUTHORIZATION_CHECKED',
  'LEASE_ACQUIRED',
  'LEASE_RENEWED',
  'EVIDENCE_RETAINED',
  'MANIFEST_SEALED',
  'INTENT_FILED',
  'NOTE',
  'MERGE_ADOPTED',
  'SESSION_STOPPED',
]);
export type JournalEventType = z.infer<typeof JournalEventType>;

export const JournalEvent = z.object({
  seq: z.number().int().nonnegative(),
  ts: IsoTimestamp,
  type: JournalEventType,
  goalId: z.string().optional(),
  cardId: z.string().optional(),
  generation: z.number().int().nonnegative().optional(),
  actor: ActorIdentity,
  data: z.record(z.string(), z.unknown()).default({}),
  prevHash: z.string(),
  hash: Sha256Hex,
});
export type JournalEvent = z.infer<typeof JournalEvent>;

// Readers of the operation payload keys of a journal event (card T0-JOURNAL-PAYLOAD-AUDIT); the writers keep their keys.
/** The `operationId` of an event's data as stored, of any type, or undefined when the key is absent. */
export function operationIdOf(data: Record<string, unknown>): unknown {
  return data['operationId'];
}

/** The string `operationId` of a merge `OPERATION_INTENT`, or undefined for any other event. */
export function mergeIntentOperation(event: Pick<JournalEvent, 'type' | 'data'>): string | undefined {
  const operationId = operationIdOf(event.data);
  return event.type === 'OPERATION_INTENT' && event.data['kind'] === 'merge' && typeof operationId === 'string' ? operationId : undefined;
}

/** Whether the event is an `OPERATION_RESULT` or `OPERATION_RECONCILED` with status `succeeded`. */
export function succeededResult(event: Pick<JournalEvent, 'type' | 'data'>): boolean {
  return (event.type === 'OPERATION_RESULT' || event.type === 'OPERATION_RECONCILED') && event.data['status'] === 'succeeded';
}

// Owed-event and lease-event payload keys (card T0-JOURNAL-PAYLOAD-GOAL); the goal owed writer and the intent writer keep their keys.
/** The `eventKey` of an event's data as stored, or undefined when the key is absent (card T0-RELEASE-TERMINAL-REPLAY). */
export function eventKeyOf(data: Record<string, unknown>): unknown {
  return data['eventKey'];
}

/** A card-run owed event; any type but `OPERATION_RESULT` carries its key as `eventKey`, after the keys of `data`. */
export function cardOwedEvent(key: string, type: OwedEvent['type'], generation: number, data: Record<string, unknown>): OwedEvent {
  return { key, type, generation, data: type === 'OPERATION_RESULT' ? data : { ...data, eventKey: key } };
}

/** Whether `events` hold the owed event: an `OPERATION_RESULT` by the `operationId` of a result or reconciliation, any other type by its key as `eventKey`. */
export function journalHoldsOwed(owed: { key: string; type: string; data: Record<string, unknown> }, events: readonly Pick<JournalEvent, 'type' | 'data'>[]): boolean {
  if (owed.type !== 'OPERATION_RESULT') return events.some((e) => e.type === owed.type && e.data['eventKey'] === owed.key);
  return events.some((e) => (e.type === 'OPERATION_RESULT' || e.type === 'OPERATION_RECONCILED') && operationIdOf(e.data) === operationIdOf(owed.data));
}

/** Whether the event has this type and names the lease `resource` at `generation` as its `leaseGeneration`. */
export function leaseEventFor(event: Pick<JournalEvent, 'type' | 'data'>, type: JournalEventType, resource: string, generation: number): boolean {
  return event.type === type && event.data['resource'] === resource && event.data['leaseGeneration'] === generation;
}

/** Whether the event is the takeover-intent `NOTE` of `kind` for the lease `at` names, acquired at `at.acquiredAt` by `at.owner`. */
export function takeoverIntentFor(event: Pick<JournalEvent, 'type' | 'data'>, kind: string, at: { resource: string; generation: number; acquiredAt: string; owner: Pick<ActorIdentity, 'session' | 'host'> }): boolean {
  const acquirer = event.data['acquirer'] as { session?: unknown; host?: unknown } | null | undefined;
  return leaseEventFor(event, 'NOTE', at.resource, at.generation) && event.data['kind'] === kind && event.data['acquiredAt'] === at.acquiredAt && acquirer?.session === at.owner.session && acquirer?.host === at.owner.host;
}

// ---------------------------------------------------------------------------
// Coordination (MS1-MS5)
// ---------------------------------------------------------------------------

export const Lease = z.object({
  resourceKey: z.string().min(1),
  generation: z.number().int().nonnegative(),
  owner: ActorIdentity,
  operation: z.string().optional(),
  acquiredAt: IsoTimestamp,
  heartbeatAt: IsoTimestamp,
  expiresAt: IsoTimestamp,
  released: z.boolean().default(false),
});
export type Lease = z.infer<typeof Lease>;

/** Lease ownership is per session on a host; pid and processStart identify the process instance for reconciliation only. */
export function sameLeaseOwner(owner: Pick<ActorIdentity, 'session' | 'host'>, actor: Pick<ActorIdentity, 'session' | 'host'>): boolean {
  return owner.session === actor.session && owner.host === actor.host;
}

/** A lease is live when it is unreleased and its expiresAt is at or after `now`; a time Date.parse cannot read gives not live. */
export function leaseLive(lease: Pick<Lease, 'released' | 'expiresAt'>, now: IsoTimestamp): boolean {
  return !lease.released && Date.parse(lease.expiresAt) >= Date.parse(now);
}

export const ReviewRequestState = z.enum(['queued', 'running', 'retry-after', 'lost', 'completed', 'cancelled']);
export type ReviewRequestState = z.infer<typeof ReviewRequestState>;

export const ReviewRequest = z.object({
  key: z.string().min(1),
  pool: z.string().min(1),
  repository: z.string().min(1),
  candidateDigest: z.string().min(1),
  base: z.string().min(1),
  policyVersion: z.string().min(1),
  reviewer: z.string().min(1),
  requesters: z.array(z.string()).min(1),
  seq: z.number().int().nonnegative(),
  state: ReviewRequestState,
  enqueuedAt: IsoTimestamp,
  deadline: IsoTimestamp,
  startedAt: IsoTimestamp.optional(),
  retryAfter: IsoTimestamp.optional(),
  finishedAt: IsoTimestamp.optional(),
  slotOwner: ActorIdentity.optional(),
  attempts: z.number().int().nonnegative().default(0),
  verdictRef: z.string().optional(),
  lastError: z.string().optional(),
});
export type ReviewRequest = z.infer<typeof ReviewRequest>;

export const ReviewPool = z.object({
  pool: z.string().min(1),
  maxConcurrent: z.number().int().positive().default(1),
  active: z.array(z.string()).default([]),
  resetAt: IsoTimestamp.optional(),
  notificationOwner: ActorIdentity.optional(),
  nextSeq: z.number().int().nonnegative().default(0),
  usageKnown: z.boolean().default(false),
  updatedAt: IsoTimestamp,
  /** The last `ReviewQueue.setPoolLimit` (`aidlc review limit`): its evidence when one was given, who set it and when. */
  limit: z.object({ evidence: z.string().optional(), by: ActorIdentity, at: IsoTimestamp }).optional(),
});
export type ReviewPool = z.infer<typeof ReviewPool>;

// ---------------------------------------------------------------------------
// Health (LC7)
// ---------------------------------------------------------------------------

export const HealthSignal = z.object({
  name: z.string().min(1),
  source: z.string().min(1),
  baseline: z.number().optional(),
  threshold: z.object({ op: z.enum(['<', '<=', '>', '>=', '==']), value: z.number() }),
  observed: z.number().optional(),
  samples: z.number().int().nonnegative(),
  minSamples: z.number().int().positive(),
  lastSampleAt: IsoTimestamp.optional(),
  maxStalenessMs: z.number().int().positive(),
  synthetic: z.boolean().default(false),
  probeAvailable: z.boolean().default(true),
});
export type HealthSignal = z.infer<typeof HealthSignal>;

export const HealthResult = z.enum(['PASS', 'BREACH', 'INSUFFICIENT_DATA']);
export type HealthResult = z.infer<typeof HealthResult>;

// ---------------------------------------------------------------------------
// Incident ledger (`incidents/incidents.json`)
// ---------------------------------------------------------------------------

/** One breach identity of the incident ledger; a key the schema does not name is kept as read. */
export const IncidentRecord = z.looseObject({
  identity: z.string().min(1),
  firstSeen: IsoTimestamp,
  lastSeen: IsoTimestamp,
  count: z.number().int().positive(),
  intentFile: z.string().optional(),
  /** When the latest intent was attached: the start of the dedupe window. A record written before this field has none, and `firstSeen` stands in. */
  filedAt: IsoTimestamp.optional(),
  disposition: z.enum(['open', 'fix-now', 'scheduled', 'dismissed']),
  dismissReason: z.string().optional(),
});
export type IncidentRecord = z.infer<typeof IncidentRecord>;

/** Containers (objects and arrays) a ledger may nest, the ledger object itself counting as 1: a record is 2, an object-valued field of a record is 3. */
const MAX_LEDGER_DEPTH = 64;

/**
 * The first problem of parsed ledger JSON that the record parse would hide or the store's serializer could not survive, in the order a depth-first search
 * meets them (a container is checked for the limit, then for an own `__proto__` key, and its children follow in key order):
 * a container nested deeper than `MAX_LEDGER_DEPTH`, reported at its own path, or an own `__proto__` key, which the record parse and the serializer drop.
 * An explicit stack, not recursion: a value nested thousands of levels deep (which `JSON.parse` reads) must not overflow the call stack, and the search stops at the first container past the limit.
 */
function ledgerIssue(root: unknown): { path: string[]; message: string } | undefined {
  type Step = { key: string; up: Step | undefined };
  const stack: Array<{ value: unknown; at: Step | undefined; depth: number }> = [{ value: root, at: undefined, depth: 1 }];
  const pathOf = (at: Step | undefined): string[] => {
    const keys: string[] = [];
    for (let step = at; step; step = step.up) keys.push(step.key);
    return keys.reverse();
  };
  while (stack.length > 0) {
    const { value, at, depth } = stack.pop()!;
    if (typeof value !== 'object' || value === null) continue;
    if (depth > MAX_LEDGER_DEPTH) return { path: pathOf(at), message: `nesting deeper than ${MAX_LEDGER_DEPTH} levels is not allowed` };
    if (Object.hasOwn(value, '__proto__')) return { path: [...pathOf(at), '__proto__'], message: 'an own "__proto__" key is not allowed' };
    // The children are the ones the store's serializer visits (`sortKeys` in src/state/store.ts): an array by index from 0 to its length (`Array.prototype.map`
    // reaches an element that is not enumerable; a hole reads as undefined and is skipped), an object by its enumerable own keys. They are pushed in reverse so that they are searched in order.
    const keys = Array.isArray(value) ? undefined : Object.keys(value);
    for (let i = (keys ? keys.length : (value as unknown[]).length) - 1; i >= 0; i--) {
      const key = keys ? keys[i]! : String(i);
      stack.push({ value: (value as Record<string, unknown>)[key], at: { key, up: at }, depth: depth + 1 });
    }
  }
  return undefined;
}

export const IncidentLedgerFile = z
  .unknown()
  .superRefine((value, ctx) => {
    const issue = ledgerIssue(value);
    if (issue) ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
  })
  .pipe(z.record(z.string(), IncidentRecord));
export type IncidentLedgerFile = z.infer<typeof IncidentLedgerFile>;

// ---------------------------------------------------------------------------
// Orchestrator records (aidlc orch; spec orchestrator, Interfaces and contracts)
// ---------------------------------------------------------------------------

/** A non-empty string: a session, an item id, a model or a goal id. */
const OrchText = z.string().min(1);
/** A reason that holds a character that is not white space. */
const OrchReason = z.string().regex(/\S/, 'reason must hold a character that is not white space');
/** The generation of an item, counting its claims from 1. */
const OrchGeneration = z.number().int().min(1);
/** The cards of a claim or an item: 1 to 3 distinct card ids. */
const OrchCards = z.array(CardId).min(1).max(3).refine((cards) => new Set(cards).size === cards.length, 'cards must be distinct');

/** A hold on a card (spec R26). */
export const OrchHold = z.object({ card: CardId, item: OrchText, reason: OrchReason, by: OrchText, at: IsoTimestamp });
export type OrchHold = z.infer<typeof OrchHold>;

/** The release of a hold on a card (spec R27). */
export const OrchUnhold = z.object({ card: CardId, reason: OrchReason, by: OrchText, at: IsoTimestamp });
export type OrchUnhold = z.infer<typeof OrchUnhold>;

/** The verdict on one generation of an item (spec R31, R32). */
export const OrchVerdict = z.object({ item: OrchText, generation: OrchGeneration, verdict: z.enum(['agree', 'disagree']), reason: OrchReason, by: OrchText, at: IsoTimestamp });
export type OrchVerdict = z.infer<typeof OrchVerdict>;

/**
 * A claim of an item's cards (spec R18, R24 to R26, R32). Each own key of the raw `goals` must be one of the raw `cards`, refused at `goals`.
 * The check reads the raw keys because the record parse drops an own `__proto__` key and reports a key that is not a card id at a deeper path.
 */
export const OrchClaim = z
  .unknown()
  .superRefine((raw, ctx) => {
    const { cards, goals } = Object(raw) as { cards?: unknown; goals?: unknown };
    if (Object.keys(Object(goals)).some((card) => !(Array.isArray(cards) && cards.includes(card)))) ctx.addIssue({ code: 'custom', path: ['goals'], message: 'each key of goals must be a card of the claim' });
  })
  .pipe(z.object({
    item: OrchText,
    cards: OrchCards,
    session: OrchText,
    at: IsoTimestamp,
    generation: OrchGeneration,
    goals: z.record(CardId, OrchText).default({}),
    ended: z.object({ at: IsoTimestamp, by: OrchText, cause: z.enum(['release', 'hold', 'disagree']), reason: OrchText.optional() }).optional(),
  }));
export type OrchClaim = z.infer<typeof OrchClaim>;

/** The orch ledger (spec R16). */
export const OrchLedger = z.object({ claims: z.array(OrchClaim).default([]), holds: z.array(OrchHold).default([]), verdicts: z.array(OrchVerdict).default([]), unholds: z.array(OrchUnhold).default([]) });
export type OrchLedger = z.infer<typeof OrchLedger>;

/** One unit of dispatch: one card, or a group of 2 or 3 cards (spec R12, R14). */
export const OrchItem = z
  .object({ id: OrchText, kind: z.enum(['card', 'group']), cards: OrchCards, model: OrchText, effort: EffortLevel })
  .superRefine((item, ctx) => {
    if (item.kind === 'card' ? item.cards.length !== 1 : item.cards.length < 2) ctx.addIssue({ code: 'custom', path: ['cards'], message: 'a card item has one card and a group 2 or 3' });
  });
export type OrchItem = z.infer<typeof OrchItem>;

/** The one move of `aidlc orch`: `wait` has 0 free lanes, `idle` free lanes and no item, `dispatch` 1 to `free` items (spec R13, R19). */
export const OrchDirective = z
  .object({
    kind: z.enum(['dispatch', 'wait', 'idle']),
    cpuBusy: z.number().min(0).max(100),
    lanes: z.object({ target: z.number().int().min(1), running: z.number().int().min(0), free: z.number().int().min(0) }),
    items: z.array(OrchItem),
    holds: z.array(OrchHold),
    reasons: z.array(z.string()),
    /** The open goals that no session seems to work on (`unattendedGoal`, issue 1762): `aidlc orch` always prints it, a directive of an earlier version has none. `card` null is the goal lease. */
    unattended: z.array(z.object({ goal: OrchText, cards: z.array(CardId), claim: z.object({ item: OrchText, generation: OrchGeneration }).nullable(), updatedAt: IsoTimestamp, unreadable: z.array(z.object({ card: CardId.nullable(), record: z.enum(['lease', 'run']) })), show: OrchText.nullable() })).optional(),
  })
  .superRefine(({ kind, lanes, items }, ctx) => {
    if (kind === 'wait' ? lanes.free > 0 : kind === 'idle' && lanes.free === 0) ctx.addIssue({ code: 'custom', path: ['lanes', 'free'], message: 'wait has 0 free lanes and idle has free lanes' });
    if (kind === 'dispatch' ? items.length === 0 || items.length > lanes.free : items.length > 0) ctx.addIssue({ code: 'custom', path: ['items'], message: 'wait and idle have no item; dispatch has 1 to free items' });
  });
export type OrchDirective = z.infer<typeof OrchDirective>;

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

export function nowIso(): IsoTimestamp {
  return new Date().toISOString();
}

export function addMs(ts: IsoTimestamp, ms: number): IsoTimestamp {
  return new Date(Date.parse(ts) + ms).toISOString();
}

export function minIso(a: IsoTimestamp, b: IsoTimestamp): IsoTimestamp {
  return Date.parse(a) <= Date.parse(b) ? a : b;
}

export const HOUR_MS = 60 * 60 * 1000;
export const MINUTE_MS = 60 * 1000;
export const CARD_LIMIT_MS = 3 * HOUR_MS;
export const ARC_LIMIT_MS = 12 * HOUR_MS;
export const RECONCILE_GRACE_MS = 5 * MINUTE_MS;
/** The lease TTL when a claim or heartbeat names none; the lease store and the hook heartbeat both read it here. */
export const DEFAULT_LEASE_TTL_MS = 10 * 60 * 1000;
export const MAX_WORKERS_DEFAULT = 2;
export const MAX_SUBSTANTIVE_REVIEW_DECISIONS = 2;
/** R3 decisions of a command reviewer on one card run while its blocks raise new findings (card T1-EFF-R3-PROGRESS). */
export const MAX_R3_DECISIONS = 4;
export const MAX_NO_VERDICT_RETRIES = 1;
/** The quota hold of a reviewer or the ship-path pool when the answer names no retry time (card T0-REVIEW-INPUT-STEPS). */
export const DEFAULT_QUOTA_HOLD_MS = 15 * MINUTE_MS;
export const MAX_CI_TRANSIENT_RERUNS = 1;
export const MAX_INTEGRATION_REPAIR_CYCLES = 1;
export const MAX_PLANNING_INVOCATIONS = 2;

// The credential patterns of secrets-guard: the guard and the follow-up issue body read them (card T0-FOLLOWUP-SECRET-CHECK).
/** An entry: the pattern of its token forms and its name in the reason. */
const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/(?:sk|rk)-ant-[A-Za-z0-9_-]{20,}/, 'Anthropic API key'],
  [/sk-[A-Za-z0-9]{32,}/, 'OpenAI-style secret key'],
  // The newer token forms, and the ghp_ and github_pat_ forms, are entries of their own, so a placeholder match of one
  // form cannot take in a token of another form.
  [/sk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{32,}/, 'OpenAI-style secret key'],
  [/AKIA[0-9A-Z]{16}/, 'AWS access key id'],
  [/ghp_[A-Za-z0-9]{36}/, 'GitHub token'],
  [/github_pat_[A-Za-z0-9_]{22,}/, 'GitHub token'],
  [/gh[ousr]_[A-Za-z0-9]{36}/, 'GitHub token'],
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'private key'],
  [/xox[baprs]-[A-Za-z0-9-]{10,}/, 'Slack token'],
  [/(?:password|passwd|secret|api[_-]?key|token)\s*[:=]\s*['"][^'"\s]{12,}['"]/i, 'inline credential assignment'],
];

/** A placeholder word, in any case. */
const PLACEHOLDER = /example|placeholder|xxxx|<your|\$\{/i;
const PLACEHOLDER_AT = new RegExp(PLACEHOLDER.source, 'iy');

/**
 * Where the last placeholder word of a match starts, as an index into the match itself: the match is not case-mapped,
 * since U+0130 has a lower case of two UTF-16 units and would move the index (R3 decision 1, finding F1).
 */
function lastPlaceholderStart(match: string): number {
  for (let i = match.length - 1; i >= 0; i--) {
    PLACEHOLDER_AT.lastIndex = i;
    if (PLACEHOLDER_AT.test(match)) return i;
  }
  return -1;
}

/** The name of the first credential pattern with a match in `text` that is no placeholder, else undefined. */
export function credentialKind(text: string): string | undefined {
  for (const [re, name] of SECRET_PATTERNS) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
    for (let m = g.exec(text); m; m = g.exec(text)) {
      if (PLACEHOLDER.test(m[0])) {
        // Every entry reads on from just after the last placeholder word, so a token that starts inside the match is read too.
        g.lastIndex = m.index + lastPlaceholderStart(m[0]) + 1;
        continue;
      }
      return name;
    }
  }
  return undefined;
}

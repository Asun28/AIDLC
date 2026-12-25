/**
 * What a card run does with the result of a ship: each outcome of the ship path gives the next state, its records and its
 * directive.
 */
import { createHash } from 'node:crypto';
import { CLOSE_REASON, REVIEW_FIX_REASON } from '../core/card-machine.ts';
import { checkAdmission } from '../core/deadlines.ts';
import { redChecks } from '../core/ci-red-checks.ts';
import { afterShipFailure, ladderNumber, reopenAfterReviewBlock, repairAction, type ShipFailureStep } from '../core/effort.ts';
import { classifyVerdict, decideStanding, recordFindings, recordReviewOutcome, type RecordFindingsInput, type RecordFindingsResult } from '../core/review-policy.ts';
import { classifyCiFailure, classifyCiObservation, canRerun, recordRerunIntent, type RerunDecision } from '../core/ci-policy.ts';
import { makeStop } from '../core/stop.ts';
import { type CardRun, DEFAULT_QUOTA_HOLD_MS, MAX_SUBSTANTIVE_REVIEW_DECISIONS, ShippedFacts, type Card, type EffortLevel, type Goal, type OwedEvent, type PrInfo, type ReviewInvocation, type ReviewLedger, type StopRecord, type Verdict } from '../core/types.ts';
import type { ShipResult } from '../delivery/ship.ts';
import { REPRO_REQUEST } from '../review/repro.ts';
import { PRE_EXISTING_TAG, changedLineRanges, citedReasonsOf, collectCandidateDiff, stripAdvisoryTags, type ChangedLines } from '../review/pre-review.ts';
import type { CardDirective, CardHost } from './card-host.ts';
import { type ReviewCommonDeps, classRepairNote, findingIdentities, formalReviewerNames, keepReceipt, pinDecided, quotedList, reviewCheckout, reviewNextAction, ruledPass, withContest } from './card-review-common.ts';
import { type ClosureDeps, close } from './card-closure.ts';

/**
 * What the functions of this file read through `deps`: members of `CardHost`, and what the functions they call in other
 * files read.
 */
export type ShipResultDeps = Pick<CardHost, 'repo' | 'config' | 'queue' | 'ops' | 'git' | 'gh' | 'runner' | 'shipPath' | 'clock' | 'journal' | 'worktreePath' | 'storedReason' | 'updateRun' | 'owe' | 'owedWith' | 'deliverOwed' | 'buildSkills'> & ReviewCommonDeps & ClosureDeps;

/**
 * True only when a line of the ship output is git's or GitHub's own merge-conflict diagnostic, anchored at the start of
 * the line: `CONFLICT (...)`, `Automatic merge failed; fix conflicts and then commit the result.`, `Merge conflict in ...`,
 * or gh's `Pull request #N is not mergeable: the merge commit cannot be cleanly created` (optionally behind gh's failure
 * glyph). A quoted message, a resume command or a card id never starts a line that way, so they never count, while a
 * genuine diagnostic that happens to mention a file such as `resume.ts` still does.
 */
export function hasConflictDiagnostic(receipt: { stdout: string; stderr: string }): boolean {
  const diagnostic = [
    /^CONFLICT \(/,
    /^Automatic merge failed; fix conflicts and then commit the result\.$/,
    /^Merge conflict in /,
    /^(?:X |\u2717 )?Pull request #\d+ is not mergeable: the merge commit cannot be cleanly created/,
  ];
  return `${receipt.stdout}\n${receipt.stderr}`
    .split(/\r?\n/)
    .map((l) => l.trim())
    .some((line) => diagnostic.some((re) => re.test(line)));
}

/** A ship-side setback that is not the code's fault (a merge conflict, a rejected RED receipt) reopens a succeeded episode so the next attempt is admitted without counting a failure. */
export function reopenEpisode(episode: NonNullable<CardRun['effort']> | undefined): NonNullable<CardRun['effort']> | undefined {
  if (!episode || episode.terminal !== 'succeeded') return episode;
  return { ...episode, terminal: undefined };
}

/**
 * The changed lines a ship-path document's [pre-existing] reasons are judged against (card T1-REVIEW-PRE-EXISTING): the
 * candidate diff against the run's base, pinned to the candidate, under `formalReview.maxDiffBytes`, collected only for a
 * document that carries the tag. A failed, empty or oversized collection returns none, so the tag is ignored and the document is
 * classified as it was before.
 */
function shipChangedLines(deps: ShipResultDeps, run: CardRun, verdict: Verdict): ChangedLines | undefined {
  const reasons = [...verdict.reasons, ...(verdict.axes?.spec?.reasons ?? []), ...(verdict.axes?.standards?.reasons ?? [])];
  if (!reasons.some((r) => PRE_EXISTING_TAG.test(r))) return undefined;
  try {
    const head = deps.repo.isGit && run.candidate?.sha ? run.candidate.sha : 'HEAD';
    const { changedPaths, diff } = collectCandidateDiff(deps.runner, reviewCheckout(deps, run), run.base?.oid ?? deps.config.base, deps.config.formalReview.maxDiffBytes, head, 'formalReview.maxDiffBytes');
    // A diff with no hunk text (an empty answer from git) reads nothing: no map, so the tag is ignored and a block stands.
    return diff.trim() ? changedLineRanges(diff, changedPaths) : undefined;
  } catch {
    return undefined;
  }
}

export function applyShipResult(deps: ShipResultDeps, goal: Goal, card: Card, run: CardRun, result: ShipResult, operationId: string, reviewKey: string, candidateDigest: string, bindings: { policyHash?: string; deltaPaths?: string[] } = {}, resume?: number): { run: CardRun; directive: CardDirective } {
  const now = deps.clock();
  const verdictInfo = deps.shipPath.readVerdict(card.id);
  // R10 on the ship path: the document is classified with its tagged reasons moved to advisory notes (a block carried only
  // by [question] or [suggestion] reasons, or by [pre-existing] reasons on unchanged lines, is a pass with the notes, no block
  // consumed); the artifact identity below keeps the document as written.
  const stripped = verdictInfo.verdict ? stripAdvisoryTags(verdictInfo.verdict, shipChangedLines(deps, run, verdictInfo.verdict)) : undefined;
  const shipVerdict = stripped?.verdict;
  const shipAdvisory = stripped?.advisory ?? [];
  // A completed pass that names no `sha` is no verdict when the ship refused it, as one for another commit is.
  const unbound = result.outcome === 'review-no-verdict' && verdictInfo.verdict?.verdict === 'pass' && !verdictInfo.verdict.sha && (verdictInfo.verdict.run_status ?? 'success') === 'success';
  const classified = classifyVerdict(unbound ? undefined : shipVerdict, { candidateSha: run.candidate?.sha, tier: card.tier, gateRequired: deps.config.gateRequired, receipt: unbound ? undefined : result.receipt });
  const invocationId = `ship:${operationId}`;
  let review = run.review;
  let reviewDecision: ReturnType<typeof recordReviewOutcome>['decision'] | undefined;
  // The document the command-run formal reviewer already decided for this candidate, re-read by the ship
  // path, is the same artifact and never a second decision; any other ship review outcome is recorded.
  const formal = deps.config.formalReview;
  const commandReviewers = formal.command.length ? formalReviewerNames(deps) : undefined;
  const decidedByCommand = commandReviewers !== undefined && run.review.invocations.some((i) => commandReviewers.has(i.reviewer) && i.candidateDigest === candidateDigest && (i.outcome === 'pass' || i.outcome === 'block'));
  const rawDoc = (() => {
    try {
      return verdictInfo.raw ? (JSON.parse(verdictInfo.raw) as { reviewer?: string; sha?: string; policy_hash?: unknown }) : undefined;
    } catch {
      return undefined;
    }
  })();
  // The hash the document names is the hash of the policy its reviewer applied (R8); a document naming none is bound to the
  // policy in force at dispatch (only a record from before the field carries none).
  const shipPolicyHash = typeof rawDoc?.policy_hash === 'string' ? rawDoc.policy_hash : bindings.policyHash;
  const last = run.review.lastVerdict;
  // Identity is the document itself: same reviewer (when the raw document names one), same sha, same verdict and
  // reasons as the command's recorded decision (an advisory block is published as a pass with `advisory`).
  const commandVerdict = last?.verdict === 'block' && !classifyVerdict(last, { candidateSha: run.candidate?.sha, tier: card.tier, gateRequired: deps.config.gateRequired }).mergeBlocking ? 'pass' : last?.verdict;
  const commandReasons = commandVerdict === 'pass' ? [] : (last?.reasons ?? []);
  const sameArtifact =
    decidedByCommand &&
    last !== undefined &&
    verdictInfo.verdict !== undefined &&
    verdictInfo.verdict.sha === run.candidate?.sha &&
    (!rawDoc || (rawDoc.reviewer !== undefined && commandReviewers?.has(rawDoc.reviewer) === true && rawDoc.sha === run.candidate?.sha)) &&
    verdictInfo.verdict.verdict === commandVerdict &&
    JSON.stringify(verdictInfo.verdict.reasons) === JSON.stringify(commandReasons);
  // The canonical document of a pass by ruling (`publishRuled`), re-read by the ship path, is that ruled pass and never a
  // new decision: a ship pass recorded after it would become the candidate's latest decision and hide it (card T1-REVIEW-RULE-SHIP).
  const ruled = ruledPass(run);
  const ruledArtifact = ruled !== undefined && verdictInfo.verdict?.verdict === 'pass' && verdictInfo.verdict.sha === run.candidate?.sha && (!rawDoc || (rawDoc.reviewer === ruled.reviewer && rawDoc.sha === run.candidate?.sha));
  // Record a substantive decision only when a verdict exists or the ship outcome is review-related; a
  // merge without a readable verdict is noted as evidence, never counted as a decision or a retry.
  // A ship-path verdict file re-read for the same candidate (a CI retry re-reading an unchanged advisory verdict) is the
  // same decision: it is recorded once.
  const artifactDigest = verdictInfo.verdict ? createHash('sha256').update(JSON.stringify(verdictInfo.verdict)).digest('hex') : undefined;
  const standingFor = (ledger: ReviewLedger): ReviewInvocation | undefined => (artifactDigest !== undefined && !unbound ? [...ledger.invocations].reverse().find((i) => i.candidateDigest === candidateDigest && i.artifactDigest === artifactDigest && (i.outcome === 'pass' || i.outcome === 'block')) : undefined);
  // A resume (`resume`, card T0-SHIP-CI-WAIT-RESUME R4) records no review decision and makes no pool step.
  if (resume === undefined && !sameArtifact && !ruledArtifact && (verdictInfo.verdict || ['review-blocked', 'review-no-verdict'].includes(result.outcome))) {
    // The decision, its counters and its findings are recorded in one locked update against the record as it is at
    // completion: a failure after the write leaves a consistent ledger, and the same artifact (a CI retry re-reading an
    // unchanged verdict, a replay of this operation) is never a second decision or a second finding. The ship-path
    // reviewer receives no prompt, so it delivered no findings: a re-raise answers no dispute and a pass resolves nothing.
    let rec: ReturnType<typeof recordReviewOutcome> | undefined;
    let recorded = false;
    let found: RecordFindingsResult = { findings: run.findings, raised: [], reraised: [], resolved: [] };
    const pin = pinDecided(deps, classified.outcome, reviewCheckout(deps, run), run.candidate?.sha);
    const identities = shipVerdict && (classified.outcome === 'block-defect' || classified.outcome === 'block-advisory') ? findingIdentities(deps, reviewCheckout(deps, run), run.candidate?.sha, citedReasonsOf(shipVerdict)) : {};
    const locked = deps.updateRun(goal.id, card.id, (persisted) => {
      const current = persisted ?? run;
      rec = undefined;
      recorded = false;
      found = { findings: current.findings, raised: [], reraised: [], resolved: [] };
      if (standingFor(current.review)) return current;
      rec = recordReviewOutcome(current.review, { invocationId, candidateDigest, candidateSha: run.candidate?.sha, artifactDigest, base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer: deps.config.reviewer, requestedAt: now, mergeBlocking: classified.mergeBlocking, policyHash: shipPolicyHash, ...(shipAdvisory.length ? { advisory: shipAdvisory } : {}) }, classified, shipVerdict, verdictInfo.rounds !== undefined ? Math.max(0, verdictInfo.rounds - current.review.scriptCounter) : 0);
      recorded = rec.ledger.invocations.length > current.review.invocations.length;
      if (!recorded) return current;
      // Findings of a ship-path decision: every cited reason of a block (root or axis, advisory included), ids allocated on
      // the locked record (a dispute saved during the ship is kept).
      const decidedOutcome = classified.outcome === 'block-defect' || classified.outcome === 'block-advisory' ? 'block' : classified.outcome === 'pass' ? 'pass' : 'no-verdict'; // a routed skip decides nothing about the findings
      const input: RecordFindingsInput = { stage: 'formal', round: rec.ledger.substantiveDecisions, candidateSha: run.candidate?.sha, at: now, outcome: decidedOutcome, reasons: decidedOutcome === 'block' && shipVerdict ? citedReasonsOf(shipVerdict) : [], advisory: classified.outcome === 'block-advisory', seen: {}, deltaPaths: bindings.deltaPaths, identities };
      found = recordFindings(current.findings, input);
      return { ...current, review: rec.ledger, findings: found.findings };
    });
    run = { ...run, review: locked.review, findings: locked.findings };
    review = locked.review;
    const standing = standingFor(review);
    // The ledger's standing decision for an artifact already recorded decides again; nothing new is recorded.
    reviewDecision = rec ? rec.decision : standing ? (standing.outcome === 'block' && classified.mergeBlocking ? decideStanding(review, classified) : { action: 'proceed-merge' }) : undefined;
    if (recorded && rec) deps.journal(goal.id).append({ type: 'REVIEW_DECIDED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { invocationId, outcome: classified.outcome, mergeBlocking: classified.mergeBlocking, decision: rec.decision.action, runStatus: classified.runStatus, findings: found.raised, reraised: found.reraised, resolved: found.resolved, advisory: shipAdvisory, policyHash: shipPolicyHash, ...pin } });
  }
  // The queue slot and the operation are settled before the outcome is applied. Only a review-no-verdict outcome holds the
  // pool on a quota message: the receipt is the output of the whole ship command (git, gh, the CI gate log), so any other
  // outcome settles its request whatever quota words it carries, and a merged or CI-red ship never leaves its request held.
  let holdUntil = new Date(Date.parse(now) + DEFAULT_QUOTA_HOLD_MS).toISOString();
  let unsettled = '';
  if (resume !== undefined) {
    // A resume made no review request (R4): there is none to settle.
  } else if (result.outcome === 'review-no-verdict' && classified.outcome === 'quota-hold') {
    deps.queue.hold(reviewKey, holdUntil, 'reviewer reported rate limit/quota', now);
    // The pool can keep a later reset than this hold (issue 54): the wait below names the hold the pool keeps.
    holdUntil = deps.queue.heldUntil(goal.reviewPool, holdUntil, now);
    deps.journal(goal.id).append({ type: 'REVIEW_HOLD', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key: reviewKey } });
  } else if (result.outcome === 'unclassified' && result.receipt.timedOut) {
    deps.queue.markLost(reviewKey, 'ship timed out; look up the review before releasing the slot');
  } else {
    try {
      deps.queue.complete(reviewKey, verdictInfo.file ?? 'no-verdict', now);
    } catch (err) {
      // A merge is recorded whatever the pool does (card T0-SHIP-POOL-AFTER-MERGE, issue 1033); the directive names the request.
      if (result.outcome !== 'merged' && result.outcome !== 'merge-unconfirmed') throw err;
      unsettled = ` The review-pool request ${reviewKey} was not completed (${(err as Error).message}). Once this process has exited, \`aidlc review release ${reviewKey} --reason "<why>"\` frees its slot if it is still running.`;
    }
  }
  const evidenceEntry = { id: `ship-${operationId}`, kind: 'artifact' as const, createdAt: now, candidateDigest, note: `ship ${result.outcome}: ${result.sentinels.join(' ')}`.slice(0, 500) };
  // The outcome is applied to the record locked at that moment, never to the snapshot the ship was issued from: a
  // dispute or a decision recorded during the ship survives, and a candidate recorded meanwhile (a new attempt during
  // a long ship) or a stop saved meanwhile is never overwritten by the shipped candidate's outcome. That outcome is then
  // history: the decision, the findings, the evidence and the operation result stay with the shipped candidate and the
  // run is left where the newer candidate or the stop put it.
  // The patch of each outcome is computed from the locked record (its ledger, receipts and effort as they are at that
  // moment, a decision or a failed check recorded meanwhile included); the ledger written in the decision transaction
  // above is never replaced by the copy captured then.
  const history = { superseded: false, stopped: false, newer: 'none' };
  // A failed ship's result (card T0-SHIP-LOST-APPEND-FAILED): owed in `finish`'s write, marked `failed` in the ledger after it,
  // and appended after the caller's step, a refutation's before it, a patch's after it; a history result is owed in its place (T0-SHIP-APPENDS-OWED).
  let failed: OwedEvent | undefined;
  let refuteOwed: OwedEvent[] = [];
  const status = result.outcome === 'merged' || result.outcome === 'merge-unconfirmed' || result.outcome === 'effect-unknown' ? 'UNKNOWN' : 'failed';
  let historyOwed: OwedEvent | undefined;
  const owedHistory = (latest: CardRun) => deps.owedWith(goal.id, latest, (historyOwed = deps.owe(goal, 'OPERATION_RESULT', { operationId, status, outcome: result.outcome, superseded: history.superseded, stoppedMeanwhile: history.stopped })));
  const finish = (patchOf: (latest: CardRun) => Partial<CardRun>, then: (saved: CardRun) => { run: CardRun; directive: CardDirective }): { run: CardRun; directive: CardDirective } => {
    let owing: OwedEvent[] = [];
    const saved = deps.updateRun(goal.id, card.id, (current) => {
      const latest = current ?? run;
      const evidence = [...latest.evidence, evidenceEntry];
      if ((latest.candidate?.digest ?? 'unknown') !== candidateDigest) {
        history.superseded = true;
        history.newer = latest.candidate?.digest?.slice(0, 12) ?? 'none';
        return { ...latest, evidence, journalOwed: owedHistory(latest) };
      }
      if (latest.stop || latest.state === 'STOP') {
        history.stopped = true;
        return { ...latest, evidence, journalOwed: owedHistory(latest) };
      }
      // A resume result other than these three ends the CI wait (card T0-SHIP-CI-WAIT-RESULTS R1).
      const endsWait = resume !== undefined && !['ci-timeout', 'review-blocked', 'review-no-verdict', 'merge-queued'].includes(result.outcome);
      const patch = patchOf(latest);
      if (failed) owing = [...refuteOwed, failed, ...(patch.journalOwed ?? [])];
      return { ...latest, ...patch, ...(failed ? { journalOwed: deps.owedWith(goal.id, latest, ...owing) } : {}), ...(endsWait ? { ciWait: undefined } : {}), evidence };
    });
    if (!history.superseded && !history.stopped && failed) {
      deps.ops.markResult(operationId, 'failed', { error: `${result.outcome}: ${result.detail}` }, now);
      const applied = then(saved);
      deps.deliverOwed(goal, card, saved, { keys: owing.map((o) => o.key) });
      return applied;
    }
    if (!history.superseded && !history.stopped) return then(saved);
    const why = history.superseded ? `candidate ${candidateDigest.slice(0, 12)} was replaced by ${history.newer}` : `the card run was stopped (${saved.stop?.reason ?? 'STOP'})`;
    deps.ops.markResult(operationId, status, { evidenceRef: `ship-${operationId}`, error: `ship ${result.outcome}: ${why} while the ship was in flight` }, now);
    deps.deliverOwed(goal, card, saved, { keys: [historyOwed!.key] });
    const merged = status === 'UNKNOWN' ? ', and its merge is an unresolved operation to reconcile' : '';
    if (history.stopped) {
      const stop = saved.stop ?? makeStop('card', `stopped while the ship was in flight; the ship result (${result.outcome}) is history${merged}`, 'inspect the card run record', { at: now, global: false });
      return { run: saved, directive: { kind: 'stop', cardId: card.id, stop, narration: `${stop.detail}. The ship result (${result.outcome}) is recorded as history for candidate ${candidateDigest.slice(0, 12)}${merged}.` } };
    }
    return { run: saved, directive: { kind: 'wait', cardId: card.id, on: 'candidate-changed', pollSeconds: 0, narration: `The candidate changed while the ship was in flight (${candidateDigest.slice(0, 12)} shipped, ${history.newer} recorded meanwhile): the ship result (${result.outcome}) is recorded as history for the shipped candidate${merged}; run \`aidlc card next ${card.id}\` for the current candidate.` } };
  };

  if (result.outcome === 'merged' || result.outcome === 'merge-unconfirmed') {
    // An exit 0 without the adapter's merge contract (card T0-EXIT-ZERO-NOT-MERGED) is reconciled, never read as a merge:
    // gh's PR view decides when gh answers, the merge token only when it does not, and a PR gh reads as not merged at the
    // candidate stops the card.
    const unconfirmed = result.outcome === 'merge-unconfirmed';
    // The directive names a request whose completion above was refused (issue 1033).
    const noted = (applied: { run: CardRun; directive: CardDirective }) => (unsettled ? { ...applied, directive: { ...applied.directive, narration: `${applied.directive.narration}${unsettled}` } } : applied);
    const token = deps.shipPath.readMergeToken(card.id);
    const pr = result.prNumber ?? token?.mergedPr;
    // The PR as GitHub reports it: the merge check when the token does not settle it, and the facts of a verified merge.
    let view: PrInfo | undefined;
    if (pr && deps.config.repository) {
      try {
        view = deps.gh.prView(deps.config.repository, pr, deps.repo.mainRoot);
      } catch {
        view = undefined;
      }
    }
    let mergeVerified = false;
    const sha = run.candidate?.sha;
    // gh answers a ship only with the PR it asked for, in a known state, at a named head; any other answer counts as none
    // (T0-EXIT-ZERO-NOT-MERGED-3 R3 decision 1 F3, F4; card T0-MERGED-VIEW-CHECK for a merged ship).
    const answered = pr !== undefined && view && view.number === pr && ['OPEN', 'MERGED', 'CLOSED'].includes(view.state) && typeof view.headRefOid === 'string' && view.headRefOid !== '' ? view : undefined;
    // The facts of a ship belong to the verified candidate or to nobody: only a valid view MERGED at it gives them.
    const checked = answered && !!sha && answered.state === 'MERGED' && answered.headRefOid === sha ? answered : undefined;
    // An unconfirmed ship is verified as main verified a merged one where main's evidence was sound: the dry-run path, which
    // merges nothing, and a token at the candidate, the scaffold's merge contract, whatever gh answers; otherwise a valid gh
    // answer decides (T0-EXIT-ZERO-NOT-MERGED-3).
    if (unconfirmed) mergeVerified = deps.config.shipPath === 'dry-run' || (!!sha && token?.tip === sha) || (!!answered && !!sha && answered.state === 'MERGED' && answered.headRefOid === sha);
    else if (deps.config.shipPath === 'dry-run') mergeVerified = true;
    else if (token?.tip && run.candidate?.sha && token.tip === run.candidate.sha) mergeVerified = true;
    else if (answered) mergeVerified = answered.state === 'MERGED' && (!sha || answered.headRefOid === sha);
    // The facts ride in the merge's one result (card T1-AUDIT-FACTS-2), from gh and git only, never from the ship output or the
    // token: the merge commit reaches the checkout through a fetch of the base, then its tree is read. A fact that cannot be
    // read leaves the result without facts; audit verify names the card (FACT_MISSING).
    let facts: ShippedFacts | undefined;
    if (mergeVerified && checked?.mergeCommit && deps.git.fetchBase(deps.repo.mainRoot, deps.config.base).exitCode === 0) {
      facts = ShippedFacts.safeParse({ headSha: checked.headRefOid, mergeSha: checked.mergeCommit, tree: deps.git.treeOf(deps.repo.mainRoot, checked.mergeCommit), pr: checked.number }).data;
    }
    // Without a candidate sha no head gh reports is refuted: only OPEN or CLOSED is then a non-merge (T0-EXIT-ZERO-NOT-MERGED-2).
    if (unconfirmed && answered && !mergeVerified && (answered.state !== 'MERGED' || !!sha)) {
      const seen = answered;
      const stop = makeStop('tool', `ship exited 0 without its merge contract and gh reads PR #${pr} as ${seen.state} at ${seen.headRefOid !== undefined ? JSON.stringify(seen.headRefOid) : 'an unreported head'}, not merged at the candidate ${sha ?? '(no candidate sha)'}`, `merge PR #${pr} by hand once its head is the candidate, or find why the ship path exited 0 without merging`, { at: now, global: false, finalFor: { goalId: goal.id, cardId: card.id } });
      const stopResult = deps.owe(goal, 'OPERATION_RESULT', { operationId, status: 'failed', outcome: result.outcome });
      return noted(finish((latest) => ({ state: 'STOP', stop, journalOwed: deps.owedWith(goal.id, latest, stopResult) }), (next) => {
        deps.ops.markResult(operationId, 'failed', { evidenceRef: `ship-${operationId}`, error: `merge-unconfirmed: PR #${pr} ${seen.state} at ${seen.headRefOid ?? 'an unreported head'}` }, now);
        deps.deliverOwed(goal, card, next, { keys: [stopResult.key] });
        return { run: next, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
      }));
    }
    // The merge result is owed in `finish`'s write and appended after `markResult`, while the ledger shows it (card T0-JOURNAL-FAULT-EVENTS).
    const owedResult = deps.owe(goal, 'OPERATION_RESULT', { operationId, status: mergeVerified ? 'succeeded' : 'UNKNOWN', ...facts });
    // The CARD_STATE of this write carries the reason of the directive it leads to (card T0-CARD-STATE-STORED R2).
  deps.storedReason(mergeVerified ? CLOSE_REASON : `merge-verify:${operationId}`);
  return noted(finish((latest) => ({ state: mergeVerified ? 'CLOSE' : 'WAIT', mergeVerified, pr: pr && mergeVerified ? { number: pr, state: 'MERGED' as const, headRefOid: unconfirmed ? sha : token?.tip ?? run.candidate?.sha } : latest.pr, journalOwed: deps.owedWith(goal.id, latest, owedResult) }), (next) => {
      const noSha = unconfirmed && !sha ? `; the run has no candidate sha to compare the head of PR #${pr ?? '?'} with` : '';
      deps.ops.markResult(operationId, mergeVerified ? 'succeeded' : 'UNKNOWN', { evidenceRef: `ship-${operationId}`, error: mergeVerified ? undefined : `merge reported but not verified against the intended base${noSha}` }, now);
      deps.deliverOwed(goal, card, next, { keys: [owedResult.key] });
      return mergeVerified ? close(deps, goal, card, next) : { run: next, directive: { kind: 'wait', cardId: card.id, on: `merge-verify:${operationId}`, pollSeconds: 60, narration: `Ship exited 0 but the merge is not verified on the intended base; reconcile the PR/merge token before CLOSE${noSha}.` } };
    }));
  }

  if (result.outcome === 'effect-unknown') {
    // A push, PR create or merge that timed out may have taken effect (card T0-SHIP-TIMEOUT): the operation is UNKNOWN and counts
    // no attempt. As for a merge, the result is owed in `finish`'s write and appended after `markResult`, while the ledger shows it.
    const owedResult = deps.owe(goal, 'OPERATION_RESULT', { operationId, status: 'UNKNOWN', outcome: result.outcome, detail: result.detail });
    deps.storedReason(`operation:${operationId}`);
  return finish((latest) => ({ state: 'WAIT', journalOwed: deps.owedWith(goal.id, latest, owedResult) }), (next) => {
      deps.ops.markResult(operationId, 'UNKNOWN', { evidenceRef: `ship-${operationId}`, error: result.detail }, now);
      deps.deliverOwed(goal, card, next, { keys: [owedResult.key] });
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: `operation:${operationId}`, pollSeconds: 60, narration: `The ship stopped on an effect of unknown outcome: ${result.detail}. Look up whether it took effect and record it with \`aidlc ops reconcile ${operationId} --status <succeeded|failed|cancelled>\`, then run \`aidlc card next ${card.id}\`, which ships again under a new operation.` } };
    });
  }

  failed = deps.owe(goal, 'OPERATION_RESULT', { operationId, status: 'failed', outcome: result.outcome });
  const stopWith = (stop: StopRecord, extra: Partial<CardRun> = {}) => finish(() => ({ ...extra, state: 'STOP', stop }), (next) => ({ run: next, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } }));
  // A merge GitHub holds in its merge queue is a CI wait marked queued, which a resume observes and never merges (card T0-SHIP-MERGE-QUEUE).
  const queuedPr = result.outcome === 'merge-queued' ? result.prNumber : undefined;
  if (queuedPr !== undefined && run.candidate && run.ownerGeneration !== undefined) {
    const on = `merge queue wait on PR ${queuedPr}`;
    const ciWait = { pr: queuedPr, candidateSha: run.candidate.sha, candidateDigest: run.candidate.digest, base: deps.config.base, ownerGeneration: run.ownerGeneration, queued: true as const };
    return finish(() => (deps.storedReason(on), { state: 'WAIT', ciWait }), (next) => ({ run: next, directive: { kind: 'wait', cardId: card.id, on, pollSeconds: 60, narration: `GitHub holds PR ${queuedPr} in the merge queue of ${deps.config.base}; nothing is pushed, reviewed or merged again. Run \`aidlc card next ${card.id}\` to observe the queue.` } }));
  }
  // A verdict that changed under the standing pass of a resume stops the card for a person (card T0-SHIP-CI-WAIT-RESUME R5).
  if (resume !== undefined && (result.outcome === 'review-blocked' || result.outcome === 'review-no-verdict')) return stopWith(makeStop('review', `resumeCi on PR ${resume} returned ${result.outcome} under the standing review pass of candidate ${candidateDigest.slice(0, 12)}`, `read the verdict of the candidate and decide the review; the CI wait on PR ${resume} is kept`, { at: now, global: false }));
  const buildDirective = (next: CardRun, narration: string, effort?: EffortLevel, skills?: string[], attempt?: number): CardDirective => {
    const runningIndex = next.effort?.attempts.findIndex((a) => a.outcome === 'running') ?? -1;
    return { kind: 'build', cardId: card.id, worktree: next.worktree ?? deps.worktreePath(card.id), tdd: card.tdd, redReceipt: next.redReceipt, dodCommand: card.dod_command, effort: effort ?? next.effort?.baseline ?? 'medium', attempt: attempt ?? (next.effort ? ladderNumber(next.effort, runningIndex >= 0 ? runningIndex : next.effort.attempts.length) : 1), skills: skills ?? deps.buildSkills(goal, card), narration };
  };
  const buildWith = (patchOf: (latest: CardRun) => Partial<CardRun>, narration: string, effort?: EffortLevel, skills?: string[]) => finish((latest) => (deps.storedReason(narration), { ...patchOf(latest), state: 'BUILD' }), (next) => ({ run: next, directive: buildDirective(next, narration, effort, skills) }));
  // A ship that fails on the candidate's own code (T0-SHIP-REPAIR-ATTEMPT): the success that bound the candidate is a
  // counted failure whose cause names the outcome, the episode reopens, and the next step is the ladder's on the locked
  // record (the repair attempt, the one justified escalation, or STOP/card), the same one `card attempt` admits.
  let refutation: ShipFailureStep | undefined;
  const refutePatch = (latest: CardRun, cause: string): Partial<CardRun> => {
    const step = (refutation = latest.effort ? afterShipFailure(latest.effort, cause, { harderProblem: true, limitsPermit: checkAdmission(latest.deadline, now).phase === 'open' }) : undefined);
    // The refuted success and the running repair the step promoted, at its new effort so its latest start matches the episode.
    refuteOwed = step?.refuted ? [deps.owe(goal, 'ATTEMPT_FINISHED', { n: step.refuted.n, outcome: 'fail', cause: step.refuted.cause, refutedBy: `ship ${result.outcome}` })] : [];
    if (step?.promoted && step.action.action === 'attempt') refuteOwed.push(deps.owe(goal, 'ATTEMPT_STARTED', { n: step.promoted.n, effort: step.promoted.effort, escalated: step.action.escalated, promoted: true, from: step.promoted.from, reason: 'ship-failure', startedAt: now }));
    // The CARD_STATE of a BUILD this write stores carries the failure the repair directive names (card T0-CARD-STATE-STORED R2).
    if (refutation?.action.action !== 'stop') deps.storedReason(cause);
    if (refutation?.action.action !== 'stop') return { state: 'BUILD', effort: refutation?.episode ?? latest.effort, dodReceipt: undefined, blockedReceipt: undefined };
    const stop = makeStop('card', `${JSON.stringify(cause)}; the effort ladder admits no repair attempt: ${refutation.action.reason}: ${refutation.action.detail}`, 'record cause, evidence and the next needed action; no fifth attempt or counter reset via another session', { at: now, global: false });
    return { state: 'STOP', stop, effort: refutation.episode, dodReceipt: undefined, blockedReceipt: undefined };
  };
  const refuteDirective = (next: CardRun, narration: string): { run: CardRun; directive: CardDirective } => {
    const step = refutation;
    if (next.state === 'STOP' && next.stop) return { run: next, directive: { kind: 'stop', cardId: card.id, stop: next.stop, narration: next.stop.detail } };
    // The ladder's step names the attempt (the running repair's ladder number when one runs), the one build() names next
    // (T0-SHIP-NOTHING-REFUTED); only a refuted success is a counted failure.
    const attempt = step?.action.action === 'attempt' ? step.action : undefined;
    const counted = step?.refuted ? 'The failure counts as a failed attempt on the effort ladder.' : 'The ship failure refuted no recorded success, so it counts no attempt on the effort ladder.';
    return { run: next, directive: buildDirective(next, `${narration} ${counted}`, attempt?.effort, undefined, attempt?.n) };
  };

  switch (result.outcome) {
    case 'review-blocked': {
      // The action follows the ledger locked at this moment: a block recorded meanwhile makes this one the second.
      return finish(
        (latest) => {
          if (classified.outcome === 'pass') {
            // R10: the document blocked on advisory notes only. The loop recorded a pass, no block was consumed and the
            // candidate keeps its receipts; the ship path still refused the merge, so a human decides, not a repair.
            const stop = makeStop('review', `the ship path refused the merge on reasons the loop reads as advisory notes, never a block: ${quotedList(shipAdvisory) || 'none named'}`, reviewNextAction(card.id, latest.review, 'answer the notes or adjust the ship path reviewer; the candidate and its DoD receipt stand, no decision or block was consumed'), { at: now, global: false });
            return { state: 'STOP', stop };
          }
          if (latest.review.substantiveBlocks >= MAX_SUBSTANTIVE_REVIEW_DECISIONS || reviewDecision?.action === 'stop-review') {
            const stop = makeStop('review', withContest(reviewDecision?.action === 'stop-review' ? reviewDecision.detail : 'second substantive block', latest.findings), reviewNextAction(card.id, latest.review, 'return the PR and retained verdict evidence for human adjudication; no counter reset'), { at: now, global: false });
            return { state: 'STOP', stop };
          }
          // The two R3 decisions are the formal review's own budget: the episode reopens and the repair is the next attempt.
          const effort = latest.effort ? reopenAfterReviewBlock(latest.effort, classified.reasons[0] ?? 'review block') : latest.effort;
          deps.storedReason(REVIEW_FIX_REASON);
      return { state: 'REVIEW_FIX', effort, dodReceipt: undefined, blockedReceipt: keepReceipt(latest, { stage: 'formal', candidateSha: latest.candidate?.sha }) };
        },
        (next) =>
          next.state === 'STOP' && next.stop
            ? { run: next, directive: { kind: 'stop', cardId: card.id, stop: next.stop, narration: next.stop.detail } }
            : { run: next, directive: { kind: 'review-fix', cardId: card.id, reasons: classified.reasons, remainingDecisions: Math.max(0, MAX_SUBSTANTIVE_REVIEW_DECISIONS - next.review.substantiveDecisions), narration: `Substantive block: fix within scope or revert; then rebuild and ship the repaired candidate (run \`aidlc card next\` to open the repair attempt).${classRepairNote(next)} ${REPRO_REQUEST}` } },
      );
    }
    case 'review-no-verdict': {
      // A quota hold is WAIT on the pool hold set above, never a no-verdict: no retry or decision is spent, and `card next`
      // ships the same candidate again once the hold has passed.
      if (classified.outcome === 'quota-hold') {
        const pollSeconds = Math.max(60, Math.ceil((Date.parse(holdUntil) - Date.parse(now)) / 1000));
        return finish(() => (deps.storedReason('review-quota'), { state: 'WAIT' }), (next) => ({ run: next, directive: { kind: 'wait', cardId: card.id, on: 'review-quota', pollSeconds, narration: `The ship-path reviewer reported a quota/rate limit; review pool ${goal.reviewPool} is held until ${holdUntil} (not a decision, no retry spent). Then run \`aidlc card next ${card.id}\`.` } }));
      }
      if (reviewDecision?.action === 'retry-review') {
        return finish(() => ({ state: 'SHIP' }), (next) => ({ run: next, directive: { kind: 'ship', cardId: card.id, base: deps.config.base, mode: run.mode, narration: `No verdict (${classified.runStatus}); raw evidence preserved. One retry remains across script and driver: re-run the same ship command.` } }));
      }
      return stopWith(makeStop('review', 'missing/malformed/stale verdict after the single retry', reviewNextAction(card.id, run.review, 'preserve raw output; never pass; hand off for adjudication'), { at: now, global: false }));
    }
    case 'ci-red':
    case 'ci-timeout': {
      // A GitHub ship gives the class and the run id from its typed `ciObservation` alone, so no line of its output decides them
      // (card T0-CARD-CI-OBSERVATION). A result without one is read from `ciEvidence` (card T0-SHIP-CI-NARRATIVE), else the receipt.
      const observed = result.ciObservation;
      const text = (): string => result.ciEvidence ?? `${result.receipt.stdout}\n${result.receipt.stderr}`;
      const steps = { transientSteps: deps.config.ci.transientSteps, scanSetupSteps: deps.config.ci.scanSetupSteps };
      // The text classifier reads the structured gate lines for names and keeps wait lines and payloads out of the log patterns.
      const cls = observed ? classifyCiObservation(observed, steps) : classifyCiFailure([{ name: 'ship-ci-gate', aggregate: true, conclusion: result.outcome === 'ci-timeout' ? 'timed_out' : 'failure', logExcerpt: text() }], undefined, steps);
      const red = observed && cls.class === 'unknown' ? redChecks(observed) : [];
      deps.journal(goal.id).append({ type: 'CI_CLASSIFIED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { class: cls.class, evidence: cls.evidence.slice(0, 5), ...(red.length ? { red } : {}) } });
      const runId = (observed ? observed.jobs[0]?.run : text().match(/runs\/(\d+)/)?.[1]) ?? `ship-${operationId}`;
      if (cls.class === 'security') {
        // A red secret or security scan is never rerun and never repaired blind: STOP/risk naming the check.
        const finding = cls.evidence.find((e) => e.startsWith('security: '))?.slice('security: '.length) ?? cls.failedJobs.join(',');
        return stopWith(makeStop('risk', `security gate red: ${JSON.stringify(finding)}`, 'remove the finding from the change or the history, then ship a new candidate; the gate is never rerun or bypassed', { at: now, global: false }), { dodReceipt: undefined, blockedReceipt: undefined });
      }
      // Checks still pending when the gate ends keep the PR as a CI WAIT (card T0-SHIP-CI-WAIT-ON): the one failed-result write
      // stores it, and the next `card next` resumes the PR; no rerun is recorded.
      const pr = result.prNumber;
      const candidate = run.candidate;
      const ownerGeneration = run.ownerGeneration;
      if (result.outcome === 'ci-timeout' && cls.class === 'unknown' && deps.shipPath.resumeCi && pr !== undefined && candidate && ownerGeneration !== undefined) {
        const on = `CI wait on PR ${pr}: the checks of the current candidate are pending`;
        const ciWait = { pr, candidateSha: candidate.sha, candidateDigest: candidate.digest, base: deps.config.base, ownerGeneration };
        return finish(() => (deps.storedReason(on), { state: 'WAIT', ciWait }), (next) => ({ run: next, directive: { kind: 'wait', cardId: card.id, on, pollSeconds: 60, narration: `The CI gate ended with the checks of PR ${pr} still pending; the PR is kept as a CI wait. Run \`aidlc card next ${card.id}\` to resume its checks.` } }));
      }
      // The rerun allowance, granted or denied, and the directive that follows are decided on the CI ledger locked at
      // completion, never on the snapshot the ship was issued from: a rerun another window persisted meanwhile is kept and
      // counted (that window's rerun is reconciled first), and one it cancelled meanwhile no longer consumes the allowance.
      // The attempt GitHub reports for the run as its rerun is recorded, else 1: only a later attempt settles the rerun (card T0-CI-RERUN-ATTEMPT).
      let attempt = 1;
      try {
        const seen = cls.class === 'transient' && deps.config.repository ? deps.gh.runView(deps.config.repository, runId, deps.repo.mainRoot).attempt : undefined;
        if (seen !== undefined && Number.isSafeInteger(seen) && seen > 0) attempt = seen;
      } catch {
        // An unreadable run keeps attempt 1.
      }
      const rerunOn = (ci: CardRun['ci']) => canRerun(ci, runId, attempt, candidateDigest, cls.class);
      const snapshotAllowed = rerunOn(run.ci).allowed;
      let decided: RerunDecision | undefined;
      const codeDefect = `CI code defect (${JSON.stringify(cls.evidence[0] ?? '')}): repair in BUILD and ship a new candidate.`;
      const applied = finish(
        (latest) => {
          decided = rerunOn(latest.ci);
          if (decided.allowed) return { state: 'SHIP', ci: recordRerunIntent(latest.ci, runId, attempt, candidateDigest, now), journalOwed: [deps.owe(goal, 'CI_RERUN', { runId, candidateDigest, persistedBeforeRequest: true })] };
          if (cls.class === 'code-defect') return refutePatch(latest, `ship ${result.outcome}: CI code defect (${cls.evidence[0] ?? ''})`);
          if (snapshotAllowed) deps.storedReason('record-changed');
          if (snapshotAllowed) return { state: 'WAIT' };
          return { state: 'STOP', stop: makeStop('ci', red.length ? `${decided.reason}; red: ${red.join(', ')}` : decided.reason, 'diagnose the failure before any further rerun', { at: now, global: false }) };
        },
        (next) => {
          if (decided?.allowed) return { run: next, directive: { kind: 'ship', cardId: card.id, base: deps.config.base, mode: run.mode, narration: `Transient CI failure (${cls.evidence[0] !== undefined ? JSON.stringify(cls.evidence[0]) : 'evidence'}): one same-origin rerun permitted and persisted; rerun the ship/CI for the same candidate and reconcile (aidlc card ci-reconcile ${card.id} --run ${runId}).` } };
          if (cls.class === 'code-defect') return refuteDirective(next, codeDefect);
          if (snapshotAllowed) return { run: next, directive: { kind: 'wait', cardId: card.id, on: 'record-changed', pollSeconds: 0, narration: `The rerun allowance of this candidate was consumed while the ship result was applied (${decided?.reason ?? rerunOn(next.ci).reason}); run \`aidlc card next ${card.id}\` again.` } };
          const stop = next.stop ?? makeStop('ci', decided?.reason ?? rerunOn(next.ci).reason, 'diagnose the failure before any further rerun', { at: now, global: false });
          return { run: next, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
        },
      );
      return applied;
    }
    case 'dod-failed':
    case 'verify-failed':
    case 'scope-blocked':
    case 'budget-over': {
      return finish((latest) => refutePatch(latest, `ship ${result.outcome}: ${result.detail}`), (next) => refuteDirective(next, `${result.outcome}: ${JSON.stringify(result.detail)}. Repair within scope (never weaken a test or widen allow_paths to pass a gate) and re-run the DoD.`));
    }
    case 'red-missing': {
      // The ship path rejected the RED receipt: not a code fault, so a succeeded episode is reopened rather than counted,
      // provided the episode can still admit an attempt; the rejected receipt is never reused as proof.
      const admission = checkAdmission(run.deadline, now);
      if (admission.phase !== 'open') {
        return stopWith(makeStop('time', `RED receipt rejected (${JSON.stringify(result.detail)}) after the card deadline (${admission.phase}); no repair attempt may start`, 'hand off with the branch and the retained ship output; extend only explicitly', { at: now, global: false }));
      }
      const reopened = reopenEpisode(run.effort);
      const inadmissible = reopened ? repairAction(reopened, { harderProblem: true, limitsPermit: true }) : undefined;
      if (inadmissible && inadmissible.action !== 'attempt') {
        return stopWith(makeStop('card', `RED receipt rejected (${JSON.stringify(result.detail)}) but the effort episode cannot admit a repair attempt: ${inadmissible.action === 'stop' ? `${inadmissible.reason}: ${inadmissible.detail}` : 'episode already terminal'}`, 'amend the goal with a replacement card to open a linked episode, or resume with a fresh generation', { at: now, global: false }));
      }
      const repairEffort = inadmissible?.action === 'attempt' ? inadmissible.effort : (run.effort?.baseline ?? 'medium');
      return buildWith((latest) => ({ dodReceipt: undefined, blockedReceipt: undefined, redReceipt: undefined, effort: reopenEpisode(latest.effort), pendingRepair: { kind: 'red-missing', detail: result.detail, at: now, rejectedReceipt: latest.redReceipt } }), `${result.outcome}: ${JSON.stringify(result.detail)}. Establish the RED receipt again within scope and re-run the DoD.`, repairEffort);
    }
    case 'auth-failed': {
      return stopWith(makeStop('auth', 'GitHub account/permission guard failed', `run \`gh auth login\` for the configured personal account, then, on the owner's instruction, \`aidlc card continue ${card.id} --by <who> --reason <text>\`; never downgrade to local mode silently`, { at: now }));
    }
    case 'no-reviewer': {
      return stopWith(makeStop('capability', 'a blocking review is required but no reviewer backend is configured', 'configure ReviewCommand/codex or choose a blocking path', { at: now, global: false }));
    }
    case 'secrets-blocked':
    case 'license-blocked': {
      return stopWith(makeStop('risk', `${result.outcome}: ${JSON.stringify(result.detail)}`, 'remove the offending content/dependency; these gates are never bypassed', { at: now, global: false }));
    }
    case 'merge-failed':
    default: {
      // Only a real conflict returns to BUILD, and only on an affirmative diagnostic in the ship output: git's CONFLICT
      // markers or GitHub's clean-merge failure. A policy or status-check refusal, or the word inside a card id or a
      // resume command, never counts.
      if (result.outcome === 'merge-failed' && hasConflictDiagnostic(result.receipt)) {
        const admission = checkAdmission(run.deadline, now);
        if (admission.phase !== 'open') {
          return stopWith(makeStop('time', `merge conflict on the base sync after the card deadline (${admission.phase}); no repair attempt may start`, 'hand off with the branch and the retained ship output; extend only explicitly', { at: now, global: false }));
        }
        const reopened = reopenEpisode(run.effort);
        const inadmissible = reopened ? repairAction(reopened, { harderProblem: true, limitsPermit: true }) : undefined;
        if (inadmissible && inadmissible.action !== 'attempt') {
          return stopWith(makeStop('card', `merge conflict on the base sync but the effort episode cannot admit a repair attempt: ${inadmissible.action === 'stop' ? `${inadmissible.reason}: ${inadmissible.detail}` : 'episode already terminal'}`, 'amend the goal with a replacement card to open a linked episode, or resume with a fresh generation', { at: now, global: false }));
        }
        const detail = `merge conflict on the base sync (${result.detail})`;
        const repairEffort = inadmissible?.action === 'attempt' ? inadmissible.effort : (run.effort?.baseline ?? 'medium');
        // A CHANGELOG merge the ship path committed itself (T0-BASE-SYNC-CHANGELOG) is the same repair with the merge done; one
        // whose commit it could not read back names no commit, so the worktree HEAD is the merge (T0-BASE-SYNC-CHANGELOG-EDGES).
        const step = result.sentinels.includes('[SHIP-BASE-SYNC-MERGED]')
          ? `the ship path merged the entries both sides added to CHANGELOG.md Unreleased and committed the merge; check it, rerun the DoD on it and record it as the attempt`
          : result.sentinels.includes('[SHIP-BASE-SYNC-COMMITTED]')
            ? `the ship path committed the CHANGELOG.md merge but could not read its commit back; check that the worktree HEAD is that merge, rerun the DoD on it and record it as the attempt`
            : `resolve every hunk by intent with the merge-conflicts skill (merge only, never rebase), rerun the DoD and record the attempt`;
        return buildWith((latest) => ({ dodReceipt: undefined, blockedReceipt: undefined, effort: reopenEpisode(latest.effort), pendingRepair: { kind: 'merge-conflict', detail, at: now } }), `Merge conflict on the base sync (${JSON.stringify(result.detail)}): ${step}. The merge commit is a new candidate: it costs an R2 round and, once R3 has decided, the second R3 decision.`, repairEffort, ['merge-conflicts', ...deps.buildSkills(goal, card)]);
      }
      // The line the sentinel rule matched is quoted, since no ship receipt is retained (card T0-SHIP-FAILURE-TEXT).
      const quoted = result.failureText !== undefined ? `; failure text: ${JSON.stringify(result.failureText)}` : '';
      const stop = makeStop('tool', `unclassified ship outcome (exit ${result.receipt.exitCode}): ${JSON.stringify(result.detail)}${quoted}${result.resumeCommand ? `; the ship path's resume marker, a diagnostic that does not lift this stop: ${JSON.stringify(result.resumeCommand)}` : ''}`, result.failureText !== undefined ? "read the ship failure text in this stop's detail" : 'inspect the ship output and the retained receipt', { at: now, global: false, finalFor: { goalId: goal.id, cardId: card.id } });
      // A refused merge names the adoption of a merge made outside the loop (card T0-ADOPT-MERGE-STOPPED-GOAL R6).
      const adopt = result.outcome === 'merge-failed' ? `; when the card's PR was merged outside the loop, run \`aidlc card adopt-merge ${card.id} --pr ${result.prNumber ?? '<n>'}\` in place of the replacement card` : '';
      return stopWith({ ...stop, nextAction: `${stop.nextAction}${adopt}` });
    }
  }
}

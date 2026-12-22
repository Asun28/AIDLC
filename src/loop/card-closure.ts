/**
 * The closure of a card run: the CI reconciliation, the close step, the adoption of a merge made outside the loop and the
 * closure records (lessons, follow-up issue, evidence, cleanup, metadata).
 */
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { findingMarker, followupFindings, followupIssueBody, reviewRequestKey } from '../core/review-policy.ts';
import { hasUnreconciledRerun, reconcileRerun } from '../core/ci-policy.ts';
import { makeStop } from '../core/stop.ts';
import { type CardRun, leaseLive, operationIdOf, sameLeaseOwner, type Card, type Goal, type Lease, type ReviewRequest } from '../core/types.ts';
import { resourceKeys } from '../coordination/lease.ts';
import { OPEN_OPERATION_STATUSES, OPEN_PAST_INTENT_STATUSES } from '../coordination/reconcile.ts';
import { EvidenceStore } from '../audit/manifest.ts';
import { leftoverReason, removeCheckedLeftover, removeLeftover, repositoryOrLink, retireWorktree, sameDirectory } from './worktree-reclaim.ts';
import { oneLine } from '../probes/git.ts';
import { cardWorktreePath } from '../delivery/worktree.ts';
import { appendLesson, findLesson, formatLesson, hasLesson, lessonFromText, parseLessonLine } from '../artifacts/lessons.ts';
import { currentActor } from '../state/journal.ts';
import { atomicWriteText } from '../state/store.ts';
import { withCardStatus } from '../artifacts/card.ts';
import { stripRunRecords } from '../artifacts/run-records.ts';
import { resolveWorktreeRoot } from '../config.ts';
import type { CardDirective, CardHost } from './card-host.ts';

/** What the functions of this file read through `deps`: members of `CardHost`. */
export type ClosureDeps = Pick<CardHost, 'paths' | 'repo' | 'config' | 'store' | 'leases' | 'ops' | 'queue' | 'git' | 'gh' | 'clock' | 'lessonsFile' | 'journal' | 'save' | 'updateRun' | 'owe' | 'owedWith' | 'deliverOwed'>;

/** The label of the follow-up issues (card T1-REVIEW-FOLLOWUP-ISSUE-2). */
const FOLLOWUP_LABEL = 'review-followup';

/** Reconcile a persisted CI rerun by looking up its actual attempt (Q7); only a later attempt of its run on the candidate's head settles it, once (card T0-CI-RERUN-ATTEMPT). */
export function ciReconcile(deps: ClosureDeps, goal: Goal, card: Card, caller: CardRun, runId: string, lookup?: () => { status: string; conclusion: string | null; attempt: number; databaseId?: number; headSha?: string }): CardRun {
  const now = deps.clock();
  // An event a failed append left owed is appended first; then the stored run, never a caller's snapshot, is the one written.
  deps.deliverOwed(goal, card, deps.store.getCardRun(goal.id, card.id) ?? caller);
  const run = deps.store.getCardRun(goal.id, card.id) ?? caller;
  const rerun = run.ci.reruns.find((r) => r.runId === runId && hasUnreconciledRerun({ reruns: [r] }));
  if (!rerun) return run;
  let outcome: 'queued' | 'in_progress' | 'success' | 'failure' | 'lost' = 'lost';
  let attempt: number | undefined;
  let fresh = true;
  try {
    const view = lookup ? lookup() : deps.config.repository ? deps.gh.runView(deps.config.repository, runId, deps.repo.mainRoot) : undefined;
    // A rerun of an earlier candidate settles on any view, as before, so it never holds the current candidate's ship.
    // A gh view must show the run id and head; only an injected lookup may leave them out.
    const shows = (value: unknown, want: string) => (lookup !== undefined && value === undefined) || String(value) === want;
    fresh = !view || rerun.candidate !== run.candidate?.digest || (view.attempt > rerun.attempt && shows(view.databaseId, runId) && shows(view.headSha, run.candidate.sha));
    if (view) {
      attempt = view.attempt;
      if (view.status === 'completed') outcome = view.conclusion === 'success' ? 'success' : 'failure';
      else if (view.status === 'queued') outcome = 'queued';
      else outcome = 'in_progress';
    }
  } catch {
    outcome = 'lost';
  }
  if (!fresh) return run;
  const ci = reconcileRerun(run.ci, runId, rerun.attempt, outcome, now);
  // The save refuses a run another reconcile changed since the read; the event is owed in the save that lands, then appended.
  const owed = deps.owe(goal, 'OPERATION_RECONCILED', { runId, outcome, attempt, sourceAttempt: rerun.attempt });
  const saved = deps.save({ ...run, ci, state: outcome === 'success' ? 'SHIP' : outcome === 'failure' ? 'BUILD' : 'WAIT', journalOwed: deps.owedWith(goal.id, run, owed) });
  deps.deliverOwed(goal, card, saved, { keys: [owed.key] });
  return deps.store.getCardRun(goal.id, card.id) ?? saved;
}

export function close(deps: ClosureDeps, goal: Goal, card: Card, caller: CardRun, save: (run: CardRun) => CardRun = (r) => deps.save(r)): { run: CardRun; directive: CardDirective } {
  const now = deps.clock();
  // The stored run is the truth: a card next that read before a concurrent card close never undoes a recorded disposition.
  const run = deps.store.getCardRun(goal.id, card.id) ?? caller;
  const missing = Object.entries(run.closure).filter(([, v]) => !v).map(([k]) => k);
  let ownerGeneration = run.ownerGeneration;
  if (missing.length) {
    // The closing session holds the card lease: the owner renews it, a replacement takes over an expired one once no
    // delivery operation of the card is unresolved, and a live lease of another session stops the card.
    const key = resourceKeys.card(deps.repo.key, card.id);
    const claim = deps.leases.claim(key, { operation: `card:${card.id}:close`, now });
    if (claim.status === 'held') {
      const stop = makeStop('ownership', `card ${card.id} is owned by session ${claim.lease.owner.session} (generation ${claim.lease.generation}) while it closes`, 'let the owner close it, or take over after its lease expires and its operations are reconciled', { at: now, global: false });
      const stopped = save({ ...run, state: 'STOP', stop });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
    }
    if (claim.status === 'expired') {
      const unresolved = deps.ops.list({ goalId: goal.id, cardId: card.id }).filter((o) => OPEN_PAST_INTENT_STATUSES.includes(o.status)).map((o) => o.id);
      try {
        const taken = deps.leases.takeover(key, () => ({ reconciled: unresolved.length === 0, unresolvedOperations: unresolved }), { operation: `card:${card.id}:close`, now });
        ownerGeneration = taken.lease.generation;
        deps.journal(goal.id).append({ type: 'LEASE_ACQUIRED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: taken.lease.generation, takeover: true, previousOwner: claim.lease.owner.session } });
      } catch (err) {
        const stop = makeStop('ownership', `card ${card.id}: ${(err as Error).message}`, 'reconcile the unresolved operations, then close the card again', { at: now, global: false });
        const stopped = save({ ...run, state: 'STOP', stop });
        return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
      }
    } else {
      ownerGeneration = claim.lease.generation;
      deps.journal(goal.id).append({ type: claim.status === 'acquired' ? 'LEASE_ACQUIRED' : 'LEASE_RENEWED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: claim.lease.generation } });
    }
  }
  const next = save({ ...run, state: missing.length ? 'CLOSE' : 'DONE', ownerGeneration });
  if (!missing.length) {
    const key = resourceKeys.card(deps.repo.key, card.id);
    try {
      if (run.ownerGeneration !== undefined) deps.leases.release(key, run.ownerGeneration);
    } catch {
      /* lease already gone */
    }
    deps.journal(goal.id).append({ type: 'CARD_STATE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { from: 'CLOSE', to: 'DONE' } });
    return { run: next, directive: { kind: 'done', cardId: card.id, narration: 'Closure verified; card DONE.' } };
  }
  // The lesson step has its own flags and `--lesson` writes its line; every other step is marked by its own name, and
  // the flags of cleanup and metadata do their step, and the evidence flag checks the manifest.
  const flagged = missing.filter((m) => m !== 'lessons');
  const performed = flagged.some((m) => m === 'cleanup' || m === 'metadata') ? ' `--cleanup` and `--metadata` do their step: cleanup copies `.review/` into the evidence tree and removes the worktree, metadata writes the status, which the session commits on main. Run `--cleanup` or `--all` after the doc_sync, findings and evidence steps, because it removes the worktree that holds `.review/`.' : '';
  const checked = flagged.includes('evidence') ? ` \`--evidence\` checks that the goal manifest holds an intact file retained with \`aidlc evidence retain --card ${card.id}\`; \`aidlc audit seal\` also needs \`--candidate <digest>\` on each retained \`dod-receipt\`, \`review-verdict\`, \`ci-run\`, \`test-output\` or \`health\` file.` : '';
  const steps = flagged.length ? ` Complete only the missing closure steps (${flagged.join(', ')}), then mark them with \`aidlc card close ${card.id} --${flagged[0]}\`.${performed}${checked}` : '';
  // The `doc_sync` text of a card can leave the sync commit out, so the paths of the card count too.
  const namesSkill = /sync commit/i.test(card.doc_sync ?? '') || [card.doc_sync, ...card.allow_paths].some((text) => text?.includes('.claude/skills/verify-'));
  const syncHint = namesSkill && missing.includes('docSync') ? ' The card names a verify skill. Its sync commit moves to the merge commit when the merge changed a file the skill covers, or when it names a branch commit, which a squash merge drops. Move it before `--doc-sync` or `--all`, after confirming that the check describes the merged code.' : '';
  const followupHint = missing.includes('followups') ? ` \`--followups\`, which \`--all\` includes, records the GitHub issue of the advisory and deferred findings, found by its marker or submitted once, or why there is none; \`--skip-followups "<why>"\` records the step with no issue and no gh call.` : '';
  const lessonHint = missing.includes('lessons') ? ` Default to no lesson: \`aidlc card close ${card.id} --all\` records the lesson step without a lesson or skip explanation. Add \`--lesson "<NEVER|ALWAYS|NOTE> <rule> (source: <ref>)"\` to that call only when a concrete review finding or incident yields a reusable rule missing from current guidance; the command appends the line to docs/LESSONS.md itself (do not write it by hand). \`--skip-lesson "<why>"\` remains available for an explicit skip reason. Keep batch-specific observations in execution evidence. A lesson that supersedes or replaces an earlier line is followed, in the closure commit, by \`aidlc lessons retire --line <old> --by <new> --reason "<why>"\` run in the main checkout.` : '';
  return { run: next, directive: { kind: 'close', cardId: card.id, missing, narration: `Merge verified.${steps}${syncHint}${followupHint}${lessonHint}` } };
}

/**
 * Release a ship request that a merge operation of the card left `running` (card T0-SHIP-POOL-SETTLE, issue 1033): the
 * operation's own admission, made when the operation was issued by the process that journaled its `OPERATION_ISSUED`, checked
 * before and inside the release section. `ReviewQueue.release` frees it only once that process is gone from this host. Every
 * error is caught: a later call retries, and `aidlc review release` remains.
 */
export function settleShipRequest(deps: ClosureDeps, goal: Goal, card: Card): void {
  try {
    const issued = deps.journal(goal.id).filter((e) => e.type === 'OPERATION_ISSUED' && e.cardId === card.id);
    for (const op of deps.ops.list({ goalId: goal.id, cardId: card.id, kind: 'merge' })) {
      const by = issued.find((e) => operationIdOf(e.data) === op.id)?.actor;
      const admitted = (r: ReviewRequest | undefined) => by !== undefined && r?.slotOwner !== undefined && r.state === 'running' && op.issuedAt !== undefined && r.startedAt === op.issuedAt && r.slotOwner.pid === by.pid && r.slotOwner.processStart === by.processStart && r.slotOwner.host === by.host;
      const key = reviewRequestKey({ repository: goal.repository, candidateDigest: op.candidateDigest ?? 'unknown', base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer: deps.config.reviewer, stage: 'ship' });
      if (!admitted(deps.queue.get(key))) continue;
      deps.queue.release(key, `released at the closure of ${card.id}: the process of ship ${op.id} is gone`, { now: deps.clock(), before: (r) => { if (!admitted(r)) throw new Error('admitted again'); } });
    }
  } catch {
    /* a read failed, or the release refused or failed part way: a later call retries */
  }
}

/**
 * `aidlc card adopt-merge` (card T0-ADOPT-EXTERNAL-MERGE, issue 358): a merge made outside a ship operation of the loop is
 * recorded once gh shows PR `pr` as a PR of the card's branch into the base, MERGED there with a head and a merge commit,
 * and git shows that merge commit on the fetched base with a tree. The run is written once under the card-run lock with
 * `mergeVerified`, state CLOSE and its stop removed (a final stop too: the verified merge supersedes it), with
 * `MERGE_ADOPTED` owed in that write and appended after it. Every refusal throws before the write.
 */
export function adoptMerge(deps: ClosureDeps, goal: Goal, card: Card, caller: CardRun, pr: number): CardRun {
  const now = deps.clock();
  const refuse: (why: string) => never = (why) => {
    throw new Error(`adopt-merge ${card.id} PR #${pr}: ${why}`);
  };
  if (!goal.cards.includes(card.id)) refuse(`${card.id} is not listed in goal ${goal.id} (${goal.cards.join(', ')})`);
  const cardKey = resourceKeys.card(deps.repo.key, card.id);
  const me = currentActor();
  const verified = `the merge is already verified; run aidlc card next ${card.id} --goal ${goal.id}`;
  // R2 (b), (c) and (d): checked before gh is asked, and again in the lease section that holds the write.
  const guard = (current: CardRun, lease: Lease | undefined) => {
    if (current.mergeVerified) refuse(verified);
    // Every goal's operations of the card. An `intended` one counts too: `ship` issues it later outside both locks, so only
    // refusing it keeps an admitted ship from issuing between this check and the write (R3).
    const open = deps.ops.list({ cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
    if (open.length) refuse(`unresolved operation ${open.join(', ')}; reconcile with aidlc ops reconcile first`);
    if (lease && !sameLeaseOwner(lease.owner, me) && leaseLive(lease, now)) refuse(`the card lease is held by session ${lease.owner.session} (generation ${lease.generation}) until ${lease.expiresAt}`);
  };
  const run = deps.store.getCardRun(goal.id, card.id) ?? caller;
  guard(run, deps.leases.read(cardKey));
  const repository = deps.config.repository;
  if (!repository) refuse('no repository is configured (repository in aidlc.config.json), so gh cannot be asked');
  // A non-empty run branch wins; an absent or empty one falls back to the card's.
  const branch = run.branch || card.branch;
  if (!branch) refuse('the run names no branch and the card names no branch');
  const base = deps.config.base.replace(/^origin\//, '');
  const ask = <T>(what: string, read: () => T): T => {
    try {
      return read();
    } catch (err) {
      return refuse(`gh ${what} failed: ${oneLine((err as Error).message)}`);
    }
  };
  const listed = ask('pr list', () => deps.gh.prsForBranch(repository, branch, base, deps.repo.mainRoot));
  if (!listed.some((p) => p.number === pr)) refuse(`PR #${pr} is not a PR of branch ${branch} into ${base} (gh lists ${listed.map((p) => `#${p.number}`).join(', ') || 'none'})`);
  const view = ask('pr view', () => deps.gh.prView(repository, pr, deps.repo.mainRoot));
  const oid = /^[0-9a-f]{40}$/;
  if (view.number !== pr) refuse(`gh answered number ${view.number} for it`);
  if (view.state !== 'MERGED') refuse(`PR #${pr} is ${view.state}, not MERGED`);
  if (view.baseRefName !== base) refuse(`it targets base ${view.baseRefName ?? '(unreported)'}, not ${base}`);
  const headSha = view.headRefOid;
  const mergeSha = view.mergeCommit;
  if (!headSha || !oid.test(headSha)) refuse(`gh reports head ${JSON.stringify(headSha ?? null)}, not a lowercase 40-character object id`);
  if (!mergeSha || !oid.test(mergeSha)) refuse(`gh reports merge commit ${JSON.stringify(mergeSha ?? null)}, not a lowercase 40-character object id`);
  if (deps.git.fetchBase(deps.repo.mainRoot, base).exitCode !== 0) refuse(`git fetch of ${base} failed`);
  if (deps.git.contains(deps.repo.mainRoot, `origin/${base}`, mergeSha) !== true) refuse(`merge commit ${mergeSha} is not on origin/${base}`);
  const tree = deps.git.treeOf(deps.repo.mainRoot, mergeSha);
  if (!tree) refuse(`git cannot read the tree of merge commit ${mergeSha}`);
  const owed = deps.owe(goal, 'MERGE_ADOPTED', { pr, headSha, mergeSha, tree, branch, base });
  // R3: the record as persisted decides what the adoption supersedes, and the write runs inside the card lease's section
  // (card-run lock first, then the lease lock), where `ship` records its merge intent and claims and takeovers run, so no
  // lease or operation is admitted between the re-check and the write.
  let current: CardRun = run;
  const written = deps.updateRun(
    goal.id,
    card.id,
    (persisted) => {
      current = persisted ?? run;
      const { stop, blocker, ...rest } = current;
      void blocker;
      const candidateSha = current.candidate?.sha ?? null;
      const event = { ...owed, data: { ...owed.data, candidateSha, headMatchesCandidate: candidateSha === headSha, priorState: current.state, priorStop: stop?.reason ?? null } };
      return { ...rest, state: 'CLOSE', mergeVerified: true, pr: { number: pr, state: 'MERGED', headRefOid: headSha, baseRefName: view.baseRefName, mergeCommit: mergeSha, mergedAt: view.mergedAt, url: view.url }, journalOwed: deps.owedWith(goal.id, current, event), updatedAt: now };
    },
    (write) => {
      deps.leases.update(cardKey, (lease) => {
        guard(current, lease);
        write();
        return lease;
      });
    },
  );
  deps.deliverOwed(goal, card, written, { keys: [owed.key] });
  return deps.store.getCardRun(goal.id, card.id) ?? written;
}

/**
 * Closure flags for a card whose merge is verified. The card lease is the serialisation: the run is reloaded, its merge
 * evidence and a present lease generation are required, and the lease is fenced (a stale or foreign session refused);
 * only a CLOSE run of a live goal accepts flags, and the persisted goal is read again right before anything is written.
 * `lessons` takes one of three dispositions: no lesson (neither text nor reason given: nothing is written and `lessonNone`
 * is journaled), one lesson line appended to docs/LESSONS.md, or a nonblank reason to skip. A lesson is journaled
 * as pending before the file changes and as recorded once the closure is saved; a retry reuses the pending line, so a
 * completed append is recognised even across a date rollover and no line is written twice. A line the file already
 * holds for the same card, kind, rule and source, under any date (written by hand or by an earlier close), is the
 * lesson: nothing is appended and that line is recorded. Every write merges its changes into the run as stored under the
 * card-run lock and the card lease lock. The follow-up step (`followups`, or `disposition.skipFollowups` with the reason
 * it files no issue) runs after the other steps are recorded, so its failure takes none of them back.
 */
export function markClosure(deps: ClosureDeps, goal: Goal, card: Card, run: CardRun, requested: Partial<CardRun['closure']>, disposition: { lessonText?: string; skipped?: string; skipFollowups?: string } = {}): CardRun {
  const { followups, ...flags } = requested;
  const skipFollowups = disposition.skipFollowups?.trim();
  if (skipFollowups === '') throw new Error('--skip-followups needs a reason: --skip-followups "<why>"');
  if (skipFollowups !== undefined && followups) throw new Error('--skip-followups is not combined with --followups or --all');
  const now = deps.clock();
  const assertLiveGoal = () => {
    const persisted = deps.store.getGoal(goal.id) ?? goal;
    if (persisted.terminal) throw new Error(`goal ${goal.id} is terminal (${persisted.state}); closure cannot change`);
    if (persisted.generation !== goal.generation) throw new Error(`goal ${goal.id} is at generation ${persisted.generation}, the caller holds ${goal.generation}; reload the goal before closing`);
  };
  assertLiveGoal();
  const current = deps.store.getCardRun(goal.id, card.id) ?? run;
  if (current.state !== 'CLOSE' || !current.mergeVerified) throw new Error(`card ${card.id} is ${current.state}${current.mergeVerified ? '' : ' without a verified merge'}; closure flags apply to a CLOSE run with its merge verified`);
  if (current.ownerGeneration === undefined) throw new Error(`card ${card.id} holds no card lease; run aidlc card next ${card.id} to hold it before closing`);
  const generation = current.ownerGeneration;
  deps.leases.fence(resourceKeys.card(deps.repo.key, card.id), generation, currentActor(), now);
  settleShipRequest(deps, goal, card);
  const failures: string[] = [];
  // A call that asks for the follow-up step alone records nothing else.
  const only = Object.keys(flags).length === 0 && (followups === true || skipFollowups !== undefined);
  let saved = only ? current : recordClosure(deps, goal, card, current, generation, flags, disposition, assertLiveGoal, failures);
  if (followups || skipFollowups !== undefined) {
    try {
      saved = recordFollowups(deps, goal, card, generation, skipFollowups);
    } catch (err) {
      failures.push(`followups: ${(err as Error).message}`);
    }
  }
  if (failures.length) throw new Error(failures.join('; '));
  return saved;
}

/** The steps of `markClosure` but the follow-up step: a step that fails goes to `failures` and the others are recorded. */
function recordClosure(deps: ClosureDeps, goal: Goal, card: Card, current: CardRun, generation: number, flags: Partial<CardRun['closure']>, disposition: { lessonText?: string; skipped?: string }, assertLiveGoal: () => void, failures: string[]): CardRun {
  const now = deps.clock();
  const file = deps.lessonsFile();
  const data: Record<string, unknown> = {};
  if (flags.lessons) {
    if (disposition.lessonText !== undefined && disposition.skipped !== undefined) throw new Error('record either a lesson or a reason to skip, not both');
    if (disposition.lessonText === undefined && disposition.skipped === undefined) data['lessonNone'] = true;
    else if (disposition.lessonText) {
      const entry = lessonFromText(disposition.lessonText, card.id, now.slice(0, 10));
      const pending = deps.journal(goal.id)
        .filter((e) => e.type === 'EVIDENCE_RETAINED' && e.cardId === card.id && typeof e.data['lessonPending'] === 'string')
        .map((e) => String(e.data['lessonPending']))
        .reverse()
        .find((l) => {
          const p = parseLessonLine(l);
          return p !== undefined && p.ref === entry.ref && p.kind === entry.kind && p.rule === entry.rule && p.source === entry.source;
        });
      const line = findLesson(file, entry) ?? pending ?? formatLesson(entry);
      if (!hasLesson(file, line)) {
        assertLiveGoal();
        if (!pending) deps.journal(goal.id).append({ type: 'EVIDENCE_RETAINED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { closure: current.closure, lessonPending: line } });
        appendLesson(file, parseLessonLine(line) ?? entry);
      }
      data['lesson'] = line;
    } else if (disposition.skipped?.trim()) data['lessonSkipped'] = disposition.skipped.trim();
    else throw new Error('a blank value is refused: give --lesson "<NEVER|ALWAYS|NOTE> <rule> (source: <ref>)", --skip-lesson "<why>", or neither for no lesson');
  }
  const recorded = { ...flags };
  const lowered: Partial<CardRun['closure']> = {};
  const perform = (step: 'evidence' | 'cleanup' | 'metadata', work: () => void) => {
    if (!flags[step]) return;
    assertLiveGoal();
    try {
      work();
    } catch (err) {
      recorded[step] = false;
      lowered[step] = false;
      failures.push(`${step}: ${(err as Error).message}`);
    }
  };
  perform('evidence', () => checkRetained(deps, goal, card, current));
  // The removal takes the files a retain command reads, so it waits for the evidence step and its flag keeps its last result.
  if (lowered.evidence === false) delete recorded.cleanup;
  else perform('cleanup', () => reclaimWorktree(deps, goal, card));
  perform('metadata', () => writeMergedStatus(deps, card));
  if (failures.length) data['closureFailures'] = failures;
  const closure = { ...current.closure, ...recorded };
  assertLiveGoal();
  // A failed step lowers its flag before the journal write, so a journal that fails too leaves no earlier true behind.
  if (failures.length) writeClosure(deps, goal, card, generation, (stored) => ({ ...stored, closure: { ...stored.closure, ...lowered } }));
  try {
    deps.journal(goal.id).append({ type: 'EVIDENCE_RETAINED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { closure, ...data } });
  } catch (err) {
    if (!failures.length) throw err;
    throw new Error(`${failures.join('; ')}; journal: ${(err as Error).message}`);
  }
  return writeClosure(deps, goal, card, generation, (stored) => ({ ...stored, closure: { ...stored.closure, ...recorded } }));
}

/**
 * One closure write (card T1-REVIEW-FOLLOWUP-ISSUE-2): `change` receives the run as stored under the card-run lock, which
 * must still be a CLOSE run with its merge verified at the caller's lease generation. The write runs inside the card lease
 * section, after a fence on a clock read there and a read of the persisted goal, which must be live and at the caller's
 * generation (card T0-CLOSURE-GOAL-LOCK); `before` runs there too, right before the write.
 */
function writeClosure(deps: ClosureDeps, goal: Goal, card: Card, generation: number, change: (stored: CardRun) => CardRun, before?: (next: CardRun) => void): CardRun {
  const key = resourceKeys.card(deps.repo.key, card.id);
  let next: CardRun;
  return deps.updateRun(
    goal.id,
    card.id,
    (stored) => {
      if (!stored || stored.state !== 'CLOSE' || !stored.mergeVerified) throw new Error(`card ${card.id} is ${stored?.state ?? 'without a run'}${stored?.mergeVerified ? '' : ' without a verified merge'} now; nothing is written`);
      if (stored.ownerGeneration !== generation) throw new Error(`card ${card.id} is at lease generation ${stored.ownerGeneration ?? 'none'} now, this close started at ${generation}; nothing is written`);
      return (next = change(stored));
    },
    (write) => {
      deps.leases.update(key, (lease) => {
        deps.leases.fence(key, generation, currentActor(), deps.clock());
        const persisted = deps.store.getGoal(goal.id);
        if (!persisted || persisted.terminal) throw new Error(`goal ${goal.id} is terminal (${persisted?.state ?? 'no record'}); closure cannot change`);
        if (persisted.generation !== goal.generation) throw new Error(`goal ${goal.id} is at generation ${persisted.generation}, the caller holds ${goal.generation}; reload the goal before closing`);
        before?.(next);
        write();
        return lease;
      });
    },
  );
}

/** A write of the follow-up step: `writeClosure` on a run whose step is open. */
function writeFollowups(deps: ClosureDeps, goal: Goal, card: Card, generation: number, change: (stored: CardRun) => CardRun, before?: (next: CardRun) => void): CardRun {
  return writeClosure(deps,
    goal,
    card,
    generation,
    (stored) => {
      if (stored.closure.followups) throw new Error(`the step was recorded meanwhile (${stored.followupIssue ? `issue #${stored.followupIssue}` : (stored.followupNote ?? 'no issue')})`);
      return change(stored);
    },
    before,
  );
}

/**
 * The follow-up step (card T1-REVIEW-FOLLOWUP-ISSUE-2): one GitHub issue of the run's advisory and deferred findings. The
 * issue is looked up by its marker among the issues of the label; with none found, `followupPending` is stored and the
 * issue submitted once. A submission whose outcome is unknown leaves `followupPending`, and from then on the step only looks
 * the issue up, in the stored repository and by the stored marker, until the operator skips the step with a reason.
 */
function recordFollowups(deps: ClosureDeps, goal: Goal, card: Card, generation: number, skip: string | undefined): CardRun {
  const run = deps.store.getCardRun(goal.id, card.id);
  if (!run) throw new Error(`card ${card.id} has no run in goal ${goal.id}`);
  if (run.closure.followups) return run;
  type Target = { repository: string; marker: string };
  /** `target` is what the caller looked up; null when it decided on a run with no pending record; undefined for a skip. */
  const dispose = (issue: number | null, note: string | undefined, target: Target | null | undefined): CardRun =>
    writeFollowups(deps,
      goal,
      card,
      generation,
      (stored) => {
        const { followupNote, followupPending: pending, ...rest } = stored;
        void followupNote;
        if (pending && target !== undefined && !(target && pending.repository === target.repository && pending.marker === target.marker)) throw new Error(`a submission for ${pending.marker} in ${pending.repository} was stored meanwhile by session ${pending.by}`);
        return { ...rest, closure: { ...stored.closure, followups: true }, followupIssue: issue, ...(note === undefined ? {} : { followupNote: note }) };
      },
      (next) => void deps.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { kind: 'followups-recorded', closure: next.closure, followupIssue: issue, ...(note === undefined ? {} : { followupNote: note }) } }),
    );
  if (skip !== undefined) return dispose(null, skip, undefined);
  const pending = run.followupPending;
  let target: Target;
  let sha = '';
  if (pending) target = { repository: pending.repository, marker: pending.marker };
  else {
    const repository = deps.config.repository;
    if (deps.config.shipPath !== 'github') return dispose(null, `no issue: the ship path is ${deps.config.shipPath}, not github`, null);
    if (!repository) return dispose(null, 'no issue: no repository is configured', null);
    if (!followupFindings(run).length) return dispose(null, 'no issue: the run has no advisory or deferred finding', null);
    sha = run.candidate?.sha ?? run.pr?.headRefOid ?? '';
    if (!sha) throw new Error(`the run has neither a candidate nor a PR head, so no marker names its issue; record the step with \`aidlc card close ${card.id} --skip-followups "<why>"\``);
    target = { repository, marker: findingMarker(card.id, run.pr?.number, sha, 'review followups') };
  }
  const record = (issue: number): CardRun => {
    try {
      return dispose(issue, undefined, target);
    } catch (err) {
      throw new Error(`issue #${issue} of ${target.repository} holds the follow-ups and is not recorded: ${(err as Error).message}`);
    }
  };
  const main = deps.repo.mainRoot;
  const found = deps.gh
    .issuesWithLabel(target.repository, FOLLOWUP_LABEL, main)
    .filter((issue) => issue.body.split(/\r?\n/).findLast((line) => line !== '') === target.marker)
    .map((issue) => issue.number);
  if (found.length) return record(Math.min(...found));
  const recovery = `run \`aidlc card close ${card.id} --followups\` again later, which records the issue once it is listed, or \`aidlc card close ${card.id} --skip-followups "<why>"\``;
  if (pending) throw new Error(`no issue of ${pending.repository} ends with ${pending.marker}, which session ${pending.by} submitted at ${pending.at} with an unknown outcome; nothing is submitted again: ${recovery}`);
  deps.gh.ensureLabel(target.repository, FOLLOWUP_LABEL, main);
  const reserved = writeFollowups(deps, goal, card, generation, (stored) => {
    if (stored.followupPending) throw new Error(`a submission for ${stored.followupPending.marker} was stored meanwhile by session ${stored.followupPending.by}`);
    return { ...stored, followupPending: { ...target, at: deps.clock(), by: currentActor().session } };
  });
  let issue: number;
  try {
    issue = deps.gh.submitIssue(target.repository, `Review follow-ups: ${card.id}`, followupIssueBody(card.id, run.pr?.number, sha, followupFindings(reserved), target.marker), FOLLOWUP_LABEL, main);
  } catch (err) {
    throw new Error(`the submission for ${target.marker} in ${target.repository} may have filed the issue: ${(err as Error).message}; ${recovery}`);
  }
  return record(issue);
}

/**
 * The evidence step of a closing card: the goal manifest holds an intact file retained for the card. The manifest and
 * the evidence tree decide it and nothing is written. A failure names the retain command, with the verdict of the last
 * passing decision where that file still exists.
 */
function checkRetained(deps: ClosureDeps, goal: Goal, card: Card, run: CardRun): void {
  if (deps.config.shipPath === 'dry-run') return;
  const evidence = new EvidenceStore(deps.paths.evidence, goal.id);
  let state: string;
  try {
    const entries = evidence.load(goal.id, goal.generation, goal.revision, deps.clock()).entries.filter((e) => e.cardId === card.id);
    if (entries.some((e) => evidence.intact(e))) return;
    state = entries.length ? `the files retained for ${card.id} are missing or altered` : `the manifest of ${goal.id} holds no file retained for ${card.id}`;
  } catch (err) {
    // A retain loads the same file, so it fails the same way until the file is restored.
    state = `the manifest of ${goal.id} cannot be read, so restore it first (${oneLine((err as Error).message)})`;
  }
  const passed = run.review.invocations.filter((i) => i.outcome === 'pass').at(-1);
  const verdict = passed?.verdictRef;
  const file = verdict ? [verdict, path.join(evidence.dir, 'review', card.id, path.basename(verdict))].find((f) => existsSync(f)) : undefined;
  throw new Error(`${state}; run aidlc evidence retain --goal ${goal.id} --card ${card.id} --id ${card.id}.verdict --kind review-verdict --file ${file ? `"${file}"` : '<file>'} --candidate ${passed?.candidateDigest ?? '<digest>'}`);
}

/**
 * The cleanup step of a closing card: the files directly under `.review/` go to their own directory of the evidence
 * tree, outside the manifest, then git removes the worktree. Nothing at the expected path means an earlier call
 * finished the step, so a retry after a crash succeeds. A directory there that git does not list, empty or holding only
 * the `node_modules` link, is removed, before or after this call's own removal (card T0-CLOSE-LEFTOVER-DIR); any other
 * path there is left for the operator and the message names why, unless no check gives a reason (card T0-CLEANUP-LEFTOVER-REMOVE).
 */
function reclaimWorktree(deps: ClosureDeps, goal: Goal, card: Card): void {
  if (deps.config.shipPath === 'dry-run') return;
  const expected = cardWorktreePath(resolveWorktreeRoot(deps.config, deps.repo.mainRoot), card.id);
  const found = deps.git.findWorktree(deps.repo.mainRoot, card.id, expected);
  if (found.mismatch) throw new Error(found.mismatch);
  const leftover = (): void => {
    if (!existsSync(expected)) return;
    // `lstat` reads a link as no directory, so a file or a link at the path is refused like a worktree git lists there.
    const held = !lstatSync(expected).isDirectory() || deps.git.worktrees(deps.repo.mainRoot).some((e) => sameDirectory(e.path, expected));
    if (held) throw new Error(`${expected} exists and git lists no worktree of branch ${card.id} there`);
    if (removeLeftover(expected)) return;
    // Content goes only when no check gives a reason; else the reason or the error says why it stays (T0-CLEANUP-LEFTOVER-CHECK, -REMOVE).
    let reason: string | undefined;
    try {
      reason = repositoryOrLink(expected) ?? leftoverReason(deps.git, deps.repo.mainRoot, expected, card.id);
      if (!reason) return removeCheckedLeftover(expected, path.join(deps.paths.evidence, goal.id, 'review', card.id));
    } catch (err) {
      reason = oneLine((err as Error).message);
    }
    throw new Error(`${expected} exists and git lists no worktree of branch ${card.id} there; it stays: ${reason}`);
  };
  if (!found.entry) return leftover();
  if (!sameDirectory(found.entry.path, expected)) throw new Error(`worktree for ${card.id} is at ${found.entry.path}, expected ${expected}`);
  retireWorktree(deps.git, deps.repo.mainRoot, found.entry.path, path.join(deps.paths.evidence, goal.id, 'review', card.id));
  leftover();
}

/** The metadata step: `status: merged` in the card file of the main checkout, which the session commits, without the sections `stripRunRecords`
 * removes when HEAD holds the card, both read with `status: merged` and LF line ends; else it fails and writes nothing (T0-CLOSE-RUN-RECORDS). */
function writeMergedStatus(deps: ClosureDeps, card: Card): void {
  if (deps.config.shipPath === 'dry-run') return;
  const file = path.join(deps.repo.mainRoot, deps.config.cardsDir, `${card.id}.md`);
  const text = readFileSync(file, 'utf8');
  const merged = withCardStatus(text, 'merged');
  const stripped = stripRunRecords(merged);
  if (stripped !== merged) {
    const normal = (t: string) => withCardStatus(t, 'merged').replace(/\r\n/g, '\n');
    const committed = deps.git.fileAt(deps.repo.mainRoot, 'HEAD', path.relative(deps.repo.mainRoot, file).split(path.sep).join('/'));
    let held = false;
    try {
      held = committed !== undefined && normal(committed) === normal(text);
    } catch {} // A HEAD copy with no status is no copy of the card.
    if (!held) throw new Error(`${file} differs from its copy at HEAD of the main checkout, so removing its run records could lose text; commit the card file, then run the step again`);
  }
  if (stripped !== text) atomicWriteText(file, stripped);
}

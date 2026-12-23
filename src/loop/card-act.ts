/**
 * The bounded action of the state a dispatch selected: the PREPARE and BUILD branches, the repair attempt of REVIEW_FIX,
 * the directives of WAIT, DONE and STOP, and the calls of the ship and the close.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { CardDecision } from '../core/card-machine.ts';
import { checkAdmission } from '../core/deadlines.ts';
import { createEpisode, ladderNumber, nextEffortAction, reopenAfterReviewBlock, startAttempt } from '../core/effort.ts';
import { findingsOfBlock } from '../core/review-policy.ts';
import { makeStop } from '../core/stop.ts';
import type { CardRun, Card, EffortEpisode, EffortLevel, Goal, OwedEvent } from '../core/types.ts';
import { baselineEffort, implementerLadder } from '../core/roles.ts';
import { resourceKeys, type ClaimResult } from '../coordination/lease.ts';
import type { GitProbe } from '../probes/git.ts';
import { cardWorktreePath, codeSpan, decideWorktree, shellArg, worktreeStartCommands } from '../delivery/worktree.ts';
import { readLessons } from '../artifacts/lessons.ts';
import { ScaffoldShipPath } from '../delivery/ship.ts';
import { REPRO_REQUEST } from '../review/repro.ts';
import { currentActor } from '../state/journal.ts';
import { resolveWorktreeRoot } from '../config.ts';
import type { CardDirective, CardHost, DispatchWriter } from './card-host.ts';
import { type ReviewCommonDeps, blockAnswered, classRepairNote, formalAllowance, quotedList } from './card-review-common.ts';
import { type ClosureDeps, close, settleShipRequest } from './card-closure.ts';
import { type ShipDeps, ship } from './card-ship.ts';
import { foreignDispatch, pathKind } from './card-assess.ts';
import { operationWait } from './wait-text.ts';

/**
 * What the functions of this file read through `deps`: members of `CardHost`, and what the functions they call in other
 * files read.
 */
export type ActDeps = Pick<CardHost, 'journal' | 'config' | 'repo' | 'git' | 'leases' | 'clock' | 'owe' | 'owedWith' | 'worktreePath' | 'lessonsFile' | 'buildSkills' | 'save' | 'storedReason' | 'deliverOwed' | 'shipPath'> & ReviewCommonDeps & ClosureDeps & ShipDeps;

/** What the build and formal repair narrations ask for before the final DoD run (card T0-ACCEPT-TABLE). No code reads the table. */
const ACCEPTANCE_TABLE = 'When allow_paths lists this card file, write a table in its `## Attempt evidence` section before the final DoD run, one row per acceptance item: the item number, the test or command that proves it, and its result. A row with no proof is unfinished work. Correct the table on every repair.';

/** What the same narrations ask for directly before the table (card T0-PR-SUMMARY-ASK): the section the GitHub ship path makes the pull request text (`prBody`). No gate reads its style. */
const PR_SUMMARY_ASK = 'When allow_paths lists this card file, write a `## PR summary` section in it before the final DoD run, for a person who reads the pull request: the headings `### What`, `### Why / Intent`, `### How / Behaviour`, `### System impact`, `### Security`, `### Tests and review`, `### Risk`, `### Ownership` and `### Docs` in that order, one to three short sentences under each, in ASD-STE100 style (at most 20 words a sentence, active voice, one meaning for each word) and New Zealand spelling, at most 6000 characters and no `@`. Where the repository holds `PR-TEMPLATE.md`, add each labelled line it names under its heading, with its answer, or with `Not applicable` or `Not verified` and the reason. The GitHub ship path makes it the text of the pull request it creates. Correct it on every repair.';

/** What the same narrations ask for in place of the table where `proofReadable` holds: the review proof goes with the attempt, and the formal review prompt quotes it (`attemptProof`). */
const ATTEMPT_PROOF = 'Record the proof with the successful attempt, not in the card: pass `--evidence "review:<proof>"` to `aidlc card attempt --outcome success`, at most 4096 UTF-16 code units, one line per acceptance item: the item number, the test or command that proves it, and its actual result. Add the guard sweep and its result, and any RED output the card asks for. An item with no proof is unfinished work. Record fresh proof with every repaired candidate.';

/** What the same narrations ask for in place of the section on the GitHub ship path, which reads the summary of the attempt (`attemptProof`), unless an item names the PR summary. */
const ATTEMPT_SUMMARY = 'Pass the PR summary with the successful attempt, not in the card: `--pr-summary "<text>"` to `aidlc card attempt --outcome success`, the nine `### ` sections of `PR-TEMPLATE.md` with its labelled lines, within its rules and without the `## PR summary` heading. The GitHub ship path makes it the public text of the pull request, so keep the review proof out of it. Pass a fresh summary with every repaired candidate.';

/** The run-record instructions of a build or formal repair narration: no summary instruction when the run's stored mode is local, since a local merge creates no pull request, else the attempt summary or the section; then the proof instruction where `proofReadable` holds, else the table. */
function runRecordAsks(deps: ActDeps, card: Card, run: CardRun): string {
  const summary = run.mode === 'local' ? '' : `${deps.config.shipPath === 'github' && ![...(card.requirements ?? []), ...card.acceptance].some((item) => /pr summary/i.test(item)) ? ATTEMPT_SUMMARY : PR_SUMMARY_ASK} `;
  return `${summary}${proofReadable(deps, card) ? ATTEMPT_PROOF : ACCEPTANCE_TABLE}`;
}

/** Whether the formal review can read the proof of a success: a formal review command quotes it, a ship path other than dry-run probes the candidate its loop DoD binds, and no requirement or acceptance item names Attempt evidence. */
function proofReadable(deps: ActDeps, card: Card): boolean {
  return deps.config.formalReview.command.length > 0 && deps.config.shipPath !== 'dry-run' && ![...(card.requirements ?? []), ...card.acceptance].some((item) => /attempt evidence/i.test(item));
}

/** What a formal repair narration asks of whoever makes the repair (card T0-REPAIR-CHECK). No gate reads it. */
const REPAIR_CHECK = 'Before adding code, check whether removing the code the finding names fixes the defect at every site, and remove it if so. After the repair, read the repair hunks again for what they newly break: most later findings sit on or next to those lines.';

/**
 * The `Attempt <n>` label of a build narration (card T0-ATTEMPT-NUMBER): `ladder`, the ladder number of the attempt at
 * `index`, and its record number (the stored `n`, or the length plus one for an attempt not opened) when the two differ.
 */
function attemptLabel(ladder: number, episode: EffortEpisode, index: number): string {
  const record = episode.attempts[index]?.n ?? episode.attempts.length + 1;
  if (record === ladder) return `Attempt ${ladder}`;
  return `Attempt ${ladder} (record ${record} of this run; ${episode.attempts.slice(0, index).filter((a) => a.outcome === 'not-counted').length} not counted)`;
}

/** The bounded action of the state `dispatch` selected; `next` is the run as the selection would save it. */
export function act(deps: ActDeps, goal: Goal, card: Card, run: CardRun, next: CardRun, decision: CardDecision, claimed: ClaimResult | undefined, write: DispatchWriter, options: { effort?: EffortLevel }): { run: CardRun; directive: CardDirective } {
  const now = deps.clock();
  switch (decision.state) {
    case 'PREPARE':
      return prepare(deps, goal, card, next, claimed, write);
    case 'BUILD':
      return build(deps, goal, card, next, options.effort, write.save);
    case 'SHIP':
      return ship(deps, goal, card, next);
    case 'REVIEW_FIX': {
      // The repair is a counted attempt of the same episode (MA2): start it here so `aidlc card attempt` can finish it.
      // A dispute the gate settled leaves the episode succeeded; once the author accepts the finding the block stands
      // again, and a succeeded episode would answer `done`: no attempt opens and none can be recorded. It reopens here,
      // as the pre-review hand-back reopens it; the review budget, not the ladder, paid for the block.
      let episode = next.effort?.terminal === 'succeeded' ? reopenAfterReviewBlock(next.effort, 'review block still pending') : next.effort;
      let attemptNote = '';
      let started: OwedEvent | undefined;
      if (episode && !episode.attempts.some((a) => a.outcome === 'running')) {
        const action = nextEffortAction(episode, { harderProblem: true, limitsPermit: checkAdmission(run.deadline, now).phase === 'open' });
        if (action.action === 'stop') {
          const stop = makeStop('card', `${action.reason}: ${action.detail}`, 'record cause, evidence and the next needed action; no counter reset via another session', { at: now, global: false });
          const stopped = write.save({ ...next, state: 'STOP', stop, effort: { ...episode, terminal: action.reason } });
          return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: action.detail } };
        }
        if (action.action === 'attempt') {
          episode = startAttempt(episode, action.effort, now);
          attemptNote = ` ${attemptLabel(action.n, episode, episode.attempts.length - 1)} at effort ${action.effort}${action.escalated ? ' (escalated)' : ''}.`;
          started = deps.owe(goal, 'ATTEMPT_STARTED', { n: action.n, effort: action.effort, escalated: action.escalated, reason: 'review-fix', startedAt: now });
        }
      }
      // The attempt and its owed ATTEMPT_STARTED land in one write; the event is appended after it (card T0-JOURNAL-FAULT-EVENTS).
      next = write.save({ ...next, effort: episode, ...(started ? { journalOwed: deps.owedWith(goal.id, next, started) } : {}) });
      if (started) deps.deliverOwed(goal, card, next, { keys: [started.key] });
      // The handoff (`review-fix`) was returned by the ship; from here on the repair is BUILD work.
      const running = episode?.attempts.find((a) => a.outcome === 'running');
      const reasons = run.review.lastVerdict?.reasons ?? [];
      const open = run.candidate?.sha ? blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }).open : [];
      const commandReviewer = deps.config.formalReview.command.length > 0;
      const disputeHint = open.length
        ? ` Open finding(s): ${open.join(', ')}; a finding that does not hold is disputed with \`aidlc review dispute ${card.id} <id> --note "<why>"\`${commandReviewer ? ', and the next decision runs on the unchanged candidate once every finding of the block is disputed.' : '; the ship-path reviewer re-reads a verdict file and receives no notes, so a dispute is recorded for the human adjudicator and the candidate ships again only once it changes.'}`
        : !commandReviewer && run.candidate?.sha && findingsOfBlock(run.findings, { stage: 'formal', candidateSha: run.candidate.sha }).length
          ? ' The ship-path reviewer re-reads a verdict file and receives no notes: the disputes are recorded for the human adjudicator; repair the candidate to ship again.'
          : '';
      return {
        run: next,
        directive: {
          kind: 'build',
          cardId: card.id,
          worktree: run.worktree ?? deps.worktreePath(card.id),
          tdd: card.tdd,
          redReceipt: run.redReceipt,
          dodCommand: card.dod_command,
          effort: running?.effort ?? episode?.baseline ?? 'medium',
          attempt: running && episode ? ladderNumber(episode, episode.attempts.indexOf(running)) : episode ? episode.attempts.length : 1,
          skills: deps.buildSkills(goal, card),
          narration: `Review block to repair: ${quotedList(reasons) || 'see verdict'}. Fix the introduced defects within scope or revert the defective change; do not defer a required fix as a nit.${attemptNote} ${runRecordAsks(deps, card, run)} Rerun the DoD and record \`aidlc card attempt ${card.id} --outcome success --candidate-sha <new sha> --dod-receipt ...\`; the repaired candidate ships with ${Math.max(0, formalAllowance(deps, run, card) - run.review.substantiveDecisions)} substantive decision(s) left.${disputeHint} ${REPAIR_CHECK}${classRepairNote(run)} ${REPRO_REQUEST}`,
        },
      };
    }
    case 'WAIT': {
      // A CI WAIT that no stop of `assess` replaced resumes the retained PR through `ship` (card T0-SHIP-CI-WAIT-RESUME R1).
      if (decision.ciWait !== undefined) return ship(deps, goal, card, next, decision.ciWait);
      next = write.save(next);
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: decision.reason, pollSeconds: 60, narration: operationWait(decision.reason, decision.operations ?? [], () => deps.journal(goal.id).filter((e) => e.type === 'OPERATION_ISSUED')) } };
    }
    case 'CLOSE':
      settleShipRequest(deps, goal, card);
      return close(deps, goal, card, next, write.save);
    case 'DONE': {
      settleShipRequest(deps, goal, card);
      next = write.save(next);
      return { run: next, directive: { kind: 'done', cardId: card.id, narration: 'Card DONE (child result). The parent still verifies and delivers the goal.' } };
    }
    case 'STOP':
    default: {
      next = write.save(next);
      return { run: next, directive: { kind: 'stop', cardId: card.id, stop: next.stop ?? makeStop('card', decision.reason, 'inspect the card run record', { at: now, global: false }), narration: decision.reason } };
    }
  }
}

function prepare(deps: ActDeps, goal: Goal, card: Card, run: CardRun, claimed: ClaimResult | undefined, write: DispatchWriter): { run: CardRun; directive: CardDirective } {
  const now = deps.clock();
  const key = resourceKeys.card(deps.repo.key, card.id);
  const claim = claimed ?? deps.leases.claim(key, { operation: `card:${card.id}`, now });
  if (claim.status === 'acquired' || claim.status === 'renewed') write.own();
  // A lease another session took after the assessment read it: the same stop as a foreign dispatch, and no write.
  if (claim.status === 'held') return foreignDispatch(goal, card, run, claim.lease, now);
  if (claim.status === 'expired') {
    const stop = makeStop('ownership', `card ${card.id} has an expired lease from session ${claim.lease.owner.session}`, `reconcile the old owner's in-flight operations (aidlc ops list --goal ${goal.id}), then \`aidlc card takeover ${card.id} --goal ${goal.id}\``, { at: now, global: false });
    const stopped = write.save({ ...run, state: 'STOP', stop });
    return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
  }
  write.append({ type: claim.status === 'acquired' ? 'LEASE_ACQUIRED' : 'LEASE_RENEWED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: claim.lease.generation } });
  const worktreeRoot = resolveWorktreeRoot(deps.config, deps.repo.mainRoot);
  let decision: ReturnType<typeof decideWorktree>;
  if (deps.config.shipPath === 'dry-run') {
    decision = { action: run.worktree ? 'attach' : 'start', path: cardWorktreePath(worktreeRoot, card.id), head: '', reason: 'dry-run' } as ReturnType<typeof decideWorktree>;
  } else {
    // A worktree git still registers for the card branch at the expected path with no directory there (deleted after an
    // attach, replaced by a file, or a locked worktree on a drive that is not mounted) would fail decideWorktree's
    // common-directory probe as a final tool stop. It is read first (card T0-PREPARE-WORKTREE R2): a failed listing is the
    // tool stop decideWorktree records for one; a stale registration is a start that names it, so the run stays in PREPARE
    // and `card next` asks again; anything else goes to decideWorktree unchanged.
    const expected = cardWorktreePath(worktreeRoot, card.id);
    decision = staleRegistration(deps, card.id, expected) ?? decideWorktree(deps.git, { mainRoot: deps.repo.mainRoot, worktreeRoot, cardId: card.id, lease: claim.lease, session: currentActor().session });
  }
  if (decision.action === 'stop') {
    // A failed probe is a tool stop nothing lifts (issue 111); an ownership stop is lifted by the owner's `card next`.
    const tool = decision.stopReason === 'tool';
    const stop = makeStop(decision.stopReason, decision.reason, tool ? 'inspect the git error in the detail' : 'resolve the worktree/ownership conflict before starting', { at: now, global: false, ...(tool ? { finalFor: { goalId: goal.id, cardId: card.id, candidate: Boolean(run.candidate) } } : {}) });
    const stopped = write.save({ ...run, state: 'STOP', stop, ownerGeneration: claim.lease.generation });
    return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: decision.reason } };
  }
  const lessons = readLessons(deps.lessonsFile());
  // A start leaves the worktree to the agent or the scaffold: the run stays in PREPARE and records no worktree path, so
  // the next `card next` decides again (card T0-PREPARE-WORKTREE R1). An attach, and either decision of the dry-run ship
  // path, which makes no worktree (R3), records the path and opens BUILD.
  // An attach stays in PREPARE while git lists an untracked node_modules entry there or fails (card T0-PREPARE-MODULES-LINK).
  const held = decision.action === 'attach' && deps.config.shipPath !== 'dry-run' ? modulesHeld(deps.git, card.id, decision.path) : undefined;
  const start = (decision.action === 'start' && deps.config.shipPath !== 'dry-run') || held !== undefined;
  // A write that stores BUILD carries the reason of the prepare directive's worktree decision (card T0-CARD-STATE-STORED R2).
  if (!start) deps.storedReason(`${decision.action} ${decision.path}: ${decision.reason}`);
  const next = write.save({ ...run, state: start ? 'PREPARE' : 'BUILD', worktree: start ? undefined : decision.path, branch: card.id, ownerGeneration: claim.lease.generation, stop: undefined, blocker: undefined });
  return {
    run: next,
    directive: {
      kind: 'prepare',
      cardId: card.id,
      action: decision.action,
      worktree: decision.path,
      skills: [],
      lessons,
      narration: `${lessons.count} lessons so far; the most recent are in this directive, and docs/LESSONS.md holds them all for reference. ` + (decision.action === 'start' ? startNarration(deps, card.id, decision.path, decision.reason) : held ?? `Attach to existing worktree ${decision.path}: ${decision.reason}. Do not re-run start.`),
    },
  };
}

/**
 * Why an attach stays in PREPARE (issue 1120): a success attempt refuses untracked entries, and git applies the ignore
 * rules. `/node_modules` ignores a junction and a symbolic link; `node_modules/` ignores only a junction.
 */
function modulesHeld(git: GitProbe, cardId: string, worktree: string): string | undefined {
  let entries: string[];
  let exclude: string;
  try {
    entries = git.status(worktree).untracked.filter((p) => /^"?node_modules(\/|"?$)/.test(p));
    exclude = path.join(git.commonDir(worktree), 'info', 'exclude');
  } catch (err) {
    return `Worktree ${worktree} stays in PREPARE: git status or its common directory failed (${(err as Error).message}). Fix the cause, then run \`aidlc card next ${cardId}\` again.`;
  }
  if (!entries.length) return undefined;
  return `Worktree ${worktree} stays in PREPARE: git lists ${entries.length} untracked node_modules entries (${entries.slice(0, 3).join(', ')}${entries.length > 3 ? ', ...' : ''}), and a success attempt refuses a worktree with untracked entries. Add the line \`/node_modules\` to ${exclude}, which git reads in every worktree, then run \`aidlc card next ${cardId}\` again.`;
}

/**
 * The start sentence of a `prepare` directive. The scaffold path names its `task.ps1 -Phase start`; the github and dry-run
 * paths, which have no such script, name `git worktree add` from the base ref and the main checkout's `node_modules` link
 * when it has one (card T0-PREPARE-START-CMD, issue 376).
 */
function startNarration(deps: ActDeps, cardId: string, worktree: string, reason: string): string {
  if (deps.config.shipPath === 'scaffold') return `Start a new worktree for ${cardId} at ${worktree} (scaffold: pwsh scripts/task.ps1 -TaskId ${cardId} -Phase start from the main checkout). ${reason}`;
  const ref = deps.config.mode === 'local' ? deps.config.base : `origin/${deps.config.base}`;
  const linkModules = existsSync(path.join(deps.repo.mainRoot, 'node_modules'));
  return `Start a new worktree for ${cardId} at ${worktree}: ${reason}. ` + worktreeStartCommands({ cardId, path: worktree, mainRoot: deps.repo.mainRoot, ref, linkModules, platform: process.platform });
}

/**
 * The PREPARE decision for a stale worktree registration of branch `cardId` (card T0-PREPARE-WORKTREE R2). A listing that
 * fails is the tool stop decideWorktree records for one. One entry at `expected`, marked `prunable` or `locked` (git never
 * marks a locked entry prunable), with nothing at its path or something that is not a directory, is a start that names how
 * to clear it. No entry, a mismatch, an entry with neither mark, a directory, and a stat that cannot tell (any error but
 * ENOENT and ENOTDIR) give undefined, and decideWorktree decides as before this card.
 */
function staleRegistration(deps: ActDeps, cardId: string, expected: string): ReturnType<typeof decideWorktree> | undefined {
  let found: ReturnType<GitProbe['findWorktree']>;
  try {
    found = deps.git.findWorktree(deps.repo.mainRoot, cardId, expected);
  } catch (err) {
    return { action: 'stop', reason: `worktree probe failed: ${(err as Error).message}`, stopReason: 'tool' };
  }
  const { entry, mismatch } = found;
  const kind = entry && !mismatch && (entry.locked || entry.prunable) ? pathKind(entry.path) : undefined;
  if (kind !== 'absent' && kind !== 'other') return undefined;
  const obstruction = kind === 'other' ? 'something that is not a directory is at this path: move or delete it, then ' : '';
  if (deps.config.shipPath === 'scaffold') {
    // The scaffold reason stays as before card T0-PREPARE-START-CMD, which leaves the scaffold ship path unchanged.
    const clear = entry!.locked ? `make the locked worktree's directory available again, or run \`git worktree unlock "${expected}"\` and \`git worktree prune\`` : 'run `git worktree prune`';
    return { action: 'start', path: expected, reason: `git still registers a worktree of branch ${cardId} at this path, but no directory is there: ${obstruction}${clear} from the main checkout, then make the worktree with \`git worktree add "${expected}" ${cardId}\`, since the branch exists` };
  }
  // Off the scaffold path the path is quoted for the shell of this platform, and each command is one whole code span
  // (card T0-PREPARE-START-CMD), as in the commands of worktreeStartCommands that follow this reason.
  const quoted = shellArg(expected, process.platform);
  const clear = entry!.locked ? `make the locked worktree's directory available again, or run ${codeSpan(`git worktree unlock ${quoted}`)} and \`git worktree prune\`` : 'run `git worktree prune`';
  return { action: 'start', path: expected, reason: `git still registers a worktree of branch ${cardId} at this path, but no directory is there: ${obstruction}${clear} from the main checkout, then make the worktree with ${codeSpan(`git worktree add ${quoted} ${cardId}`)}, since the branch exists` };
}

function build(deps: ActDeps, goal: Goal, card: Card, run: CardRun, effortOverride?: EffortLevel, save: (run: CardRun) => CardRun = (r) => deps.save(r)): { run: CardRun; directive: CardDirective } {
  const now = deps.clock();
  const ladder = implementerLadder(goal.roleProfiles);
  let episode = run.effort ?? createEpisode(card.id, 'implementer', effortOverride ?? baselineEffort(card, ladder), ladder);
  const running = episode.attempts.find((a) => a.outcome === 'running');
  const attemptIndex = running ? episode.attempts.indexOf(running) : episode.attempts.length;
  let attemptNo = ladderNumber(episode, attemptIndex);
  let effort: EffortLevel = running?.effort ?? episode.baseline;
  let started: OwedEvent | undefined;
  if (!running) {
    const action = nextEffortAction(episode, { harderProblem: true, limitsPermit: checkAdmission(run.deadline, now).phase === 'open' });
    if (action.action === 'stop') {
      const stop = makeStop('card', `${action.reason}: ${action.detail}`, 'record cause, evidence and the next needed action; no fifth attempt or counter reset via another session', { at: now, global: false });
      const stopped = save({ ...run, state: 'STOP', stop, effort: { ...episode, terminal: action.reason } });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: action.detail } };
    }
    if (action.action === 'attempt') {
      episode = startAttempt(episode, action.effort, now);
      attemptNo = action.n;
      effort = action.effort;
      started = deps.owe(goal, 'ATTEMPT_STARTED', { n: attemptNo, effort, escalated: action.escalated, startedAt: now });
    }
  }
  // Refresh the RED receipt from the scaffold worktree when available.
  let redReceipt = run.redReceipt;
  if (!redReceipt && deps.shipPath instanceof ScaffoldShipPath) {
    const red = deps.shipPath.readRedReceipt(card.id);
    const id = red ? `${red.sha}:${red.dodExit}` : undefined;
    // A receipt the ship path already rejected is never reloaded as proof; RED has to be established again.
    if (id && id !== run.pendingRepair?.rejectedReceipt) redReceipt = id;
  }
  const repairPrefix = run.pendingRepair ? `Pending ${run.pendingRepair.kind} repair: ${JSON.stringify(run.pendingRepair.detail)} ` : '';
  const next = save({ ...run, state: 'BUILD', effort: episode, redReceipt, ...(started ? { journalOwed: deps.owedWith(goal.id, run, started) } : {}) });
  if (started) deps.deliverOwed(goal, card, next, { keys: [started.key] });
  return {
    run: next,
    directive: {
      kind: 'build',
      cardId: card.id,
      worktree: run.worktree ?? deps.worktreePath(card.id),
      tdd: card.tdd,
      redReceipt,
      dodCommand: card.dod_command,
      effort,
      attempt: attemptNo,
      skills: run.pendingRepair?.kind === 'merge-conflict' ? ['merge-conflicts', ...deps.buildSkills(goal, card)] : deps.buildSkills(goal, card),
      // `aidlc card red` records RED on the scaffold ship path only; elsewhere the success attempt carries it (card T0-RED-PATH-TEXT).
      narration: card.tdd && !redReceipt
        ? deps.shipPath instanceof ScaffoldShipPath
          ? `${repairPrefix}${attemptLabel(attemptNo, episode, attemptIndex)} at effort ${effort}: establish behavioural RED first with \`aidlc card red ${card.id}\` (task.ps1 -Phase red writes .review/${card.id}.red), then implement within allow_paths and run the DoD. Record the result with \`aidlc card attempt ${card.id} --outcome success --dod-receipt "<command: exit code and counts>"\` or \`aidlc card attempt ${card.id} --outcome fail --cause ...\`. ${runRecordAsks(deps, card, run)}`
          : `${repairPrefix}${attemptLabel(attemptNo, episode, attemptIndex)} at effort ${effort}: establish behavioural RED first, then implement within allow_paths and run the DoD. Record the result with \`aidlc card attempt ${card.id} --outcome success --dod-receipt "<command: exit code and counts>" --red-receipt "<sha>:<test>"\` or \`aidlc card attempt ${card.id} --outcome fail --cause ...\`. ${runRecordAsks(deps, card, run)}`
        : `${repairPrefix}${attemptLabel(attemptNo, episode, attemptIndex)} at effort ${effort}: implement/repair within allow_paths, run \`${card.dod_command}\` and the affected checks, then record the attempt outcome (\`aidlc card attempt\`) with the DoD receipt (\`--dod-receipt "<command: exit code and counts>"\`). ${runRecordAsks(deps, card, run)}`,
    },
  };
}

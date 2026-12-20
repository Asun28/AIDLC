import { goalEnded, goalFinished } from './types.ts';

/**
 * The goal a command that names a card acts on (card T0-CARD-GOAL-RESOLVE, issue #72). Pure: the caller passes the goal
 * records, newest first as the goal store lists them, and for an explicit goal whether it holds a run of the card.
 *
 * The goal is chosen by the card's projection, never by which goal is newest: the one non-terminal goal that projects
 * the card, else the one terminal goal that does. None, or more than one at the step that decides, is refused naming the
 * candidates, before any card run is read or written. An explicit goal is used only when it projects the card or already
 * holds its run, so no command creates a run of a card in a goal that does not own it.
 */

export interface CardGoalCandidate {
  id: string;
  /** The goal's card projection. */
  cards: readonly string[];
  terminal: boolean;
  /** The goal's state; a goal in DONE counts as terminal whatever `terminal` holds (issue 796). */
  state?: string;
}

export type CardGoalResolution = { ok: true; goalId: string } | { ok: false; error: string };

export function resolveCardGoal(goals: readonly CardGoalCandidate[], cardId: string, options: { explicit?: string; holdsRun?: (goalId: string) => boolean } = {}): CardGoalResolution {
  const projecting = goals.filter((g) => g.cards.includes(cardId));
  if (options.explicit !== undefined) {
    const named = goals.find((g) => g.id === options.explicit);
    if (!named) return { ok: false, error: `goal ${options.explicit} not found` };
    if (named.cards.includes(cardId) || options.holdsRun?.(named.id)) return { ok: true, goalId: named.id };
    const others = projecting.length ? `the goals that project it: ${projecting.map((g) => g.id).join(', ')}` : 'no goal projects it';
    return { ok: false, error: `goal ${named.id} does not project card ${cardId} and holds no run of it (${others}); pass --goal <id> of a goal that projects the card` };
  }
  const active = projecting.filter((g) => !goalEnded(g));
  if (active.length === 1) return { ok: true, goalId: active[0]!.id };
  if (active.length > 1) return { ok: false, error: `card ${cardId} is projected by ${active.length} active goals (${active.map((g) => g.id).join(', ')}); pass --goal <id>` };
  if (projecting.length === 1) return { ok: true, goalId: projecting[0]!.id };
  if (projecting.length > 1) return { ok: false, error: `card ${cardId} is projected by no active goal and by ${projecting.length} terminal goals (${projecting.map((g) => g.id).join(', ')}); pass --goal <id>` };
  return { ok: false, error: `no goal projects card ${cardId}; create one with \`aidlc goal new --card ${cardId} "<request>"\`` };
}

/** The goal fields the terminal-goal refusal reads (card T0-CARD-TERMINAL-GOAL). */
export interface CardGoalState {
  id: string;
  state: string;
  terminal: boolean;
  stop?: { reason: string; cards?: readonly string[] };
}

/**
 * The refusal of a card command that does card work on a goal the goal dispatch guard treats as finished: terminal, or in
 * STOP or DONE (`GoalController.next`). Returns the text naming the goal, its state, the stop reason and the one command
 * that re-admits it, or nothing when the goal admits card work. A stop for time, and a goal a resume of a time stop left
 * in STOP, is re-admitted by `aidlc goal extend`; any other is re-admitted by `aidlc goal resume`. A DONE goal names no such
 * command, since a resume without a revision refuses it: a late lesson goes to a later card's closure (issue 592).
 *
 * `ruling` is `aidlc review rule`, the one exception (card T1-REVIEW-RULE-GOAL-2): it runs on a goal in STOP with stop reason
 * `review`, where it records the owner's ruling, and on no other stopped, terminal or DONE goal. `'continue'` is the
 * continuation of a stopped card (card T1-CONTINUE-AUDIT): it runs on a goal in STOP with stop reason `review`, `ci` or `auth` (card T0-CONTINUE-AUTH-STOP).
 * `{ adopt: C }` is `aidlc card adopt-merge` of card C (card T0-ADOPT-MERGE-STOPPED-GOAL): it runs on a goal in STOP whose stop's
 * `cards` holds C, whatever the stop reason; any other stopped, terminal or DONE goal gets the refusal of no flag.
 */
export function terminalGoalRefusal(goal: CardGoalState, ruling: boolean | 'continue' | { adopt: string } = false): string | undefined {
  if (!goalFinished(goal)) return undefined;
  if (typeof ruling === 'object' && goal.state === 'STOP' && goal.stop?.cards?.includes(ruling.adopt)) return undefined;
  if (ruling === true && goal.state === 'STOP' && goal.stop?.reason === 'review') return undefined;
  if (ruling === 'continue' && goal.state === 'STOP' && (goal.stop?.reason === 'review' || goal.stop?.reason === 'ci' || goal.stop?.reason === 'auth')) return undefined;
  const reason = goal.stop ? ` (stop reason: ${goal.stop.reason})` : '';
  if (goal.state === 'DONE') return `goal ${goal.id} is DONE${reason}; card commands do no card work on it; a DONE goal is not reopened to record a lesson: record a late lesson at the closure of a later card with \`aidlc card close <later card> --lesson "<NEVER|ALWAYS|NOTE> <rule> (source: <card>, PR <n>)"\``;
  const forTime = goal.stop?.reason === 'time' || (goal.state === 'STOP' && !goal.terminal);
  const readmit = forTime ? `aidlc goal extend ${goal.id} --until <iso> --by <who> --reason "..."` : `aidlc goal resume ${goal.id} --reason "..."`;
  return `goal ${goal.id} is ${goal.state}${reason}; card commands do no card work on it; re-admit it with \`${readmit}\``;
}

/**
 * The report of `aidlc goal takeover` and `aidlc card takeover` on a DONE goal (card T0-TAKEOVER-DONE-GOAL, issue 379): a DONE
 * goal has no work left to own, so the takeover takes no lease and journals nothing, and exits 0. Returns nothing for any other
 * state; a goal in STOP keeps the takeover as a recovery command (T0-CARD-TERMINAL-GOAL-2 R4).
 */
export function doneGoalTakeover(goal: { id: string; state: string }): string | undefined {
  if (goal.state !== 'DONE') return undefined;
  return `goal ${goal.id} is DONE: nothing to take over; no lease was taken and no event was journaled`;
}

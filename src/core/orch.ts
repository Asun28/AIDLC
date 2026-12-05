import { resourcesDisjoint } from './arc.ts';
import { baselineEffort } from './roles.ts';
import type { Card, CardId, EffortLevel, OrchClaim, OrchHold, OrchItem } from './types.ts';

/**
 * Orchestrator decisions (plans/orchestrator.md, card T1-ORCH-LANES): `laneTarget` gives the number of lanes to keep
 * busy for a CPU busy percentage, between the `orch.minLanes` and `orch.maxLanes` of `ProjectConfig`.
 */
export function laneTarget(cpuBusy: number, minLanes: number, maxLanes: number): number {
  if (Number.isNaN(cpuBusy) || cpuBusy > 70) return minLanes;
  if (cpuBusy >= 40) return Math.max(maxLanes - 1, minLanes);
  return maxLanes;
}

/** The input of `selectOrch` (spec R6): `claims` holds the live claims and `goals` the non-terminal goals; the caller computes both. */
export interface OrchInput {
  cards: Card[];
  merged: CardId[];
  goals: { id: string; cards: CardId[] }[];
  claims: OrchClaim[];
  holds: OrchHold[];
  target: number;
  smallBugBudget: number;
  model: string;
  ladder: EffortLevel[];
}

export interface OrchSelection {
  lanes: { target: number; running: number; free: number };
  items: OrchItem[];
  reasons: string[];
}

/** One item of `cards`: kind `card` for one card, `group` for more, at the highest baseline effort of its cards (spec R14). */
export function orchItem(id: string, cards: Card[], input: Pick<OrchInput, 'model' | 'ladder'>): OrchItem {
  const rank = (effort: EffortLevel) => input.ladder.indexOf(effort);
  const effort = cards.map((c) => baselineEffort(c, input.ladder)).reduce((best, e) => (rank(e) > rank(best) ? e : best));
  return { id, kind: cards.length === 1 ? 'card' : 'group', cards: cards.map((c) => c.id), model: input.model, effort };
}

/** One item per ready card, in registry order: status `todo`, every dependency merged, and no goal, hold or claim naming it (spec R7). */
export function readyItems(input: OrchInput): OrchItem[] {
  const taken = new Set([...input.goals.flatMap((g) => g.cards), ...input.holds.map((h) => h.card), ...input.claims.flatMap((c) => c.cards)]);
  return input.cards
    .filter((c) => c.status === 'todo' && c.depends_on.every((d) => input.merged.includes(d)) && !taken.has(c.id))
    .map((c) => orchItem(c.id, [c], input));
}

/** The lane counts and the items for the free lanes, each disjoint from every running and chosen card (spec R8, R9, R13). */
export function selectOrch(input: OrchInput): OrchSelection {
  const bound = new Set(input.claims.flatMap((c) => Object.values(c.goals)));
  const running = input.claims.length + input.goals.filter((g) => !bound.has(g.id)).length;
  const free = Math.max(0, input.target - running);
  const byId = new Map(input.cards.map((c) => [c.id, c]));
  const busy = [...input.claims.flatMap((c) => c.cards), ...input.goals.flatMap((g) => g.cards)].flatMap((id) => byId.get(id) ?? []);
  const items: OrchItem[] = [];
  const reasons: string[] = [];
  for (const item of readyItems(input)) {
    if (items.length >= free) break;
    const members = item.cards.flatMap((id) => byId.get(id) ?? []);
    const clash = busy.find((b) => members.some((m) => !resourcesDisjoint(m, b)));
    if (clash) reasons.push(`${item.id}: not resourcesDisjoint with ${clash.id}`);
    else {
      items.push(item);
      busy.push(...members);
    }
  }
  return { lanes: { target: input.target, running, free }, items, reasons };
}

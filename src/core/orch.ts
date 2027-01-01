import { resourcesDisjoint } from './arc.ts';
import { resourceConflict } from './path-match.ts';
import { quotedText } from './quoted-text.ts';
import { baselineEffort } from './roles.ts';
import { goalEnded, leaseLive, type Card, type CardId, type CardRun, type EffortLevel, type Goal, type Lease, type OrchClaim, type OrchDirective, type OrchHold, type OrchItem, type OrchLedger } from './types.ts';

/**
 * Orchestrator decisions (plans/orchestrator.md, card T1-ORCH-LANES): `laneTarget` gives the number of lanes to keep
 * busy for a CPU busy percentage, between the `orch.minLanes` and `orch.maxLanes` of `ProjectConfig`.
 */
export function laneTarget(cpuBusy: number, minLanes: number, maxLanes: number): number {
  if (Number.isNaN(cpuBusy) || cpuBusy > 70) return minLanes;
  if (cpuBusy >= 40) return Math.max(maxLanes - 1, minLanes);
  return maxLanes;
}

/** The input of `selectOrch` (spec R6): `claims` holds the live claims, `goals` the non-terminal goals and `status` the status of each goal a claim binds; the caller computes all three. */
export interface OrchInput {
  cards: Card[];
  merged: CardId[];
  goals: { id: string; cards: CardId[] }[];
  claims: OrchClaim[];
  status: Readonly<Record<string, GoalStatus>>;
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

/** The directory after `src/` of the first `src/` entry of `allow_paths` in code-unit order, or undefined (spec R11). */
export function groupKey(card: Card): string | undefined {
  const first = card.allow_paths.filter((p) => p.startsWith('src/')).sort()[0];
  return first?.slice(4).split('/')[0];
}

/** The id of an item: the card id for one card, else `group:` and the ids in code-unit order joined by `+` (spec R12). */
export function itemId(ids: CardId[]): string {
  return ids.length === 1 ? ids[0]! : `group:${[...ids].sort().join('+')}`;
}

/** The card ids that an item id names, whatever they are: those after `group:`, else the id itself. */
export function itemCards(item: string): CardId[] {
  return item.startsWith('group:') ? item.slice(6).split('+') : [item];
}

/** Why `card` is not ready, or undefined when it is: the first that applies of its status, a card that supersedes it, a dependency that is not merged, a hold, a live claim and a goal. */
function notReady(card: Card, input: OrchInput): string | undefined {
  if (card.status !== 'todo') return `has the status ${card.status}`;
  if (card.superseded_by !== undefined) return `is superseded by ${quotedText(card.superseded_by)}`;
  const dependency = card.depends_on.find((d) => !input.merged.includes(d));
  if (dependency !== undefined) return `depends on ${dependency}, which is not merged`;
  const hold = input.holds.find((h) => h.card === card.id);
  if (hold) return `is held: ${quotedText(hold.reason)}`;
  const claim = input.claims.find((c) => c.cards.includes(card.id));
  if (claim) return `is in the running claim of ${claim.item} at generation ${claim.generation}`;
  const goal = input.goals.find((g) => g.cards.includes(card.id));
  return goal && `is in the open goal ${goal.id}`;
}

/** Why no ready item has the id `id`: the first of its cards that is not ready with the cause, else the ready item of its first card. */
function readyCause(id: string, input: OrchInput, ready: OrchItem[]): string {
  const ids = itemCards(id);
  for (const member of ids) {
    const card = input.cards.find((c) => c.id === member);
    if (!card) return `${quotedText(member)} is not in the card registry`;
    const cause = notReady(card, input);
    if (cause !== undefined) return `${member} ${cause}`;
  }
  return `${ids[0]} is ready in the item ${ready.find((i) => i.cards.includes(ids[0]!))!.id}`;
}

/** One item per ready card in registry order (`notReady`), each small bug with the next ready small bugs of its group key, up to 3. */
export function readyItems(input: OrchInput): OrchItem[] {
  const ready = input.cards.filter((c) => notReady(c, input) === undefined);
  const small = (c: Card) => c.diagnosis !== undefined && c.budget !== undefined && c.budget <= input.smallBugBudget && groupKey(c) !== undefined;
  const placed = new Set<CardId>();
  const items: OrchItem[] = [];
  for (const c of ready) {
    if (placed.has(c.id)) continue;
    const members = small(c) ? ready.filter((m) => !placed.has(m.id) && small(m) && groupKey(m) === groupKey(c)).slice(0, 3) : [c];
    for (const m of members) placed.add(m.id);
    items.push(orchItem(itemId(members.map((m) => m.id)), members, input));
  }
  return items;
}

/** The registry cards of the running claim members and the goals of `input`; an id the registry does not hold adds no card. */
function busyCards(input: OrchInput): Card[] {
  const byId = new Map(input.cards.map((c) => [c.id, c]));
  return [...input.claims.flatMap((c) => runningMembers(c, input.status)), ...input.goals.flatMap((g) => g.cards)].flatMap((id) => byId.get(id) ?? []);
}

export type GoalStatus = 'open' | 'terminal' | 'missing';

/** The members of `claim` that are unbound or bound to a goal that `status` does not read `terminal` (an absent id is `missing`). */
export function runningMembers(claim: OrchClaim, status: Readonly<Record<string, GoalStatus>>): CardId[] {
  return claim.cards.filter((id) => ((goal) => goal === undefined || status[goal] !== 'terminal')(Object.hasOwn(claim.goals, id) ? claim.goals[id] : undefined));
}

/** Unended claims with a running member (`runningMembers`) that no later claim names, ended or not; an unbound claim lives below `ttlMs`. */
export function liveClaims(ledger: Pick<OrchLedger, 'claims'>, now: string, ttlMs: number, status: Readonly<Record<string, GoalStatus>>): OrchClaim[] {
  return ledger.claims.filter((c, i) => {
    if (c.ended) return false;
    const bound = c.cards.map((id) => (Object.hasOwn(c.goals, id) ? c.goals[id] : undefined));
    if (bound.every((g) => g === undefined)) return Date.parse(now) - Date.parse(c.at) < ttlMs;
    return runningMembers(c, status).some((id) => !ledger.claims.slice(i + 1).some((later) => later.cards.includes(id)));
  });
}

type Read<T> = T | { unreadable: string } | undefined;
const readable = <T extends object>(read: Read<T>): T[] => (read === undefined || 'unreadable' in read ? [] : [read as T]);
/** The `unattended` entry of an open goal from the records of `readWatch` (src/state/board.ts) and the live claims, or undefined when a lease of it or its cards is live or its last update or renewal is at most 60 minutes before `now`. A record that cannot be read is named and proves neither; an id that is not plain gets no command. */
export function unattendedGoal({ goal, runs, leases }: { goal: Goal | { unreadable: string }; runs: ReadonlyMap<CardId, Read<Pick<CardRun, 'updatedAt'>>>; leases: { label: string; lease: Read<Pick<Lease, 'released' | 'expiresAt' | 'heartbeatAt'>> }[] }, claims: OrchClaim[], now: string): NonNullable<OrchDirective['unattended']>[number] | undefined {
  const held = leases.flatMap(({ lease }) => readable(lease));
  if ('unreadable' in goal || goalEnded(goal) || held.some((l) => leaseLive(l, now))) return undefined;
  const updatedAt = [...[...runs.values()].flatMap(readable).map((r) => r.updatedAt), ...held.map((l) => l.heartbeatAt)].reduce((last, at) => (Date.parse(at) > Date.parse(last) ? at : last), goal.updatedAt);
  if (Date.parse(now) - Date.parse(updatedAt) <= 60 * 60_000) return undefined;
  const claim = claims.findLast((c) => Object.values(c.goals).includes(goal.id));
  const failed = (card: string | null, record: 'lease' | 'run', read: Read<object>) => (read && 'unreadable' in read ? [{ card, record }] : []);
  const unreadable = [...leases.flatMap(({ label, lease }) => failed(label === 'goal' ? null : label, 'lease', lease)), ...[...runs].flatMap(([card, run]) => failed(card, 'run', run))];
  return { goal: goal.id, cards: goal.cards, claim: claim ? { item: claim.item, generation: claim.generation } : null, updatedAt, unreadable, show: /^\w[\w.:-]*$/.test(goal.id) ? `aidlc goal status ${goal.id}` : null };
}

/** The ready item with id `id` when each of its cards is disjoint with every running claim member (`runningMembers`) and every goal card, else the failed check. Its `detail` is `readyCause` for `ready`, and for `disjoint` the first member and busy card that conflict and their rule. */
export function admitClaim(id: string, input: OrchInput): { ok: true; item: OrchItem } | { ok: false; failed: 'ready' | 'disjoint'; detail: string } {
  const ready = readyItems(input);
  const item = ready.find((i) => i.id === id);
  if (!item) return { ok: false, failed: 'ready', detail: readyCause(id, input, ready) };
  const busy = busyCards(input);
  const members = input.cards.filter((c) => item.cards.includes(c.id));
  for (const m of members) for (const b of busy) {
    const rule = resourceConflict(m, b);
    if (rule !== undefined) return { ok: false, failed: 'disjoint', detail: `${m.id} and ${b.id}: ${rule}` };
  }
  return { ok: true, item };
}

/** The lane counts and the items for the free lanes, each disjoint from every running and chosen card (spec R8, R9, R13). */
export function selectOrch(input: OrchInput): OrchSelection {
  const bound = new Set(input.claims.flatMap((c) => Object.values(c.goals)));
  const running = input.claims.length + input.goals.filter((g) => !bound.has(g.id)).length;
  const free = Math.max(0, input.target - running);
  const byId = new Map(input.cards.map((c) => [c.id, c]));
  const busy = busyCards(input);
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

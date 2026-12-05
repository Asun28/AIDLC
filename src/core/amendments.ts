/**
 * Goal revisions (plan v5 §5 "Arc selection and live changes", Q5): the cards a revision supersedes or removes, and the
 * cards whose evidence it retains.
 */
import type { Goal } from './types.ts';

export interface RevisionMapping {
  supersededCards: Record<string, string>;
  removedCards: string[];
  retainedEvidenceFor: string[];
}

/**
 * The cards a revision of the goal removed or superseded and the current projection does not list again. A goal without
 * revisions that drop a card gives an empty set, so a caller that skips these cards skips nothing for it.
 */
export function droppedCards(goal: Pick<Goal, 'cards' | 'revisions'>): Set<string> {
  const dropped = new Set(goal.revisions.flatMap((r) => [...r.removedCards, ...Object.keys(r.supersededCards)]));
  for (const id of goal.cards) dropped.delete(id);
  return dropped;
}

/** Map superseded cards to replacements or authorized removals; unaffected evidence is retained. */
export function mapRevision(previousCards: string[], nextCards: string[], replacements: Record<string, string>): RevisionMapping {
  const supersededCards: Record<string, string> = {};
  const removedCards: string[] = [];
  const retainedEvidenceFor: string[] = [];
  for (const id of previousCards) {
    if (nextCards.includes(id)) {
      retainedEvidenceFor.push(id);
    } else if (replacements[id]) {
      supersededCards[id] = replacements[id]!;
    } else {
      removedCards.push(id);
    }
  }
  return { supersededCards, removedCards, retainedEvidenceFor };
}

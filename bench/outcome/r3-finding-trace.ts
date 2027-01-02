// Says for each time that R3 raised a finding in one card run how its severity came about: written by the reviewer, or the default P1. Reads one parsed CardRun and writes nothing.
import type { FindingSeverity, CardRun } from '../../src/core/types.ts';

/** `written`: a tag stands where aidlc reads it. `misplaced`: a tag stands only elsewhere, so aidlc read the default P1. `absent`: no such tag, also the default P1. */
const ORIGINS = ['written', 'misplaced', 'absent'] as const;
export type SeverityOrigin = (typeof ORIGINS)[number];
type Mention = { severity: FindingSeverity; origin: SeverityOrigin; round: number; invocationId: string | null };

/** RED stub: it reports no finding. */
export function r3FindingTrace(run: Pick<CardRun, 'goalId' | 'cardId' | 'findings' | 'review'>) {
  const empty = (): Record<SeverityOrigin, Record<FindingSeverity, number>> => Object.fromEntries(ORIGINS.map((o) => [o, { P0: 0, P1: 0, P2: 0 }])) as never;
  return { goalId: run.goalId, cardId: run.cardId, findings: [] as { id: string; advisory: boolean; raised: Mention | null; repeats: Mention[]; stored: FindingSeverity | null; storedDiffers: boolean; upgraded: boolean; sameIdentity: string[] }[], raised: empty(), repeated: empty() };
}

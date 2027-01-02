// Says for each time that R3 raised a finding in one card run how its severity came about: written by the reviewer, or the default P1. Reads one parsed CardRun and writes nothing.
import { findingSeverity } from '../../src/core/review-policy.ts';
import { FindingSeverity, type CardRun } from '../../src/core/types.ts';

/** `written`: a tag stands where aidlc reads it. `misplaced`: a tag stands only elsewhere, so aidlc read the default P1. `absent`: no such tag, also the default P1. */
const ORIGINS = ['written', 'misplaced', 'absent'] as const;
export type SeverityOrigin = (typeof ORIGINS)[number];
type Mention = { severity: FindingSeverity; origin: SeverityOrigin; round: number; invocationId: string | null };

function originOf(reason: string): SeverityOrigin {
  // `findingSeverity` stays the one reader of the position: a P1 was written exactly when the same reason with its first [P1] as [P0] reads P0.
  if (findingSeverity(reason) !== 'P1' || findingSeverity(reason.replace(/\[P1\]/i, '[P0]')) === 'P0') return 'written';
  return /\[P[012]\]/i.test(reason) ? 'misplaced' : 'absent';
}

const count = (mentions: Mention[]) =>
  Object.fromEntries(ORIGINS.map((o) => [o, Object.fromEntries(FindingSeverity.options.map((s) => [s, mentions.filter((m) => m.origin === o && m.severity === s).length]))])) as Record<SeverityOrigin, Record<FindingSeverity, number>>;

/** Each finding that R3 raised or raised again, with one mention for each R3 reason that the record holds of it, and the counts of these mentions. Only a link of the record makes a repeat. */
export function r3FindingTrace(run: Pick<CardRun, 'goalId' | 'cardId' | 'findings' | 'review'>) {
  const mention = (m: { reason: string; round: number; candidateSha?: string }): Mention => {
    const blocks = run.review.invocations.filter((i) => i.outcome === 'block' && i.decision === m.round && i.candidateSha !== undefined && i.candidateSha === m.candidateSha);
    return { severity: findingSeverity(m.reason), origin: originOf(m.reason), round: m.round, invocationId: blocks.length === 1 ? blocks[0]!.invocationId : null };
  };
  const findings = run.findings.flatMap((f) => {
    const raised = f.stage === 'formal' ? mention(f) : null;
    const repeats = f.reraised.filter((r) => r.stage === 'formal').map(mention);
    if (!raised && !repeats.length) return [];
    const [read, stored] = [findingSeverity(f.reason), f.severity ?? null];
    // The same identity is a hint for a person, never a repeat: two defects can stand on one line.
    const sameIdentity = f.identity === undefined ? [] : run.findings.filter((o) => o !== f && o.stage === 'formal' && o.identity === f.identity).map((o) => o.id);
    return [{ id: f.id, advisory: f.advisory ?? false, raised, repeats, stored, storedDiffers: stored !== null && stored !== read, upgraded: repeats.some((r) => r.severity < read), sameIdentity }];
  });
  return { goalId: run.goalId, cardId: run.cardId, findings, raised: count(findings.flatMap((f) => f.raised ?? [])), repeated: count(findings.flatMap((f) => f.repeats)) };
}

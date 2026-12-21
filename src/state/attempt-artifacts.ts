// RED stand-in of card T0-ATTEMPT-ARTIFACT-FILES: the export resolves, writes nothing and refuses nothing, so each test fails at an assertion.
import type { EvidenceRef } from '../core/types.ts';

export type AttemptArtifactId = { goalId: string; cardId: string; attempt: string; role: 'review-proof' | 'pr-summary' };
export function writeAttemptArtifact(_evidenceDir: string, _id: AttemptArtifactId, _text: string, candidateDigest: string, now: string): EvidenceRef {
  return { id: '', kind: 'artifact', candidateDigest, createdAt: now };
}

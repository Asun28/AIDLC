// Card T0-ATTEMPT-ARTIFACT-FILES (issue 1392): the private review proof and the public PR summary of a card attempt, each in its own file under the evidence directory, outside the goal manifest.
import { createHash } from 'node:crypto';
import { lstatSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';
import { CARD_ID_REGEX, type EvidenceRef } from '../core/types.ts';
import { atomicWriteText, tempName } from './store.ts';

/** The most UTF-16 code units the text of each role holds. */
const LIMITS = { 'review-proof': 4096, 'pr-summary': 6000 } as const;
export type AttemptArtifactId = { goalId: string; cardId: string; attempt: string; role: keyof typeof LIMITS };
const plain = (s: string): boolean => /^[A-Za-z0-9][A-Za-z0-9-]{0,79}$/.test(s);

/** Write the text of one role of one attempt once, through the atomic writer, and return its reference. An identity that is not plain, a blank candidate digest, blank, oversized or ill-formed text and an existing file are refused. */
export function writeAttemptArtifact(evidenceDir: string, id: AttemptArtifactId, text: string, candidateDigest: string, now: string): EvidenceRef {
  if (!plain(id.goalId) || !CARD_ID_REGEX.test(id.cardId) || !plain(id.attempt) || !Object.hasOwn(LIMITS, id.role) || !candidateDigest.trim()) throw new Error(`attempt artifact refused: identity ${JSON.stringify(id)}, candidate ${JSON.stringify(candidateDigest)}`);
  const rel = `${id.goalId}/attempts/${id.cardId}/${id.attempt}/${id.role}.md`, bytes = Buffer.from(text, 'utf8'), file = path.join(evidenceDir, rel);
  if (!text.trim() || text.length > LIMITS[id.role] || bytes.toString('utf8') !== text) throw new Error(`${id.role} text refused: blank, over ${LIMITS[id.role]} UTF-16 code units or not well-formed`);
  if (lstatSync(file, { throwIfNoEntry: false })) throw new Error(`${rel} exists: an attempt artifact is written once`);
  const staged = tempName(file); // a short write never reaches the final path, so a retry of the attempt can write it
  try { if (atomicWriteText(staged, text) !== bytes.length) throw new Error(`${rel}: short write`); renameSync(staged, file); } catch (err) { rmSync(staged, { force: true }); throw err; }
  return { id: `attempt-${id.attempt}-${id.role}`, kind: 'artifact', path: rel, sha256: createHash('sha256').update(bytes).digest('hex'), candidateDigest, createdAt: now };
}

/** RED stand-in (card T0-ATTEMPT-ARTIFACT-READ). */
export function readAttemptArtifact(_evidenceDir: string, _id: AttemptArtifactId, _candidateDigest: string, _ref: EvidenceRef): string { return ''; }

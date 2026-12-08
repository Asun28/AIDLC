// The files a formal review (R3) leaves under a card's `.review/` directory: the stem rule of an invocation, the names of
// its reservation, result envelope and failure marker, the card's canonical verdict, and the write of a retained record.
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

/** The file stem of the n-th formal review invocation of a card: `<card>.r3.<n>.<8 hex>`. */
export function formalStem(cardId: string, n: number): string {
  return `${cardId}.r3.${n}.${randomUUID().slice(0, 8)}`;
}

/** The reservation retained at dispatch: what the reviewer receives. */
export function reservationPath(reviewDir: string, stem: string): string {
  return path.join(reviewDir, `${stem}.reservation.json`);
}

/** The result envelope of the invocation, written atomically once the reviewer answered. */
export function resultPath(reviewDir: string, stem: string): string {
  return path.join(reviewDir, `${stem}.result.json`);
}

/** The failure marker of a dispatch that failed before the reviewer ran. */
export function failedMarkerPath(reviewDir: string, stem: string): string {
  return path.join(reviewDir, `${stem}.failed.json`);
}

/** The canonical verdict document of the card, which the ship paths read. */
export function canonicalPath(reviewDir: string, cardId: string): string {
  return path.join(reviewDir, `${cardId}.json`);
}

/** Write a retained record as two-space indented JSON with a final newline, keys in their insertion order. */
export function writeRetainedJson(file: string, record: Record<string, unknown>): void {
  writeFileSync(file, JSON.stringify(record, null, 2) + '\n', 'utf8');
}

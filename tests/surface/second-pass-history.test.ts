// Card T0-ARCH-SECOND-PASS-HISTORY (issue 1459): the second-pass measurements stand whole in the archive and not in docs/ARCHITECTURE.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const read = (rel: string): string => readFileSync(path.join(import.meta.dirname, '..', '..', rel), 'utf8').replace(/\r\n/g, '\n');
/** Each measurement: words that only it holds, then its item in the archive, whole. */
const MEASUREMENTS = [
  ['7 second passes ran', '- Card T0-R3-SECOND-PASS-ROOM: "Between 2026-10-22 and 2026-11-11, 7 second passes ran after a first pass at decision 3: 4 passed and 3 blocked, and each of the 3 stopped its card (T0-CARD-LEASE-HEARTBEAT, T1-OUTCOME-USAGE, T1-OUTCOME-GITHUB)."'],
  ['The replay of 2026-11-07', '- Card T1-R3-SECOND-PASS: "The replay of 2026-11-07, codex on 30 confirmed cases, found 9 to 10 of 20 known defects with one pass and 13 to 14 with two, and blocked 1 of 10 clean cases with one pass and 2 with two."'],
] as const;

test('T0-ARCH-SECOND-PASS-HISTORY acceptance 1: the archive holds each second-pass measurement whole, and docs/ARCHITECTURE.md holds neither [R1] [R2] [R3]', () => {
  const archive = read('docs/archive/operations-review-history.md').split('\n');
  const architecture = read('docs/ARCHITECTURE.md');
  for (const [words, item] of MEASUREMENTS) {
    assert.ok(archive.includes(item), `docs/archive/operations-review-history.md holds the item: ${item}`);
    assert.ok(!architecture.includes(words), `docs/ARCHITECTURE.md leaves "${words}" to the archive`);
  }
});

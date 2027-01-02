import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { CARD_ID_REGEX } from '../../src/core/types.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
/** SHA-256 of each whole file: a change in any form fails until the card that makes it puts the new digest here. The failed assertion prints it. */
const SKILL_SHA256 = 'b9087d317583327cab2e23e7b10501a5602dbe75a9fafd2e2bcc1d952cf8a4fe';
const LIST_SHA256 = '1fad8736f289b1c9101ad64825eaf982115a40b7516e723c22800a1e82cb0f4f';
/** The end of SKILL.md from "The loop" on, compared whole: a heading or a line between the steps would change what step 4 says. */
const LOOP = `1. RED: the test fails for the right reason (the assertion, not a typo
   or a missing import). Receipt: \`--red-receipt "<sha>:<test>"\` on the
   \`aidlc card attempt <id> --outcome success\` that ends the attempt (scaffold
   ship path: \`aidlc card red <id>\`).
2. GREEN: the least code inside \`allow_paths\` that passes; nothing
   speculative for a later test. A cached result is no run: force one.
3. One slice per cycle. Refactoring is review work (R2/R3 findings), not
   part of the cycle.
4. Before the first review, go through \`references/missed-faults.md\`. For
   each entry that fits your diff, put the command and its result, or why
   it does not apply, in \`--evidence\` of the \`aidlc card attempt\`.
A wrong test is corrected with evidence and re-run RED, never weakened,
skipped or deleted to go green.

Adapted from mattpocock/skills (MIT, (c) 2026 Matt Pocock); notice in
docs/THIRD-PARTY-NOTICES.md.
`;

for (const tree of ['templates/claude', '.claude']) {
  const read = (...file: string[]) => readFileSync(path.join(root, tree, 'skills', 'tdd', ...file), 'latin1');
  const sha256 = (text: string) => hash('sha256', Buffer.from(text, 'latin1'));

  test(`T0-TDD-MISSED-FAULTS acceptance 1: step 4 of The loop in ${tree} names the reference and asks for the record [R4]`, () => {
    const text = read('SKILL.md');
    const [before, ...sections] = text.split('\n## The loop\n');
    assert.doesNotMatch(before!.replace('[R<n>]', ''), /```|~~~|<|\$\$/, 'no code, HTML or math block before the section, which could hold its heading');
    assert.deepEqual(sections, [LOOP]);
    assert.equal(sha256(text), SKILL_SHA256);
  });

  test(`T0-TDD-MISSED-FAULTS acceptance 2: the reference of ${tree} is ASCII, within its cap, with at most 10 whole entries of two or more cards and the rules for a change [R1] [R2] [R3]`, () => {
    const text = read('references', 'missed-faults.md');
    assert.ok(text.length <= 3500, `${text.length} bytes > cap 3500`);
    assert.match(text, /^[\n\x20-\x7e]*$/, 'printable ASCII and line feeds');
    const [intro, table, ...more] = text.split('\n\n| Your diff | Try this | Right result | Cards | Source |\n|---|---|---|---|---|\n');
    assert.ok(table !== undefined && more.length === 0 && !/[|<`~$]/.test(intro!), 'one table, with no other table, code, HTML or math block before it');
    const [body, ...rules] = table.split('\n\n## Keep this list short\n');
    const entries = body!.split('\n');
    assert.ok(entries.length <= 10, `${entries.length} entries`);
    for (const entry of entries) {
      const [open, diff, step, result, cards, source, ...close] = entry.split(/(?<=(?<!\\)(?:\\\\)*)\|/);
      const [id, finding, ...rest] = source?.trim().split(' F') ?? [];
      assert.ok(open === '' && [diff, step, result].every((c) => /^ `?[A-Za-z0-9]/.test(c ?? '')) && close.length === 1 && close[0] === '', entry);
      assert.ok(/^ ([2-9]|[1-9]\d+) $/.test(cards!) && CARD_ID_REGEX.test(id!) && /^[1-9]\d*$/.test(finding!) && rest.length === 0, entry);
    }
    assert.deepEqual(rules, ['- Add an entry when a second card has the same gap and no automatic check can find it. Name both cards in the change.\n- Remove an entry when an automatic check replaces it, or when it found nothing in 30 cards.\n- Keep at most 10 entries. The entry with the fewest cards leaves first.\n']);
    assert.equal(sha256(text), LIST_SHA256);
  });
}

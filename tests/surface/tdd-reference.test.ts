import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const CAP = 3500;

for (const tree of ['templates/claude', '.claude']) {
  const skill = path.join(root, tree, 'skills', 'tdd');

  test(`T0-TDD-MISSED-FAULTS acceptance 1: step 4 of The loop in ${tree} names the reference and asks for the record [R4]`, () => {
    const loop = readFileSync(path.join(skill, 'SKILL.md'), 'utf8').split('\n## The loop\n')[1] ?? '';
    const step = /\n4\. ([^]*?)\n(?! )/.exec(loop)?.[1]?.replace(/\s+/g, ' ');
    assert.equal(step, 'Before the first review, go through `references/missed-faults.md`. For each entry that fits your diff, put the command and its result, or why it does not apply, in `--evidence` of the `aidlc card attempt`.');
  });

  test(`T0-TDD-MISSED-FAULTS acceptance 2: the reference of ${tree} is ASCII, within its cap, with at most 10 whole entries of two or more cards and the rules for a change [R1] [R2] [R3]`, () => {
    const bytes = readFileSync(path.join(skill, 'references', 'missed-faults.md'));
    assert.ok(bytes.length <= CAP, `${bytes.length} bytes > cap ${CAP}`);
    assert.ok(bytes.every((b) => b < 0x80), 'ASCII');
    const text = bytes.toString('latin1');
    const rows = text.split('\n').filter((l) => l.includes('|')).map((l) => l.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim()));
    assert.deepEqual(rows[0], ['Your diff', 'Try this', 'Right result', 'Cards', 'Source']);
    const entries = rows.slice(2);
    assert.ok(entries.length > 0 && entries.length <= 10, `${entries.length} entries`);
    for (const e of entries) assert.ok(e.length === 5 && e.every((c) => c !== '') && /^([2-9]|[1-9]\d+)$/.test(e[3]!) && /^T\d+-[A-Z0-9-]+ F\d+$/.test(e[4]!), e.join(' | '));
    for (const rule of ['Add an entry when a second card has the same gap and no automatic check can find it. Name both cards in the change.', 'Remove an entry when an automatic check replaces it, or when it found nothing in 30 cards.']) assert.ok(text.includes(`\n- ${rule}\n`), rule);
  });
}

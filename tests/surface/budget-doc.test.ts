/**
 * T0-BUDGET-DOC-TRUTH (issue 122): the budget is a merge gate only on the scaffold ship path. The third test reads the
 * github adapter, so a later gate there fails it and the docs move in the same change.
 * T0-BUDGET-COUNT-RULE: the docs and instructions say a budget counts added plus deleted lines outside the card file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fragmentEntry } from '../infra/changelog.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string): string => readFileSync(path.join(root, rel), 'utf8');
const TEMPLATES = ['specs/tasks/_TEMPLATE.md', 'templates/cards/_TEMPLATE.md'];
const LINE = '# budget: 150          # declared net changed lines (added+deleted) outside the card file; a merge gate only on the scaffold ship path, advisory on github and dry-run';
const SENTENCE = 'The `budget-over` outcome comes only from the `[CARD-BUDGET-OVER]`, `[CARD-BUDGET-UNDECIDABLE]` and `[R3-DIFF-TOO-LARGE]` sentinels the scaffold prints: the `github` and `dry-run` ship paths compare no diff with the card\'s `budget`, so on those paths the budget is advisory and a card can merge over it (card T0-BUDGET-DOC-TRUTH).';

for (const file of TEMPLATES) {
  test(`acceptance 1: ${file} says the budget gates a merge only on the scaffold path [R1]`, () => {
    const lines = read(file).split(/\r?\n/);
    assert.ok(lines.includes(LINE), `${file} holds the corrected budget line`);
    assert.ok(!read(file).includes('once declared it is a merge gate'), `${file} keeps the false claim`);
  });
}

test('acceptance 2: docs/OPERATIONS.md states where budget-over comes from [R2]', () => {
  assert.ok(read('docs/OPERATIONS.md').split(/\r?\n/).includes(SENTENCE));
});

test('acceptance 3: the github adapter prints no budget sentinel, so the sentence of R2 holds [R2]', () => {
  const adapter = read('src/delivery/github-ship.ts');
  for (const sentinel of ['CARD-BUDGET-OVER', 'CARD-BUDGET-UNDECIDABLE', 'R3-DIFF-TOO-LARGE']) assert.ok(!adapter.includes(sentinel), sentinel);
});

const RULE = "Budget count (card T0-BUDGET-COUNT-RULE). A card's `budget` counts the added plus deleted lines of its lane outside the card file. The `## PR summary` and `## Attempt evidence` sections the lane adds to the card file do not count (owner ruling 2026-12-05). A Budget section of an older card that lists those sections overstates its own count; it is not edited.";
const GREEN = "2. GREEN: implement inside `allow_paths` only, so that the general behaviour of each acceptance item passes; code that recognizes a test input to make it pass is not GREEN. Stay within the card's budget (added plus deleted lines outside the card file);";
/** The text of the live copy under `.claude/` and of its template under `templates/claude/`, which the test requires byte-equal. */
const copies = (rel: string): string[] => {
  const [live, template] = [path.join('.claude', rel), path.join('templates', 'claude', rel)].map(read);
  assert.equal(live, template, `the two copies of ${rel} are byte-equal`);
  return [live!, template!];
};

test('T0-BUDGET-COUNT-RULE acceptance 2: docs/OPERATIONS.md holds the count rule once, after the Card size paragraph [R1]', () => {
  const lines = read('docs/OPERATIONS.md').split('\n');
  const at = lines.findIndex((l) => l.startsWith('Card size (card T0-CARD-SIZE).'));
  assert.deepEqual([at >= 0, lines.flatMap((l, i) => (l === RULE ? [i] : []))], [true, [at + 1]]);
});

test('T0-BUDGET-COUNT-RULE acceptance 3: the budget bullet of planner.md counts lines outside the card file [R3]', () => {
  for (const lines of copies('agents/planner.md').map((t) => t.split(/\r?\n/))) {
    const start = lines.findIndex((l) => l.startsWith('- For T1/T2:'));
    const end = lines.findIndex((l, i) => i > start && (l.startsWith('- ') || l === ''));
    const bullet = lines.slice(start, end === -1 ? undefined : end).map((l) => l.trim()).join(' ');
    assert.ok(start >= 0 && bullet.includes('added plus deleted lines per card outside the card file'), bullet);
  }
});

test('T0-BUDGET-COUNT-RULE acceptance 4: step 2 of implementer.md counts the budget outside the card file [R4]', () => {
  for (const lines of copies('agents/implementer.md').map((t) => t.split(/\r?\n/))) {
    const after = lines.flatMap((l, i) => (l === GREEN ? [lines[i + 1]] : []));
    assert.deepEqual(after, ['   a diff over about 150 lines not mandated by the card means stop and ask.']);
  }
});

test('T0-BUDGET-COUNT-RULE acceptance 5: card-loop.md asks to stop on a diff over about 150 lines outside the card file [R5]', () => {
  for (const text of copies('skills/aidlc-loop/card-loop.md').map((t) => t.replace(/\r?\n[ \t]*/g, ' '))) {
    assert.ok(text.includes('A diff over about 150 lines outside the card file, not mandated => stop and ask.'));
  }
});

test('T0-BUDGET-COUNT-RULE acceptance 6: the changelog fragment states the count rule [R6]', () => {
  const entry = fragmentEntry(root, 'T0-BUDGET-COUNT-RULE');
  for (const part of ['outside the card file', '## PR summary', '## Attempt evidence']) assert.ok(entry.includes(part), part);
});

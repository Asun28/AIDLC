// Card T0-OPS-ARCHIVE-INVENTORY (issue 1342): the inventory names each passage of docs/OPERATIONS.md the archive cards move or keep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const read = (rel: string): string => readFileSync(path.join(import.meta.dirname, '..', '..', rel), 'utf8').replace(/\r\n/g, '\n');
const inventory = read('docs/archive/operations-inventory.md');
const guide = read('docs/OPERATIONS.md').split('\n');
// A heading is `##` to `####`: the `#` lines in the guide's code blocks are shell comments.
const heads = guide.flatMap((line, at) => { const m = /^(#{2,4}) (.+)$/.exec(line); return m ? [{ at, level: m[1]!.length, text: m[2]! }] : []; });
/** The line after the section a heading opens, its subsections included. */
const end = (h: (typeof heads)[number]): number => heads.find((n) => n.at > h.at && n.level <= h.level)?.at ?? guide.length;
const quoted = (text: string): string[] => [...text.matchAll(/"([^"]+)"/g)].map((m) => m[1]!);
const rows = inventory.split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Section |')).map((l) => l.split(' | '));
const rowHeads = rows.map(([cell = '']) => heads.find((h) => h.text === cell.slice(2)));

test('acceptance 1: the inventory records the size of the guide at its baseline commit [R1]', () => {
  assert.match(inventory, /^Baseline: `docs\/OPERATIONS\.md` at [0-9a-f]{8}, [\d,]+ bytes, [\d,]+ lines\.$/m);
});

test('acceptance 2: each row names a heading of the guide, quotes passages of its section and says move or keep [R2] [R3]', () => {
  assert.ok(rows.length > 0, 'the inventory has rows');
  rows.forEach(([cell = '', passages = '', disposition = ''], i) => {
    const h = rowHeads[i];
    assert.ok(h, `docs/OPERATIONS.md has no heading ${cell.slice(2)}`);
    assert.ok(quoted(passages).length > 0, `${h.text}: no quoted passage`);
    for (const passage of quoted(passages)) assert.ok(guide.slice(h.at, end(h)).join('\n').includes(passage), `${h.text} does not hold "${passage}"`);
    assert.match(disposition, /^(move: [a-z]+|keep)$/, `${h.text}: ${disposition}`);
  });
});

test('acceptance 3: each ## section of the guide holds a row or is listed without one [R5]', () => {
  const listed = quoted((inventory.match(/^(No candidate|Not yet inventoried \(card T0-OPS-ARCHIVE-INVENTORY-2\)): .*$/gm) ?? []).join('\n'));
  const missing = heads.filter((h) => h.level === 2 && !listed.includes(h.text) && !rowHeads.some((r) => r && r.at >= h.at && r.at < end(h)));
  assert.deepEqual(missing.map((h) => h.text), []);
});

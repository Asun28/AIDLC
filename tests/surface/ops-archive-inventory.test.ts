// Card T0-OPS-ARCHIVE-INVENTORY (issue 1342): the inventory names each passage of docs/OPERATIONS.md the archive cards move or keep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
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
    // T0-OPS-ARCHIVE-QUOTA: a `moved: <topic>` passage is in no line of the guide and in its archive file, which names its section and the guide's revision.
    const topic = /^moved: ([a-z]+)$/.exec(disposition)?.[1];
    if (topic === undefined) for (const passage of quoted(passages)) assert.ok(guide.slice(h.at, end(h)).join('\n').includes(passage), `${h.text} does not hold "${passage}"`);
    else {
      const archive = read(`docs/archive/operations-${topic}-history.md`), from = `From section "${h.text}" of \`docs/OPERATIONS.md\` at `;
      assert.ok(archive.split('\n').some((l) => l.startsWith(from) && /^[0-9a-f]{8}\b/.test(l.slice(from.length))), `${disposition}: no line ${from}<commit>`);
      for (const passage of quoted(passages)) assert.ok(archive.includes(passage) && !guide.join('\n').includes(passage), `"${passage}" left the guide for ${disposition}`);
    }
    assert.match(disposition, /^(move: [a-z]+|keep|moved: [a-z]+)$/, `${h.text}: ${disposition}`);
  });
});
test('acceptance 3: each ## section of the guide holds a row or is listed without one [R5]', () => {
  assert.doesNotMatch(inventory, /^Not yet inventoried/m, 'no section waits for a later inventory card');
  const listed = quoted(/^No candidate: .*$/m.exec(inventory)?.[0] ?? '');
  const missing = heads.filter((h) => h.level === 2 && !listed.includes(h.text) && !rowHeads.some((r) => r && r.at >= h.at && r.at < end(h)));
  assert.deepEqual(missing.map((h) => h.text), []);
});
test('T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2: each listed test names the guide, and each row names listed tests only [R3] [R4]', () => {
  const m = /^Tests that read the guide by its path \((\d+)\): (.+)\.\n?(?![\s\S])/m.exec(inventory);
  assert.ok(m, 'the inventory lists the tests that read the guide');
  const listed: string[] = m[2]!.match(/`tests\/[^`]+\.ts`/g) ?? [];
  assert.equal(listed.length, Number(m[1]), 'the count is the number of listed tests');
  const root = path.join(import.meta.dirname, '..', '..'), tracked = execFileSync('git', ['ls-files', '-z', 'tests'], { cwd: root, encoding: 'utf8' }).split('\0');
  for (const t of listed.map((l) => l.slice(1, -1))) {
    assert.ok(tracked.includes(t) && realpathSync(path.join(root, t)).startsWith(realpathSync(path.join(root, 'tests')) + path.sep), `${t} is a tracked test file`);
    assert.ok(/OPERATIONS\.md['"`]/.test(read(t)), `${t} names docs/OPERATIONS.md`);
  }
  for (const [, , , , pins = ''] of rows) for (const t of pins.match(/`tests\/[^`]+\.ts`/g) ?? []) assert.ok(listed.includes(t), `${t} is on the list`);
});

test('T0-OPS-ARCHIVE-QUOTA acceptance 2: before its first section the guide links each archive history file once, with a reading condition [R3]', () => {
  const index = guide.slice(0, heads[0]!.at).filter((l) => l.includes('](archive/'));
  assert.ok(index.length > 0, 'the guide indexes the archive before its first section');
  for (const l of index) assert.match(l, /^- \[[^[\]]+\]\(archive\/operations-[a-z]+-history\.md\): read it when [^[\]]+\.$/, `one link and one reading condition: ${l}`);
  const files = readdirSync(path.join(import.meta.dirname, '..', '..', 'docs', 'archive')).filter((f) => /^operations-[a-z]+-history\.md$/.test(f));
  assert.deepEqual(index.map((l) => /\(archive\/([^)]+)\)/.exec(l)![1]).sort(), files.sort(), 'one link to each history file, and only to files that exist');
});

// Card T0-OPS-ARCHIVE-VERIFY: the series ends with each row resolved, the final size, cited archive items and live anchors.
const GAPS = ['Under `tsc` a hook could load a module emptied for its rewrite', 'a scan of 429 lease files cost 72 to 88 ms'];
const archived = readdirSync(path.join(import.meta.dirname, '..', '..', 'docs', 'archive')).filter((f) => /^operations-[a-z]+-history\.md$/.test(f));

test('T0-OPS-ARCHIVE-VERIFY acceptance 1: a Hooks keep row quotes each passage the extraction cards left to this card, and no row waits for a move [R1] [R2]', () => {
  assert.deepEqual(rows.filter(([cell, , d]) => cell === '| Hooks' && d === 'keep').slice(-GAPS.length).map(([, p]) => p), GAPS.map((g) => `"${g}"`), 'a Hooks keep row quotes each gap');
  assert.deepEqual(rows.filter(([, , d = '']) => !/^(keep|moved: [a-z]+)$/.test(d)).map(([, p]) => p), [], 'each row is keep or moved');
  assert.match(inventory.split('\n').filter((l) => l.trim() !== '' && !rows.some((r) => r.join(' | ') === l)).join('\n'), /^# .*\nThis inventory .*\nBaseline: .*\nFinal: .*\n\| Section \| Passages \| Disposition \| Evidence \| Tests that pin it \|\n(?:\|---){5}\|\nNo candidate: .*\nTests that .*$/, 'each other line is one of the eight that are no row');
});

test('T0-OPS-ARCHIVE-VERIFY acceptance 2: the inventory records the final size of the guide and the change the archive cards made [R3]', () => {
  assert.match(inventory, /^Baseline: .*\nFinal: `docs\/OPERATIONS\.md` at [0-9a-f]{8}, (?:0|[1-9]\d{0,2}(?:,\d{3})*) bytes, (?:0|[1-9]\d{0,2}(?:,\d{3})*) lines\. The archive cards changed it by [-+](?:0|[1-9]\d{0,2}(?:,\d{3})*) bytes and [-+](?:0|[1-9]\d{0,2}(?:,\d{3})*) lines; other cards made the rest of the change since the baseline\.$/m);
});

test('T0-OPS-ARCHIVE-VERIFY acceptance 3: each archive item follows a line that names a guide heading and a revision, and its text left the guide [R4] [R5]', () => {
  const items = archived.flatMap((f) => {
    let from: string | undefined;
    return read(`docs/archive/${f}`).split('\n').flatMap((l) => {
      const item = /^\s*(?:[-*+]|\d+[.)])\s/.test(l);
      if (!item && l.trim() !== '') from = /^From section "([^"]+)" of `docs\/OPERATIONS\.md` at [0-9a-f]{8}(?:,|$)/.exec(l)?.[1];
      return item ? [{ f, l, from, text: /^- (?:[^"]*: )?"(.+)"$/.exec(l)?.[1] }] : [];
    });
  });
  assert.ok(items.length > 0, 'the archive holds items');
  for (const { f, l, from, text } of items) {
    assert.ok(heads.some((h) => h.text === from), `${f}: no From section line names a guide heading before ${l.slice(0, 60)}`);
    assert.ok(text !== undefined && !guide.join('\n').includes(text), `${f}: ${l.slice(0, 60)} left the guide`);
  }
});

test('T0-OPS-ARCHIVE-VERIFY acceptance 4: each link of README.md and docs/ into the guide names its title or a heading [R6]', () => {
  assert.match(guide[0]!, /^# \S/, 'the guide opens with its title');
  const anchors = [guide[0]!.slice(2), ...heads.map((h) => h.text)].map((h) => h.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-'));
  const docs = ['README.md', ...readdirSync(path.join(import.meta.dirname, '..', '..', 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`), ...archived.map((f) => `docs/archive/${f}`)];
  // docs/OPERATIONS.md is the only tracked file of that name, so each mention of it with a `#` is checked, whatever the link syntax.
  const links = docs.flatMap((f) => [...read(f).matchAll(f === 'docs/OPERATIONS.md' ? /(?:OPERATIONS\.md[^\s#()<>"'`]*|\]\(\s*<?|\]:\s*<?|href=["']?)#([^()<>"'`\n]*)/g : /OPERATIONS\.md[^\s#()<>"'`]*#([^()<>"'`\n]*)/g)].map((m) => ({ f, anchor: m[1]!.trim() })));
  assert.match(read('README.md'), /\]\(docs\/OPERATIONS\.md#/, 'README.md links sections of the guide');
  assert.deepEqual(links.filter((l) => l.anchor === '' || !anchors.includes(l.anchor)), []);
});

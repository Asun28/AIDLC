// Card T0-OPS-ARCHIVE-INVENTORY (issue 1342): the inventory names each passage of docs/OPERATIONS.md the archive cards move or keep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
const read = (rel: string): string => readFileSync(path.join(import.meta.dirname, '..', '..', rel), 'utf8').replace(/\r\n/g, '\n');
const inventory = read('docs/archive/operations-inventory.md');
const guide = read('docs/OPERATIONS.md').split('\n');
/** The text of `f` with the lines of each code block empty: a code block holds examples and shell comments, so it holds no heading and no link. */
const unfenced = (f: string): string => read(f).replace(/^```[\s\S]*?^```.*$/gm, (block) => block.replace(/[^\n]/g, ''));
/** Each heading of the guide outside a code block, with its line, its level and its text without the spaces at its end. */
const headings = unfenced('docs/OPERATIONS.md').split('\n').flatMap((line, at) => { const m = /^(#{1,6}) (.+)$/.exec(line); return m ? [{ at, level: m[1]!.length, text: m[2]!.replace(/ +$/, '') }] : []; });
/** The headings that open a section: `##` to `####`. Each check of a row reads this list. */
const heads = headings.filter((h) => h.level >= 2 && h.level <= 4);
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

// Card T0-OPS-ARCHIVE-VERIFY: the series ends with each row resolved, the final size, cited archive items and live anchors. The inventory and each history file have one closed form.
const GAPS = ['Under `tsc` a hook could load a module emptied for its rewrite', 'a scan of 429 lease files cost 72 to 88 ms'];
const archived = readdirSync(path.join(import.meta.dirname, '..', '..', 'docs', 'archive')).filter((f) => /^operations-[a-z]+-history\.md$/.test(f));

test('T0-OPS-ARCHIVE-VERIFY acceptance 1: a Hooks keep row quotes each passage the extraction cards left to this card, and no row waits for a move [R1] [R2]', () => {
  assert.deepEqual(rows.filter((r) => GAPS.some((g) => r.join().includes(g))).map((r) => r.slice(0, 3)), GAPS.map((g) => ['| Hooks', `"${g}"`, 'keep']), 'a Hooks keep row quotes each gap');
  assert.deepEqual(rows.filter((_, i) => rowHeads[i] === undefined), [], 'each row names a heading outside a code block');
  assert.match(inventory, /^# .+\n\nThis inventory .+\n\nBaseline: .+\nFinal: .+\n\n\| Section \| Passages \| Disposition \| Evidence \| Tests that pin it \|\n\|(?:---\|){5}\n(?:(?!\| Section \|)(?:\| (?! |[^|\S\n]*\|)[^|\n]+ ){2}\| (?:keep|moved: [a-z]+) (?:\| (?! |[^|\S\n]*\|)[^|\n]+ ){2}\|\n)+\nNo candidate: .+\n\nTests that .+\n$/, 'the inventory holds its eight named lines and rows of five cells that say keep or moved, in order, and no other line');
});

test('T0-OPS-ARCHIVE-VERIFY acceptance 2: the inventory records the final size of the guide and the change the archive cards made [R3]', () => {
  assert.match(inventory, /^Baseline: .*\nFinal: `docs\/OPERATIONS\.md` at [0-9a-f]{8}, (?:0|[1-9]\d{0,2}(?:,\d{3})*) bytes, (?:0|[1-9]\d{0,2}(?:,\d{3})*) lines\. The archive cards changed it by [-+](?:0|[1-9]\d{0,2}(?:,\d{3})*) bytes and [-+](?:0|[1-9]\d{0,2}(?:,\d{3})*) lines; other cards made the rest of the change since the baseline\.$/m);
});

test('T0-OPS-ARCHIVE-VERIFY acceptance 3: each archive item follows a line that names a guide heading and a revision, and its text left the guide [R4] [R5]', () => {
  for (const f of archived) {
    const text = read(`docs/archive/${f}`);
    assert.match(text, /^# .+\n\nThis file keeps .+\n(?:(?:\n## .+\n)?\nFrom section "[^"\n]+" of `docs\/OPERATIONS\.md` at [0-9a-f]{8}(?:, .+)?\n\n(?:- (?:Card [^":\s][^":\n]*: )?"[^"\s][^"\n]*"\n)+)+$/, `${f} holds its title, its introduction and groups of one From section line and its quoted items, and no other line`);
    for (const [, heading] of text.matchAll(/^From section "([^"]+)"/gm)) assert.ok(headings.some((h) => h.text === heading), `${f}: the guide has no heading ${heading}`);
    for (const [, passage = ''] of text.matchAll(/^- [^"\n]*"([^"\n]+)"$/gm)) assert.ok(!guide.join('\n').includes(passage), `${f}: "${passage.slice(0, 60)}" left the guide`);
  }
});

test('T0-OPS-ARCHIVE-VERIFY acceptance 4: each link of README.md and docs/ into the guide names its title or a heading [R6]', () => {
  const anchors = headings.map((h) => h.text.toLowerCase().replace(/[^\p{L}\p{Nd} _-]/gu, '').replace(/ /g, '-')).filter((a) => a !== '');
  const docs = ['README.md', ...readdirSync(path.join(import.meta.dirname, '..', '..', 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`), ...archived.map((f) => `docs/archive/${f}`)];
  assert.deepEqual([...docs, 'docs/archive/operations-inventory.md'].filter((f) => /[\r\x85\u2028\u2029\ufeff]/.test(read(f))), [], 'a line end and white space are the same in Markdown and in a regular expression');
  const links = docs.flatMap((f) => {
    const guidePath = path.posix.relative(path.posix.dirname(f), 'docs/OPERATIONS.md').replaceAll('.', '\\.');
    const link = new RegExp(`(?:\\[([^[\\]\\n]*))?\\]\\((?:(?:\\./)?${guidePath}${f === 'docs/OPERATIONS.md' ? '|' : ''})(?=([#?][^)\\n]*\\)?))`, 'g');
    return [...unfenced(f).replace(/(?<!`)(`+)(?!`)[^\n]*?(?<!`)\1(?!`)/g, '`').matchAll(link)].map((m) => ({ f, link: m[0], ending: m[1]?.trim() && m[2]!.replace(/ "[^"]*"\)$/, ')') }));
  });
  assert.ok(links.some((l) => l.f === 'README.md'), 'README.md links sections of the guide');
  assert.deepEqual(links.filter((l) => !anchors.some((a) => l.ending === `#${a})`)), []);
});

test('T0-INVENTORY-HEADINGS acceptance 1: both checks refuse a row whose heading is only in a code block or at another level, and a passage outside the section of its first heading is refused [R1] [R2] [R3] [R4]', async () => {
  // Imported here, because the copy of this file that the child runs has no tests/infra.
  const { tmpDir } = await import('../infra/helpers.ts');
  const dir = tmpDir('aidlc-inventory-'), file = 'tests/surface/ops-archive-inventory.test.ts', { NODE_TEST_CONTEXT: _, ...env } = process.env;
  for (const d of ['tests/surface', 'docs/archive']) mkdirSync(path.join(dir, d), { recursive: true });
  for (const f of ['package.json', file]) writeFileSync(path.join(dir, f), read(f));
  // The copy holds only the rows its guide is written for, so no text of the real guide or of another row can change a result.
  const demoRows = [...GAPS.map((g) => ['Hooks', g]), ['Demo', 'ZXQ text']].map(([section, passage]) => `| ${section} | "${passage}" | keep | E. | none |\n`).join('');
  writeFileSync(path.join(dir, 'docs/archive/operations-inventory.md'), inventory.replace(/^\| (?!Section \|).*\n/gm, '').replace('\nNo candidate:', () => `${demoRows}\nNo candidate:`));
  const fenced = '```\n### Demo\nZXQ text\n```\n';
  const guides = [
    ['### Demo\nZXQ text\n', 0, ''],
    [`${fenced}\n##### Demo\n`, 2, 'has no heading Demo'],
    [`${fenced}\n# Demo\n`, 2, 'has no heading Demo'],
    [`${fenced}\n### Demo\n`, 1, 'Demo does not hold "ZXQ text"'],
    ['### Demo  \nZXQ text\n', 0, ''],
    ['### Demo\n#### Part\n# Other\n## \nZXQ text\n', 0, ''],
    ['### Demo\n### Demo\nZXQ text\n', 1, 'Demo does not hold "ZXQ text"'],
  ] as const;
  for (const [text, fails, refusal] of guides) {
    writeFileSync(path.join(dir, 'docs/OPERATIONS.md'), `## Hooks\n${GAPS.join('\n')}\n${text}`);
    const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', '--test-name-pattern', '^acceptance 2: |VERIFY acceptance 1: ', file], { cwd: dir, env, encoding: 'utf8', timeout: 60_000 });
    assert.deepEqual([r.stdout.match(/^# (?:tests|fail) \d+$/gm), r.stdout.includes(refusal)], [['# tests 2', `# fail ${fails}`], true], `${text}${r.stdout}`);
  }
  assert.ok(headings.some((h) => h.level === 1 && h.text === 'Operations'), 'a link or a From section line may name the title');
});

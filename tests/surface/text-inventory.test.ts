// Card T1-TEXT-INVENTORY-FRAME: the frame of the agent-text audit under eval/text-ablation (plans/agent-text-audit.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as inv from '../../eval/text-ablation/scripts/inventory.ts';
import type { BaseView, FileRow, TreeFile } from '../../eval/text-ablation/scripts/inventory.ts';
import { git, tmpDir } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const audit = path.join(root, 'eval', 'text-ablation');
const tree = (files: Record<string, string>): TreeFile[] => Object.entries(files).map(([p, t]) => ({ path: p, data: Buffer.from(t) }));
const rowsOf = (files: Record<string, string>) => Object.fromEntries(inv.discover(tree(files)).map((r) => [r.file, r]));

const GROUP_TREE: Record<string, string> = {
  'CLAUDE.md': 'Read docs/a.md and the cards in specs/tasks/.\nSee evals/README.md, docs/b.md and templates/T.md.\nNot .plans/p.md, -intent/i.md, _specs/s.md, 9docs/adr/0001.md or xREADME.md.\n',
  'pkg/CLAUDE.md': 'Nested.\n',
  'pkg/AGENTS.md': 'Codex text.\n',
  'templates/CLAUDE.md': 'Template root file.\n',
  '.claude/rules/x.md': 'A rule.\n',
  '.claude/rules/y.md': '---\npaths: src/**\n---\nA scoped rule.\n',
  '.cursorrules': 'Cursor.\n',
  '.claude/rules/z.md': '---\ndescription: x\n---\npaths: is body prose\n',
  '.claude/AGENTS.md': 'Codex text under .claude.\n',
  '.claude/skills/s/SKILL.md': '---\nname: s\n---\nBody.\n',
  '.claude/skills/s/ref.md': 'Reference.\n',
  '.claude/skills/s/CLAUDE.md': 'Both rule 1 and rule 2.\n',
  '.claude/agents/a.md': 'Agent.\nIt names docs/b.md here.\n',
  'src/hooks/h.ts': "const a = 1;\nout.additionalContext = a;\nconst r = '[route]';\n",
  'src/plain.ts': 'export const x = 1;\n',
  'templates/T.md': 'Template.\n',
  'templates/claude/skills/s/SKILL.md': '---\nname: s\n---\nBody.\n',
  'docs/a.md': 'Named.\n',
  'docs/b.md': 'Named twice.\n',
  'docs/ARCHITECTURE.md': 'Arch.\n',
  'docs/adr/0001.md': 'ADR.\n',
  'specs/s.md': 'Spec.\n',
  'specs/tasks/C.md': 'A card names plans/sub/x.md.\n',
  'plans/p.md': 'A plan.\n',
  'plans/sub/x.md': 'Not directly in plans.\n',
  'intent/i.md': 'An intent.\n',
  'intent/sub/y.md': 'Not directly in intent.\n',
  'templates/claude/settings.json': '{}\n',
  'docs/plans/x.md': 'Elsewhere under docs.\n',
  'README.md': 'Root readme.\n',
  'evals/README.md': 'Evals readme.\n',
  'notes.txt': 'No rule.\n',
  '.github/notes.md': 'A dotted directory no rule names.\n',
};

test('T1-TEXT-INVENTORY-FRAME acceptance 1: each path takes the first group of the scope table whose rule it meets, and a path no rule meets has no row [R2] [R4]', () => {
  const groups = Object.fromEntries(Object.entries(rowsOf(GROUP_TREE)).map(([p, r]) => [p, r.group]));
  assert.deepEqual(groups, {
    'CLAUDE.md': 'instruction',
    'pkg/CLAUDE.md': 'instruction',
    'pkg/AGENTS.md': 'instruction',
    'templates/CLAUDE.md': 'instruction',
    '.claude/rules/x.md': 'instruction',
    '.claude/rules/y.md': 'instruction',
    '.cursorrules': 'instruction',
    '.claude/rules/z.md': 'instruction',
    '.claude/AGENTS.md': 'instruction',
    '.claude/skills/s/SKILL.md': 'skill',
    '.claude/skills/s/ref.md': 'skill',
    '.claude/skills/s/CLAUDE.md': 'instruction',
    '.claude/agents/a.md': 'agent',
    'src/hooks/h.ts': 'generated',
    'templates/T.md': 'template',
    'templates/claude/skills/s/SKILL.md': 'template',
    'docs/a.md': 'referenced',
    'docs/b.md': 'referenced',
    'evals/README.md': 'referenced',
    'docs/ARCHITECTURE.md': 'doc',
    'docs/adr/0001.md': 'doc',
    'specs/s.md': 'doc',
    'specs/tasks/C.md': 'record',
    'plans/p.md': 'record',
    'intent/i.md': 'record',
    'docs/plans/x.md': 'record',
  });
});

test('T1-TEXT-INVENTORY-FRAME acceptance 2: each group gives the reach and evidence of the reach table [R4]', () => {
  const rows = rowsOf(GROUP_TREE);
  const pick = (p: string) => `${rows[p]!.reach} ${rows[p]!.evidence}`;
  const memory = 'url:https://code.claude.com/docs/en/memory.md';
  assert.deepEqual(
    ['CLAUDE.md', 'pkg/CLAUDE.md', 'pkg/AGENTS.md', '.claude/rules/x.md', '.claude/rules/y.md', '.claude/rules/z.md', '.claude/AGENTS.md', '.cursorrules', '.claude/skills/s/SKILL.md', '.claude/skills/s/ref.md', '.claude/agents/a.md', 'src/hooks/h.ts', 'docs/a.md', 'docs/b.md', 'templates/T.md', 'docs/adr/0001.md', 'plans/p.md'].map(pick),
    [
      `start ${memory}`,
      `on-demand ${memory}`,
      `other-tool ${memory}`,
      `start ${memory}`,
      `on-demand ${memory}`,
      `start ${memory}`,
      `other-tool ${memory}`,
      `other-tool ${memory}`,
      'listing url:https://code.claude.com/docs/en/skills.md',
      'on-demand url:https://code.claude.com/docs/en/skills.md',
      'listing url:https://code.claude.com/docs/en/sub-agents.md',
      'generated path:src/hooks/h.ts:2 path:src/hooks/h.ts:3',
      'opened path:CLAUDE.md:1',
      'opened path:.claude/agents/a.md:2',
      'opened none',
      'opened none',
      'opened none',
    ],
  );
});

test('T1-TEXT-INVENTORY-FRAME acceptance 3: of two files with equal bytes the copy rule names the copy; unequal bytes give no copy_of [R5] [R6]', () => {
  const rows = rowsOf({
    'CLAUDE.md': 'Read REVIEW.md and web/R.md first.\n',
    'REVIEW.md': 'Same text. Two units.\n',
    'templates/REVIEW.md': 'Same text. Two units.\n',
    'web/R.md': 'Template sorts first.\n',
    'templates/R.md': 'Template sorts first.\n',
    'src/a.ts': 'const narration = 1;\n',
    'docs/adr/2.md': 'Equal.\n',
    'docs/adr/1.md': 'Equal.\n',
    'specs/s.md': 'One.\n',
    'specs/t.md': 'Two.\n',
  });
  const copies = Object.fromEntries(Object.values(rows).map((row) => [row.file, `${row.copy_of}|${row.units}`]));
  assert.deepEqual(copies, {
    'CLAUDE.md': '|1',
    'REVIEW.md': '|2',
    'templates/REVIEW.md': 'REVIEW.md|',
    'web/R.md': '|1',
    'templates/R.md': 'web/R.md|',
    'src/a.ts': '|',
    'docs/adr/1.md': '|1',
    'docs/adr/2.md': 'docs/adr/1.md|',
    'specs/s.md': '|1',
    'specs/t.md': '|1',
  });
});

test('T1-TEXT-INVENTORY-FRAME acceptance 4: segment counts one unit per frontmatter value, sentence, list item, fenced block and table body row [R6]', () => {
  const text = [
    '---',
    'name: x',
    'description: >-',
    '  folded line one',
    '  folded line two',
    '---',
    '# Heading',
    '',
    'First sentence here. Second one `starts` with a capital.',
    '',
    '- one',
    '- two',
    '- three',
    '',
    '```ts',
    'const a = 1. B = 2;',
    '```',
    '',
    '| A | B |',
    '|---|---|',
    '| 1 | 2 |',
    '| 3 | 4 |',
    '',
  ].join('\n');
  assert.deepEqual([inv.segment(text), inv.segment('')], [10, 0]);
  assert.equal(inv.segment('One. `Two` x. (Three) x. [Four] x? Five! Six e.g. this.'), 6);
  const forms: [string, number][] = [
    ['````md\n```\nInner. Text.\n```\n````\nAfter.\n', 2],
    ['~~~\n```\nInner. Text.\n~~~\nAfter.\n', 2],
    ['```\n```md\nInner. Text.\n```\nAfter.\n', 2],
    ['A | B\n--- | ---\n1 | 2\n3 | 4\n', 2],
    ['A | B\n--- | ---\n1 | 2\nRow without a pipe. Second sentence.\n\nAfter.\n', 3],
    ['A | B\n:---\n', 1],
    ['Plain text.\n| --- |\n', 1],
    ['Title. Two.\n=====\n', 0],
    ['Title\n-----\nBody one.\n', 1],
    ['Para.\n\n---\n\n* * *\n', 1],
    ['- item\n---\n', 1],
    ['A | B\n--- | ---\n1 | 2\n# Heading\n', 1],
    ['A | B\n--- | ---\n1 | 2\n```\nCode. More.\n```\n', 2],
    ['A | B\n--- | ---\n1 | 2\n> Quote. Two.\n', 3],
    ['A | B\n--- | ---\n1 | 2\n- One. Two.\n', 3],
    ['A | B\n--- | ---\n1 | 2\n1. One. Two.\n', 3],
    ['A | B\n--- | ---\n1 | 2\n~~~\nCode. More.\n~~~\n', 2],
    ['Para.\n#\nText.\n', 2],
    ['> | A | B |\n> | --- | --- |\n> | 1 | 2 |\n> | 3 | 4 |\n', 2],
    ['#hashtag. Second sentence.\n', 2],
    ['####### Plain text.\n', 1],
    ['   ### Indented heading\n#\nText.\n', 1],
    ['> First.\n> Second.\n', 2],
    ['> # Quoted heading\n> > Text. More.\n', 2],
    ['A | B\n--- | ---\n1 | 2\n***\n', 1],
    ['> | A | B |\n> | --- | --- |\n> | 1 | 2 |\n> > Next. More.\n', 3],
    ['First\n> Second\n', 2],
    ['> First\nsecond line. Third.\n', 2],
    ['> First.\n- Item\n> Quoted. More.\n', 4],
    ['A | B\n> --- | ---\n> 1 | 2\n', 2],
    ['Para.\n\n    code. More.\n\n    still code.\nAfter.\n', 3],
    ['- item\n\n    Continued. Second.\n', 3],
    ['- item\n\nParagraph.\n\n    code. More.\n', 3],
    ['Para\n    lazy. Two. Three.\n', 3],
    ['    \nText. More.\n', 2],
    ['>     code\n    Other code. More.\n', 2],
    ['    code\nText. More.\n\n    more code\n', 4],
    ['- item\n>     Code. More.\n', 2],
    ['- item\ncontinued\n\n    Second. Para.\n', 3],
    ['1. First\n2. Second\n', 2],
    ['| A\n---\nB. C.\n', 2],
    ['A | B\n--- | --- | ---\n1 | 2\n3 | 4\n', 1],
    ['A \\| B | C\n--- | ---\n1 | 2\n3 | 4\n', 2],
    ['> ~~~\n> code\nOutside. More.\n', 3],
    ['~~~\n> ~~~\nInside. More.\n~~~\nAfter.\n', 2],
  ];
  assert.deepEqual(forms.map(([t]) => inv.segment(t)), forms.map(([, n]) => n));
});

test('T0-TEXT-SEGMENT-NESTED acceptance 1: a `>` after four spaces, at the root or after quote markers, is text [R1]', () => assert.deepEqual(['    > First.\n    > Second.\n', '>     > First.\n>     > Second.\n'].map(inv.segment), [1, 1]));

test('T0-TEXT-SEGMENT-NESTED acceptance 2: an underline after a quoted paragraph is no setext underline of it [R2]', () => assert.deepEqual(['> First. Second.\n===\n', '> First. Second.\n---\n', 'Title\n===\nBody.\n'].map(inv.segment), [2, 2, 1]));

test('T0-TEXT-SEGMENT-NESTED acceptance 3: a fence on a list marker line is one unit through its closing fence [R3]', () => assert.deepEqual(['- ~~~\n  code. More.\n  ~~~\nAfter.\n', '1. ```\n   code. More.\n   ```\nAfter.\n'].map(inv.segment), [2, 2]));

test('T0-TEXT-SEGMENT-NESTED acceptance 4: a fence in a list item ends with the item content [R3] [R4]', () => {
  const forms: [string, number][] = [
    ['- Item.\n  ~~~\n  code\nOutside. More.\n', 4],
    ['- ~~~\n  code\nOutside. More.\n', 3],
    ['- Item.\n```\ncode\n```\nAfter.\n', 3],
    ['- Item.\n   ~~~\n  code. More.\n  ~~~\nAfter.\n', 3],
    ['- Item.\n ~~~\ncode. More.\n~~~\nAfter.\n', 3],
    ['- ~~~\n  code\n  ~~~\n  ~~~\n  code\nOutside. More.\n', 4],
    ['- ~~~\n  code\n\n  more. Two.\n  ~~~\nAfter.\n', 2],
    ['- Item.\n ~~~\ncode\n~~~\n  ~~~\nOutside. More.\n', 3],
    ['- ~~~\n code\n\n  ~~~\nOutside. More.\n', 3],
    ['- Item.\n# Heading\n  ~~~\nOutside. More.\n', 2],
    ['- Item.\n---\n  ~~~\nOutside. More.\n', 2],
    ['- Item.\n\n Outside.\n\n  ~~~\nOutside. More.\n', 3],
    ['- Item.\nA | B\n--- | ---\n1 | 2\n\n  ~~~\nOutside. More.\n', 3],
    ['- Item.\n  A | B\n  --- | ---\n  1 | 2\n\n      code. More.\n', 4],
    ['- item\n\n\n    Continued. Second.\n', 3],
    ['- Item.\n  A | B\n  --- | ---\n1 | 2\n\n  ~~~\nOutside. More.\n', 3],
    ['- ~~~\n\tcode. More.\n\t~~~\nAfter.\n', 2],
    ['- Item.\n\t~~~\n\tcode\nOutside. More.\n', 4],
    ['-\t~~~\n    code. Two.\n   More.\n', 2],
    ['-\tItem.\n    ~~~\n    code. Two.\n   More.\n', 3],
  ];
  assert.deepEqual(forms.map(([t]) => inv.segment(t)), forms.map(([, n]) => n));
});

const F = 'a\nb\nc\n';
const view: BaseView = {
  blob: (p) => (p === 'docs/f.md' ? Buffer.from(F) : undefined),
  isPath: (p) => p === 'docs/f.md' || p === 'docs',
};
const fileRows = (copyOf = ''): FileRow[] => [{ file: 'docs/f.md', bytes: 6, group: 'record', reach: 'opened', evidence: 'none', copy_of: copyOf, units: '3' }];
const r = (lines: string, start: number, end: number, evidence = 'none', cls = 'judgment', action = 'keep') => ['docs/f.md', lines, String(start), String(end), 'claim', cls, evidence, action];
const TILING = [r('1-1', 0, 2, 'path:docs/f.md:2 absent:docs/gone.md check:docs/f.md url:https://example.com'), r('2-2', 2, 4, 'proposed:a new check'), r('3-3', 4, 6)];

test('T1-TEXT-INVENTORY-FRAME acceptance 5: each broken row rule gives one problem line naming the file and the rule; a tiling set with each evidence type gives none [R8]', () => {
  const cases: [string, string[][], number, FileRow[]?][] = [
    ['gap from 2 to 3', [r('1-1', 0, 2), r('2-3', 3, 6)], 3],
    ['overlap from 2 to 3', [r('1-2', 0, 3), r('2-3', 2, 6)], 3],
    ['first row starts at 1', [r('1-1', 1, 2), r('2-2', 2, 4), r('3-3', 4, 6)], 3],
    ['last row ends at 4', [r('1-1', 0, 2), r('2-2', 2, 4)], 3],
    ['span 2-2 ', [r('1-1', 0, 2), r('2-2', 2, 2), r('2-3', 2, 6)], 3],
    ['class "vague"', [r('1-1', 0, 2, 'none', 'vague'), r('2-3', 2, 6)], 2],
    ['action "move"', [r('1-1', 0, 2, 'none', 'stale', 'move'), r('2-3', 2, 6)], 2],
    ['lines "1-2"', [r('1-2', 0, 2), r('2-3', 2, 6)], 4],
    ['row has 9 fields', [[...r('1-3', 0, 6), 'x']], 2],
    ['empty copy_of', [r('1-3', 0, 6)], 5, fileRows('docs/e.md')],
    ['path:docs/gone.md names no file', [r('1-3', 0, 6, 'path:docs/gone.md')], 6],
    ['path:docs/f.md:4 names no line', [r('1-3', 0, 6, 'path:docs/f.md:4')], 6],
    ['path:docs/f.md:0 names no line', [r('1-3', 0, 6, 'path:docs/f.md:0')], 6],
    ['absent:docs names a path that exists', [r('1-3', 0, 6, 'absent:docs')], 6],
    ['check:tests/gone.test.ts names no file', [r('1-3', 0, 6, 'check:tests/gone.test.ts')], 6],
    ['url:http://example.com does not start', [r('1-3', 0, 6, 'url:http://example.com')], 6],
    ['proposed: holds no text', [r('1-3', 0, 6, 'proposed: ')], 6],
    ['none does not stand alone', [r('1-3', 0, 6, 'none url:https://example.com')], 6],
    ['"docs/f.md" is of no evidence type', [r('1-3', 0, 6, 'docs/f.md')], 6],
  ];
  for (const [name, rows, rule, files] of cases) {
    const problems = inv.inventoryProblems(rows, files ?? fileRows(), view);
    assert.equal(problems.length, 1, `${name}: ${problems.join(' / ')}`);
    assert.ok(problems[0]!.startsWith(`docs/f.md: rule ${rule}: `) && problems[0]!.includes(name), `${name}: ${problems[0]}`);
  }
  assert.deepEqual(inv.inventoryProblems(TILING, fileRows(), view), []);
  const bad = { ...fileRows()[0]!, group: 'other', reach: 'sometimes' } as unknown as FileRow;
  assert.deepEqual(inv.fileRowProblems([bad], view).map((l) => l.slice(0, 18)), ['docs/f.md: rule 2:', 'docs/f.md: rule 2:']);
  assert.deepEqual(inv.fileRowProblems(fileRows(), view), []);
  assert.deepEqual(inv.readCsv('files.csv', 1, 'file\n"open'), { records: [], problems: ['files.csv: rule 1: does not parse: unclosed quote'] });
});

test('T1-TEXT-INVENTORY-FRAME acceptance 6: the committed files.csv holds valid rows, and inventory.csv its header and rows only without a fragment [R2] [R4] [R5] [R7] [T0-TEXT-INVENTORY-FRAGMENTS R12]', () => {
  const [header, ...rows] = inv.parseCsv(readFileSync(path.join(audit, 'files.csv'), 'utf8'));
  assert.deepEqual(header, ['file', 'bytes', 'group', 'reach', 'evidence', 'copy_of', 'units']);
  const groups = ['instruction', 'skill', 'agent', 'generated', 'template', 'referenced', 'doc', 'record'];
  const reaches = ['start', 'listing', 'on-demand', 'generated', 'opened', 'other-tool', 'never'];
  const files = rows.map((row) => row[0]);
  const wrong = rows.filter((row) => row.length !== 7 || !groups.includes(row[2]!) || !reaches.includes(row[3]!) || !/^\d+$/.test(row[1]!) || (row[5] !== '' && !files.includes(row[5])));
  assert.deepEqual({ wrong, duplicates: files.length - new Set(files).size, some: rows.length > 0 }, { wrong: [], duplicates: 0, some: true });
  const inventory = readFileSync(path.join(audit, 'inventory.csv'), 'utf8');
  const fragmentDir = path.join(audit, 'inventory.d');
  const fragments = existsSync(fragmentDir) ? readdirSync(fragmentDir, { withFileTypes: true }).filter((e) => e.isFile() && e.name.length > 4 && e.name.endsWith('.csv')) : [];
  const rowsBesideFragment = fragments.length > 0 && inv.parseCsv(inventory).length > 1;
  assert.deepEqual({ header: inventory.startsWith('file,lines,start,end,claim,class,evidence,action\n'), rowsBesideFragment }, { header: true, rowsBesideFragment: false });
  const quoted = [['a,b', 'say "x"', 'line\nbreak']];
  assert.deepEqual(inv.parseCsv(inv.toCsv(['h1', 'h2', 'h3'], quoted)), [['h1', 'h2', 'h3'], ...quoted]);
});

test('T1-TEXT-INVENTORY-FRAME acceptance 7: STATE.md holds one base SHA, three baseline lines with exit codes and the 21 checklist lines [R1]', () => {
  const text = readFileSync(path.join(audit, 'STATE.md'), 'utf8');
  const lines = text.split('\n');
  const ids = lines.flatMap((l) => /^- \[[ x]\] (P\d\.\d) \S/.exec(l)?.[1] ?? []);
  assert.deepEqual(
    {
      bases: lines.filter((l) => /^Base: [0-9a-f]{40}$/.test(l)).length,
      baselines: ['npm run check', 'npm run build', 'npm run bench -- --check'].map((c) => lines.filter((l) => l.startsWith(`Baseline: ${c} | exit `) && /\| exit \d+ \| \S/.test(l)).length),
      ids: ids.join(' '),
      done: lines.filter((l) => l.startsWith('- [x] ')).map((l) => l.slice(6, 10)),
    },
    {
      bases: 1,
      baselines: [1, 1, 1],
      ids: 'P1.1 P1.2 P1.3 P1.4 P2.1 P2.2 P2.3 P2.4 P2.5 P2.6 P2.7 P3.1 P3.2 P3.3 P3.4 P3.5 P3.6 P4.1 P4.2 P4.3 P4.4',
      done: ['P1.1', 'P1.2'],
    },
  );
  assert.deepEqual(inv.stateProblems(text).problems, []);
  const broken = text.replace(/^Baseline: npm run build .*$/m, '').replace(/^- \[ \] P4\.4 .*$/m, '');
  assert.deepEqual(inv.stateProblems(broken).problems.map((l) => l.slice(0, 16)), ['STATE.md: rule 7', 'STATE.md: rule 7']);
  assert.deepEqual(inv.stateProblems(`${text}\nBase: ${'a'.repeat(40)}\n`).problems.length, 1);
  assert.deepEqual(inv.stateProblems(text.replace(/^(Baseline: npm run check \| exit )\d+/m, '$1x')).problems.length, 1);
});

/** The paths of `texts` whose text holds `eval/text-ablation`. */
function namingAudit(texts: Record<string, string>): string[] {
  return Object.keys(texts).filter((p) => texts[p]!.includes('eval/text-ablation'));
}

test('T1-TEXT-INVENTORY-FRAME acceptance 8: no instruction file, file under .claude/ or file under templates/ names eval/text-ablation [R9]', () => {
  const texts: Record<string, string> = { 'CLAUDE.md': readFileSync(path.join(root, 'CLAUDE.md'), 'utf8') };
  for (const dir of ['.claude', 'templates']) {
    if (!existsSync(path.join(root, dir))) continue;
    for (const rel of readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' })) {
      const abs = path.join(root, dir, rel);
      if (statSync(abs).isFile()) texts[path.join(dir, rel)] = readFileSync(abs, 'utf8');
    }
  }
  assert.ok(Object.keys(texts).length > 20);
  assert.deepEqual(namingAudit(texts), []);
  assert.deepEqual(namingAudit({ 'a.md': 'clean', 'b.md': 'see eval/text-ablation/STATE.md' }), ['b.md']);
});

test('T1-TEXT-INVENTORY-FRAME acceptance 13: importing the script runs no command and prints nothing [R11]', () => {
  const url = pathToFileURL(path.join(audit, 'scripts', 'inventory.ts')).href;
  const run = spawnSync(process.execPath, ['--no-warnings', '--input-type=module', '--eval', `await import(${JSON.stringify(url)});`], { encoding: 'utf8' });
  assert.deepEqual({ status: run.status, stdout: run.stdout, stderr: run.stderr }, { status: 0, stdout: '', stderr: '' });
});

const G = 'ab\ncd\n';
const VIEW: BaseView = { blob: (p) => ({ 'docs/f.md': Buffer.from(F), 'docs/c.md': Buffer.from(F), 'docs/g.md': Buffer.from(G) })[p], isPath: (p) => p.startsWith('docs') };
const fileRow = (file: string, group: FileRow['group'], copyOf = ''): FileRow => ({ file, bytes: 6, group, reach: 'opened', evidence: 'none', copy_of: copyOf, units: '1' });
const FILES = [fileRow('docs/g.md', 'doc'), fileRow('docs/f.md', 'doc'), fileRow('docs/r.md', 'record'), fileRow('docs/c.md', 'doc', 'docs/f.md')];
const row = (file: string, lines: string, start: number | string, end: number | string, cls = 'judgment', evidence = 'none', claim = 'claim') => [file, lines, String(start), String(end), claim, cls, evidence, 'keep'];
const frag = (...rows: string[][]) => inv.toCsv(inv.INVENTORY_HEADER, rows);
const F_ROWS = [row('docs/f.md', '1-1', 0, 2), row('docs/f.md', '2-2', 2, 4), row('docs/f.md', '3-3', 4, 6)];
/** A temporary audit directory: `inventory.csv` with `rows`, and `inventory.d` with `entries` (null: a directory) unless undefined. */
function auditDir(entries?: Record<string, string | null>, rows: string[][] = []): string {
  const dir = tmpDir('text-inventory-');
  writeFileSync(path.join(dir, 'inventory.csv'), frag(...rows));
  if (entries) mkdirSync(path.join(dir, 'inventory.d'));
  for (const [name, text] of Object.entries(entries ?? {})) {
    if (text === null) mkdirSync(path.join(dir, 'inventory.d', name));
    else writeFileSync(path.join(dir, 'inventory.d', name), text);
  }
  return dir;
}
const problems = (entries?: Record<string, string | null>, rows: string[][] = [], complete = false, files = FILES) => inv.auditProblems(auditDir(entries, rows), files, VIEW, complete);
/** Each file under `dir` with its bytes. */
const snapshot = (dir: string) => Object.fromEntries(readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((p) => statSync(path.join(dir, p)).isFile()).map((p) => [p, readFileSync(path.join(dir, p), 'utf8')]));

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 1: each entry of inventory.d that is not a parsable fragment with the header gives one problem line naming it [R1] [R2]', () => {
  assert.deepEqual([problems(), problems({ 'b.csv': frag() }), problems({ 'b .csv': frag() })], [[], [], []]);
  const bad: Record<string, string | null> = { 'notes.txt': frag(), 'n.csv.txt': frag(), 'n_csv': frag(), 'sub.csv': null, '.csv': frag(), 'h.csv': 'file,lines,start,end,claim,class,evidence,note\n','p.csv': 'file,lines\n', 'w.csv': `"${inv.INVENTORY_HEADER.join(',')}"\n`, 'e.csv': '', 'q.csv': `${frag()}"open` };
  for (const [name, text] of Object.entries(bad)) {
    const lines = problems({ [name]: text });
    assert.equal(lines.length, 1, `${name}: ${lines.join(' / ')}`);
    assert.ok(lines[0]!.startsWith(`inventory.d/${name}: rule 8: `), `${name}: ${lines[0]}`);
  }
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 2: inventory.csv rows beside a fragment give one problem line [R3]', () => {
  const lines = problems({ 'b.csv': frag(...F_ROWS) }, F_ROWS);
  assert.deepEqual(lines.map((l) => l.slice(0, 22)), ['inventory.csv: rule 9:']);
  assert.deepEqual(problems(undefined, F_ROWS), []);
  const quoted = auditDir();
  writeFileSync(path.join(quoted, 'inventory.csv'), `"${inv.INVENTORY_HEADER.join(',')}"\n`);
  assert.deepEqual(inv.auditProblems(quoted, FILES, VIEW).map((l) => l.slice(0, 22)), ['inventory.csv: rule 2:']);
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 3: a fragment row that breaks rule 2, 4, 5 or 6 gives one line naming the fragment, the file and the rule [R4]', () => {
  const cases: [string[], number][] = [[row('docs/f.md', '1-1', 0, 2, 'vague'), 2], [row('docs/f.md', '1-2', 0, 2), 4], [row('docs/c.md', '1-3', 0, 6), 5], [row('docs/f.md', '1-1', 0, 2, 'judgment', 'path:docs/gone.md'), 6]];
  for (const [r, rule] of cases) {
    const lines = problems({ 'b.csv': frag(r) });
    assert.equal(lines.length, 1, `${rule}: ${lines.join(' / ')}`);
    assert.ok(lines[0]!.startsWith(`inventory.d/b.csv: ${r[0]}: rule ${rule}: `), `${rule}: ${lines[0]}`);
  }
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 4: a fragment row whose span is not two safe integers with 0 <= start < end <= bytes gives one line [R5]', () => {
  for (const r of [row('docs/f.md', '1-3', '1e2', 6), row('docs/f.md', '2-3', '1e0', 6), row('docs/f.md', '1-3', 0, '6e0'), row('docs/r.md', '1-1', 0, 1), row('docs/f.md', '2-1', 4, 2), row('docs/f.md', '2-2', 2, 2), row('docs/f.md', '1-3', 0, 7)]) {
    const lines = problems({ 'b.csv': frag(r) });
    assert.deepEqual(lines.map((l) => l.slice(0, 37)), [`inventory.d/b.csv: ${r[0]}: rule 11`], `${r[2]}-${r[3]}: ${lines.join(' / ')}`);
  }
  assert.deepEqual(problems({ 'b.csv': frag(row('docs/f.md', '1-3', 0, 6)) }), []);
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 5: neighbouring rows of one file in one fragment with a gap or an overlap give one line; a contiguous inner span gives none [R6]', () => {
  const gap = problems({ 'b.csv': frag(row('docs/f.md', '1-1', 0, 2), row('docs/f.md', '2-3', 3, 6)) });
  const overlap = problems({ 'b.csv': frag(row('docs/f.md', '2-3', 2, 6), row('docs/f.md', '1-2', 0, 3)) });
  assert.deepEqual([...gap, ...overlap].map((l) => l.slice(0, 42)), ['inventory.d/b.csv: docs/f.md: rule 12: gap', 'inventory.d/b.csv: docs/f.md: rule 12: ove']);
  assert.deepEqual(problems({ 'b.csv': frag(row('docs/f.md', '1-2', 0, 3), row('docs/f.md', '2-3', 3, 6)) }), []);
  assert.deepEqual(problems({ 'b.csv': frag(row('docs/f.md', '2-2', 3, 4), row('docs/f.md', '2-2', 2, 3)) }), []);
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 6: rows of one file in two fragments that overlap give one line naming the file and both fragments [R7]', () => {
  const lines = problems({ 'a.csv': frag(row('docs/f.md', '1-1', 0, 2), row('docs/f.md', '2-2', 2, 4)), 'B.csv': frag(row('docs/f.md', '1-2', 1, 3), row('docs/f.md', '2-3', 3, 6)) });
  assert.equal(lines.length, 1, lines.join(' / '));
  assert.ok(lines[0]!.startsWith('docs/f.md: rule 13: ') && lines[0]!.includes('inventory.d/B.csv and inventory.d/a.csv'), lines[0]);
  assert.deepEqual(problems({ 'a.csv': frag(row('docs/f.md', '1-2', 0, 3)), 'b.csv': frag(row('docs/f.md', '2-3', 3, 6)) }), []);
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 7: --complete names each fragment and each required files.csv row without rows [R8]', () => {
  assert.ok(problems({ 'b.csv': frag(...F_ROWS) }, [], true).some((l) => l.startsWith('inventory.d/b.csv: rule 14: ')));
  const lines = problems(undefined, [], true, [fileRow('docs/g.md', 'doc'), fileRow('docs/r.md', 'record'), fileRow('docs/c.md', 'doc', 'docs/f.md')]);
  assert.deepEqual(lines.map((l) => l.slice(0, 20)), ['docs/g.md: rule 14: ']);
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 8: join writes the fragment rows to inventory.csv in files.csv order and then start, and deletes inventory.d [R9]', () => {
  const claim = 'a, "b"\nc';
  const dir = auditDir({ 'a.csv': frag(row('docs/f.md', '2-2', 2, 4), row('docs/f.md', '1-1', 0, 2, 'judgment', 'none', claim)), 'b.csv': frag(row('docs/g.md', '2-2', 3, 6), row('docs/f.md', '3-3', 4, 6), row('docs/g.md', '1-1', 0, 3)) });
  assert.deepEqual(inv.joinInventory(dir, FILES, VIEW), []);
  const want = [row('docs/g.md', '1-1', 0, 3), row('docs/g.md', '2-2', 3, 6), row('docs/f.md', '1-1', 0, 2, 'judgment', 'none', claim), row('docs/f.md', '2-2', 2, 4), row('docs/f.md', '3-3', 4, 6)];
  assert.deepEqual(inv.parseCsv(readFileSync(path.join(dir, 'inventory.csv'), 'utf8')), [[...inv.INVENTORY_HEADER], ...want]);
  assert.equal(existsSync(path.join(dir, 'inventory.d')), false);
  assert.deepEqual(inv.auditProblems(dir, FILES, VIEW, true), []);
});

test('T0-TEXT-INVENTORY-FRAGMENTS acceptance 9: join is refused with its problem lines and exit 1, and changes no file [R10] [R11]', () => {
  const repo = tmpDir('text-inventory-cli-');
  const [A, D] = ['docs/ARCHITECTURE.md', 'docs/adr/0001.md'];
  mkdirSync(path.join(repo, 'docs', 'adr'), { recursive: true });
  for (const [p, t] of [[A, F], [D, G]] as const) writeFileSync(path.join(repo, p), t);
  for (const args of [['init', '-q'], ['add', '-A'], ['commit', '-q', '-m', 'base']]) git(repo, args);
  const sha = git(repo, ['rev-parse', 'HEAD']);
  const dir = path.join(repo, 'eval', 'text-ablation');
  mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  copyFileSync(path.join(audit, 'scripts', 'inventory.ts'), path.join(dir, 'scripts', 'inventory.ts'));
  writeFileSync(path.join(dir, 'files.csv'), inv.filesCsv(inv.discover(inv.readTree(repo, sha))));
  writeFileSync(path.join(dir, 'inventory.csv'), frag());
  const state = readFileSync(path.join(audit, 'STATE.md'), 'utf8').replace(/^Base: .*$/m, `Base: ${sha}`);
  const broken = state.replace(/^- \[ \] P4\.4 .*$/m, '');
  const [D_ROWS, last] = [[row(D, '1-2', 0, 6)], `${A}: rule 3: last row ends at 4`];
  const cases: [string, Record<string, string> | undefined, string[], string?][] = [
    ['unknown class', { 'a.csv': frag(row(A, '1-3', 0, 6, 'vague'), ...D_ROWS) }, [`${A}: rule 2: `]],
    ['last bytes uncovered', { 'a.csv': frag(row(A, '1-2', 0, 4)), 'b.csv': frag(...D_ROWS) }, [last]],
    ['a gap between fragments', { 'a.csv': frag(row(A, '1-1', 0, 2)), 'b.csv': frag(row(A, '3-3', 4, 6), ...D_ROWS) }, [`${A}: rule 3: gap from 2 to 4`]],
    ['first bytes uncovered', { 'a.csv': frag(row(A, '2-3', 2, 6), ...D_ROWS) }, [`${A}: rule 3: first row starts at 2`]],
    ['required file without rows', { 'a.csv': frag(row(A, '1-3', 0, 6)) }, [`${D}: rule 14: `]],
    ['a span past the bytes', { 'a.csv': frag(row(A, '1-3', 0, 7), ...D_ROWS) }, [`${A}: rule 11: `]],
    ['no fragment', undefined, ['inventory.d: ']],
    ['an invalid entry and no fragment', { 'notes.txt': '' }, ['inventory.d/notes.txt: rule 8: ', 'inventory.d: ']],
    ['rules 2, 3 and 14 at once', { 'a.csv': frag(row(A, '1-2', 0, 4, 'vague')) }, [`${A}: rule 2: `, last, `${D}: rule 14: `]],
    ['a rule 7 problem and a tiling problem', { 'a.csv': frag(row(A, '1-2', 0, 4), ...D_ROWS) }, ['STATE.md: rule 7: ', last], broken],
    ['a rule 7 problem alone', { 'a.csv': frag(row(A, '1-3', 0, 6), ...D_ROWS) }, ['STATE.md: rule 7: '], broken],
  ];
  for (const [name, entries, want, stateText = state] of cases) {
    rmSync(path.join(dir, 'inventory.d'), { recursive: true, force: true });
    if (entries) mkdirSync(path.join(dir, 'inventory.d'));
    for (const [n, t] of Object.entries(entries ?? {})) writeFileSync(path.join(dir, 'inventory.d', n), t);
    writeFileSync(path.join(dir, 'STATE.md'), stateText);
    const before = snapshot(dir);
    const run = spawnSync(process.execPath, [path.join(dir, 'scripts', 'inventory.ts'), 'join'], { encoding: 'utf8' });
    const lines = run.stdout.split('\n').filter(Boolean);
    assert.ok(run.status === 1 && lines.length === want.length && want.every((w, i) => lines[i]!.includes(w)), `${name}: ${run.status} ${run.stdout}${run.stderr}`);
    assert.deepEqual(snapshot(dir), before, name);
  }
});

test('T0-TEXT-TABLE-DELIM-INDENT acceptance 1: a delimiter row below the item content ends the list, as a header or body row does [R1]', () => assert.deepEqual(['- Item.\n  A | B\n--- | ---\n  1 | 2\n\n  ~~~\nOutside. More.\n', '- Item.\n  A | B\n  --- | ---\n  1 | 2\n\n  ~~~\nOutside. More.\n'].map(inv.segment), [3, 5]));

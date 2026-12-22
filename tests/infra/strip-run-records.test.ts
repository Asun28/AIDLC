// Card T0-RUN-RECORDS-STRIP: scripts/strip-run-records.ts counts the sections `Attempt evidence` and `PR summary` of the
// merged cards of a checkout, and removes them with `--write`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { scalar, splitFrontMatter } from '../../src/artifacts/frontmatter.ts';
import { git, tmpDir } from './helpers.ts';

type Strip = typeof import('../../scripts/strip-run-records.ts');
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'strip-run-records.ts');
/** The script is loaded in each test, so each test fails on its own while the script does not exist. */
const load = async (): Promise<Strip['stripRunRecords']> => ((await import(pathToFileURL(SCRIPT).href)) as Strip).stripRunRecords;
const M = '---\nid: X\nstatus: merged\n---\n';
const CLOSURE = `${M}## Closure\nc\n`;

/** Each row: what it shows, the input and the text the function returns. */
const check = async (rows: Array<[string, string, string]>): Promise<void> => {
  const strip = await load();
  for (const [name, input, expected] of rows) assert.equal(strip(input), expected, name);
};

test('acceptance 1: a merged card loses each run-record section up to the next level 1 or 2 heading [R1] [R2] [R3] [R4]', async () => {
  const kept = `${M}# X\n\n## Deliverable\nd\n\n## Closure\nc\n`;
  const crlf = '---\r\nid: X\r\nstatus: merged\r\n---\r\n';
  await check([
    ['both sections', `${M}# X\n\n## Deliverable\nd\n\n## Attempt evidence\na\n\n## PR summary\np\n\n## Closure\nc\n`, kept],
    ['the other order', `${M}# X\n\n## Deliverable\nd\n\n## PR summary\np\n\n## Attempt evidence\na\n\n## Closure\nc\n`, kept],
    ['a repeated section, the last one at the end', `${M}## PR summary\np1\n\n## Closure\nc\n\n## PR summary\np2\n`, CLOSURE],
    ['a level 1 heading ends a section', `${M}## Attempt evidence\na\n# Next\nn\n`, `${M}# Next\nn\n`],
    ['a tab after the hashes', `${M}## Attempt evidence\na\n##\tNext\nn\n#\tOne\n`, `${M}##\tNext\nn\n#\tOne\n`],
    ['hashes with no text', `${M}## PR summary\np\n##\nn\n`, `${M}##\nn\n`],
    ['a level 3 heading and hashes with no space end none', `${M}k\n## PR summary\n### What\n##foo\n`, `${M}k\n`],
    ['trailing white space on the heading', `${M}k\n\n## PR summary  \t\np\n`, `${M}k\n`],
    ['no last line feed', `${M}k\n\n## PR summary\np`, `${M}k\n`],
    ['a kept end with no line feed', `${M}## PR summary\np\n## Closure\nc`, `${M}## Closure\nc`],
    ['every blank line before a last section; a line of U+00A0 or U+2028 is not blank', `${M}k\n \n \n\n \t\r\n\n## Attempt evidence\na\n`, `${M}k\n \n \n`],
    ['blank lines at the end of a kept section', `${M}## PR summary\np\n## Closure\nc\n\n\n`, `${CLOSURE}\n\n`],
    ['a body of sections only', `${M}## PR summary\np\n\n## Attempt evidence\na\n`, M],
    ['CRLF line ends', `${crlf}## Deliverable\r\nd\r\n\r\n## PR summary\r\np\r\n`, `${crlf}## Deliverable\r\nd\r\n`],
    ['a comment after the status', `---\nstatus: merged # closed\n---\n## Closure\nc\n## PR summary\np\n`, '---\nstatus: merged # closed\n---\n## Closure\nc\n'],
    ['a space before the colon', `---\nstatus : merged\n---\n## Closure\nc\n## PR summary\np\n`, '---\nstatus : merged\n---\n## Closure\nc\n'],
    ['spaces after the value', `---\nstatus: merged   \n---\n## Closure\nc\n## PR summary\np\n`, '---\nstatus: merged   \n---\n## Closure\nc\n'],
  ]);
});

test('acceptance 2: fenced code starts and ends no section, and other texts are returned unchanged [R1] [R2] [R5]', async () => {
  // Each fence row is checked twice: a `## Closure` line inside it ends no section, and a `## Attempt evidence` line inside it starts none.
  const fences: Array<[string, string, string]> = [['a backtick fence', '```', '```'], ['a tilde fence', '~~~', '~~~'], ['a fence with an info string', '```text', '```'],
    ['a four-backtick fence that holds a three-backtick line', '````', '```\nH\n```\n````'], ['a fence indented three spaces', '   ```', '   ```'], ['a longer fence line closes', '```', '`````'],
    ['a fence line followed by text closes no fence', '```', '```x\nH\n```'], ['a fence line of the other character closes no fence', '```', '~~~\nH\n```'],
    ['a fence line indented four spaces closes no fence', '```', '    ```\nH\n```'], ['U+2028, U+2029 and CR in an info string', '```text a b c\rd', '```']];
  const lines: Array<[string, string]> = [['a line indented four spaces opens no fence', '    ```'], ['two backticks open no fence', '``'],
    ['a backtick line with a backtick in its text opens no fence', '```a`b'], ['a heading indented four spaces ends no section', '    ## Closure']];
  await check([
    ...fences.map(([name, open, close]): [string, string, string] => [`${name}: ends none`, `${M}## PR summary\n${open}\n## Closure\n${close.replaceAll('H', '## Closure')}\np\n## Closure\nc\n`, CLOSURE]),
    ...fences.map(([name, open, close]): [string, string, string] => [`${name}: starts none`, `${M}k\n${open}\n## Attempt evidence\n${close.replaceAll('H', '## PR summary')}\n`, `${M}k\n${open}\n## Attempt evidence\n${close.replaceAll('H', '## PR summary')}\n`]),
    ...lines.map(([name, line]): [string, string, string] => [name, `${M}## PR summary\n${line}\n## Closure\nc\n`, CLOSURE]),
    ...lines.slice(0, 3).map(([name, line]): [string, string, string] => [`${name}: a start after it`, `${M}k\n${line}\n## PR summary\np\n`, `${M}k\n${line}\n`]),
    ['a heading indented three spaces ends a section and stays', `${M}## PR summary\np\n   ## Closure\nc\n`, `${M}   ## Closure\nc\n`],
  ]);
  const same = [`${M}k\n\`\`\`\n## PR summary\n\`\`\`\n~~~md\n## Attempt evidence\n~~~\n`, `${M}## Attempt evidence form\na\n`, `${M}## Attempt evidence, attempt 2\na\n`,
    `${M}### PR summary\np\n`, `${M}   ## PR summary\np\n`, '---\nstatus: todo\n---\n## PR summary\np\n', '---\nstatus: superseded\n---\n## Attempt evidence\na\n',
    '# X\n\nstatus: merged\n\n## PR summary\np\n', `${M}## Deliverable\nd\n`, ''];
  await check(same.map((text): [string, string, string] => [JSON.stringify(text), text, text]));
});

test('acceptance 3: 20,000 seeded bodies keep every block that is not a run record [R1] [R2] [R3] [R4]', async () => {
  const strip = await load();
  let seed = 20261211;
  /** mulberry32: an integer in [0, n). */
  const pick = (n: number): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
  const RECORDS = ['## Attempt evidence', '## PR summary', '## PR summary \t'];
  const HEADINGS = [...RECORDS, '## Closure', '# Title', '##\tNext', '## Attempt evidence form', '   ## Repair 1', '##'];
  const TEXT = ['text', '', '### PR summary', '##foo', '    ```'];
  const FENCES = [['```', '```'], ['~~~', '~~~'], ['````md', '````'], ['```', '`````']];
  let lost = 0;
  for (let i = 0; i < 20_000; i += 1) {
    const eol = pick(2) === 0 ? '\n' : '\r\n';
    const blocks = Array.from({ length: 1 + pick(5) }, () => {
      const lines = [HEADINGS[pick(HEADINGS.length)]!];
      for (let g = pick(4); g > 0; g -= 1) {
        if (pick(2) === 0) lines.push(TEXT[pick(TEXT.length)]!);
        else { const [open, close] = FENCES[pick(FENCES.length)]!; lines.push(open!, HEADINGS[pick(HEADINGS.length)]!, close!); }
      }
      return { record: RECORDS.includes(lines[0]!), lines };
    });
    const head = `---${eol}status: merged${eol}---${eol}`;
    const kept = blocks.filter((b) => !b.record).flatMap((b) => b.lines);
    if (blocks.at(-1)!.record) while (kept.length > 0 && kept.at(-1)!.trim() === '') kept.pop();
    const input = head + blocks.flatMap((b) => b.lines).map((l) => l + eol).join('');
    const out = strip(input);
    assert.equal(out, head + kept.map((l) => l + eol).join(''), input);
    assert.equal(strip(out), out);
    if (out !== input) lost += 1;
  }
  assert.ok(lost >= 5_000 && lost <= 19_000, `${lost} cases lost a section`);
});

test("acceptance 4: every card of the repository keeps its front matter and an ordered subset of its lines [R4] [R5]", async () => {
  const strip = await load();
  const dir = path.join(ROOT, 'specs', 'tasks');
  const texts = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => readFileSync(path.join(dir, f), 'utf8'));
  const body = '## Closure\nc\n\n## PR summary\np\n';
  texts.push(M + body, `---\r\nstatus: merged\r\n---\r\n${body}`, `---\nstatus : merged\n---\n${body}`, `---\nstatus: merged # x\n---\n${body}`, `---\nstatus: done\n---\n${body}`);
  const lines = (s: string): string[] => (s.endsWith('\n') ? s.slice(0, -1) : s).split('\n');
  for (const input of texts) {
    const out = strip(input);
    const doc = splitFrontMatter(input);
    if (!doc || scalar(doc.frontMatter, 'status') !== 'merged') { assert.equal(out, input); continue; }
    assert.ok(out.startsWith(input.slice(0, input.length - doc.body.length)), input.slice(0, 80));
    const all = lines(input);
    let at = 0;
    for (const line of out === '' ? [] : lines(out)) {
      while (at < all.length && all[at] !== line) at += 1;
      assert.ok(at < all.length, `${JSON.stringify(line)} is not an input line in order`);
      at += 1;
    }
    assert.equal(strip(out), out);
  }
});

const A_IN = '---\nstatus: merged\n---\nk\n\n## PR summary\np\n';
const C_IN = '---\nstatus: merged\n---\nk\n\n## Attempt evidence\né';
const KEPT = '---\nstatus: merged\n---\nk\n';
const TODO = '---\nstatus: todo\n---\n## PR summary\np\n';

/** A git repository with the cards of acceptance 5 under `cards` and `archive`; `config` is the text of aidlc.config.json. */
function fixture(cards: string, archive: string, config?: string): { repo: string; run: (...args: string[]) => SpawnSyncReturns<string>; files: () => Record<string, string> } {
  const repo = path.join(tmpDir('strip-run-records-'), 'repo');
  const files: Record<string, string> = {
    [`${cards}/A.md`]: A_IN, [`${cards}/B.md`]: TODO, [`${archive}/C.md`]: C_IN, 'docs/D.md': A_IN, [`${cards}/E.txt`]: A_IN,
    ...(config === undefined ? {} : { 'aidlc.config.json': config, 'specs/tasks/G.md': A_IN, 'specs/archive/tasks/H.md': A_IN }),
  };
  for (const [f, text] of Object.entries(files)) { mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); writeFileSync(path.join(repo, f), text); }
  for (const args of [['init', '-q'], ['add', '-A'], ['commit', '-q', '-m', 'cards']]) git(repo, args);
  writeFileSync(path.join(repo, cards, 'F.md'), A_IN);
  const read = (): Record<string, string> => Object.fromEntries(readdirSync(repo, { recursive: true, encoding: 'utf8' }).filter((f) => !f.startsWith('.git') && f.includes('.')).map((f) => [f.replaceAll('\\', '/'), readFileSync(path.join(repo, f), 'utf8')]));
  const run = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: path.join(repo, 'docs'), encoding: 'utf8', windowsHide: true });
  return { repo, run, files: read };
}

test('acceptance 5: the script counts the tracked cards of both card directories, and writes only with --write [R6] [R7]', async () => {
  await load();
  for (const [cards, archive, config] of [['specs/tasks', 'specs/archive/tasks', undefined], ['my cards/tasks', 'old cards', '{"cardsDir": "my cards/tasks", "archiveDir": "old cards"}']] as const) {
    const fx = fixture(cards, archive, config);
    const before = fx.files();
    const dry = fx.run();
    assert.deepEqual([dry.status, dry.stdout], [0, '{"cards":3,"changed":2,"lines":6,"bytes":40,"written":false}\n'], dry.stderr);
    assert.deepEqual(fx.files(), before);
    assert.equal(fx.run('--write').stdout, '{"cards":3,"changed":2,"lines":6,"bytes":40,"written":true}\n');
    assert.deepEqual(fx.files(), { ...before, [`${cards}/A.md`]: KEPT, [`${archive}/C.md`]: KEPT });
    assert.equal(fx.run('--write').stdout, '{"cards":3,"changed":0,"lines":0,"bytes":0,"written":true}\n');
  }
});

test('acceptance 6: a refusal prints one line on standard error, nothing on standard output, writes nothing and exits 2 [R8]', async () => {
  await load();
  const fx = fixture('specs/tasks', 'specs/archive/tasks');
  const card = path.join(fx.repo, 'specs', 'tasks', 'A.md');
  const outside = tmpDir('strip-run-records-');
  const refuses = (cwd: string, args: string[], name: string, environment: NodeJS.ProcessEnv = process.env): void => {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8', windowsHide: true, env: environment });
    assert.deepEqual([r.status, r.stdout], [2, ''], `${name}: ${r.stderr}`);
    assert.match(r.stderr, /^strip-run-records:[^\r\n]*\n$/, name);
    assert.equal(readFileSync(card, 'utf8'), A_IN, name);
  };
  refuses(outside, ['--write'], 'outside a work tree', { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(outside) });
  refuses(fx.repo, ['--all'], '--all');
  refuses(fx.repo, ['--write', '--write'], '--write --write');
  refuses(fx.repo, ['--write\nx'], 'a line break');
  refuses(fx.repo, ['--write'], 'git cannot start', { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH')), PATH: outside });
  refuses(fx.repo, ['--write'], 'rev-parse fails', { ...process.env, GIT_DIR: path.join(outside, 'none') });
  const index = path.join(fx.repo, '.git', 'index'), saved = readFileSync(index);
  writeFileSync(index, 'garbage garbage garbage garbage garbage');
  refuses(fx.repo, ['--write'], 'ls-files fails with two lines of diagnostics');
  writeFileSync(index, saved);
  writeFileSync(path.join(fx.repo, 'aidlc.config.json'), '{');
  refuses(fx.repo, ['--write'], 'a configuration that is not JSON');
  writeFileSync(path.join(fx.repo, 'aidlc.config.json'), '{}');
  assert.equal(fx.run('--write').status, 0);
});

test('T0-MARKDOWN-CONTAINER-FENCES acceptance 3: a fence in a list item or block quote starts and ends no section and ends with its container; a heading in one ends a section [R1] [R2] [R3] [R5]', async () => {
  await check([
    ['a fence in a list item ends no section', `${M}## PR summary\n- ~~~md\n  ## Closure\n  ~~~\np\n## Closure\nc\n`, CLOSURE],
    ['a fence in a block quote ends no section', `${M}## PR summary\n> ~~~md\n> ## Closure\n> ~~~\np\n## Closure\nc\n`, CLOSURE],
    ['a fence in the parent item after the child ends', `${M}## PR summary\n1. a\n   1. b\n\n    ~~~\n   ## Closure\n   ~~~\np\n## Closure\nc\n`, CLOSURE],
    ['the closing line of a fence in a list item opens no fence', `${M}k\n- ~~~\n  x\n  ~~~\n## PR summary\np\n`, `${M}k\n- ~~~\n  x\n  ~~~\n`],
    ['a fence ends with its list item', `${M}k\n- ~~~\n  x\n## PR summary\np\n`, `${M}k\n- ~~~\n  x\n`],
    ['a heading in a list item or a block quote ends a section', `${M}## PR summary\np\n- ## Closure\nc\n## Attempt evidence\na\n> # Note\nn\n`, `${M}- ## Closure\nc\n> # Note\nn\n`],
  ]);
});

test('T0-RUN-RECORDS-MODULE acceptance 1: the script exports the function of src/artifacts/run-records.ts and holds no copy of it [R1] [R2]', async () => {
  const moved = ((await import(pathToFileURL(path.join(ROOT, 'src', 'artifacts', 'run-records.ts')).href)) as { stripRunRecords: unknown }).stripRunRecords;
  assert.equal(await load(), moved);
  const text = readFileSync(SCRIPT, 'utf8');
  assert.ok(!text.includes('function stripRunRecords') && !text.includes('splitFrontMatter'), 'the script holds its own copy');
});

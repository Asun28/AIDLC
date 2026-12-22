import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';
import { loadCardRegistry, renderCard, validateRegistry } from '../../src/artifacts/card.ts';
import { ProjectConfig } from '../../src/config.ts';

// T0-VALIDATE-ONE-CARD: `cards validate --card <id>` fails for an id no card has (R1, R5); for an id a card or an
// archived card has, and with no `--card`, it prints and exits as before (R2).

const VALID = 'T0-ONE-VALID';
const ARCHIVED = 'T0-ONE-ARCHIVED';
const MISSING = 'T0-NOPE';

function cardText(id: string): string {
  return renderCard({ id, title: `card ${id}`, allowPaths: [`src/${id.toLowerCase()}.ts`], dodCommand: `node --test tests/${id.toLowerCase()}.test.ts`, acceptance: [`1. ${id} holds. [dod arm 1]`], deliverable: id });
}

function repository(options: { broken?: boolean } = {}): { repo: string; env: NodeJS.ProcessEnv } {
  const repo = realpathSync(tmpDir('aidlc-validate-one-'));
  const init = spawnSync('git', ['init', '-q'], { cwd: repo, encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  const config = ProjectConfig.parse({});
  mkdirSync(path.join(repo, config.cardsDir), { recursive: true });
  mkdirSync(path.join(repo, config.archiveDir), { recursive: true });
  writeFileSync(path.join(repo, config.cardsDir, `${VALID}.md`), cardText(VALID));
  writeFileSync(path.join(repo, config.archiveDir, `${ARCHIVED}.md`), cardText(ARCHIVED));
  if (options.broken) writeFileSync(path.join(repo, config.cardsDir, 'T0-ONE-BROKEN.md'), 'this file has no front matter\n');
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: tmpDir('aidlc-validate-one-state-'), AIDLC_SESSION: 'validate-one-session' };
  delete env['AIDLC_ENTRY_DEBUG'];
  delete env['AIDLC_RUN_NO_SHIP'];
  return { repo, env };
}

interface Report { ok: boolean; cards: number; blocking: string[]; errors: string[]; findings: Record<string, unknown> }

/** The JSON and text output of the whole registry, or of one id it has, computed from `validateRegistry` as the command reports it. */
function fromRegistry(repo: string, id?: string): { json: Report; text: string } {
  const config = ProjectConfig.parse({});
  const registry = loadCardRegistry(path.join(repo, config.cardsDir), path.join(repo, config.archiveDir));
  const entries = [...validateRegistry(registry, config.tierPaths).entries()].filter(([cardId]) => id === undefined || cardId === id);
  const blocking = entries.flatMap(([cardId, fs]) => fs.filter((f) => f.severity === 'block').map((f) => `${cardId}: ${f.sentinel} ${f.message}`));
  const errors = registry.errors.map((e) => `${path.basename(e.file)}: ${e.error} ${e.findings.map((f) => f.sentinel).join(' ')}`);
  const ok = blocking.length === 0 && errors.length === 0;
  const lines = [...entries.flatMap(([cardId, fs]) => fs.map((f) => `${f.severity === 'block' ? 'BLOCK' : 'warn '} ${cardId} ${f.sentinel} ${f.message}`)), ...errors.map((e) => `ERROR ${e}`), ok ? `check-cards: PASS (${entries.length} cards)` : 'check-cards: FAIL'];
  return { json: { ok, cards: entries.length, blocking, errors, findings: Object.fromEntries(entries) }, text: `${lines.join('\n')}\n` };
}

function registryErrors(repo: string): string[] {
  return fromRegistry(repo).json.errors;
}

test('acceptance 1: cards validate --card with an id no card has exits 1 with the CARD-NOT-FOUND refusal', async () => {
  const { repo, env } = repository();
  for (const id of [MISSING, '']) {
    const json = await runCliInProcess(['cards', 'validate', '--card', id], { cwd: repo, env });
    assert.equal(json.status, 1, `--card '${id}': ${json.stdout}${json.stderr}`);
    assert.deepEqual(JSON.parse(json.stdout), { ok: false, cards: 0, blocking: [`${id}: [CARD-NOT-FOUND] no card has this id`], errors: [], findings: {} }, `--card '${id}'`);
    const text = await runCliInProcess(['--no-json', 'cards', 'validate', '--card', id], { cwd: repo, env });
    assert.equal(text.status, 1, `--no-json --card '${id}'`);
    assert.deepEqual(text.stdout.split('\n').filter(Boolean), [`BLOCK ${id} [CARD-NOT-FOUND] no card has this id`, 'check-cards: FAIL'], `--no-json --card '${id}'`);
  }
});

test('acceptance 2: an id a card or an archived card has, and no --card, print what validateRegistry gives', async () => {
  const { repo, env } = repository();
  const cases: Array<{ argv: string[]; id?: string; cards: number }> = [
    { argv: ['--card', VALID], id: VALID, cards: 1 },
    { argv: ['--card', ARCHIVED], id: ARCHIVED, cards: 1 },
    { argv: [], cards: 2 },
  ];
  for (const { argv, id, cards } of cases) {
    const expected = fromRegistry(repo, id);
    assert.equal(expected.json.cards, cards, argv.join(' '));
    const json = await runCliInProcess(['cards', 'validate', ...argv], { cwd: repo, env });
    assert.equal(json.status, expected.json.ok ? 0 : 1, argv.join(' '));
    assert.deepEqual(JSON.parse(json.stdout), expected.json, argv.join(' '));
    const text = await runCliInProcess(['--no-json', 'cards', 'validate', ...argv], { cwd: repo, env });
    assert.equal(text.stdout, expected.text, `--no-json ${argv.join(' ')}`);
  }
  const valid = await runCliInProcess(['cards', 'validate', '--card', VALID], { cwd: repo, env });
  assert.equal(valid.status, 0);
  // Issue 1234: a literal expectation catches a change to the registry code that the comparison above shares.
  const archived = await runCliInProcess(['cards', 'validate', '--card', ARCHIVED], { cwd: repo, env });
  assert.equal(archived.status, 0, archived.stdout);
  assert.deepEqual(JSON.parse(archived.stdout), { ok: true, cards: 1, blocking: [], errors: [], findings: { 'T0-ONE-ARCHIVED': [] } });
});

test('acceptance 2: a registry parse error is printed and fails the valid id, a missing id and the whole registry', async () => {
  const { repo, env } = repository({ broken: true });
  const errors = registryErrors(repo);
  assert.equal(errors.length, 1);
  assert.deepEqual(errors, ['T0-ONE-BROKEN.md: no front matter [CARD-FM-MISSING]']);
  for (const argv of [['--card', VALID], [], ['--card', MISSING]]) {
    const json = await runCliInProcess(['cards', 'validate', ...argv], { cwd: repo, env });
    assert.equal(json.status, 1, argv.join(' '));
    const report = JSON.parse(json.stdout) as Report;
    if (argv[1] === MISSING) assert.deepEqual(report, { ok: false, cards: 0, blocking: [`${MISSING}: [CARD-NOT-FOUND] no card has this id`], errors, findings: {} });
    else assert.deepEqual(report, fromRegistry(repo, argv[1]).json, argv.join(' '));
    const text = await runCliInProcess(['--no-json', 'cards', 'validate', ...argv], { cwd: repo, env });
    assert.equal(text.status, 1, `--no-json ${argv.join(' ')}`);
    for (const e of errors) assert.ok(text.stdout.split('\n').includes(`ERROR ${e}`), `--no-json ${argv.join(' ')}: ${text.stdout}`);
  }
});

// T0-CARDS-VALIDATE-WORKTREE: `--worktree` reads and names the checkout it runs in (R1, R2); without it, main as before (R3).

const WT_CARD = 'T0-A';
const CONFIG = ProjectConfig.parse({});

/**
 * A repository with one commit holding card T0-A, and a linked worktree whose copy of T0-A has a no-op `dod_command`.
 * `cli` runs one call and asserts that `git status --porcelain` of each checkout prints after it what it printed before (acceptance 3).
 */
function linkedWorktree(): { main: string; worktree: string; cli: (argv: string[], cwd: string) => ReturnType<typeof runCliInProcess> } {
  const { repo: main, env } = repository();
  const run = (cwd: string, args: string[]): void => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  };
  writeFileSync(path.join(main, CONFIG.cardsDir, `${WT_CARD}.md`), cardText(WT_CARD));
  const worktree = realpathSync.native(tmpDir('aidlc-validate-wt-'));
  for (const args of [['add', '-A'], ['commit', '-q', '-m', 'cards'], ['worktree', 'add', '-q', '-b', 'side', worktree]]) run(main, args);
  writeFileSync(path.join(worktree, CONFIG.cardsDir, `${WT_CARD}.md`), renderCard({ id: WT_CARD, title: `card ${WT_CARD}`, allowPaths: ['src/t0-a.ts'], dodCommand: 'echo', acceptance: [`1. ${WT_CARD} holds. [dod arm 1]`], deliverable: WT_CARD }));
  const roots = [realpathSync.native(main), worktree];
  const status = (): string[] => roots.map((cwd) => {
    const s = spawnSync('git', ['status', '--porcelain'], { cwd, encoding: 'utf8' });
    assert.equal(s.status, 0, s.stderr);
    return s.stdout;
  });
  const cli = async (argv: string[], cwd: string): ReturnType<typeof runCliInProcess> => {
    const before = status();
    const r = await runCliInProcess(argv, { cwd, env });
    assert.deepEqual(status(), before, `git status of each checkout after ${argv.join(' ')} in ${cwd}`);
    return r;
  };
  return { main: roots[0]!, worktree, cli };
}

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the worktree, cards validate reads the main checkout and exits 0 [R3]', async () => {
  const { worktree, cli } = linkedWorktree();
  const r = await cli(['cards', 'validate'], worktree);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal('checkout' in JSON.parse(r.stdout), false, r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the worktree, cards validate --worktree exits 1 with the CARD-DOD-NOOP block of T0-A [R1]', async () => {
  const { worktree, cli } = linkedWorktree();
  const r = await cli(['cards', 'validate', '--worktree'], worktree);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok((JSON.parse(r.stdout) as Report).blocking.includes(`${WT_CARD}: [CARD-DOD-NOOP] dod_command is a no-op`), r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the main checkout, cards validate exits 0 [R3]', async () => {
  const { main, cli } = linkedWorktree();
  const r = await cli(['cards', 'validate'], main);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the main checkout, cards validate --worktree exits 0 [R1]', async () => {
  const { main, cli } = linkedWorktree();
  const r = await cli(['cards', 'validate', '--worktree'], main);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: the JSON of --worktree holds checkout, the worktree root [R2]', async () => {
  const { worktree, cli } = linkedWorktree();
  const r = await cli(['cards', 'validate', '--worktree'], worktree);
  assert.equal((JSON.parse(r.stdout) as { checkout?: string }).checkout, worktree, r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: the text of --worktree begins with the line checkout: <worktree root> [R2]', async () => {
  const { worktree, cli } = linkedWorktree();
  const r = await cli(['--no-json', 'cards', 'validate', '--worktree'], worktree);
  assert.equal(r.stdout.split('\n')[0], `checkout: ${worktree}`, r.stdout);
  const plain = await cli(['--no-json', 'cards', 'validate'], worktree);
  assert.equal(plain.stdout.includes('checkout:'), false, plain.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: a card file only the worktree has is counted in cards [R1]', async () => {
  const { worktree, cli } = linkedWorktree();
  writeFileSync(path.join(worktree, CONFIG.cardsDir, 'T0-WT-ONLY.md'), cardText('T0-WT-ONLY'));
  const r = await cli(['cards', 'validate', '--worktree'], worktree);
  const report = JSON.parse(r.stdout) as Report;
  assert.equal(report.cards, 4, r.stdout);
  assert.ok('T0-WT-ONLY' in report.findings, r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: --card with an id only the main checkout has gives CARD-NOT-FOUND and exit 1 [R2]', async () => {
  const { main, worktree, cli } = linkedWorktree();
  writeFileSync(path.join(main, CONFIG.cardsDir, 'T0-MAIN-ONLY.md'), cardText('T0-MAIN-ONLY'));
  const r = await cli(['cards', 'validate', '--worktree', '--card', 'T0-MAIN-ONLY'], worktree);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { ok: false, cards: 0, blocking: ['T0-MAIN-ONLY: [CARD-NOT-FOUND] no card has this id'], errors: [], findings: {}, checkout: worktree });
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: depends_on naming a card of the worktree archive gets no CARD-REF-DANGLING [R1]', async () => {
  const { worktree, cli } = linkedWorktree();
  writeFileSync(path.join(worktree, CONFIG.archiveDir, 'T0-WT-ARCHIVED.md'), cardText('T0-WT-ARCHIVED'));
  writeFileSync(path.join(worktree, CONFIG.cardsDir, 'T0-WT-DEP.md'), renderCard({ id: 'T0-WT-DEP', title: 'card T0-WT-DEP', allowPaths: ['src/t0-wt-dep.ts'], dodCommand: 'node --test tests/t0-wt-dep.test.ts', acceptance: ['1. T0-WT-DEP holds. [dod arm 1]'], deliverable: 'T0-WT-DEP', dependsOn: ['T0-WT-ARCHIVED'] }));
  const r = await cli(['cards', 'validate', '--worktree', '--card', 'T0-WT-DEP'], worktree);
  // An absent T0-WT-DEP leaves `undefined`, not [], so this also proves the card was read.
  assert.deepEqual((JSON.parse(r.stdout) as { findings: Record<string, Array<{ sentinel: string }>> }).findings['T0-WT-DEP']?.filter((f) => f.sentinel === '[CARD-REF-DANGLING]'), [], r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: a card file of the worktree that does not parse is a registry error and exit 1 [R2]', async () => {
  const { worktree, cli } = linkedWorktree();
  writeFileSync(path.join(worktree, CONFIG.cardsDir, 'T0-WT-BROKEN.md'), 'this file has no front matter\n');
  const r = await cli(['cards', 'validate', '--worktree', '--card', 'T0-ONE-VALID'], worktree);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual((JSON.parse(r.stdout) as Report).errors.map((e) => e.split(': ')[0]), ['T0-WT-BROKEN.md'], r.stdout);
});

test('T0-CARD-SIZE-PATHS acceptance 3: cards validate reads codePaths of aidlc.config.json for [CARD-SIZE]', async () => {
  const { repo, env } = repository();
  const id = 'T0-ONE-ANDROID';
  writeFileSync(path.join(repo, ProjectConfig.parse({}).cardsDir, `${id}.md`), renderCard({ id, title: `card ${id}`, allowPaths: ['android/app/Foo.kt'], budget: 151, dodCommand: 'node --test tests/foo.test.ts', acceptance: ['1. Foo holds. [dod arm 1]'], deliverable: 'foo' }));
  const sized = async () => (JSON.parse((await runCliInProcess(['cards', 'validate', '--card', id], { cwd: repo, env })).stdout) as Report).blocking.filter((b) => b.includes('[CARD-SIZE]'));
  assert.deepEqual(await sized(), [], 'no codePaths key: android/ is not a code path');
  writeFileSync(path.join(repo, 'aidlc.config.json'), JSON.stringify({ codePaths: ['android/'] }));
  const blocking = await sized();
  assert.equal(blocking.length, 1, blocking.join('\n'));
  assert.ok(blocking[0]!.startsWith(`${id}: [CARD-SIZE] budget 151 is over 150 on a card that changes android/:`), blocking[0]);
  const doctor = await runCliInProcess(['doctor'], { cwd: repo, env });
  assert.equal((JSON.parse(doctor.stdout) as { cards: string }).cards, '3 cards, 0 unparseable, 1 blocking findings', doctor.stdout);
});

test('T0-CARD-WORD-REPORT acceptance 2: --report adds one row per selected active card and keeps the rest of the output [R3] [R4]', async () => {
  const { repo, env } = repository({ broken: true });
  const words = (id: string, status: string, extra = '') => `---\nid: ${id}\nstatus: ${status}\nallow_paths:\n  - src/w.ts\ndod_command: node --test w.test.ts\nrequirements:\n  - R1. The w shall count.\nacceptance:\n  - 1. It counts. [R1]\n${extra}---\nFour words of body.\n`;
  for (const [id, status, extra] of [['T0-ONE-WORDS', 'todo'], ['T0-ONE-MERGED', 'merged'], ['T0-ONE-OLD', 'todo', 'superseded_by: T0-ONE-WORDS\n']]) writeFileSync(path.join(repo, CONFIG.cardsDir, `${id}.md`), words(id!, status!, extra));
  const row = { id: 'T0-ONE-WORDS', requirementsAcceptance: 13, other: 15, total: 30, requirementItems: 1, acceptanceItems: 1, items: 2, sentences: 1, sentencesOver25: 0, shareOver25: 0 };
  for (const [argv, rows] of [[[], [VALID, row.id]], [['--card', row.id], [row.id]], [['--card', 'T0-ONE-MERGED'], []], [['--card', ARCHIVED], []], [['--card', MISSING], []]] as Array<[string[], string[]]>) {
    const plain = await runCliInProcess(['cards', 'validate', ...argv], { cwd: repo, env });
    const r = await runCliInProcess(['cards', 'validate', '--report', ...argv], { cwd: repo, env });
    assert.deepEqual([r.status, r.stderr], [plain.status, plain.stderr], argv.join(' '));
    const { report, ...rest } = JSON.parse(r.stdout) as { report: Array<{ id: string }> };
    assert.deepEqual([rest, report.map((x) => x.id)], [JSON.parse(plain.stdout), rows], argv.join(' '));
    if (rows.includes(row.id)) assert.deepEqual(report.find((x) => x.id === row.id), row);
  }
  const text = (await runCliInProcess(['--no-json', 'cards', 'validate', '--card', row.id], { cwd: repo, env })).stdout.split('\n');
  const reported = await runCliInProcess(['--no-json', 'cards', 'validate', '--report', '--card', row.id], { cwd: repo, env });
  assert.deepEqual(reported.stdout.split('\n'), [...text.slice(0, -2), `words ${row.id} requirements+acceptance ${row.requirementsAcceptance} other ${row.other} total ${row.total} items 1+1=2 sentences-over-25 0/1`, ...text.slice(-2)]);
});

test('T0-CARD-SIZE-ADVISORY acceptance 1: --report gives each active T0 card over 500 words or with a named level-two heading one advisory with every reason [R1] [R2] [R3] [R4] [R5]', async () => {
  const { repo, env } = repository();
  for (const [id, status, body, filler] of [['T0-ADV-AT', 'todo', '', 487], ['T0-ADV-FENCE', 'todo', '~~~md\n- ~~~\n## Design\n~~~\n## Mutants', 0], ['T0-ADV-OVER', 'todo', '## Mutants\n## Draft evidence\n## Design', 481], ['T0-ADV-SHORT', 'todo', '## Size estimate\n```\n## Draft evidence\n```\n### Design\n## Shared hunks\n## mutants', 0], ['T1-ADV', 'todo', '## Design', 600], ['T0-ADV-MERGED', 'merged', '## Design', 600]] as const) {
    writeFileSync(path.join(repo, CONFIG.cardsDir, `${id}.md`), `---\nid: ${id}\nstatus: ${status}\nallow_paths:\n  - src/w.ts\ndod_command: node --test w.test.ts\n---\n${body}\n${'w '.repeat(filler)}`);
  }
  const plain = await runCliInProcess(['cards', 'validate'], { cwd: repo, env });
  const r = await runCliInProcess(['cards', 'validate', '--report'], { cwd: repo, env });
  const { report, ...rest } = JSON.parse(r.stdout) as { report: Array<{ id: string; total: number; advisory?: string[] }> };
  assert.deepEqual([r.status, r.stderr, rest], [plain.status, plain.stderr, JSON.parse(plain.stdout)]);
  const over = ['words 501 > 500', '## Design', '## Mutants', '## Draft evidence'];
  assert.deepEqual(report.map((x) => [x.id, x.id === 'T0-ADV-AT' ? x.total : x.advisory]), [['T0-ADV-AT', 500], ['T0-ADV-FENCE', ['## Mutants']], ['T0-ADV-OVER', over], ['T0-ADV-SHORT', ['## Size estimate', '## Shared hunks']], [VALID, undefined], ['T1-ADV', undefined]]);
  const text = await runCliInProcess(['--no-json', 'cards', 'validate'], { cwd: repo, env });
  const lines = (await runCliInProcess(['--no-json', 'cards', 'validate', '--report'], { cwd: repo, env })).stdout.split('\n');
  assert.equal(lines.filter((l) => !/^(words|advisory) /.test(l)).join('\n'), text.stdout);
  assert.deepEqual(lines.filter((l) => /^(words|advisory) /.test(l)).map((l) => (l.startsWith('words') ? l.split(' ', 2).join(' ') : l)), ['words T0-ADV-AT', 'words T0-ADV-FENCE', 'advisory T0-ADV-FENCE ## Mutants', 'words T0-ADV-OVER', `advisory T0-ADV-OVER ${over.join('; ')}`, 'words T0-ADV-SHORT', 'advisory T0-ADV-SHORT ## Size estimate; ## Shared hunks', `words ${VALID}`, 'words T1-ADV']);
});

/** The advisory of each body, each written as the whole body of a todo `T0-` card with no other reason. */
const advisories = async (prefix: string, bodies: string[]): Promise<Array<[string, string[] | undefined]>> => {
  const { repo, env } = repository();
  const ids = bodies.map((_, i) => `T0-${prefix}-${String(i + 1).padStart(2, '0')}`);
  bodies.forEach((body, i) => writeFileSync(path.join(repo, CONFIG.cardsDir, `${ids[i]}.md`), `---\nid: ${ids[i]}\nstatus: todo\nallow_paths:\n  - src/w.ts\ndod_command: node --test w.test.ts\n---\n${body}\n`));
  const { report } = JSON.parse((await runCliInProcess(['cards', 'validate', '--report'], { cwd: repo, env })).stdout) as { report: Array<{ id: string; advisory?: string[] }> };
  return report.filter((x) => ids.includes(x.id)).map((x) => [x.id, x.advisory]);
};

test('T0-MARKDOWN-CONTAINER-FENCES acceptance 1: each body of issue 1418 gives the advisory only `## Mutants` [R1] [R2] [R3]', async () => {
  const bodies = ['- ~~~md\n  ## Design\n  ~~~\n\n## Mutants', '~~~md\n- ~~~\n## Design\n~~~\n## Mutants', '- - ~~~md\n    ## Design\n    ~~~\n\n## Mutants', '    - ~~~md\n\n## Mutants',
    '-     ~~~md\n\n## Mutants', '- ~~~md\n  ## Design\n\n## Mutants', '1. parent\n   1. child\n\n    ~~~\n   ## Design\n   ~~~\n\n## Mutants', '-\t~~~md\n    ## Design\n    ~~~\n\n    ## Mutants'];
  assert.deepEqual(await advisories('MC', bodies), bodies.map((_, i) => [`T0-MC-0${i + 1}`, ['## Mutants']]));
});

test('T0-MARKDOWN-CONTAINER-FENCES acceptance 2: block quote and mixed forms give only `## Mutants`, and a heading line after a marker gives no reason [R1] [R2] [R3] [R4]', async () => {
  const bodies = ['> ~~~md\n> ## Design\n> ~~~\n\n## Mutants', '> - ```md\n>   ## Design\n>   ```\n\n## Mutants', '- > ~~~md\n  > ## Design\n  > ~~~\n## Mutants', '~~~md\n> ~~~\n## Design\n~~~\n## Mutants',
    '>\t~~~md\n>\t## Design\n## Mutants', '- ## Design\n> ## Size estimate\n## Mutants'];
  assert.deepEqual(await advisories('MQ', bodies), bodies.map((_, i) => [`T0-MQ-0${i + 1}`, ['## Mutants']]));
});

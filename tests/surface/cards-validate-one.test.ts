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
});

test('acceptance 2: a registry parse error is printed and fails the valid id, a missing id and the whole registry', async () => {
  const { repo, env } = repository({ broken: true });
  const errors = registryErrors(repo);
  assert.equal(errors.length, 1);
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

// T0-CARDS-VALIDATE-WORKTREE: `cards validate --worktree` reads the cards of the checkout it runs in and names it (R1, R2);
// without the option the command reads the main checkout as before (R3).

const WT_CARD = 'T0-A';

/** A repository with one commit holding card T0-A, and a linked worktree whose copy of T0-A has a no-op `dod_command`. */
function linkedWorktree(): { main: string; worktree: string; env: NodeJS.ProcessEnv } {
  const { repo: main, env } = repository();
  const run = (cwd: string, args: string[]): void => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  };
  const config = ProjectConfig.parse({});
  writeFileSync(path.join(main, config.cardsDir, `${WT_CARD}.md`), cardText(WT_CARD));
  run(main, ['add', '-A']);
  run(main, ['commit', '-q', '-m', 'cards']);
  const worktree = realpathSync.native(tmpDir('aidlc-validate-wt-'));
  run(main, ['worktree', 'add', '-q', '-b', 'side', worktree]);
  writeFileSync(path.join(worktree, config.cardsDir, `${WT_CARD}.md`), renderCard({ id: WT_CARD, title: `card ${WT_CARD}`, allowPaths: ['src/t0-a.ts'], dodCommand: 'echo', acceptance: [`1. ${WT_CARD} holds. [dod arm 1]`], deliverable: WT_CARD }));
  return { main: realpathSync.native(main), worktree, env };
}

const NOOP_BLOCK = `${WT_CARD}: [CARD-DOD-NOOP] dod_command is a no-op`;

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the worktree, cards validate reads the main checkout and exits 0 [R3]', async () => {
  const { worktree, env } = linkedWorktree();
  const r = await runCliInProcess(['cards', 'validate'], { cwd: worktree, env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal('checkout' in JSON.parse(r.stdout), false, r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the worktree, cards validate --worktree exits 1 with the CARD-DOD-NOOP block of T0-A [R1]', async () => {
  const { worktree, env } = linkedWorktree();
  const r = await runCliInProcess(['cards', 'validate', '--worktree'], { cwd: worktree, env });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok((JSON.parse(r.stdout) as Report).blocking.includes(NOOP_BLOCK), r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the main checkout, cards validate exits 0 [R3]', async () => {
  const { main, env } = linkedWorktree();
  const r = await runCliInProcess(['cards', 'validate'], { cwd: main, env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 1: from the main checkout, cards validate --worktree exits 0 [R1]', async () => {
  const { main, env } = linkedWorktree();
  const r = await runCliInProcess(['cards', 'validate', '--worktree'], { cwd: main, env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: the JSON of --worktree holds checkout, the worktree root [R2]', async () => {
  const { worktree, env } = linkedWorktree();
  const r = await runCliInProcess(['cards', 'validate', '--worktree'], { cwd: worktree, env });
  assert.equal((JSON.parse(r.stdout) as { checkout?: string }).checkout, worktree, r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: the text of --worktree begins with the line checkout: <worktree root> [R2]', async () => {
  const { worktree, env } = linkedWorktree();
  const r = await runCliInProcess(['--no-json', 'cards', 'validate', '--worktree'], { cwd: worktree, env });
  assert.equal(r.stdout.split('\n')[0], `checkout: ${worktree}`, r.stdout);
  const plain = await runCliInProcess(['--no-json', 'cards', 'validate'], { cwd: worktree, env });
  assert.equal(plain.stdout.includes('checkout:'), false, plain.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: a card file only the worktree has is counted in cards [R1]', async () => {
  const { worktree, env } = linkedWorktree();
  const config = ProjectConfig.parse({});
  writeFileSync(path.join(worktree, config.cardsDir, 'T0-WT-ONLY.md'), cardText('T0-WT-ONLY'));
  const r = await runCliInProcess(['cards', 'validate', '--worktree'], { cwd: worktree, env });
  const report = JSON.parse(r.stdout) as Report;
  assert.equal(report.cards, 4, r.stdout);
  assert.ok('T0-WT-ONLY' in report.findings, r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: --card with an id only the main checkout has gives CARD-NOT-FOUND and exit 1 [R2]', async () => {
  const { main, worktree, env } = linkedWorktree();
  const config = ProjectConfig.parse({});
  writeFileSync(path.join(main, config.cardsDir, 'T0-MAIN-ONLY.md'), cardText('T0-MAIN-ONLY'));
  const r = await runCliInProcess(['cards', 'validate', '--worktree', '--card', 'T0-MAIN-ONLY'], { cwd: worktree, env });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { ok: false, cards: 0, blocking: ['T0-MAIN-ONLY: [CARD-NOT-FOUND] no card has this id'], errors: [], findings: {}, checkout: worktree });
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: depends_on naming a card of the worktree archive gets no CARD-REF-DANGLING [R1]', async () => {
  const { worktree, env } = linkedWorktree();
  const config = ProjectConfig.parse({});
  writeFileSync(path.join(worktree, config.archiveDir, 'T0-WT-ARCHIVED.md'), cardText('T0-WT-ARCHIVED'));
  const dependent = renderCard({ id: 'T0-WT-DEP', title: 'card T0-WT-DEP', allowPaths: ['src/t0-wt-dep.ts'], dodCommand: 'node --test tests/t0-wt-dep.test.ts', acceptance: ['1. T0-WT-DEP holds. [dod arm 1]'], deliverable: 'T0-WT-DEP', dependsOn: ['T0-WT-ARCHIVED'] });
  writeFileSync(path.join(worktree, config.cardsDir, 'T0-WT-DEP.md'), dependent);
  const r = await runCliInProcess(['cards', 'validate', '--worktree', '--card', 'T0-WT-DEP'], { cwd: worktree, env });
  const report = JSON.parse(r.stdout) as { cards: number; findings: Record<string, Array<{ sentinel: string }>> };
  assert.equal(report.cards, 1, r.stdout);
  assert.deepEqual(report.findings['T0-WT-DEP']?.filter((f) => f.sentinel === '[CARD-REF-DANGLING]'), [], r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 2: a card file of the worktree that does not parse is a registry error and exit 1 [R2]', async () => {
  const { worktree, env } = linkedWorktree();
  const config = ProjectConfig.parse({});
  writeFileSync(path.join(worktree, config.cardsDir, 'T0-WT-BROKEN.md'), 'this file has no front matter\n');
  const r = await runCliInProcess(['cards', 'validate', '--worktree', '--card', 'T0-ONE-VALID'], { cwd: worktree, env });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const errors = (JSON.parse(r.stdout) as Report).errors;
  assert.equal(errors.length, 1, r.stdout);
  assert.ok(errors[0]?.startsWith('T0-WT-BROKEN.md: '), r.stdout);
});

test('T0-CARDS-VALIDATE-WORKTREE acceptance 3: git status of each checkout is the same after the calls as before [R1] [R3]', async () => {
  const { main, worktree, env } = linkedWorktree();
  const status = (cwd: string): string => spawnSync('git', ['status', '--porcelain'], { cwd, encoding: 'utf8' }).stdout;
  const before = [status(main), status(worktree)];
  for (const cwd of [main, worktree]) {
    for (const argv of [[], ['--worktree'], ['--worktree', '--card', WT_CARD], ['--worktree', '--card', 'T0-NOPE']]) {
      await runCliInProcess(['cards', 'validate', ...argv], { cwd, env });
      await runCliInProcess(['--no-json', 'cards', 'validate', ...argv], { cwd, env });
    }
  }
  assert.deepEqual([status(main), status(worktree)], before);
});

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

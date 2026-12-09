import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';
import { makeFixture, writeCard } from '../scenarios/_harness.ts';
import { loadCardRegistry, renderCard, validateRegistry } from '../../src/artifacts/card.ts';

// T0-PLAN-REF-VALIDATE: validateRegistry reports [CARD-PLAN-REF] for a plan_ref the context pack refuses (R2, R3);
// `cards validate` and the goal controller pass the root and plansDir (R4).

const ID = 'T0-PLAN-REF';
const message = (ref: string, plansDir = 'plans') => `plan_ref ${ref} is not Markdown under plansDir (${plansDir}) or docs/plans, so the context pack refuses it; move the plan there or point plan_ref to a plan file there`;

function cardText(planRef?: string, extra = ''): string {
  const text = renderCard({ id: ID, title: 'plan ref', allowPaths: ['src/x.ts'], dodCommand: 'node --test tests/x.test.ts', acceptance: ['1. x holds. [dod arm 1]'], deliverable: 'x', ...(planRef === undefined ? {} : { planRef }) });
  // A status line replaces the rendered `status: todo`; any other line goes after dod_exit.
  return extra.startsWith('status:') ? text.replace(/^status: .*\n/m, extra) : text.replace('dod_exit: 0\n', `dod_exit: 0\n${extra}`);
}

/** The [CARD-PLAN-REF] findings of the card in a temporary registry; `archived` puts it in the archive directory. */
function planRefFindings(planRef: string | undefined, options: { extra?: string; plansDir?: string; archived?: boolean; setRef?: string } = {}) {
  const root = tmpDir('aidlc-plan-ref-');
  const cards = path.join(root, 'specs/tasks'), archive = path.join(root, 'specs/tasks/archive');
  mkdirSync(archive, { recursive: true });
  writeFileSync(path.join(options.archived ? archive : cards, `${ID}.md`), cardText(planRef, options.extra));
  const registry = loadCardRegistry(cards, archive);
  if (options.setRef !== undefined) registry.cards[0]!.card.plan_ref = options.setRef;
  return (validateRegistry(registry, {}, { root, plansDir: options.plansDir ?? 'plans' }).get(ID) ?? []).filter((f) => f.sentinel === '[CARD-PLAN-REF]');
}

test('acceptance 1: a plan_ref outside the plan sources blocks an active card with the R3 message', () => {
  for (const ref of ['specs/design.md', 'docs/TASK-BOARD.md#anchor', 'docs/adr/1.md', 'plans/notes.txt', 'plans-old/x.md', '../outside.md', 'docs/plans/../x.md']) {
    assert.deepEqual(planRefFindings(ref), [{ sentinel: '[CARD-PLAN-REF]', severity: 'block', message: message(ref) }], ref);
  }
  // A quoted value keeps its quotes in the card readers (non_goals), so validate reports the quoted value.
  assert.deepEqual(planRefFindings(undefined, { extra: 'plan_ref: "plans/a.md"\n' }), [{ sentinel: '[CARD-PLAN-REF]', severity: 'block', message: message('"plans/a.md"') }], 'quoted');
  assert.deepEqual(planRefFindings('specs/design.md', { extra: 'status: in-progress\n' }).map((f) => f.severity), ['block'], 'in-progress');
  assert.deepEqual(planRefFindings('../shared/a.md', { plansDir: '../shared' }).map((f) => f.severity), ['block'], 'plansDir outside the root');
  // Guard sweep rows: the parent of plansDir, and a plansDir on another drive (a relative path on POSIX), are outside it.
  assert.deepEqual(planRefFindings('x.md', { plansDir: 'x.md/plans' }).map((f) => f.severity), ['block'], 'the parent of plansDir');
  assert.deepEqual(planRefFindings('x.md', { plansDir: 'Q:/plans' }).map((f) => f.severity), ['block'], 'plansDir on another drive');
  assert.deepEqual(planRefFindings('specs/design.md', { plansDir: 'design' }).map((f) => f.message), [message('specs/design.md', 'design')]);
});

test('acceptance 2: plan sources pass; merged and superseded cards warn; an archived card has no finding', () => {
  for (const ref of ['plans/a.md', 'plans/sub/a.MD#section', 'docs/plans/a.md#x', undefined]) assert.deepEqual(planRefFindings(ref), [], String(ref));
  assert.deepEqual(planRefFindings('design/a.md', { plansDir: 'design' }), [], 'design/a.md with plansDir design');
  assert.deepEqual(planRefFindings('plans/a.md', { setRef: '#section' }), [], '#section');
  assert.deepEqual(planRefFindings('specs/design.md', { extra: 'status: merged\n' }).map((f) => f.severity), ['warn'], 'merged');
  assert.deepEqual(planRefFindings('specs/design.md', { extra: 'superseded_by: T0-OTHER\n' }).map((f) => f.severity), ['warn'], 'superseded');
  assert.deepEqual(planRefFindings('specs/design.md', { archived: true }), [], 'archived');
});

test('acceptance 3: cards validate --card blocks a plan_ref outside the configured plan sources', async () => {
  const repo = realpathSync(tmpDir('aidlc-plan-ref-cli-'));
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: repo }).status, 0);
  mkdirSync(path.join(repo, 'specs/tasks'), { recursive: true });
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: tmpDir('aidlc-plan-ref-state-'), AIDLC_SESSION: 'plan-ref-session' };
  delete env['AIDLC_ENTRY_DEBUG'];
  const validate = async (ref: string) => {
    writeFileSync(path.join(repo, 'specs/tasks', `${ID}.md`), cardText(ref));
    const r = await runCliInProcess(['cards', 'validate', '--card', ID], { cwd: repo, env });
    return { status: r.status, blocking: (JSON.parse(r.stdout) as { blocking: string[] }).blocking };
  };
  assert.deepEqual(await validate('specs/design.md'), { status: 1, blocking: [`${ID}: [CARD-PLAN-REF] ${message('specs/design.md')}`] });
  assert.deepEqual(await validate('plans/design.md'), { status: 0, blocking: [] });
  writeFileSync(path.join(repo, 'aidlc.config.json'), JSON.stringify({ plansDir: 'design' }));
  assert.deepEqual(await validate('plans/design.md'), { status: 1, blocking: [`${ID}: [CARD-PLAN-REF] ${message('plans/design.md', 'design')}`] });
});

test('acceptance 4: a goal whose card has a refused plan_ref stays in project-cards and names the finding', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T0-PACK', title: 'plan ref', planRef: 'specs/design.md' });
    const goal = fx.controller.createGoal({ text: 'implement T0-PACK', source: 'card', ref: 'T0-PACK', affectedSurfaces: [] }, { cards: ['T0-PACK'] });
    const { directive } = fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: ['T0-PACK'] } });
    for (const d of [directive, fx.controller.next(goal.id)]) {
      assert.equal(d.kind, 'project-cards');
      assert.ok(d.narration.startsWith('Projection invalid: T0-PACK: [CARD-PLAN-REF]'), d.narration);
    }
  } finally { fx.cleanup(); }
});

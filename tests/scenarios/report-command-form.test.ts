import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { driveCardToDone, makeFixture, writeCard } from './_harness.ts';

const TEXT = 'do T0-FORM';
const WINDOW = { ambitionExperiment: { from: '2026-09-10T00:00:00.000Z', until: '2026-09-12T00:00:00.000Z' } };

/** The arguments of the one `aidlc report` command that `text` names, a quoted word without its quotes. */
function named(text: string): string[] {
  const commands = [...text.matchAll(/`aidlc (report [^`]+)`/g)];
  assert.equal(commands.length, 1, text);
  return [...commands[0]![1]!.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]!);
}

/** A T0 goal for the card T0-FORM, and the CLI on its state folder; `refused` also checks that the goal record and its events stay. */
function rig(config: Record<string, unknown>) {
  const fx = makeFixture({ config });
  writeFileSync(path.join(fx.tmp, 'aidlc.config.json'), JSON.stringify({ cardsDir: 'specs/tasks', shipPath: 'dry-run', ...config }));
  writeCard(fx, { id: 'T0-FORM', title: 'form' });
  const { id } = fx.controller.createGoal({ text: TEXT, source: 'natural-language', explicitSize: 'T0', affectedSurfaces: [] }, { cards: ['T0-FORM'] });
  const cli = (argv: string[]) => runCliInProcess(argv, { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root } });
  const refused = async (argv: string[]): Promise<string> => {
    const [goal, events] = [fx.goal(id), fx.events(id).length];
    const r = await cli(argv);
    assert.deepEqual([r.status, fx.goal(id), fx.events(id).length], [1, goal, events], r.stderr);
    return r.stderr;
  };
  return { fx, id, cli, refused };
}

for (const [name, config] of [['a goal', {}], ['an enrolled goal', WINDOW]] as const) {
  test(`T0-REPORT-COMMAND-FORM acceptance 1: the project-cards narration of ${name} and the refusal without ids name the command that projects its cards [R1] [R3] [R5]`, async () => {
    const { fx, id, cli, refused } = rig(config);
    try {
      const command = named(fx.controller.next(id).narration);
      assert.deepEqual(command, ['report', '--goal', id, '--result', 'cards-projected', '--cards', 'T0-FORM', ...(config === WINDOW ? ['--assessment', '<file>'] : [])]);
      assert.deepEqual(named(await refused(['report', '--goal', id, '--result', 'cards-projected'])), command);
      const file = path.join(fx.tmp, 'assessment.json');
      writeFileSync(file, JSON.stringify({ binding: { goalId: id, generation: 0, revision: 0, requestHash: createHash('sha256').update(TEXT).digest('hex') }, outcome: 'o', types: [], noneReason: 'the card holds the whole outcome', targets: [], preserved: [{ requirement: TEXT, kept: 'the card' }] }));
      const r = await cli(command.map((word) => (word === '<file>' ? file : word)));
      assert.deepEqual([r.status, fx.events(id).filter((e) => e.type === 'CARDS_PROJECTED').length], [0, 1], r.stderr);
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-REPORT-COMMAND-FORM acceptance 2: the verify-arc narration names the arc-verified command, which is refused unchanged and accepted with a check result [R2] [R4] [R6]', async () => {
  const { fx, id, cli, refused } = rig({});
  try {
    fx.controller.report({ goalId: id, generation: 0, result: 'cards-projected', data: { cards: ['T0-FORM'] } });
    driveCardToDone(fx, id, 'T0-FORM');
    const command = named(fx.controller.next(id).narration);
    assert.deepEqual(command, ['report', '--goal', id, '--result', 'arc-verified', '--evidence', '']);
    // Windows PowerShell and npm's aidlc.cmd drop the empty last argument.
    assert.match(await refused(command.slice(0, -1)), /'--evidence <text>' argument missing/);
    await refused([...command, '--data', '{"evidence":"given in --data"}']);
    const refusal = await refused(command);
    assert.match(refusal, /arc-verified requires data\.evidence/);
    assert.deepEqual(named(refusal), command);
    const r = await cli([...command.slice(0, -1), 'npm run check: exit 0']);
    assert.deepEqual([r.status, fx.events(id).filter((e) => e.type === 'GOAL_STATE' && e.data['evidence'] === 'npm run check: exit 0').length], [0, 1], r.stderr);
    writeCard(fx, { id: 'T0-MERGED', title: 'merged' });
    const { id: other } = fx.controller.createGoal({ text: TEXT, source: 'natural-language', explicitSize: 'T0', affectedSurfaces: [] }, { cards: ['T0-MERGED'] });
    writeCard(fx, { id: 'T0-MERGED', title: 'merged', status: 'merged' });
    fx.controller.report({ goalId: other, generation: 0, result: 'cards-projected', data: { cards: ['T0-MERGED'] } });
    assert.equal((await cli(['report', '--goal', other, '--result', 'arc-verified', '--data', '{"evidence":"dod:ok"}'])).status, 0, 'the evidence of --data alone');
  } finally {
    fx.cleanup();
  }
});

test('T0-SHELL-SAFE-COMMANDS acceptance 2: card ids that a shell joined with a space are the same list, in a report and in a goal command [R4]', async () => {
  const commands = (id: string): string[][] => [['report', '--goal', id, '--result', 'cards-projected'], ['goal', 'amend', id, '--text', TEXT], ['goal', 'resume', id, '--text', TEXT], ['goal', 'repair', id], ['report', '--goal', id, '--result', 'arc-failed']];
  for (const list of ['T0-FORM,T0-FORM2,T0-FORM4', 'T0-FORM T0-FORM2 T0-FORM4', ' T0-FORM  ,  T0-FORM2  T0-FORM4 ']) {
    for (const n of [0, 1, 2, 3, 4]) {
      const { fx, id, cli } = rig({});
      try {
        for (const other of ['T0-FORM2', 'T0-FORM3', 'T0-FORM4']) writeCard(fx, { id: other, title: other });
        if (n === 2) assert.equal((await cli(['goal', 'cancel', id])).status, 0);
        if (n >= 3) {
          fx.controller.report({ goalId: id, generation: 0, result: 'cards-projected', data: { cards: ['T0-FORM'] } });
          driveCardToDone(fx, id, 'T0-FORM');
          fx.controller.next(id);
        }
        // A repair names new cards, which join the merged one.
        const r = await cli([...commands(id)[n]!, '--cards', n >= 3 ? list.replace('T0-FORM', 'T0-FORM3') : list]);
        assert.deepEqual([r.status, fx.goal(id).cards], [0, n >= 3 ? ['T0-FORM', 'T0-FORM3', 'T0-FORM2', 'T0-FORM4'] : ['T0-FORM', 'T0-FORM2', 'T0-FORM4']], `${n} ${JSON.stringify(list)}: ${r.stderr}`);
      } finally {
        fx.cleanup();
      }
    }
  }
});

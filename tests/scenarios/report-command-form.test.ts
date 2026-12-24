import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { toolStopNextAction } from '../../src/core/stop.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { driveCardToDone, goalForCards, makeFixture, writeCard } from './_harness.ts';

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

/** `goal amend` of a goal with the cards T0-FORM and T0-FORM2, or `goal resume` of the stopped one, with the `--replace` values given. */
function replaceRig(command: 'amend' | 'resume') {
  const r = rig({}), report = (result: 'cards-projected' | 'cancel', data: Record<string, unknown>) => r.fx.controller.report({ goalId: r.id, generation: 0, result, data });
  for (const other of ['T0-FORM2', 'T0-FORM3', 'T0-FORM4']) writeCard(r.fx, { id: other, title: other });
  report('cards-projected', { cards: ['T0-FORM', 'T0-FORM2'] });
  if (command === 'resume') report('cancel', { detail: 'x' });
  return { ...r, argv: (...values: string[]) => ['goal', command, r.id, ...(command === 'amend' ? ['--text', TEXT] : ['--reason', 'r']), ...values.flatMap((value) => ['--replace', value])] };
}

for (const command of ['amend', 'resume'] as const) {
  test(`T0-REPLACE-PAIR-FORM acceptance 1: goal ${command} reads --replace <old id>=<new id>, once for each pair, and a JSON map [R1] [R2]`, async () => {
    for (const [values, cards] of [[['T0-FORM=T0-FORM3'], ['T0-FORM3', 'T0-FORM2']], [['T0-FORM=T0-FORM3', 'T0-FORM2=T0-FORM4'], ['T0-FORM3', 'T0-FORM4']], [[' {"T0-FORM":"T0-FORM3", "T0-FORM2":"T0-FORM4"}'], ['T0-FORM3', 'T0-FORM4']], [['{}'], ['T0-FORM', 'T0-FORM2']]] as const) {
      const { fx, id, cli, argv } = replaceRig(command);
      try {
        const r = await cli(argv(...values));
        assert.deepEqual([r.status, fx.goal(id).cards, fx.goal(id).revision, fx.events(id).filter((e) => e.type === 'GOAL_REVISED').map((e) => e.data['revision'])], [0, cards, 1, [1]], `${values}: ${r.stderr}`);
      } finally {
        fx.cleanup();
      }
    }
  });
}

test('T0-REPLACE-PAIR-FORM acceptance 2: a map without its quotes, an old id given twice and any other text are refused by the option name, and nothing changes [R3] [R4]', async () => {
  for (const command of ['amend', 'resume'] as const) {
    const { fx, refused, argv } = replaceRig(command);
    try {
      // The first value is what Windows PowerShell leaves of the first map below, one pair whose new id is no card id.
      for (const values of [['{T0-FORM:T0-FORM3,T0-FORM2:T0-FORM4}'], ['{T0-FORM:T0-FORM3}'], [''], ['[]'], ['{"T0-FORM":["T0-FORM3"]}'], ['T0-FORM='], ['T0-FORM'], ['T0-FORM=T0-FORM3=T0-FORM4'], ['T0-FORM=<replacement>'], ['T0-FORM=T0-FORM3 T0-FORM2=T0-FORM4'],
        ['T0-FORM=T0-FORM4', 'T0-FORM=T0-FORM3'], ['{"T0-FORM":"T0-FORM4","T0-FORM":"T0-FORM3"}'], ['{"T0-FORM":"T0-FORM4"}', 'T0-FORM=T0-FORM3']]) assert.match(await refused(argv(...values)), /--replace takes <old id>=<new id>, once for each old id/, values.join(' '));
      if (command === 'resume') for (const to of ['T0-FORM3,T0-FORM2:T0-FORM4', 'a"b"\\']) assert.ok((await refused(argv(JSON.stringify({ 'T0-FORM': to })))).includes(`${to} is not in the registry`), to);
    } finally {
      fx.cleanup();
    }
  }
});

test('T0-REPLACE-PAIR-FORM acceptance 3: the command that a final tool stop names runs once the replacement id is filled in, and the refusal on a stopped goal names the pair form [R5]', async () => {
  const { fx, id, cli, refused } = replaceRig('resume');
  try {
    assert.match(await refused(['goal', 'amend', id, '--text', TEXT]), /goal resume \S+ --text "\.\.\." --replace <old id>=<new id>$/m);
    const command = toolStopNextAction(id, 'T0-FORM', 'c').split('`')[1]!;
    assert.equal(command, `aidlc goal resume ${id} --reason "..." --replace T0-FORM=<replacement>`);
    const r = await cli(command.replace('<replacement>', 'T0-FORM3').split(' ').slice(1));
    assert.deepEqual([r.status, fx.goal(id).cards], [0, ['T0-FORM3', 'T0-FORM2']], r.stderr);
  } finally {
    fx.cleanup();
  }
});

test('T0-PLAN-CHECKPOINT-COMMANDS acceptance 1: the plan checkpoint gives one whole command that approves and one that rejects, and each acts on its own goal only [R1] [R2]', async () => {
  const { fx, cli } = rig({});
  try {
    const goals = ['T2-FORM', 'T2-FORM2', 'T2-FORM3'].map((card) => (writeCard(fx, { id: card, title: card }), goalForCards(fx, [card], { size: 'T2' }).id));
    for (const [n, id] of goals.slice(0, 2).entries()) {
      const d = fx.controller.next(id);
      assert.ok(d.kind === 'checkpoint', d.kind);
      assert.deepEqual(d.responseRoute, [`aidlc report --goal ${id} --result approved --kind plan-checkpoint`, `aidlc report --goal ${id} --result rejected`]);
      const others = goals.filter((other) => other !== id).map(fx.goal);
      const r = await cli(d.responseRoute[n]!.split(' ').slice(1));
      const { stop, authorizations } = fx.goal(id);
      assert.deepEqual([r.status, authorizations.filter((a) => a.kind === 'plan-checkpoint').map((a) => a.goalRevision), stop?.reason === 'checkpoint'], [0, n === 0 ? [0] : [], n === 1], r.stderr);
      assert.deepEqual(goals.filter((other) => other !== id).map(fx.goal), others);
    }
  } finally {
    fx.cleanup();
  }
});

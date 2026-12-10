import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, T0, type Fixture } from './_harness.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import type { Goal } from '../../src/core/types.ts';

const TEXT = 'add a status page for the build queue';
const REFUSAL = 'plan-produced needs a valid ambition assessment (--assessment <file>; form in docs/OPERATIONS.md, Ambition assessment): ';
const window = { from: '2026-09-10T00:00:00.000Z', until: '2026-09-12T00:00:00.000Z' };
const sha = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
/** Runs `body` on a T1 goal in PLAN, created at the fixture clock under `config`. */
const withGoal = async (body: (fx: Fixture, goal: Goal) => unknown, config: Record<string, unknown> = { ambitionExperiment: window }) => {
  const fx = makeFixture({ config });
  try {
    const goal = fx.controller.createGoal({ text: TEXT, source: 'natural-language', affectedSurfaces: [], explicitSize: 'T1' }, { cards: [] });
    assert.equal(goal.state, 'PLAN');
    await body(fx, goal);
  } finally { fx.cleanup(); }
};
const valid = (goal: Goal, over: { revision?: number; text?: string } = {}) => ({
  binding: { goalId: goal.id, generation: goal.generation, revision: over.revision ?? goal.revision, requestHash: sha(over.text ?? TEXT) },
  outcome: 'the owner sees the build queue', types: [], noneReason: 'the request names its whole outcome', targets: [],
  preserved: [{ requirement: over.text ?? TEXT, kept: 'card T1-STATUS' }],
});
const target = (id: string) => ({ id, type: 'depth', rung: 1, aim: 'a', gap: 'g', rawInput: 'r', method: 'm', judge: { kind: 'test', inputs: 'i', procedure: 'p', pass: 'x' }, access: { available: true }, disposition: 'within-scope', acceptance: [] });
const report = (fx: Fixture, goal: Goal, data: Record<string, unknown>, generation = goal.generation) => fx.controller.report({ goalId: goal.id, generation, result: 'plan-produced', data: { planRef: 'plans/s.md', ...data } });
/** The report throws `message` and writes neither the goal record nor an event. */
const refused = (fx: Fixture, goal: Goal, data: Record<string, unknown>, message: RegExp, generation?: number) => {
  const record = fx.goal(goal.id), events = fx.events(goal.id).length;
  assert.throws(() => report(fx, goal, data, generation), message);
  assert.deepEqual(fx.goal(goal.id), record);
  assert.equal(fx.events(goal.id).length, events);
};
const invoked = (fx: Fixture, goal: Goal) => fx.events(goal.id).filter((e) => e.type === 'PLAN_INVOKED');
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const refusal = (problems: string) => new RegExp(`^Error: ${escape(REFUSAL)}${problems}`);
/** The CLI, run in a given directory of a git checkout at `fx.tmp` whose configuration holds the window; it reads its own clock, so the goal gets a deadline past any run. */
const cliFor = (fx: Fixture, goal: Goal) => {
  fx.controller.extendDeadline(goal.id, 'owner', '2099-01-01T00:00:00.000Z', 'the CLI clock');
  execFileSync('git', ['init', '-q', fx.tmp]);
  writeFileSync(path.join(fx.tmp, 'aidlc.config.json'), JSON.stringify({ cardsDir: 'specs/tasks', ambitionExperiment: window }));
  return (cwd: string, ...args: string[]) => runCliInProcess(args, { cwd, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root } });
};
test('T1-AMBITION-PLAN-REPORT acceptance 1: plan-produced of an enrolled goal without an assessment is refused with V1 and writes nothing [R3] [R4]', () =>
  withGoal((fx, goal) => refused(fx, goal, {}, refusal('V1 value'))));
test('T1-AMBITION-PLAN-REPORT acceptance 2: a valid assessment moves the goal to CARDS and PLAN_INVOKED holds it [R6]', () =>
  withGoal((fx, goal) => {
    const assessment = valid(goal);
    assert.equal(report(fx, goal, { assessment }).goal.state, 'CARDS');
    assert.deepEqual(invoked(fx, goal).map((e) => [e.data['planRef'], e.data['invocation'], e.data['assessment']]), [['plans/s.md', 1, assessment]]);
  }));
for (const [name, make, rule] of [
  ['revision plus 1', (g: Goal) => valid(g, { revision: g.revision + 1 }), 'V2 binding.revision'],
  ['the hash of another text', (g: Goal) => ({ ...valid(g), binding: { ...valid(g).binding, requestHash: sha('another text') } }), 'V2 binding.requestHash'],
  ['four targets', (g: Goal) => ({ ...valid(g), types: ['depth'], noneReason: undefined, targets: ['a', 'b', 'c', 'd'].map(target) }), 'V6 targets'],
] as const) {
  test(`T1-AMBITION-PLAN-REPORT acceptance 3: the valid assessment with ${name} is refused with ${rule} and writes nothing [R3] [R4]`, () =>
    withGoal((fx, goal) => refused(fx, goal, { assessment: JSON.parse(JSON.stringify(make(goal))) }, refusal(`.*${escape(rule)}`))));
}
test('T1-AMBITION-PLAN-REPORT acceptance 3: after aidlc goal amend the old assessment is refused with V2 and one bound to the new revision and text passes [R3] [R4]', () =>
  withGoal(async (fx, goal) => {
    const text = 'add a status page for the build queue and the deploy queue';
    const amended = await cliFor(fx, goal)(fx.tmp, 'goal', 'amend', goal.id, '--text', text);
    const revised = fx.goal(goal.id);
    assert.deepEqual([amended.status, revised.revision, revised.state], [0, goal.revision + 1, 'PLAN'], amended.stderr);
    refused(fx, revised, { assessment: valid(goal) }, refusal('V2 binding\\.revision; V2 binding\\.requestHash$'));
    assert.equal(report(fx, revised, { assessment: valid(revised, { text }) }).goal.state, 'CARDS');
  }));
test('T1-AMBITION-PLAN-REPORT acceptance 4: a missing planRef and a stale generation keep the messages of main on an enrolled goal [R5]', () =>
  withGoal((fx, goal) => {
    refused(fx, goal, { planRef: undefined }, /^Error: plan-produced requires data\.planRef$/);
    refused(fx, goal, {}, /^Error: stale report: observed generation 1, current 0/, goal.generation + 1);
  }));
for (const [name, config] of [
  ['no window', {}],
  ['a window whose until equals the fixture clock', { ambitionExperiment: { from: window.from, until: T0 } }],
  ['a window whose from is one millisecond after the fixture clock', { ambitionExperiment: { from: '2026-09-11T00:00:00.001Z', until: window.until } }],
] as const) {
  test(`T1-AMBITION-PLAN-REPORT acceptance 5: with ${name} plan-produced behaves as on main and PLAN_INVOKED holds no assessment [R7]`, async () => {
    for (const assessment of [undefined, 'valid', { bogus: true }] as const) {
      await withGoal((fx, goal) => {
        assert.equal(report(fx, goal, assessment === undefined ? {} : { assessment: assessment === 'valid' ? valid(goal) : assessment }).goal.state, 'CARDS');
        assert.deepEqual(invoked(fx, goal).map((e) => 'assessment' in e.data), [false]);
      }, config);
    }
  });
}
test('T1-AMBITION-PLAN-REPORT acceptance 6: aidlc report --assessment reads the file against the invocation directory and refuses a missing, directory or non-JSON file [R1] [R2]', () =>
  withGoal(async (fx, goal) => {
    const sub = path.join(fx.tmp, 'sub'), run = cliFor(fx, goal);
    mkdirSync(path.join(sub, 'dir.json'), { recursive: true });
    writeFileSync(path.join(sub, 'broken.json'), '{');
    writeFileSync(path.join(sub, 'ok.json'), JSON.stringify(valid(goal)));
    writeFileSync(path.join(fx.tmp, 'caller.json'), JSON.stringify(valid(goal)));
    // Run from `sub`, or from `fx.tmp` with `-C sub`: there `caller.json` exists only in the caller's directory, not in the -C one.
    const cli = (file: string, ...at: string[]) => run(at.length ? fx.tmp : sub, ...at, 'report', '--goal', goal.id, '--result', 'plan-produced', '--plan-ref', 'plans/s.md', '--assessment', file);
    for (const [file, ...at] of [['missing.json'], ['dir.json'], ['broken.json'], ['caller.json', '-C', sub]] as const) {
      const r = await cli(file, ...at);
      assert.deepEqual([r.status, new RegExp(escape(file)).test(r.stderr), fx.goal(goal.id).state], [1, true, 'PLAN'], r.stderr);
    }
    const r = await cli('ok.json');
    assert.deepEqual([r.status, fx.goal(goal.id).state], [0, 'CARDS'], r.stderr);
  }));

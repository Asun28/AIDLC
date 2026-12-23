import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { makeFixture, writeCard, driveCardToDone, T0, type Fixture } from './_harness.ts';
import type { Goal } from '../../src/core/types.ts';
import type { ReportInput } from '../../src/loop/directive.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { verifyAudit } from '../../src/audit/verifier.ts';

const REFUSAL = 'cards-projected needs a valid ambition assessment (--assessment <file>; form in docs/OPERATIONS.md, Ambition assessment): ';
const window = { from: '2026-09-10T00:00:00.000Z', until: '2026-09-12T00:00:00.000Z' };
const T1_TEXT = 'add a status page for the build queue';
const sha = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const refusal = (problems: string) => new RegExp(`^Error: ${escape(REFUSAL)}${problems}`);
/** Runs `body` with cards T1-A, whose entries give the item numbers 1 and 2 only, and T1-B (items 1 and 2) registered. */
const withFixture = async (body: (fx: Fixture) => unknown, config: Record<string, unknown> = { ambitionExperiment: window }) => {
  const fx = makeFixture({ config });
  try {
    writeCard(fx, { id: 'T1-A', title: 'a', acceptance: ['01. a holds', '2. b holds', '+3. no item number', '3 no item number'] });
    writeCard(fx, { id: 'T1-B', title: 'b', acceptance: ['1. c holds', '2. d holds'] });
    await body(fx);
  } finally { fx.cleanup(); }
};
/** A T0 goal created for card T1-A, in PLAN. */
const t0Goal = (fx: Fixture, target?: 'staging') => fx.controller.createGoal({ text: 'implement T1-A', source: 'card', ref: 'T1-A', affectedSurfaces: [], explicitTarget: target }, { cards: ['T1-A'] });
/** A T1 goal in CARDS after an accepted plan-produced. */
const t1Goal = (fx: Fixture) => {
  const goal = fx.controller.createGoal({ text: T1_TEXT, source: 'natural-language', affectedSurfaces: [], explicitSize: 'T1' }, { cards: [] });
  assert.equal(fx.controller.report({ goalId: goal.id, generation: 0, result: 'plan-produced', data: { planRef: 'plans/s.md', assessment: valid(goal) } }).goal.state, 'CARDS');
  return fx.goal(goal.id);
};
const valid = (goal: Goal, over: Record<string, unknown> = {}) => {
  const text = goal.revisions.at(-1)!.request.text;
  return { binding: { goalId: goal.id, generation: goal.generation, revision: goal.revision, requestHash: sha(text) }, outcome: 'the owner gets the change', types: [], noneReason: 'the card holds the whole outcome', targets: [], preserved: [{ requirement: text, kept: 'the card' }], ...over };
};
const target = (id: string, disposition: string, acceptance: string[]) => ({ id, type: 'depth', rung: 1, aim: 'a', gap: 'g', rawInput: 'r', method: 'm', judge: { kind: 'test', inputs: 'i', procedure: 'p', pass: 'x' }, access: { available: true }, disposition, acceptance });
/** An assessment with one `depth` target per entry of `targets`. */
const withTargets = (goal: Goal, ...targets: object[]) => valid(goal, { types: ['depth'], noneReason: undefined, targets });
const report = (fx: Fixture, goal: Goal, data: Record<string, unknown>, generation = goal.generation) => fx.controller.report({ goalId: goal.id, generation, result: 'cards-projected', data });
/** The report throws `message` and writes neither the goal record nor an event. */
const refused = (fx: Fixture, goal: Goal, data: Record<string, unknown>, message: RegExp, generation?: number) => {
  const record = fx.goal(goal.id), events = fx.events(goal.id).length;
  assert.throws(() => report(fx, goal, data, generation), message);
  assert.deepEqual(fx.goal(goal.id), record);
  assert.equal(fx.events(goal.id).length, events);
};
const projected = (fx: Fixture, goal: Goal) => fx.events(goal.id).filter((e) => e.type === 'CARDS_PROJECTED');

test('T1-AMBITION-PROJECTION-REPORT acceptance 1: cards-projected of an enrolled T0 goal without an assessment is refused with V1 and writes nothing [R1] [R3] [R6]', () =>
  withFixture((fx) => refused(fx, t0Goal(fx), { cards: ['T1-A'] }, refusal('V1 value$'))));
test('T1-AMBITION-PROJECTION-REPORT acceptance 2: an assessment with no type moves the T0 goal to CARDS and CARDS_PROJECTED holds it beside cards [R5]', () =>
  withFixture((fx) => {
    const goal = t0Goal(fx), assessment = valid(goal);
    assert.equal(report(fx, goal, { cards: ['T1-A'], assessment }).goal.state, 'CARDS');
    assert.deepEqual(projected(fx, goal).map((e) => [e.data['cards'], e.data['assessment']]), [[['T1-A'], assessment]]);
  }));
test('T1-AMBITION-PROJECTION-REPORT acceptance 3: a within-scope target that names items T1-A holds passes [R1] [R2]', () =>
  withFixture((fx) => {
    const goal = t1Goal(fx);
    assert.equal(report(fx, goal, { cards: ['T1-A', 'T1-B'], assessment: withTargets(goal, target('t', 'within-scope', ['T1-A#2', 'T1-A#1'])) }).goal.state, 'CARDS');
  }));
for (const [name, cards, acceptance, problem] of [
  ['no entry', ['T1-A', 'T1-B'], [], 'V10 targets[0].acceptance'],
  ['T1-A#3, which T1-A has as text but not as an item', ['T1-A', 'T1-B'], ['T1-A#3'], 'V10 targets[0].acceptance[0]'],
  ['T1-B#1 while data.cards leaves T1-B out', ['T1-A'], ['T1-B#1'], 'V10 targets[0].acceptance[0]'],
  ['T1-A#x', ['T1-A', 'T1-B'], ['T1-A#x'], 'V10 targets[0].acceptance[0]'],
] as const) {
  test(`T1-AMBITION-PROJECTION-REPORT acceptance 3: a within-scope target with ${name} is refused with V10 and writes nothing [R1] [R2] [R3]`, () =>
    withFixture((fx) => {
      const goal = t1Goal(fx);
      refused(fx, goal, { cards, assessment: withTargets(goal, target('t', 'within-scope', [...acceptance])) }, refusal(`${escape(problem)}$`));
    }));
}
test('T1-AMBITION-PROJECTION-REPORT acceptance 4: a deferred target without an entry passes and registers only data.cards; with an entry it is refused with V10 [R1] [R5]', () =>
  withFixture((fx) => {
    const goal = t1Goal(fx), within = target('t', 'within-scope', ['T1-A#1']);
    refused(fx, goal, { cards: ['T1-A'], assessment: withTargets(goal, within, target('d', 'deferred', ['T1-A#1'])) }, refusal('V10 targets\\[1\\]\\.acceptance$'));
    assert.deepEqual(report(fx, goal, { cards: ['T1-A'], assessment: withTargets(goal, within, target('d', 'deferred', [])) }).goal.cards, ['T1-A']);
  }));
for (const [name, state, data, message, generation] of [
  ['an unknown card id', undefined, { cards: ['T1-NOPE'] }, /^Error: cards not found in specs\/tasks: T1-NOPE /, 0],
  ['a goal in VERIFY_ARC', 'VERIFY_ARC', { cards: ['T1-A'] }, /^Error: cards-projected is refused in VERIFY_ARC: /, 0],
  ['a goal in DELIVER', 'DELIVER', { cards: ['T1-A'] }, /^Error: cards-projected is refused in DELIVER: /, 0],
  ['a goal in CLOSE', 'CLOSE', { cards: ['T1-A'] }, /^Error: cards-projected is refused in CLOSE: /, 0],
  ['no data.cards', undefined, {}, /^Error: cards-projected requires data\.cards \(ids\): `aidlc report --goal \S+ --result cards-projected --cards T1-A --assessment <file>`$/, 0],
  ['a stale generation', undefined, { cards: ['T1-A'] }, /^Error: stale report: observed generation 1, current 0/, 1],
  ['a terminal goal', 'STOP', { cards: ['T1-A'] }, /^Error: goal \S+ is terminal \(STOP\)/, 0],
] as const) {
  test(`T1-AMBITION-PROJECTION-REPORT acceptance 5: an enrolled goal without an assessment and ${name} keeps the refusal of main [R4]`, () =>
    withFixture((fx) => {
      const goal = t0Goal(fx, state === 'DELIVER' ? 'staging' : undefined), at = (result: string, more: Record<string, unknown> = {}) => fx.controller.report({ goalId: goal.id, generation: 0, result, data: more } as ReportInput);
      if (state === 'STOP') at('cancel');
      else if (state) { // The goal reaches the state through the loop: the card merges, then arc-verified moves it on.
        report(fx, goal, { cards: ['T1-A'], assessment: valid(goal) });
        driveCardToDone(fx, goal.id, 'T1-A');
        assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');
        const run = fx.store.getCardRun(goal.id, 'T1-A')!; // An open lesson step keeps the goal in CLOSE, as in arc-reentry.test.ts.
        if (state === 'CLOSE') fx.store.saveCardRun({ ...run, state: 'CLOSE', closure: { ...run.closure, lessons: false } });
        if (state !== 'VERIFY_ARC') at('arc-verified', { evidence: ['dod:ok'] });
      }
      assert.equal(fx.goal(goal.id).state, state ?? 'PLAN');
      refused(fx, fx.goal(goal.id), data, message, generation);
    }));
}
test('T1-AMBITION-PROJECTION-REPORT acceptance 6: an enrolled goal in RUN that reports cards-projected again needs a valid assessment [R6]', () =>
  withFixture((fx) => {
    const goal = t0Goal(fx);
    report(fx, goal, { cards: ['T1-A'], assessment: valid(goal) });
    assert.equal(fx.controller.next(goal.id).goalState, 'RUN');
    const running = fx.goal(goal.id);
    refused(fx, running, { cards: ['T1-A', 'T1-B'] }, refusal('V1 value$'));
    assert.deepEqual(report(fx, running, { cards: ['T1-A', 'T1-B'], assessment: valid(running) }).goal.cards, ['T1-A', 'T1-B']);
    // The revision report that `aidlc goal amend` sends: the assessment binds to the new revision and request text.
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'revision', data: { text: 'implement T1-A and T1-B', cards: ['T1-A', 'T1-B'], replacements: {} } });
    const revised = fx.goal(goal.id);
    refused(fx, revised, { cards: ['T1-A', 'T1-B'], assessment: valid(running) }, refusal('V2 binding\\.revision; V2 binding\\.requestHash$'));
    assert.equal(report(fx, revised, { cards: ['T1-A', 'T1-B'], assessment: valid(revised) }).goal.revision, 1);
    for (const result of ['cancel', 'resume']) fx.controller.report({ goalId: goal.id, generation: fx.goal(goal.id).generation, result, data: {} } as ReportInput);
    refused(fx, fx.goal(goal.id), { cards: ['T1-A'], assessment: valid(revised) }, refusal('V2 binding\\.generation$'));
  }));
for (const [name, config] of [['no window', {}], ['a window that ends at the fixture clock', { ambitionExperiment: { from: window.from, until: T0 } }]] as const) {
  test(`T1-AMBITION-PROJECTION-REPORT acceptance 7: with ${name} cards-projected behaves as on main and CARDS_PROJECTED holds no assessment [R7]`, async () => {
    for (const assessment of [undefined, { bogus: true }]) {
      await withFixture((fx) => {
        const goal = t0Goal(fx);
        assert.equal(report(fx, goal, assessment ? { cards: ['T1-A'], assessment } : { cards: ['T1-A'] }).goal.state, 'CARDS');
        assert.deepEqual(projected(fx, goal).map((e) => 'assessment' in e.data), [false]);
      }, config);
    }
  });
}
test('T0-REPORT-ASSESSMENT-HELP acceptance 1: aidlc report --help says that --assessment is read for plan-produced and for cards-projected [R1]', () =>
  withFixture(async (fx) => {
    const r = await runCliInProcess(['report', '--help'], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root } });
    assert.equal(r.status, 0, r.stderr);
    // Commander wraps a long description onto the next lines, so the line is compared with its white space collapsed.
    const line = r.stdout.replace(/\s+/g, ' ').split(' --assessment <file> ')[1]?.split(' -h, --help ')[0];
    assert.equal(line, 'ambition assessment JSON for plan-produced and cards-projected (docs/OPERATIONS.md, Ambition assessment)');
  }));
test('T0-AMBITION-TARGET-DROPPED acceptance 1: a projection that leaves out or defers the within-scope target of its plan gives one warning, and the level and exit status stay', async () => {
  for (const projection of [(goal: Goal) => valid(goal, { noneReason: 'covered' }), (goal: Goal) => withTargets(goal, target('freshness', 'deferred', []))]) {
    await withFixture(async (fx) => {
      const goal = fx.controller.createGoal({ text: T1_TEXT, source: 'natural-language', affectedSurfaces: [], explicitSize: 'T1' }, { cards: [] });
      fx.controller.report({ goalId: goal.id, generation: 0, result: 'plan-produced', data: { planRef: 'plans/s.md', assessment: withTargets(goal, target('freshness', 'within-scope', [])) } });
      assert.equal(report(fx, goal, { cards: ['T1-A'], assessment: projection(goal) }).goal.state, 'CARDS');
      const seqOf = (type: string) => fx.events(goal.id).find((e) => e.type === type)!.seq;
      const audit = verifyAudit({ goalId: goal.id, journal: fx.journal(goal.id), now: T0 });
      assert.deepEqual(audit.findings, [{ severity: 'warn', code: 'AMBITION_TARGET_DROPPED', detail: `CARDS_PROJECTED #${seqOf('CARDS_PROJECTED')} drops or defers 1 within-scope target(s) of PLAN_INVOKED #${seqOf('PLAN_INVOKED')}` }]);
      assert.equal(audit.level, 'traceable');
      const cli = await runCliInProcess(['audit', 'verify', '--goal', goal.id], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root } });
      assert.deepEqual([cli.status, (JSON.parse(cli.stdout) as Array<{ level: string; findings: unknown }>).map((r) => [r.level, r.findings])], [0, [['traceable', audit.findings]]]);
    });
  }
});

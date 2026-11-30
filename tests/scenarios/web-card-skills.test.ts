import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture, writeCard, InjectedShipPath } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import * as cardRunner from '../../src/loop/card-runner.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { MockProvider } from '../../src/providers/mock.ts';
import { runGoal } from '../../src/loop/run-driver.ts';
import type { Card, Goal } from '../../src/core/types.ts';

const WEB = ['web-guidance', 'web-devtools'];
const SENTENCE = 'Read `.claude/skills/<name>/SKILL.md` for each name in `skills`.';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

type Fx = ReturnType<typeof makeFixture>;

/** A card on a goal moved to RUN; `allowPaths` defaults to a browser path. */
function webCard(fx: Fx, id: string, allowPaths: string[] = ['web/app.ts']): { goal: Goal; card: Card } {
  writeCard(fx, { id, title: `web card ${id}`, allowPaths });
  const goal = fx.controller.createGoal({ text: `implement ${id}`, source: 'card', ref: id, affectedSurfaces: [] }, { cards: [id] });
  fx.controller.next(goal.id);
  fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: [id] } });
  return { goal: fx.goal(goal.id), card: fx.card(id) };
}

function skillsOf(directive: { kind: string; skills?: string[] }): string[] | undefined {
  return directive.kind === 'build' ? directive.skills : undefined;
}

test('acceptance 1: the BUILD directive of a card with web/app.ts ends its skills with web-guidance, web-devtools', () => {
  const fx = makeFixture();
  try {
    const { goal, card } = webCard(fx, 'T1-WEBBUILD');
    const runner = fx.runner();
    let r = runner.next(goal, card, fx.controller.ensureCardRun(goal, card.id));
    assert.equal(r.directive.kind, 'prepare');
    r = runner.next(fx.goal(goal.id), card, r.run);
    assert.equal(r.directive.kind, 'build');
    assert.deepEqual(skillsOf(r.directive), ['tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

test('acceptance 2: the directive of a pending pre-review block carries both names', async () => {
  const fx = makeFixture({ config: { preReview: { command: ['fake-reviewer'], reviewer: 'fake', rounds: 2, timeoutMs: 1000, onExhausted: 'stop', shell: false } } });
  try {
    const verdicts = ['{"verdict":"block","reasons":["[spec] tests @ web/app.ts:1: no RED -> add a failing test first"]}\n'];
    const script = scriptedRunner({
      'git diff --name-only': { stdout: 'web/app.ts\u0000' },
      'git diff': { stdout: 'diff --git a/web/app.ts b/web/app.ts\n+export const app = 1;\n' },
      'fake-reviewer': () => ({ stdout: verdicts.shift() ?? '{"verdict":"pass","reasons":[]}\n' }),
    });
    const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, runner: script });
    const { goal, card } = webCard(fx, 'T1-WEBPRE');
    let r = runner.next(goal, card, fx.controller.ensureCardRun(goal, card.id));
    const run = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    r = runner.next(fx.goal(goal.id), card, run);
    assert.equal(r.directive.kind, 'pre-review', r.directive.narration);
    const blocked = await runner.preReview(fx.goal(goal.id), card, r.run);
    assert.equal(blocked.result.outcome, 'block');
    r = runner.next(fx.goal(goal.id), card, blocked.run);
    assert.equal(r.directive.kind, 'build');
    // The blocked candidate comes back to the ship gate unrepaired: an attempt recorded again on the same sha.
    const again = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:again', candidateSha: 'sha-1' });
    r = runner.next(fx.goal(goal.id), card, again);
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    assert.match(r.directive.narration, /Pre-review block still pending/);
    assert.deepEqual(skillsOf(r.directive), ['tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

test('acceptance 3: the review-fix directive carries both names', async () => {
  const fx = makeFixture({ config: { gateRequired: true, preReview: { command: ['fake-r2'], reviewer: 'fake-r2', rounds: 3, timeoutMs: 1000, onExhausted: 'stop', shell: false }, formalReview: { command: ['fake-r3', '--schema', '{schema}', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false } } });
  try {
    const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
    const r3 = ['{"verdict":"block","reasons":["[spec] tests @ web/app.ts:1: no RED -> add a failing test"],"axes":{"spec":{"verdict":"block","reasons":["tests"]},"standards":{"verdict":"pass","reasons":[]}}}\n'];
    const script = scriptedRunner({
      'git diff --name-only': { stdout: 'web/app.ts\u0000' },
      'git diff': { stdout: 'diff --git a/web/app.ts b/web/app.ts\n+export const app = 1;\n' },
      'fake-r2': () => ({ stdout: PASS }),
      'fake-r3': () => ({ stdout: r3.shift() ?? PASS }),
    });
    const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, runner: script });
    const { goal, card } = webCard(fx, 'T1-WEBFIX');
    let r = runner.next(goal, card, fx.controller.ensureCardRun(goal, card.id));
    const run = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    r = runner.next(fx.goal(goal.id), card, run);
    assert.equal(r.directive.kind, 'pre-review', r.directive.narration);
    r = runner.next(fx.goal(goal.id), card, (await runner.preReview(fx.goal(goal.id), card, r.run)).run);
    assert.equal(r.directive.kind, 'review', r.directive.narration);
    const f = await runner.formalReview(fx.goal(goal.id), card, r.run);
    assert.equal(f.run.state, 'REVIEW_FIX');
    r = runner.next(fx.goal(goal.id), card, f.run);
    assert.equal(r.directive.kind, 'build');
    assert.deepEqual(skillsOf(r.directive), ['tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

/** Ship a first candidate through a ship path whose first outcome is a repair, and return the BUILD directive that follows. */
function afterShip(fx: Fx, id: string, shipPath: DryRunShipPath) {
  const { goal, card } = webCard(fx, id);
  const runner = fx.runner(shipPath);
  let r = runner.next(goal, card, fx.controller.ensureCardRun(goal, card.id));
  r = runner.next(fx.goal(goal.id), card, r.run);
  const run = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
  return { goal, card, runner, r: runner.next(fx.goal(goal.id), card, run) };
}

test('acceptance 4: the merge-conflict directive carries both names', () => {
  const fx = makeFixture();
  try {
    const { r } = afterShip(fx, 'T1-WEBCONF', new InjectedShipPath(['merge-failed', 'merged'], 'CONFLICT (content): Merge conflict in web/app.ts'));
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    assert.equal(r.run.pendingRepair?.kind, 'merge-conflict');
    assert.deepEqual(skillsOf(r.directive), ['merge-conflicts', 'tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

test('acceptance 5: the repair directive carries both names', () => {
  const fx = makeFixture();
  try {
    const { r } = afterShip(fx, 'T1-WEBRED', new DryRunShipPath(['red-missing', 'merged']));
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    assert.equal(r.run.pendingRepair?.kind, 'red-missing');
    assert.deepEqual(skillsOf(r.directive), ['tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

test('acceptance 6: the resume directive carries both names', () => {
  const fx = makeFixture();
  try {
    const { goal, card, runner, r } = afterShip(fx, 'T1-WEBRESUME', new InjectedShipPath(['merge-failed', 'merged'], 'Automatic merge failed; fix conflicts and then commit the result.'));
    assert.equal(r.run.pendingRepair?.kind, 'merge-conflict');
    const again = runner.next(fx.goal(goal.id), card, r.run);
    assert.equal(again.directive.kind, 'build');
    assert.deepEqual(skillsOf(again.directive), ['merge-conflicts', 'tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

/** Drive a card to its first BUILD directive on a goal whose routing skills are replaced by `routed`. */
function firstBuild(fx: Fx, id: string, allowPaths: string[], routed?: string[]) {
  const made = webCard(fx, id, allowPaths);
  const goal = routed ? { ...made.goal, routing: { ...made.goal.routing, skills: routed } } : made.goal;
  const runner = fx.runner();
  const prepare = runner.next(goal, made.card, fx.controller.ensureCardRun(goal, id));
  return { prepare, build: runner.next(goal, made.card, prepare.run) };
}

test('acceptance 7: a card with src/x.ts on a goal routed with web-guidance carries both names', () => {
  const fx = makeFixture();
  try {
    const { build } = firstBuild(fx, 'T1-WEBROUTED', ['src/x.ts'], ['web-guidance']);
    assert.equal(build.directive.kind, 'build');
    assert.deepEqual(skillsOf(build.directive), ['tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

test('acceptance 8: a card with src/x.ts on a goal routed without them keeps tdd alone, and PREPARE keeps an empty list', () => {
  const fx = makeFixture();
  try {
    const { prepare, build } = firstBuild(fx, 'T1-WEBPLAIN', ['src/x.ts']);
    assert.equal(prepare.directive.kind, 'prepare');
    if (prepare.directive.kind === 'prepare') assert.deepEqual(prepare.directive.skills ?? [], []);
    assert.equal(build.directive.kind, 'build');
    assert.deepEqual(skillsOf(build.directive), ['tdd']);
  } finally {
    fx.cleanup();
  }
});

type WebSkillsFor = (goal: Goal, card: Card) => string[];
function webSkillsFor(): WebSkillsFor {
  const fn = (cardRunner as Record<string, unknown>).webSkillsFor;
  assert.equal(typeof fn, 'function', 'card-runner.ts exports webSkillsFor');
  return fn as WebSkillsFor;
}
const plainGoal = { routing: { skills: [] } } as unknown as Goal;
const cardWith = (allowPath: string) => ({ allow_paths: [allowPath] }) as unknown as Card;

for (const ext of ['.html', '.htm', '.css', '.scss', '.sass', '.less', '.jsx', '.tsx', '.vue', '.svelte', '.astro']) {
  test(`acceptance 9: webSkillsFor names both skills for a path with the extension ${ext}`, () => {
    assert.deepEqual(webSkillsFor()(plainGoal, cardWith(`src/ui/page${ext}`)), WEB);
  });
}

for (const segment of ['public', 'static', 'www', 'web', 'frontend', 'client']) {
  test(`acceptance 9: webSkillsFor names both skills for a path under the directory segment ${segment}`, () => {
    assert.deepEqual(webSkillsFor()(plainGoal, cardWith(`pkg/${segment}/main.ts`)), WEB);
  });
}

test('acceptance 9: a file named web.ts under src/delivery/ and tests/surface/web-guidance.test.ts give no names', () => {
  assert.deepEqual(webSkillsFor()(plainGoal, cardWith('src/delivery/web.ts')), []);
  assert.deepEqual(webSkillsFor()(plainGoal, cardWith('tests/surface/web-guidance.test.ts')), []);
  assert.deepEqual(webSkillsFor()(plainGoal, cardWith('bin/www')), [], 'a file name equal to a segment name is not a directory segment');
});

// R3 decision 1, F1: an entry is read the way pathAllowed (src/review/pre-review.ts) reads it: a backslash is a slash, a leading ./ is dropped.
const entryForms: Array<[string, string, string[]]> = [
  ['a directory segment under backslashes', 'web\\app.ts', WEB],
  ['a browser extension under backslashes', 'src\\ui\\page.tsx', WEB],
  ['a leading .\\ before a directory segment', '.\\web\\app.ts', WEB],
  ['a mixed path', 'public\\css/site.css', WEB],
  ['a mixed path with a directory segment and no browser extension', 'public\\js/app.ts', WEB],
  ['a leading ./ before a directory segment', './web/app.ts', WEB],
  ['a file name equal to a segment name under backslashes', 'bin\\www', []],
  ['web.ts under backslashes', 'src\\delivery\\web.ts', []],
  ['an upper-case browser extension', 'site/INDEX.HTML', WEB],
  ['a directory entry with a trailing slash', 'web/', WEB],
  ['a directory glob', 'web/**', WEB],
  ['an extension glob', '**/*.css', WEB],
  ['an empty entry', '', []],
];
for (const [form, entry, expected] of entryForms) {
  test(`R3 F1: webSkillsFor reads ${form} (${JSON.stringify(entry)}) as ${expected.length ? 'browser evidence' : 'no browser evidence'}`, () => {
    assert.deepEqual(webSkillsFor()(plainGoal, cardWith(entry)), expected);
  });
}

test('R3 F1: the BUILD directive of a card whose allow_paths holds web\\app.ts carries both names', () => {
  const fx = makeFixture();
  try {
    const { build } = firstBuild(fx, 'T1-WEBBACKSLASH', ['web\\app.ts']);
    assert.equal(build.directive.kind, 'build');
    assert.deepEqual(skillsOf(build.directive), ['tdd', ...WEB]);
  } finally {
    fx.cleanup();
  }
});

test('acceptance 10: the prompt of the first provider call of runGoal holds the skills sentence after the directive JSON', async () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-WEBRUN', title: 'One card' });
    const goal = fx.controller.createGoal({ text: 'implement T1-WEBRUN', source: 'card', ref: 'T1-WEBRUN', affectedSurfaces: [] }, { cards: ['T1-WEBRUN'] });
    fx.controller.report({ goalId: goal.id, generation: goal.generation, result: 'cards-projected', data: { cards: ['T1-WEBRUN'] } });
    const provider = new MockProvider();
    await runGoal(goal.id, 1, { controller: fx.controller, store: fx.store, queue: fx.queue, provider, cwd: fx.tmp, now: fx.now });
    assert.ok(provider.calls.length >= 1, 'the provider was called');
    const prompt = provider.calls[0]!.prompt;
    const at = prompt.indexOf(SENTENCE);
    assert.ok(at >= 0, 'the prompt holds the sentence');
    assert.ok(at > prompt.lastIndexOf('}'), 'the sentence follows the directive JSON');
  } finally {
    fx.cleanup();
  }
});

test('acceptance 11: both copies of card-loop.md are identical, ASCII, at most 6500 bytes, and their BUILD section holds the sentence', () => {
  const live = readFileSync(path.join(root, '.claude', 'skills', 'aidlc-loop', 'card-loop.md'));
  const template = readFileSync(path.join(root, 'templates', 'claude', 'skills', 'aidlc-loop', 'card-loop.md'));
  assert.ok(live.equals(template), 'the two copies are byte-identical');
  assert.ok(live.length <= 6500, `card-loop.md is ${live.length} bytes`);
  assert.ok(live.every((b) => b < 0x80), 'card-loop.md is ASCII');
  const text = live.toString('utf8');
  const start = text.indexOf('## BUILD\n');
  assert.ok(start >= 0, 'a BUILD section exists');
  const end = text.indexOf('\n## ', start + 1);
  const build = text.slice(start, end < 0 ? undefined : end).replace(/\s+/g, ' ');
  assert.ok(build.includes(SENTENCE), 'the BUILD section holds the sentence');
});

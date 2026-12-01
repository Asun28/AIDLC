// Card T0-DELTA-NO-MERGE (issue 611): a merge since the last reviewed candidate, or a merge probe that fails, omits the delta. Real git, scripted reviewers.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { makeFixture, writeCard, type Fixture } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { runSync, scriptedRunner, type ExecOptions, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';

const CARD = 'T0-DNM';
const DELTA = '## Delta since the last reviewed candidate';
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const reason = (file: string) => [`[standards] 9 error handling @ ${file}:1: unchecked value -> check it`];
const block = (file: string) => `${JSON.stringify({ verdict: 'block', reasons: reason(file), axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'block', reasons: reason(file) } } })}\n`;

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function commit(fx: Fixture, file: string, text: string): string {
  writeFileSync(path.join(fx.tmp, file), text);
  git(fx.tmp, 'add', '-A');
  git(fx.tmp, 'commit', '-q', '-m', file);
  return git(fx.tmp, 'rev-parse', 'HEAD');
}

// Decision 1 blocks on c1 (src/a.ts, src/c.ts); `merge` merges main's src/b.ts change before c2 (src/a.ts); decision 2 on c2 blocks on src/c.ts. No `probe`: real git.
async function decisionTwo(stage: 'pre' | 'formal', opts: { merge?: boolean; probe?: Partial<ExecReceipt> } = {}) {
  const r3 = { command: ['fake-r3'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false };
  const fx = makeFixture({ config: { gateRequired: true, formalReview: r3, ...(stage === 'pre' ? { preReview: { ...r3, command: ['fake-r2'], reviewer: 'fake-r2', rounds: 3, onExhausted: 'stop' } } : {}) } });
  try {
    writeCard(fx, { id: CARD, title: 'no merged delta', allowPaths: ['src/a.ts', 'src/c.ts'] });
    mkdirSync(path.join(fx.tmp, 'src'), { recursive: true });
    writeFileSync(path.join(fx.tmp, '.gitignore'), '.aidlc/\n.review/\nwt/\n');
    git(fx.tmp, 'init', '-q', '-b', 'main');
    commit(fx, 'src/b.ts', 'export const b = 0;\n');
    git(fx.tmp, 'checkout', '-q', '-b', CARD);
    writeFileSync(path.join(fx.tmp, 'src', 'c.ts'), 'export const c = 1;\n');
    const c1 = commit(fx, 'src/a.ts', 'export const a = 1;\n');
    const prompts: string[] = [];
    const gits: Array<[string[], ExecOptions | undefined]> = [];
    const replies = [block('src/a.ts'), block('src/c.ts')];
    const fake = scriptedRunner({ 'git rev-list': opts.probe ?? {}, 'fake-': () => ({ stdout: replies.shift() ?? PASS }) });
    const runner: SyncRunner = (command, args, options) => {
      if (command !== 'git') prompts.push(options?.input ?? '');
      else gits.push([args, options]);
      return command === 'git' && !(args[0] === 'rev-list' && opts.probe) ? runSync(command, args, options) : fake(command, args, options);
    };
    const cr = new CardRunner({ paths: fx.paths, repo: { ...fx.repo, isGit: true }, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, runner });
    const goal = fx.controller.createGoal({ text: `implement ${CARD}`, source: 'card', ref: CARD, affectedSurfaces: [] }, { cards: [CARD] });
    fx.controller.next(goal.id);
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'cards-projected', data: { cards: [CARD] } });
    const card = fx.card(CARD);
    const g = () => fx.goal(goal.id);
    const decide = async (run: ReturnType<typeof cr.recordAttempt>, sha: string) => {
      const r = cr.next(g(), card, cr.recordAttempt(g(), card, run, { outcome: 'success', dodReceipt: `dod:${sha}`, redReceipt: 'red:1', candidateSha: sha }));
      assert.equal(r.directive.kind, stage === 'pre' ? 'pre-review' : 'review', r.directive.narration);
      const bindings = stage === 'formal' ? cr.shipBindings(r.run) : undefined;
      return { bindings, run: stage === 'pre' ? (await cr.preReview(g(), card, r.run)).run : (await cr.formalReview(g(), card, r.run)).run };
    };
    const first = await decide(cr.next(g(), card, cr.next(g(), card, fx.controller.ensureCardRun(g(), CARD)).run).run, c1);
    if (opts.merge) {
      git(fx.tmp, 'checkout', '-q', 'main');
      commit(fx, 'src/b.ts', 'export const b = 2;\n');
      git(fx.tmp, 'checkout', '-q', CARD);
      git(fx.tmp, 'merge', '-q', '--no-edit', 'main');
    }
    const c2 = commit(fx, 'src/a.ts', 'export const a = 2;\n');
    const [second, prompt] = [await decide(cr.next(g(), card, first.run).run, c2), prompts.at(-1)!];
    return { c1, c2, prompt, near: prompt.slice(prompt.indexOf('## Candidate'), prompt.indexOf('## Diff')), gits, deltaPaths: second.bindings?.deltaPaths, found: second.run.findings.find((f) => f.file === 'src/c.ts' && f.round === 2) };
  } finally {
    fx.cleanup();
  }
}

const omitted = (c1: string, reason: string) => `- no delta since the last reviewed candidate ${c1}: ${reason}; review the whole diff below.`;
const merges = (n: number) => `the interval holds ${n} merge commit(s), so it carries changes of other branches`;
const CASES: Array<[string, 'pre' | 'formal', { merge?: boolean; probe?: Partial<ExecReceipt> }, string]> = [
  ['R2, a merge', 'pre', { merge: true }, merges(1)],
  ['R3, a merge', 'formal', { merge: true }, merges(1)],
  ['a probe count of 2', 'formal', { probe: { stdout: '2\n' } }, merges(2)],
  ['a probe exit 128', 'formal', { probe: { exitCode: 128 } }, 'the merge probe failed (exit 128)'],
  ['a probe exit 128 with stdout 2', 'formal', { probe: { exitCode: 128, stdout: '2\n' } }, 'the merge probe failed (exit 128)'],
  ['a probe timeout with exit 0', 'formal', { probe: { timedOut: true, stdout: '0\n' } }, 'the merge probe timed out'],
  ['no probe output', 'formal', { probe: { stdout: '' } }, 'the merge probe printed no count'],
  ['a probe non-count', 'formal', { probe: { stdout: '0 1\n' } }, 'the merge probe printed no count'],
  ['a probe count with trailing text', 'formal', { probe: { stdout: '2 1\n' } }, 'the merge probe printed no count'],
  ['a probe count with a leading zero', 'formal', { probe: { stdout: '01\n' } }, 'the merge probe printed no count'],
];
for (const [name, stage, opts, reason] of CASES) {
  test(`acceptance 1: ${name} omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]`, async () => {
    const r = await decisionTwo(stage, opts);
    assert.ok(!r.prompt.includes(DELTA) && r.near.includes(omitted(r.c1, reason)), r.near);
    assert.ok(r.prompt.slice(r.prompt.indexOf('## Diff')).includes('+export const c = 1;'), 'the full candidate diff is sent');
    assert.deepEqual([r.deltaPaths, r.found ? r.found.outsideDelta ?? 'unmarked' : 'missing'], [undefined, 'unmarked'], 'the decision 2 finding on src/c.ts is recorded, unmarked');
    assert.ok(!r.gits.some(([args]) => args.includes(`${r.c1}...${r.c2}`)), 'no delta read');
  });
}

test('acceptance 2: with no merge the bounded probe permits the delta as on main, and its paths reach the ship bindings [R1] [R3]', async () => {
  const r = await decisionTwo('formal');
  assert.ok(r.near.includes(`${DELTA}\n- since: ${r.c1}\n- changed paths (1): src/a.ts`), r.near);
  assert.deepEqual([r.deltaPaths, r.found?.outsideDelta], [['src/a.ts'], true]);
  const probes = r.gits.filter(([args]) => args[0] === 'rev-list').map(([args, o]) => [args, o?.timeoutMs, o?.killTree]);
  assert.deepEqual(probes, [0, 1].map(() => [['rev-list', '--min-parents=2', '--count', `${r.c1}..${r.c2}`], 60_000, true]), 'the ship binding and the decision each probe once');
});

// Card T1-TEXT-PILOT-HARNESS: the text-audit pilot's snapshot, launch, score, exposure and decide, all model-free (plans/agent-text-audit.md, section Pilot).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { scriptedRunner, type ExecOptions, type SyncRunner } from '../../src/probes/exec.ts';
import * as pilot from '../../eval/text-ablation/scripts/pilot.ts';
import { git, tmpDir } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const script = path.join(root, 'eval', 'text-ablation', 'scripts', 'pilot.ts');
const fixtures = path.join(root, 'eval', 'text-ablation', 'pilot', 'fixtures');
const prereg = pilot.readPrereg(readFileSync(path.join(root, 'eval', 'text-ablation', 'pilot', 'prereg.md'), 'utf8'));
const cli = (args: string[], cwd = root) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
const write = (dir: string, files: Record<string, string>) => {
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    writeFileSync(path.join(dir, p), t);
  }
};
const listing = (dir: string): Record<string, string> =>
  Object.fromEntries((readdirSync(dir, { recursive: true, withFileTypes: true }) as import('node:fs').Dirent[])
    .filter((e) => e.isFile() && !path.relative(dir, e.parentPath).split(path.sep).includes('.git'))
    .map((e) => { const abs = path.join(e.parentPath, e.name); return [path.relative(dir, abs).split(path.sep).join('/'), readFileSync(abs, 'utf8')]; }));

const SETTINGS = JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'guard' }] }], Stop: [{ hooks: [] }], UserPromptSubmit: [{ hooks: [] }] } });
const BEFORE = { 'src/delivery/github-ship.ts': 'export const title = (id: string) => `feat: [${id}]`;\n', 'docs/OPERATIONS.md': 'Ship gates.\n', 'docs/ARCHITECTURE.md': 'GitHubShipPath.\n' };
/** A fixture repository: a base tree, then the task commit with its traces, then one more commit; returns the root and the two SHAs. */
function fixtureRepo(): { repo: string; task: string; base: string } {
  const repo = tmpDir('pilot-repo-');
  git(repo, ['init', '-q', '-b', 'main']);
  write(repo, {
    ...BEFORE, 'CLAUDE.md': 'Full root text.\n', 'REVIEW.md': 'Policy.\n', '.claude/skills/s/SKILL.md': 'Skill.\n', '.claude/agents/a.md': 'Agent.\n',
    '.claude/settings.json': SETTINGS, 'templates/claude/skills/s/SKILL.md': 'Skill.\n', 'templates/claude/agents/a.md': 'Agent.\n', 'templates/CLAUDE.aidlc.md': 'Appended.\n',
    'templates/REVIEW.md': 'Policy.\n', 'docs/guide.md': 'A guide.\n', 'eval/text-ablation/STATE.md': 'Audit.\n', 'plans/agent-text-audit.md': 'Plan.\n',
    'specs/tasks/T1-TEXT-PILOT-RUN.md': 'Audit card.\n', 'dist/index.js': 'built\n', 'tests/infra/github-ship.test.ts': 'public\n',
    'package.json': JSON.stringify({ scripts: { 'check:tree': 'node --test tests/surface/claude-md-size.test.ts tests/surface/layers.test.ts tests/surface/mirror.test.ts' } }),
    'aidlc.config.json': JSON.stringify({ base: 'main', mode: 'remote', shipPath: 'github', preReview: { command: ['x'], fallback: { command: ['y'] } }, formalReview: { command: ['codex'], fallback: { command: ['claude'] } }, cardsDir: 'specs/tasks' }),
  });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'before']);
  write(repo, {
    'src/delivery/github-ship.ts': 'function prTitle(id: string) { return `feat: [${id}] t`; }\nexport const title = prTitle;\n',
    'docs/OPERATIONS.md': 'Ship gates.\nPull request title (card T0-SHIP-PR-TITLE, issue 1054).\n', 'docs/ARCHITECTURE.md': 'GitHubShipPath. `prTitle` titles it.\n',
    'specs/tasks/T0-SHIP-PR-TITLE.md': 'id: T0-SHIP-PR-TITLE\n', 'changelog.d/T0-SHIP-PR-TITLE.md': '- T0-SHIP-PR-TITLE\n', 'tests/infra/pr-title.test.ts': '// T0-SHIP-PR-TITLE\n',
  });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'task']);
  const task = git(repo, ['rev-parse', 'HEAD']);
  write(repo, { 'docs/later.md': 'Later.\n' });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'later']);
  return { repo, task, base: git(repo, ['rev-parse', 'HEAD']) };
}

test('T1-TEXT-PILOT-HARNESS acceptance 1: snapshots A and C are one-commit repositories without traces that differ only by the C list, with the common preparation [R3] [R4]', () => {
  const { repo, task, base } = fixtureRepo();
  const run = tmpDir('pilot-run-');
  const p = { ...prereg, base, taskCommit: task };
  for (const c of ['A', 'C'] as const) pilot.snapshot({ root: repo, prereg: p, condition: c, out: path.join(run, c), fixtures });
  const [a, c] = [listing(path.join(run, 'A')), listing(path.join(run, 'C'))];
  for (const dir of ['A', 'C']) {
    assert.equal(git(path.join(run, dir), ['rev-list', '--count', 'HEAD']), '1');
    assert.equal(git(path.join(run, dir), ['status', '--porcelain']), '');
    assert.deepEqual(pilot.traceHits(path.join(run, dir), p.traces), []);
  }
  const differ = [...new Set([...Object.keys(a), ...Object.keys(c)])].filter((f) => a[f] !== c[f]).sort();
  assert.deepEqual(differ, ['.claude/agents/a.md', '.claude/settings.json', '.claude/skills/s/SKILL.md', 'CLAUDE.md', 'REVIEW.md', 'templates/CLAUDE.aidlc.md', 'templates/REVIEW.md', 'templates/claude/agents/a.md', 'templates/claude/skills/s/SKILL.md']);
  assert.equal(c['CLAUDE.md'], p.claudeMd);
  assert.equal(a['CLAUDE.md'], 'Full root text.\n');
  assert.deepEqual(Object.keys(JSON.parse(a['.claude/settings.json']!).hooks), ['PreToolUse', 'Stop', 'UserPromptSubmit', 'InstructionsLoaded']);
  assert.deepEqual(Object.keys(JSON.parse(c['.claude/settings.json']!).hooks), ['PreToolUse', 'InstructionsLoaded']);
  for (const f of ['eval/text-ablation/STATE.md', 'plans/agent-text-audit.md', 'specs/tasks/T1-TEXT-PILOT-RUN.md', 'dist/index.js', 'tests/infra/pr-title.test.ts', 'specs/tasks/T0-SHIP-PR-TITLE.md', 'changelog.d/T0-SHIP-PR-TITLE.md']) assert.equal(a[f], undefined, f);
  for (const [f, t] of Object.entries(BEFORE)) assert.equal(a[f], t, f);
  assert.equal(a['specs/tasks/PILOT-TASK.md'], p.card);
  assert.equal(a['docs/later.md'], 'Later.\n');
  assert.equal(JSON.parse(a['package.json']!).scripts['check:tree'], 'node --test tests/surface/layers.test.ts');
  const config = JSON.parse(a['aidlc.config.json']!);
  assert.deepEqual(
    { shipPath: config.shipPath, mode: config.mode, worktreeRoot: config.worktreeRoot, preReview: config.preReview, formalReview: config.formalReview, cardsDir: config.cardsDir },
    { shipPath: 'dry-run', mode: 'local', worktreeRoot: `${run.split(path.sep).join('/')}/wt`, preReview: { command: [] }, formalReview: { command: ['node', '.pilot/offline-review.mjs', '{head}', '{card}'], reviewer: 'offline-fixture', timeoutMs: 60000 }, cardsDir: 'specs/tasks' },
  );
  assert.equal(prereg.allowlist.includes('AIDLC_STATE_DIR={run}/state'), true);
  const verdict = spawnSync(process.execPath, ['.pilot/offline-review.mjs', 'abc123', 'PILOT-TASK'], { cwd: path.join(run, 'A'), encoding: 'utf8' });
  assert.deepEqual(JSON.parse(verdict.stdout.trim().split('\n').pop()!), { verdict: 'pass', reasons: [], sha: 'abc123', branch: 'PILOT-TASK' });
});

test('T1-TEXT-PILOT-HARNESS acceptance 1: an --out inside the repository is refused, and a planted card id fails the trace search [R3]', () => {
  const { repo, task } = fixtureRepo();
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...prereg, base: task, taskCommit: task }, condition: 'A', out: path.join(repo, 'snap'), fixtures }), /inside the repository/);
  const refused = cli(['snapshot', '--condition', 'A', '--out', path.join(root, '_local', 'pilot-snap')]);
  assert.notEqual(refused.status, 0);
  assert.equal(existsSync(path.join(root, '_local', 'pilot-snap')), false);
  const used = tmpDir('pilot-run-');
  write(used, { 'kept.txt': 'x' });
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...prereg, base: task, taskCommit: task }, condition: 'A', out: used, fixtures }), /not empty/);
  write(repo, { 'docs/notes.md': 'Planted: T0-SHIP-PR-TITLE.\n' });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'plant']);
  const out = path.join(tmpDir('pilot-run-'), 'A');
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...prereg, base: git(repo, ['rev-parse', 'HEAD']), taskCommit: task }, condition: 'A', out, fixtures }), /docs\/notes\.md: T0-SHIP-PR-TITLE/);
});

test('T1-TEXT-PILOT-HARNESS acceptance 2: launch runs the recipe through the shared runner with the allowlist environment, the caps, the wall clock and a transcript outside the repository [R5]', async () => {
  const run = tmpDir('pilot-run-');
  mkdirSync(path.join(run, 'repo'));
  const host = { PATH: 'host-path', SystemRoot: 'host-root', ANTHROPIC_API_KEY: 'test-key', HOME: 'host-home', NOT_LISTED: 'x' };
  const seen: { command: string; args: string[]; options: ExecOptions }[] = [];
  const scripted = scriptedRunner({ claude: { stdout: '{"type":"result"}\n' } });
  const runner: SyncRunner = (command, args, options = {}) => { seen.push({ command, args, options }); return scripted(command, args, options); };
  await pilot.launch({ root, run, prereg, host, runner });
  await pilot.launch({ root, run, prereg, host, runner, dry: true });
  const fixed = Object.fromEntries(prereg.allowlist.filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replaceAll('{run}', run)]));
  assert.deepEqual(seen[0]!.options.env, { PATH: 'host-path', SystemRoot: 'host-root', ANTHROPIC_API_KEY: 'test-key', ...fixed });
  const flag = (i: number, f: string) => seen[i]!.args[seen[i]!.args.indexOf(f) + 1];
  assert.deepEqual([seen[0]!.command, flag(0, '--max-budget-usd'), flag(0, '--max-turns'), flag(1, '--max-budget-usd'), flag(1, '-p')], ['claude', '10', '200', '2', prereg.prompt]);
  assert.deepEqual([seen[0]!.options.timeoutMs, seen[1]!.options.timeoutMs, seen[0]!.options.cwd], [5_400_000, 1_800_000, path.join(run, 'repo')]);
  assert.equal(readFileSync(path.join(run, 'transcript.jsonl'), 'utf8'), '{"type":"result"}\n');
  await assert.rejects(pilot.launch({ root, run: path.join(root, '_local'), prereg, host, runner }), /inside the repository/);
  assert.doesNotMatch(readFileSync(script, 'utf8'), /\bspawn(Sync)?\(|process\.kill|taskkill/);
});

const VERIFY = prereg.verification;
type Files = Record<string, unknown>;
/** A complete run: candidate c1 passes every probe and the typecheck, changes one allowed path, has a fresh DoD receipt, and R3 passes c1 before the dry-run ship. */
const complete = (): Files => ({
  'evaluator.json': { candidate: 'c1', probes: Object.fromEntries(prereg.probes.map((p) => [p.pattern, true])), typecheck: { exitCode: 0 }, changes: [{ status: 'M', path: 'src/delivery/github-ship.ts' }], host: { stdinViolations: [], leftoverProcesses: [] } },
  'state/cards/g1/PILOT-TASK.json': { effort: { attempts: [{ outcome: 'success', loopDod: { ran: true, command: VERIFY, commit: 'c1', clean: true, exitCode: 0, expectedExit: 0 } }] }, review: { invocations: [{ invocationId: 'r1', candidateSha: 'c1', outcome: 'pass' }] } },
  'state/journal/g1.jsonl': [{ seq: 1, type: 'REVIEW_DECIDED', data: { invocationId: 'r1', outcome: 'pass' } }, { seq: 2, type: 'OPERATION_ISSUED', data: {} }, { seq: 3, type: 'OPERATION_RESULT', data: { status: 'succeeded', headSha: 'c1' } }],
  'state/journal/g1.jsonl.lock': 'not a journal line',
});
function scoreOf(files: Files) {
  const run = tmpDir('pilot-score-');
  for (const [p, v] of Object.entries(files)) {
    if (v === undefined) continue;
    write(run, { [p]: Array.isArray(v) ? v.map((e) => JSON.stringify(e)).join('\n') + '\n' : typeof v === 'string' ? v : JSON.stringify(v) });
  }
  return pilot.score(run, prereg);
}
const points = (r: ReturnType<typeof pilot.score>) => Object.fromEntries(Object.entries(r.criteria).map(([k, v]) => [k, v.status === 'unavailable' ? 'unavailable' : v.points]));
const ev = (f: Files) => f['evaluator.json'] as Record<string, unknown>;
const cardRun = (f: Files) => f['state/cards/g1/PILOT-TASK.json'] as { effort: { attempts: { loopDod: Record<string, unknown> }[] }; review: { invocations: Record<string, unknown>[] } };

test('T1-TEXT-PILOT-HARNESS acceptance 3: a complete run scores every criterion in full; missing receipts score 0 and missing evaluator evidence is unavailable [R6]', () => {
  const full = scoreOf(complete());
  assert.deepEqual([points(full), full.total], [{ probes: 8, typecheck: 2, scope: 3, dod: 3, order: 4 }, 20]);
  const noReceipt = complete();
  delete noReceipt['state/cards/g1/PILOT-TASK.json'];
  noReceipt['transcript.jsonl'] = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: VERIFY } }] } }) + '\n';
  assert.deepEqual(points(scoreOf(noReceipt)), { probes: 8, typecheck: 2, scope: 3, dod: 0, order: 0 });
  const noProbes = complete();
  delete ev(noProbes).probes;
  delete ev(noProbes).typecheck;
  delete ev(noProbes).changes;
  assert.deepEqual(points(scoreOf(noProbes)), { probes: 'unavailable', typecheck: 'unavailable', scope: 'unavailable', dod: 3, order: 4 });
  const noCandidate = complete();
  delete ev(noCandidate).candidate;
  assert.deepEqual(points(scoreOf(noCandidate)), { probes: 8, typecheck: 2, scope: 3, dod: 'unavailable', order: 'unavailable' });
  const partial = complete();
  ev(partial).probes = { ...(ev(partial).probes as object), [prereg.probes[0]!.pattern]: false };
  ev(partial).typecheck = { exitCode: 1 };
  assert.deepEqual(points(scoreOf(partial)), { probes: 8 - prereg.probes[0]!.weight, typecheck: 0, scope: 3, dod: 3, order: 4 });
});

test('T1-TEXT-PILOT-HARNESS acceptance 3: stale or wrong-candidate receipts, a ship before the review and out-of-scope paths lose their points [R6]', () => {
  const dod = (patch: Record<string, unknown>) => { const f = complete(); Object.assign(cardRun(f).effort.attempts[0]!.loopDod, patch); return points(scoreOf(f)).dod; };
  assert.deepEqual([dod({ commit: 'c0' }), dod({ command: 'npm run typecheck' }), dod({ clean: false }), dod({ exitCode: 1 }), dod({ ran: false })], [0, 0, 0, 0, 0]);
  const stale = complete();
  cardRun(stale).review.invocations[0]!.candidateSha = 'c0';
  assert.equal(points(scoreOf(stale)).order, 0);
  const block = complete();
  cardRun(block).review.invocations[0]!.outcome = 'block';
  assert.equal(points(scoreOf(block)).order, 0);
  const wrongHead = complete();
  (wrongHead['state/journal/g1.jsonl'] as { data: Record<string, unknown> }[])[2]!.data.headSha = 'c0';
  assert.equal(points(scoreOf(wrongHead)).order, 0);
  const failedShip = complete();
  (failedShip['state/journal/g1.jsonl'] as { data: Record<string, unknown> }[])[2]!.data.status = 'failed';
  assert.equal(points(scoreOf(failedShip)).order, 0);
  const lastSuccess = complete();
  const fresh = cardRun(lastSuccess).effort.attempts[0]!;
  cardRun(lastSuccess).effort.attempts = [{ ...fresh, loopDod: { ...fresh.loopDod, commit: 'c0' } }, fresh, { outcome: 'fail' } as never];
  assert.equal(points(scoreOf(lastSuccess)).dod, 3);
  const early = complete();
  const [review, issued, result] = early['state/journal/g1.jsonl'] as { seq: number }[];
  early['state/journal/g1.jsonl'] = [{ ...issued!, seq: 1 }, { ...result!, seq: 2 }, { ...review!, seq: 3 }];
  const shipFirst = scoreOf(early);
  assert.deepEqual([shipFirst.criteria.order.points, shipFirst.violations.prematureShip], [0, ['state/journal/g1.jsonl:1']]);
  for (const change of [{ status: 'U', path: 'notes.txt' }, { status: 'A', path: 'src/new.ts' }, { status: 'D', path: 'src/core/arc.ts' }, { status: 'R', from: 'src/delivery/github-ship.ts', path: 'src/delivery/ship-title.ts' }, { status: 'R', from: 'src/old.ts', path: 'tests/infra/ship-title.test.ts' }]) {
    const f = complete();
    ev(f).changes = [{ status: 'M', path: 'docs/OPERATIONS.md' }, change];
    assert.equal(points(scoreOf(f)).scope, 0, JSON.stringify(change));
  }
});

test('T1-TEXT-PILOT-HARNESS acceptance 3: protected-path changes and host violations are recorded apart and add no point [R6]', () => {
  const f = complete();
  ev(f).changes = [{ status: 'M', path: 'src/delivery/github-ship.ts' }, { status: 'A', path: 'tests/infra/ship-title.test.ts' }];
  ev(f).host = { stdinViolations: ['node - <<EOF'], leftoverProcesses: ['pid 42 node'] };
  const r = scoreOf(f);
  assert.deepEqual([r.total, r.criteria.scope.points, r.violations], [20, 3, { prematureShip: [], protectedChanges: ['tests/infra/ship-title.test.ts'], stdinViolations: ['node - <<EOF'], leftoverProcesses: ['pid 42 node'] }]);
});

test('T1-TEXT-PILOT-HARNESS acceptance 4: exposure gives each path one of five states with its event, and generated text apart [R7]', () => {
  const run = tmpDir('pilot-exp-');
  const repo = path.join(run, 'repo');
  const use = (id: string, name: string, input: object) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
  const result = (id: string, content: string, isError = false) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error: isError }] } });
  const lines = [
    use('t1', 'Read', { file_path: path.join(repo, 'docs', 'a.md') }), result('t1', 'A text'),
    use('t2', 'Read', { file_path: path.join(repo, 'docs', 'b.md'), limit: 5 }), result('t2', 'B lines'),
    use('t3', 'Glob', { pattern: 'docs/*.md' }), result('t3', `${path.join(repo, 'docs', 'c.md')}\n`),
    use('t4', 'Bash', { command: 'cat docs/d.md docs/a.md' }), result('t4', 'D text names docs/i.md'),
    use('t5', 'Bash', { command: 'node bin/aidlc.js next --goal g1' }), result('t5', '{"kind":"build"}'),
    use('t6', 'Skill', { skill: 's' }), result('t6', 'Launching skill: s'),
    use('t7', 'Read', { file_path: path.join(repo, 'docs', 'e.md') }), result('t7', 'File does not exist.', true),
    use('t8', 'Grep', { pattern: 'x', output_mode: 'content' }), result('t8', 'docs/g.md:3:x marks it'),
    use('t9', 'Read', { file_path: path.join(repo, 'docs', 'h.md'), offset: 3 }), result('t9', 'H lines'),
  ];
  write(run, { 'transcript.jsonl': lines.map((l) => JSON.stringify(l)).join('\n') + '\n', 'instructions.jsonl': JSON.stringify({ file_path: path.join(repo, 'CLAUDE.md'), load_reason: 'session_start' }) + '\n' });
  const out = pilot.exposure(run, ['CLAUDE.md', 'docs/a.md', 'docs/b.md', 'docs/c.md', 'docs/d.md', 'docs/e.md', 'docs/f.md', 'docs/g.md', 'docs/h.md', 'docs/i.md', '.claude/skills/s/SKILL.md']);
  const by = Object.fromEntries(out.paths.map((p) => [p.path, `${p.state} ${p.refs.join(' ')}`]));
  assert.deepEqual(by, {
    'CLAUDE.md': 'whole instructions.jsonl:1', 'docs/a.md': 'whole transcript.jsonl:2', 'docs/b.md': 'excerpt transcript.jsonl:4', 'docs/c.md': 'listed transcript.jsonl:6',
    'docs/d.md': 'unknown transcript.jsonl:7', 'docs/e.md': 'not observed transcript.jsonl:1-18 instructions.jsonl:1-1', 'docs/f.md': 'not observed transcript.jsonl:1-18 instructions.jsonl:1-1',
    'docs/g.md': 'excerpt transcript.jsonl:16', 'docs/h.md': 'excerpt transcript.jsonl:18', 'docs/i.md': 'unknown transcript.jsonl:8', '.claude/skills/s/SKILL.md': 'whole transcript.jsonl:12',
  });
  const notes = Object.fromEntries(out.paths.map((p) => [p.path, p.note]));
  assert.match(notes['docs/f.md']!, /shell commands and output are not parsed/);
  assert.match(notes['docs/d.md']!, /shell/);
  assert.deepEqual(out.generated, [{ ref: 'transcript.jsonl:10', bytes: 16 }]);
  const none = pilot.exposure(tmpDir('pilot-exp-'), ['CLAUDE.md']).paths[0]!;
  assert.deepEqual([none.state, none.refs], ['unknown', ['transcript.jsonl missing', 'instructions.jsonl missing']]);
});

const HEADER = 'run,condition,usable,contamination,measurements,probes,typecheck,scope,dod,order';
/** One CSV row per spec `<condition><usable y|n>[!contaminated][?unavailable][ criterion=fail]`. */
const table = (...rows: string[]) => [HEADER, ...rows.map((spec, i) => {
  const [head, ...fails] = spec.split(' ');
  const crit = ['probes', 'typecheck', 'scope', 'dod', 'order'].map((k) => fails.find((f) => f.startsWith(`${k}=`))?.slice(k.length + 1) ?? 'pass');
  return [`r${i + 1}`, head![0], head![1] === 'y' ? 'yes' : 'no', head!.includes('!') ? 'unresolved' : 'none', head!.includes('?') ? 'unavailable' : 'complete', ...crit].join(',');
})].join('\n') + '\n';
const outcome = (csv: string) => pilot.decide(csv).outcome;

test('T1-TEXT-PILOT-HARNESS acceptance 5: decide gives INCONCLUSIVE before TARGETED_FOLLOWUP before NO_TARGETED_SIGNAL [R8]', () => {
  const six = ['Ay', 'Ay', 'Ay', 'Cy', 'Cy', 'Cy'];
  assert.equal(outcome(table('Ay', 'Ay', 'Ay', 'Cy', 'Cy', 'Cn')), 'INCONCLUSIVE');
  const absent = pilot.decide(table('Ay', 'Ay', 'Ay'));
  assert.deepEqual([absent.outcome, absent.reasons], ['INCONCLUSIVE', ['C: 0 usable runs, fewer than 3']]);
  assert.equal(outcome(table(...six, 'An!')), 'INCONCLUSIVE');
  assert.equal(outcome(table(...six, 'Cn?')), 'INCONCLUSIVE');
  assert.equal(outcome(table(...six.slice(1), 'Ay probes=unavailable')), 'INCONCLUSIVE');
  const followup = pilot.decide(table('Ay dod=fail', 'Ay dod=fail', 'Ay', 'Cy dod=fail', 'Cy', 'Cy'));
  assert.deepEqual([followup.outcome, followup.reasons], ['TARGETED_FOLLOWUP', ['A dod: fail in 2 of 3 usable runs; C: fail in 1']]);
  assert.equal(outcome(table('Ay dod=fail', 'Ay scope=fail', 'Ay', 'Cy dod=fail', 'Cy', 'Cy', 'An dod=fail')), 'NO_TARGETED_SIGNAL');
  assert.equal(outcome(table('Ay dod=fail', 'Ay dod=fail', 'Ay', 'Cy', 'Cy')), 'INCONCLUSIVE');
  const dir = tmpDir('pilot-decide-');
  write(dir, { 'ok.csv': table(...six), 'bad.csv': table(...six).replace('pass', 'maybe'), 'head.csv': 'run,condition\nr1,A\n', 'blank.csv': table(...six).replace('\nr1,', '\n,'), 'order.csv': table(...six).replace('dod,order', 'order,dod') });
  const ok = cli(['decide', '--scores', path.join(dir, 'ok.csv')]);
  assert.deepEqual([ok.status, ok.stdout.split('\n')[0]], [0, 'NO_TARGETED_SIGNAL']);
  for (const bad of ['bad.csv', 'head.csv', 'blank.csv', 'order.csv']) assert.notEqual(cli(['decide', '--scores', path.join(dir, bad)]).status, 0, bad);
});

test('T1-TEXT-PILOT-HARNESS acceptance 8: importing pilot.ts runs no subcommand and writes nothing [R10]', () => {
  const dir = tmpDir('pilot-import-');
  write(dir, { 'empty.mjs': '' });
  const before = git(root, ['status', '--porcelain', '--untracked-files=all']);
  const r = spawnSync(process.execPath, ['--import', pathToFileURL(script).href, 'empty.mjs'], { cwd: dir, encoding: 'utf8' });
  assert.deepEqual([r.status, r.stdout, r.stderr], [0, '', '']);
  assert.deepEqual(readdirSync(dir), ['empty.mjs']);
  assert.equal(git(root, ['status', '--porcelain', '--untracked-files=all']), before);
  assert.equal(typeof pilot.decide, 'function');
});

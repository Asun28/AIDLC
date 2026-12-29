// Card T1-SHIP-SCAN: github.secretScan runs after the base sync and before the push; a finding or an unavailable scanner pushes nothing.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ProjectConfig } from '../../src/config.ts';
import { GitHubShipPath, type GitHubShipOptions } from '../../src/delivery/github-ship.ts';
import { scriptedRunner, type ExecOptions, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { makeFixture, writeCard, goalForCards } from '../scenarios/_harness.ts';
import { tmpDir } from './helpers.ts';

const [HEAD, BASE_OID] = ['a'.repeat(40), 'd'.repeat(40)];
const RANGE = `${BASE_OID}..${HEAD}`;
const [RESOLVE_REMOTE, MERGE_TREE] = ['git rev-parse --verify --quiet refs/remotes/origin/main^{commit}', 'git merge-tree --write-tree HEAD'];
const [SCAN, U] = [{ command: ['scan', '--range={base}..{head}', '{head}'], timeoutMs: 1000, findingExitCode: 2 }, 'secret scan unavailable: '];
type Script = Record<string, Partial<ExecReceipt>>;
const dirs: string[] = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** A scripted runner as `runnerWith` of tests/infra/github-ship.test.ts that records each call as the command and its arguments joined by one space, with its options. */
function recording(overrides: Script = {}, throwOn?: string) {
  const calls: Array<{ line: string; options: ExecOptions | undefined }> = [];
  const inner = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' }, 'git add -A': {}, 'git diff --cached --quiet': { exitCode: 1 }, 'git commit': {}, 'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main': {}, [RESOLVE_REMOTE]: { stdout: BASE_OID + '\n' }, [MERGE_TREE]: { stdout: 'e'.repeat(40) + '\n' },
    'git diff --name-only --diff-filter=U -z': { stdout: '' }, 'git push': {}, 'gh pr list': { stdout: '[]' }, 'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' }, 'gh pr merge': {},
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr view': { stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } }) }, ...overrides,
  });
  const runner: SyncRunner = (command, args, options) => (calls.push({ line: [command, ...args].join(' '), options }), command === throwOn ? assert.fail(new Error('boom')) : inner(command, args, options));
  return { runner, calls, lines: () => calls.map((c) => c.line) };
}

/** The fixture of tests/infra/github-ship.test.ts (worktree T1-A, a pass verdict for HEAD) with a path built on `runner`. */
function pathWith(runner: SyncRunner, secretScan?: GitHubShipOptions['secretScan']) {
  const root = tmpDir('aidlc-ghscan-');
  const wt = path.join(root, 'wt', 'T1-A');
  dirs.push(root);
  [path.join(wt, '.review'), path.join(root, '.git')].forEach((d) => mkdirSync(d, { recursive: true }));
  writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: HEAD }));
  return { wt, path: new GitHubShipPath({ mainRoot: root, worktreeRoot: path.join(root, 'wt'), repository: 'o/r', sleep: () => {}, runner, ...(secretScan ? { secretScan } : {}) }) };
}

test('T1-SHIP-SCAN acceptance 1 - github.secretScan parses with its defaults, is absent without the key, and refuses a blank argument and out-of-range numbers', () => {
  assert.deepEqual(ProjectConfig.parse({ github: { secretScan: { command: ['scan'] } } }).github.secretScan, { command: ['scan'], timeoutMs: 120000, findingExitCode: 1 });
  assert.equal(ProjectConfig.parse({}).github.secretScan, undefined);
  assert.ok(ProjectConfig.safeParse({ github: { secretScan: { command: [] } } }).success, 'an empty command parses');
  for (const bad of [{ command: ['scan', '  '] }, { timeoutMs: 0 }, { timeoutMs: 2147483648 }, { timeoutMs: 1.5 }, { findingExitCode: 0 }, { findingExitCode: 256 }, { findingExitCode: 1.5 }]) assert.equal(ProjectConfig.safeParse({ github: { secretScan: { command: ['scan'], ...bad } } }).success, false, JSON.stringify(bad));
});

test('T1-SHIP-SCAN acceptance 2 - a card runner built from the config scans before the push; a finding stops the card with reason risk, an unavailable scanner with reason tool, and neither pushes', () => {
  const shipThroughConfig = (scanExit: number) => {
    const fx = makeFixture();
    try {
      writeCard(fx, { id: 'T1-GATE', title: 'scan from config' });
      const [goal, card, dry] = [goalForCards(fx, ['T1-GATE']), fx.card('T1-GATE'), fx.runner()];
      const r = dry.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-GATE'));
      const built = dry.recordAttempt(fx.goal(goal.id), card, dry.next(fx.goal(goal.id), card, r.run).run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: HEAD });
      mkdirSync(path.join(fx.config.worktreeRoot, 'T1-GATE', '.review'), { recursive: true });
      const [rec, github] = [recording({ scan: { exitCode: scanExit } }), { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1, secretScan: SCAN }];
      const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, gateRequired: true, shipPath: 'github', repository: 'o/r', github }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, runner: rec.runner });
      const shipped = runner.next(fx.goal(goal.id), card, built);
      return { got: [shipped.run.state, shipped.run.stop?.reason, rec.lines().filter((l) => l.startsWith('git push')).length], narration: shipped.directive.narration };
    } finally { fx.cleanup(); }
  };
  for (const [exit, want] of [[2, ['STOP', 'risk', 0]], [1, ['STOP', 'tool', 0]], [0, ['CLOSE', undefined, 1]]] as const) assert.deepEqual(shipThroughConfig(exit).got, want, `scan exit ${exit}`);
});

test('T1-SHIP-SCAN acceptance 3 - scanCandidate runs nothing without a command, and on exit 0 returns the receipt of the resolved base and the head', () => {
  const none = recording();
  assert.deepEqual(pathWith(none.runner).path.scanCandidate('T1-A', 'main', HEAD), { status: 'none' });
  assert.deepEqual(pathWith(none.runner, { command: [], timeoutMs: 1000, findingExitCode: 2 }).path.scanCandidate('T1-A', 'main', HEAD), { status: 'none' });
  assert.deepEqual(none.lines(), []);
  const rec = recording({ scan: { exitCode: 0 } });
  const { wt, path: ship } = pathWith(rec.runner, SCAN);
  assert.deepEqual(ship.scanCandidate('T1-A', 'main', HEAD), { status: 'clean', receipt: { base: BASE_OID, head: HEAD } });
  assert.deepEqual(rec.lines(), [RESOLVE_REMOTE, `scan --range=${RANGE} ${HEAD}`]);
  assert.deepEqual([rec.calls[1]!.options!.cwd, rec.calls[1]!.options!.timeoutMs, rec.calls[1]!.options!.killTree], [wt, 1000, true]);
});

test("T1-SHIP-SCAN acceptance 4 - a finding and every way the scanner fails give the texts of detail 2 and no receipt, and no detail holds the scanner's output", () => {
  const out = { stdout: 'SECRET-abc', stderr: 'leak SECRET-abc' };
  const neither = (code: number) => `${U}exit ${code} on ${RANGE}, neither 0 nor the finding exit code 2`;
  const rows: Array<[string, Script, string, string, string?]> = [
    ['exit 2', { scan: { ...out, exitCode: 2 } }, 'finding', `secret scan exit 2, the finding exit code, on ${RANGE}`],
    ['exit 1', { scan: { ...out, exitCode: 1 } }, 'unavailable', neither(1)],
    ['exit 126', { scan: { ...out, exitCode: 126 } }, 'unavailable', neither(126)],
    ['exit -4058', { scan: { ...out, stderr: `${out.stderr}\n[spawn error] spawn scan ENOENT`, exitCode: -4058 } }, 'unavailable', `${neither(-4058)}; spawn scan ENOENT`],
    ['no exit code', { scan: { ...out, exitCode: null } }, 'unavailable', `${U}no exit code on ${RANGE}`],
    ['timed out', { scan: { ...out, exitCode: 0, timedOut: true } }, 'unavailable', `${U}timed out after 1000 ms on ${RANGE}`],
    ['throws', { scan: out }, 'unavailable', `${U}boom`, 'scan'],
    ['base exit 128', { [RESOLVE_REMOTE]: { exitCode: 128, stdout: BASE_OID }, scan: out }, 'unavailable', `${U}refs/remotes/origin/main does not resolve to a commit`],
    ['base empty', { [RESOLVE_REMOTE]: { stdout: '' }, scan: out }, 'unavailable', `${U}refs/remotes/origin/main does not resolve to a commit`],
  ];
  for (const [name, overrides, status, detail, throwOn] of rows) {
    const rec = recording(overrides, throwOn);
    const result = pathWith(rec.runner, SCAN).path.scanCandidate('T1-A', 'main', HEAD);
    assert.deepEqual(result, { status, detail }, name);
    assert.ok(!JSON.stringify(result).includes('SECRET'), name);
    if (name.startsWith('base')) assert.ok(!rec.lines().some((l) => l.startsWith('scan')), `${name}: no scan after a failed base call`);
  }
});

test('T1-SHIP-SCAN acceptance 5 - a ship scans after the base sync and before the push; a finding is secrets-blocked and an unavailable scanner push-failed, with nothing pushed', () => {
  const shipWith = (scan: Partial<ExecReceipt>, outcome: string, line: string) => {
    const rec = recording({ scan });
    const r = pathWith(rec.runner, SCAN).path.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    const [lines, out] = [rec.lines(), r.receipt.stdout.split('\n')];
    const at = (prefix: string) => lines.findIndex((l) => l.startsWith(prefix));
    assert.ok(r.outcome === outcome && out.includes(line), r.receipt.stdout);
    assert.ok(at(MERGE_TREE) >= 0 && at('scan') > at(MERGE_TREE) && (at('git push') < 0 || at('scan') < at('git push')), lines.join('\n'));
    return { out, at, pushed: lines.some((l) => l.startsWith('git push') || l.startsWith('gh pr create')) };
  };
  const findingLine = `check-secrets: secret scan exit 2, the finding exit code, on ${RANGE}; nothing pushed`;
  const finding = shipWith({ exitCode: 2 }, 'secrets-blocked', findingLine);
  assert.ok(finding.out[finding.out.indexOf(findingLine) + 1] === '[SAGA-FAIL]' && !finding.pushed, finding.out.join('\n'));
  // A tree kill can end a timed-out scan with the finding exit code; the timeout decides.
  assert.equal(shipWith({ exitCode: 2, timedOut: true }, 'push-failed', `[SHIP-PUSH-FAIL] ${U}timed out after 1000 ms on ${RANGE}; nothing pushed`).pushed, false);
  const clean = shipWith({ exitCode: 0 }, 'merged', `secret scan clean: ${RANGE}`);
  assert.ok(clean.at('scan') >= 0 && clean.at('git push') > clean.at('scan'), 'the clean ship records git push after the scan');
});

test('T1-SHIP-SCAN acceptance 6 - without a scan command a ship runs the commands and prints the lines of a ship built without the option', () => {
  const shipWith = (secretScan?: GitHubShipOptions['secretScan']) => {
    const rec = recording({ scan: { exitCode: 2 } });
    return { lines: rec.lines, out: pathWith(rec.runner, secretScan).path.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).receipt.stdout.split('\n') };
  };
  const [without, empty] = [shipWith(), shipWith({ command: [], timeoutMs: 1000, findingExitCode: 2 })];
  assert.deepEqual([empty.lines(), empty.out], [without.lines(), without.out]);
  assert.ok(!empty.out.some((l) => l.includes('secret scan')), empty.out.join('\n'));
});

test('T0-SHIP-GITLEAKS acceptance 1 - the scan of this repository gives gitleaks the range of the candidate, and only exit code 3 is a finding [R1] [R4]', () => {
  const githubOf = (file: string) => ProjectConfig.parse(JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', file), 'utf8'))).github;
  const scan = githubOf('aidlc.config.json').secretScan;
  assert.deepEqual(scan?.command, ['gitleaks', 'git', '--redact', '--no-banner', '--exit-code', '3', '--log-opts={base}..{head}', '.']);
  for (const [exitCode, status] of [[0, 'clean'], [3, 'finding'], [1, 'unavailable'], [-4058, 'unavailable']] as const) {
    const rec = recording({ gitleaks: { exitCode } });
    assert.equal(pathWith(rec.runner, scan).path.scanCandidate('T1-A', 'main', HEAD).status, status, `exit ${exitCode}`);
    assert.deepEqual(rec.lines(), [RESOLVE_REMOTE, `gitleaks git --redact --no-banner --exit-code 3 --log-opts=${RANGE} .`]);
  }
  const template = githubOf('templates/aidlc.config.json');
  assert.deepEqual([template.secretScan, template.publishAtReview], [undefined, undefined], 'a new repository names its own scanner');
});

test('T0-SHIP-SCAN-FAILURE acceptance 1 - github.secretScan.failurePattern is absent by default, parses as a regular expression, and refuses a blank one, a broken one and one that matches an empty line [R1]', () => {
  const parse = (failurePattern?: string) => ProjectConfig.safeParse({ github: { secretScan: { command: ['scan'], ...(failurePattern === undefined ? {} : { failurePattern }) } } });
  assert.equal(parse().data?.github.secretScan?.failurePattern, undefined);
  assert.equal(parse('^ERR ').data?.github.secretScan?.failurePattern, '^ERR ');
  for (const bad of ['', '  ', '(', '^$', 'ERR|']) assert.equal(parse(bad).success, false, JSON.stringify(bad));
});

test('T0-SHIP-SCAN-FAILURE acceptance 2 - a scan that exits 0 and prints a line of the pattern is unavailable and pushes nothing; every other end stays [R2] [R3]', () => {
  const scan = ProjectConfig.parse(JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'aidlc.config.json'), 'utf8'))).github.secretScan!;
  // Recorded from gitleaks 8.30.1 on 2026-12-28: a range from an unknown commit, and a range that git reads.
  const failed = '\u001b[90m7:20PM\u001b[0m \u001b[31mERR\u001b[0m \u001b[1m[git] fatal: Invalid revision range 0123456789012345678901234567890123456789..HEAD\u001b[0m\n\u001b[90m7:20PM\u001b[0m \u001b[31mERR\u001b[0m \u001b[36merror=\u001b[0m\u001b[31m\u001b[1m"stderr is not empty"\u001b[0m\u001b[0m\n\u001b[90m7:20PM\u001b[0m \u001b[32mINF\u001b[0m \u001b[1m0 commits scanned.\u001b[0m\n\u001b[90m7:20PM\u001b[0m \u001b[32mINF\u001b[0m \u001b[1mno leaks found\u001b[0m\n';
  const read = '\u001b[90m7:20PM\u001b[0m \u001b[32mINF\u001b[0m \u001b[1m2 commits scanned.\u001b[0m\n\u001b[90m7:20PM\u001b[0m \u001b[32mINF\u001b[0m \u001b[1mno leaks found\u001b[0m\n';
  const clean = read + '7:20PM WRN path ERR here\n';
  const unavailable = { status: 'unavailable', detail: `${U}exit 0 on ${RANGE}, but a line of its output matches github.secretScan.failurePattern` };
  const receipt = { status: 'clean', receipt: { base: BASE_OID, head: HEAD } };
  const run = (receipt: Partial<ExecReceipt>, options = scan) => pathWith(recording({ gitleaks: receipt }).runner, options).path.scanCandidate('T1-A', 'main', HEAD);
  assert.deepEqual(run({ exitCode: 0, stderr: failed }), unavailable);
  assert.deepEqual(run({ exitCode: 0, stdout: failed }), unavailable);
  assert.deepEqual(run({ exitCode: 0, stderr: read + failed.replaceAll('\n', '\r\n') }), unavailable, 'a later line, ended by CRLF');
  const cut = failed.slice(0, failed.indexOf('\n'));
  for (const stream of ['stdout', 'stderr']) {
    for (const text of [cut, read + cut]) assert.deepEqual(run({ exitCode: 0, [stream]: text }), unavailable, `${stream}: a recorded line without a line end`);
    const ends = (text: string) => run({ exitCode: 0, [stream]: text }, { ...scan, failurePattern: '^ERR$' });
    assert.deepEqual([ends('ERR'), ends('ERR\r\nok'), ends('ERR\r')], [unavailable, unavailable, receipt], stream);
  }
  assert.deepEqual(run({ exitCode: 0, stdout: 'ok', stderr: 'ERR' }, { ...scan, failurePattern: '^ERR$' }), unavailable, 'each stream on its own');
  assert.deepEqual(run({ exitCode: 0, stderr: clean }), receipt);
  assert.deepEqual(run({ exitCode: 0, stderr: failed }, { ...scan, failurePattern: undefined }), receipt, 'without a pattern the exit code decides');
  assert.deepEqual(run({ exitCode: 3, stderr: failed }).status, 'finding');
  const rec = recording({ gitleaks: { exitCode: 0, stderr: failed } });
  const shipped = pathWith(rec.runner, scan).path.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
  assert.equal(shipped.outcome, 'push-failed');
  assert.ok(!rec.lines().some((l) => l.startsWith('git push')), 'nothing pushed');
});

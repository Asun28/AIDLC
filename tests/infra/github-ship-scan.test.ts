// Card T1-SHIP-SCAN: the github ship path runs an optional local secret scan, github.secretScan, after the base sync and
// before the push; a finding is secrets-blocked, an unavailable scanner push-failed, and nothing is pushed in either case.
import { test, describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ProjectConfig } from '../../src/config.ts';
import { GitHubShipPath, type GitHubShipOptions } from '../../src/delivery/github-ship.ts';
import { scriptedRunner, type ExecOptions, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { makeFixture, writeCard, goalForCards } from '../scenarios/_harness.ts';
import { tmpDir } from './helpers.ts';

const HEAD = 'a'.repeat(40);
const BASE_OID = 'd'.repeat(40);
const RANGE = `${BASE_OID}..${HEAD}`;
const FETCH = 'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main';
const RESOLVE_REMOTE = 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}';
const MERGE_TREE = 'git merge-tree --write-tree HEAD';
const SCAN = { command: ['scan', '--range={base}..{head}', '{head}'], timeoutMs: 1000, findingExitCode: 2 };
const U = 'secret scan unavailable: ';

type Script = Record<string, Partial<ExecReceipt> | ((args: string[]) => Partial<ExecReceipt>)>;

function fixture() {
  const root = tmpDir('aidlc-ghscan-');
  const wtRoot = path.join(root, 'wt');
  const wt = path.join(wtRoot, 'T1-A');
  mkdirSync(path.join(wt, '.review'), { recursive: true });
  mkdirSync(path.join(root, '.git'), { recursive: true });
  writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: HEAD }));
  return { root, wtRoot, wt };
}

function script(overrides: Script = {}): Script {
  return {
    'gh api user -q .login': { stdout: 'alice\n' },
    'git add -A': {},
    'git diff --cached --quiet': { exitCode: 1 },
    'git commit': {},
    'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    [FETCH]: {},
    [RESOLVE_REMOTE]: { stdout: BASE_OID + '\n' },
    [MERGE_TREE]: { stdout: 'e'.repeat(40) + '\n' },
    'git diff --name-only --diff-filter=U -z': { stdout: '' },
    'git push': {},
    'gh pr list': { stdout: '[]' },
    'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr merge': {},
    'gh pr view': { stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } }) },
    ...overrides,
  };
}

/** A scripted runner that records each call as the command and its arguments joined by one space, with its options. */
function recording(overrides: Script = {}, throwOn?: string) {
  const calls: Array<{ line: string; options: ExecOptions | undefined }> = [];
  const inner = scriptedRunner(script(overrides));
  const runner: SyncRunner = (command, args, options) => {
    const line = [command, ...args].join(' ');
    calls.push({ line, options });
    if (throwOn !== undefined && line.startsWith(throwOn)) throw new Error('boom');
    return inner(command, args, options);
  };
  return { runner, calls, lines: () => calls.map((c) => c.line) };
}

describe('T1-SHIP-SCAN', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const pathWith = (runner: SyncRunner, secretScan?: GitHubShipOptions['secretScan']) => {
    const f = fixture();
    dirs.push(f.root);
    return { f, path: new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', sleep: () => {}, runner, ...(secretScan ? { secretScan } : {}) }) };
  };

  test('T1-SHIP-SCAN acceptance 1 - github.secretScan parses with its defaults, is absent without the key, and refuses a blank argument and out-of-range numbers', () => {
    assert.deepEqual(ProjectConfig.parse({ github: { secretScan: { command: ['scan'] } } }).github.secretScan, { command: ['scan'], timeoutMs: 120000, findingExitCode: 1 });
    assert.equal(ProjectConfig.parse({}).github.secretScan, undefined);
    assert.ok(ProjectConfig.safeParse({ github: { secretScan: { command: [] } } }).success, 'an empty command parses');
    const refused = [{ command: ['scan', '  '] }, { command: ['scan'], timeoutMs: 0 }, { command: ['scan'], timeoutMs: 2147483648 }, { command: ['scan'], timeoutMs: 1.5 }, { command: ['scan'], findingExitCode: 0 }, { command: ['scan'], findingExitCode: 256 }, { command: ['scan'], findingExitCode: 1.5 }];
    for (const secretScan of refused) assert.equal(ProjectConfig.safeParse({ github: { secretScan } }).success, false, JSON.stringify(secretScan));
  });

  function shipThroughConfig(scanExit: number) {
    const fx = makeFixture();
    try {
      writeCard(fx, { id: 'T1-GATE', title: 'scan from config' });
      const goal = goalForCards(fx, ['T1-GATE']);
      const card = fx.card('T1-GATE');
      const dry = fx.runner();
      let r = dry.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-GATE'));
      r = dry.next(fx.goal(goal.id), card, r.run);
      const built = dry.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: HEAD });
      mkdirSync(path.join(fx.config.worktreeRoot, 'T1-GATE', '.review'), { recursive: true });
      const rec = recording({ scan: { exitCode: scanExit } });
      const github = { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1, secretScan: SCAN };
      // No ship path is injected: the runner builds it from the config, so the block below is the only way the option reaches the path.
      const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, gateRequired: true, shipPath: 'github', repository: 'o/r', github }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, runner: rec.runner });
      const shipped = runner.next(fx.goal(goal.id), card, built);
      return { kind: shipped.directive.kind, state: shipped.run.state, stopReason: shipped.run.stop?.reason, narration: shipped.directive.narration, pushes: rec.lines().filter((l) => l.startsWith('git push')).length };
    } finally {
      fx.cleanup();
    }
  }

  test('T1-SHIP-SCAN acceptance 2 - a card runner built from the config scans before the push; a finding stops the card with reason risk, an unavailable scanner with reason tool, and neither pushes', () => {
    const finding = shipThroughConfig(2);
    assert.deepEqual([finding.state, finding.stopReason, finding.pushes], ['STOP', 'risk', 0], finding.narration);
    const unavailable = shipThroughConfig(1);
    assert.deepEqual([unavailable.state, unavailable.stopReason, unavailable.pushes], ['STOP', 'tool', 0], unavailable.narration);
    const clean = shipThroughConfig(0);
    assert.equal(clean.pushes, 1, clean.narration);
    assert.notEqual(clean.state, 'STOP', clean.narration);
  });

  test('T1-SHIP-SCAN acceptance 3 - scanCandidate runs nothing without a command, and on exit 0 returns the receipt of the resolved base and the head', () => {
    const none = recording();
    assert.deepEqual(pathWith(none.runner).path.scanCandidate('T1-A', 'main', HEAD), { status: 'none' });
    assert.deepEqual(pathWith(none.runner, { command: [], timeoutMs: 1000, findingExitCode: 2 }).path.scanCandidate('T1-A', 'main', HEAD), { status: 'none' });
    assert.deepEqual(none.lines(), []);
    const rec = recording({ scan: { exitCode: 0 } });
    const { f, path: ship } = pathWith(rec.runner, SCAN);
    assert.deepEqual(ship.scanCandidate('T1-A', 'main', HEAD), { status: 'clean', receipt: { base: BASE_OID, head: HEAD } });
    assert.deepEqual(rec.lines(), [RESOLVE_REMOTE, `scan --range=${RANGE} ${HEAD}`]);
    const scan = rec.calls[1]!.options!;
    assert.deepEqual([scan.cwd, scan.timeoutMs, scan.killTree], [f.wt, 1000, true]);
  });

  test("T1-SHIP-SCAN acceptance 4 - a finding and every way the scanner fails give the texts of detail 2 and no receipt, and no detail holds the scanner's output", () => {
    const out = { stdout: 'SECRET-abc', stderr: 'leak SECRET-abc' };
    const rows: Array<{ name: string; overrides: Script; throwOn?: string; status: string; detail: string }> = [
      { name: 'exit 2', overrides: { scan: { ...out, exitCode: 2 } }, status: 'finding', detail: `secret scan exit 2, the finding exit code, on ${RANGE}` },
      { name: 'exit 1', overrides: { scan: { ...out, exitCode: 1 } }, status: 'unavailable', detail: `${U}exit 1 on ${RANGE}, neither 0 nor the finding exit code 2` },
      { name: 'exit 126', overrides: { scan: { ...out, exitCode: 126 } }, status: 'unavailable', detail: `${U}exit 126 on ${RANGE}, neither 0 nor the finding exit code 2` },
      { name: 'exit -4058', overrides: { scan: { stdout: out.stdout, stderr: `${out.stderr}\n[spawn error] spawn scan ENOENT`, exitCode: -4058 } }, status: 'unavailable', detail: `${U}exit -4058 on ${RANGE}, neither 0 nor the finding exit code 2; spawn scan ENOENT` },
      { name: 'no exit code', overrides: { scan: { ...out, exitCode: null } }, status: 'unavailable', detail: `${U}no exit code on ${RANGE}` },
      { name: 'timed out', overrides: { scan: { ...out, exitCode: 0, timedOut: true } }, status: 'unavailable', detail: `${U}timed out after 1000 ms on ${RANGE}` },
      { name: 'throws', overrides: { scan: out }, throwOn: 'scan', status: 'unavailable', detail: `${U}boom` },
      { name: 'base exit 128', overrides: { [RESOLVE_REMOTE]: { exitCode: 128 }, scan: out }, status: 'unavailable', detail: `${U}refs/remotes/origin/main does not resolve to a commit` },
      { name: 'base empty', overrides: { [RESOLVE_REMOTE]: { stdout: '' }, scan: out }, status: 'unavailable', detail: `${U}refs/remotes/origin/main does not resolve to a commit` },
    ];
    for (const row of rows) {
      const rec = recording(row.overrides, row.throwOn);
      const result = pathWith(rec.runner, SCAN).path.scanCandidate('T1-A', 'main', HEAD);
      assert.deepEqual(result, { status: row.status, detail: row.detail }, row.name);
      assert.ok(!JSON.stringify(result).includes('SECRET'), row.name);
      if (row.name.startsWith('base')) assert.ok(!rec.lines().some((l) => l.startsWith('scan')), `${row.name}: no scan after a failed base call`);
    }
  });

  test('T1-SHIP-SCAN acceptance 5 - a ship scans after the base sync and before the push; a finding is secrets-blocked and an unavailable scanner push-failed, with nothing pushed', () => {
    const shipWith = (scan: Partial<ExecReceipt>) => {
      const rec = recording({ scan });
      const r = pathWith(rec.runner, SCAN).path.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      const lines = rec.lines();
      const at = (prefix: string) => lines.findIndex((l) => l.startsWith(prefix));
      return { r, out: r.receipt.stdout.split('\n'), lines, at };
    };
    const finding = shipWith({ exitCode: 2 });
    assert.equal(finding.r.outcome, 'secrets-blocked', finding.r.receipt.stdout);
    const line = finding.out.indexOf(`check-secrets: secret scan exit 2, the finding exit code, on ${RANGE}; nothing pushed`);
    assert.ok(line >= 0 && finding.out[line + 1] === '[SAGA-FAIL]', finding.r.receipt.stdout);
    assert.ok(!finding.lines.some((l) => l.startsWith('git push') || l.startsWith('gh pr create')), finding.lines.join('\n'));
    assert.ok(finding.at('scan') > finding.at(MERGE_TREE) && finding.at(MERGE_TREE) >= 0);
    const timedOut = shipWith({ exitCode: 0, timedOut: true });
    assert.equal(timedOut.r.outcome, 'push-failed', timedOut.r.receipt.stdout);
    assert.ok(timedOut.out.includes(`[SHIP-PUSH-FAIL] ${U}timed out after 1000 ms on ${RANGE}; nothing pushed`), timedOut.r.receipt.stdout);
    assert.ok(!timedOut.lines.some((l) => l.startsWith('git push')));
    assert.ok(timedOut.at('scan') > timedOut.at(MERGE_TREE) && timedOut.at(MERGE_TREE) >= 0);
    const clean = shipWith({ exitCode: 0 });
    assert.equal(clean.r.outcome, 'merged', clean.r.receipt.stdout);
    assert.ok(clean.out.includes(`secret scan clean: ${RANGE}`), clean.r.receipt.stdout);
    assert.ok(clean.at('scan') > clean.at(MERGE_TREE) && clean.at(MERGE_TREE) >= 0 && clean.at('scan') < clean.at('git push'), clean.lines.join('\n'));
  });

  test('T1-SHIP-SCAN acceptance 6 - without a scan command a ship runs the commands and prints the lines of a ship built without the option', () => {
    const shipWith = (secretScan?: GitHubShipOptions['secretScan']) => {
      const rec = recording({ scan: { exitCode: 2 } });
      const r = pathWith(rec.runner, secretScan).path.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      return { lines: rec.lines(), out: r.receipt.stdout.split('\n') };
    };
    const without = shipWith();
    const empty = shipWith({ command: [], timeoutMs: 1000, findingExitCode: 2 });
    assert.deepEqual(empty.lines, without.lines);
    assert.deepEqual(empty.out, without.out);
    assert.ok(!empty.out.some((l) => l.includes('secret scan')), empty.out.join('\n'));
  });
});

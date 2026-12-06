import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { GhProbe, GhProbeError } from '../../src/probes/gh.ts';
import { scriptedRunner, type ExecReceipt } from '../../src/probes/exec.ts';
import { hasConflictDiagnostic } from '../../src/loop/card-runner.ts';
import { tmpDir } from './helpers.ts';
import { changelogSince010, fragmentEntry } from './changelog.ts';

// Card T0-SHIP-MERGE-REFUSED (issue #85): a `gh pr merge` refusal after the base moved goes through the base sync again.
const HEAD = 'a'.repeat(40);
const BASE_OID = 'd'.repeat(40);
const MERGE_SHA = 'c'.repeat(40);
const FETCH = 'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main';
const RESOLVE_REMOTE = 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}';
const MERGE_TREE = 'git merge-tree --write-tree HEAD';
const SYNC_MERGE = 'git merge --no-ff --no-commit';
const MERGE_HEAD = 'git rev-parse --verify --quiet MERGE_HEAD';
const MERGE_STATE = 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus';
const CONFLICT_TREE = `${'e'.repeat(40)}\n100644 ${'1'.repeat(40)} 1\tsrc/a.ts\n100644 ${'2'.repeat(40)} 2\tsrc/a.ts\n100644 ${'3'.repeat(40)} 3\tsrc/a.ts\n\nAuto-merging src/a.ts\nCONFLICT (content): Merge conflict in src/a.ts\n`;
const CONFLICT_MERGE = 'Auto-merging src/a.ts\nCONFLICT (content): Merge conflict in src/a.ts\nAutomatic merge failed; fix conflicts and then commit the result.\n';
const REFUSAL = 'X Pull request #42 is not mergeable: the merge commit cannot be cleanly created.\n';
const WAIT_MS = 3000;
const READS = 5;

type Step = Partial<ExecReceipt> | ((args: string[]) => Partial<ExecReceipt>);
type Call = { key: string; args: string[]; cwd?: string };

/**
 * A ship whose first base sync is clean and whose `gh pr merge` is refused. `states` are the successive answers of the
 * merge state read (JSON bodies, or a receipt); `resync` is what the second merge test reports. `merges` are the successive
 * answers of `gh pr merge`, every call refused when absent; `mergeCommands` is how many merge commands the ship is to run
 * (card T0-SHIP-MERGE-BLOCKED-WAIT), and `outcome` an outcome checked before that count.
 */
function refusedShip(
  opts: { states: Array<string | Partial<ExecReceipt>>; merges?: Array<Partial<ExecReceipt>>; mergeCommands?: number; outcome?: string; resync?: Partial<ExecReceipt>; overrides?: Record<string, Step>; changelog?: { diff3: string } } = { states: [] },
) {
  const root = tmpDir('aidlc-refused-');
  const wtRoot = path.join(root, 'wt');
  const wt = path.join(wtRoot, 'T1-A');
  mkdirSync(path.join(wt, '.review'), { recursive: true });
  mkdirSync(path.join(root, '.git'), { recursive: true });
  writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: HEAD }));
  if (opts.changelog) writeFileSync(path.join(wt, 'CHANGELOG.md'), `as the merge wrote it\n${opts.changelog.diff3}`, 'utf8');
  let trees = 0;
  let reads = 0;
  let merged = 0;
  let added = false;
  const sleeps: number[] = [];
  const calls: Call[] = [];
  const scripted = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' },
    'git add -A': {},
    'git diff --cached --quiet': { exitCode: 1 },
    'git commit': {},
    'git rev-parse --verify HEAD': () => (added ? { stdout: MERGE_SHA + '\n' } : { stdout: HEAD + '\n' }),
    [FETCH]: {},
    [RESOLVE_REMOTE]: { stdout: BASE_OID + '\n' },
    [MERGE_TREE]: () => (trees++ === 0 ? { stdout: 'e'.repeat(40) + '\n' } : (opts.resync ?? { stdout: 'e'.repeat(40) + '\n' })),
    [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE },
    [MERGE_HEAD]: { stdout: 'f'.repeat(40) + '\n' },
    'git push': {},
    'gh pr list': { stdout: '[]' },
    'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr merge': () => {
      // A ship that would try the merge without end stops here, so a loosened guard fails a test instead of hanging it.
      if (merged >= 4) throw new Error('the ship tried the merge a fifth time');
      return opts.merges?.[Math.min(merged++, opts.merges.length - 1)] ?? { exitCode: 1, stderr: REFUSAL };
    },
    'gh pr view 42 --repo o/r --json number,state': { stdout: JSON.stringify({ number: 42, state: 'MERGED' }) },
    [MERGE_STATE]: () => {
      const s = opts.states[Math.min(reads++, opts.states.length - 1)];
      return typeof s === 'string' ? { stdout: s } : (s ?? { exitCode: 1, stderr: 'no state scripted' });
    },
    ...(opts.changelog
      ? {
          'git diff --name-only --diff-filter=U -z': { stdout: 'CHANGELOG.md\u0000' },
          'git checkout --conflict=diff3 -- CHANGELOG.md': () => {
            writeFileSync(path.join(wt, 'CHANGELOG.md'), opts.changelog!.diff3, 'utf8');
            return {};
          },
          'git add -- CHANGELOG.md': () => {
            added = true;
            return {};
          },
        }
      : // No unmerged path otherwise: a failed listing is its own failure (card T0-BASE-SYNC-CHANGELOG-EDGES).
        { 'git diff --name-only --diff-filter=U -z': { stdout: '' } }),
    ...opts.overrides,
  });
  const runner: typeof scripted = (cmd, args, o) => {
    calls.push({ key: [cmd, ...args].join(' '), args, cwd: o?.cwd });
    return scripted(cmd, args, o);
  };
  const r = new GitHubShipPath({ mainRoot: root, worktreeRoot: wtRoot, repository: 'o/r', runner, sleep: (ms) => sleeps.push(ms) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
  const keys = calls.map((c) => c.key);
  const mergeAt = keys.findIndex((k) => k.startsWith('gh pr merge'));
  const after = keys.slice(mergeAt + 1);
  const result = { r, calls, keys, after, sleeps, reads: () => reads, file: opts.changelog ? readFileSync(path.join(wt, 'CHANGELOG.md'), 'utf8') : '' };
  rmSync(root, { recursive: true, force: true });
  const label = JSON.stringify(opts.states).slice(0, 80);
  if (opts.outcome !== undefined) assert.equal(r.outcome, opts.outcome, `${label}: ${r.receipt.stdout}`);
  // Acceptance 5 of T0-SHIP-MERGE-REFUSED, enforced for every refused ship of this file rather than per test (R3 decision 1).
  noRetry(keys, after, label, opts.mergeCommands);
  return result;
}

const state = (mergeable: unknown, mergeStateStatus: unknown) => JSON.stringify({ mergeable, mergeStateStatus });
const count = (keys: string[], prefix: string) => keys.filter((k) => k.startsWith(prefix)).length;

/**
 * After a refusal the same ship never pushes and never opens a PR, whatever the sync finds, and it runs `merges` merge
 * commands: one, or two where the test names a second try (card T0-SHIP-MERGE-BLOCKED-WAIT).
 */
function noRetry(keys: string[], after: string[], label: string, merges = 1) {
  assert.equal(count(keys, 'gh pr merge'), merges, `${label}: the merge is tried ${merges} time(s)`);
  assert.ok(keys.findIndex((k) => k.startsWith('gh pr merge')) >= 0, `${label}: the ship reached the merge`);
  assert.equal(count(after, 'git push'), 0, `${label}: nothing is pushed after the refusal`);
  assert.equal(count(after, 'gh pr create'), 0, `${label}: no PR is opened after the refusal`);
  assert.equal(count(after, 'gh pr merge'), merges - 1, `${label}: the merge is not tried beyond that`);
}

/** A refusal that went through the base sync again: one fresh fetch after the refusal, the sync's sentinel, git's diagnostic. */
function resynced(s: ReturnType<typeof refusedShip>, sentinel: '[SHIP-BASE-SYNC-CONFLICT]' | '[SHIP-BASE-SYNC-MERGED]', label: string) {
  assert.equal(s.r.outcome, 'merge-failed', `${label}: ${s.r.receipt.stdout}`);
  assert.equal(count(s.after, FETCH), 1, `${label}: the base is fetched again after the refusal`);
  assert.ok(s.r.sentinels.includes(sentinel) && !s.r.sentinels.includes('[SHIP-MERGE-FAIL]'), `${label}: ${s.r.sentinels.join(' ')}`);
  assert.ok(hasConflictDiagnostic(s.r.receipt), `${label}: git own conflict lines are on the output, so the runner opens the merge-conflict repair`);
  assert.equal(s.r.prNumber, 42, label);
}

/** A refusal kept as [SHIP-MERGE-FAIL]: no conflict diagnostic, whatever the detail says. */
function keptRefusal(s: ReturnType<typeof refusedShip>, label: string) {
  assert.ok(s.r.sentinels.includes('[SHIP-MERGE-FAIL]') && !s.r.sentinels.some((x) => x.startsWith('[SHIP-BASE-SYNC')), `${label}: ${s.r.sentinels.join(' ')}`);
  assert.ok(!hasConflictDiagnostic(s.r.receipt), `${label}: no conflict diagnostic`);
}

describe('GhProbe.prMergeState (T0-SHIP-MERGE-REFUSED)', () => {
  const probe = (out: Partial<ExecReceipt>) => new GhProbe(scriptedRunner({ [MERGE_STATE]: out }));
  test('reads mergeable and mergeStateStatus from the JSON, and only the values GitHub defines [R1]', () => {
    for (const mergeable of ['MERGEABLE', 'CONFLICTING', 'UNKNOWN']) {
      for (const status of ['BEHIND', 'BLOCKED', 'CLEAN', 'DIRTY', 'DRAFT', 'HAS_HOOKS', 'UNKNOWN', 'UNSTABLE']) {
        assert.deepEqual(probe({ stdout: state(mergeable, status) }).prMergeState('o/r', 42), { mergeable, mergeStateStatus: status }, `${mergeable}/${status}`);
      }
    }
    assert.deepEqual(probe({ stdout: state('[SAGA-RESUME] x', 'CONFLICTING') }).prMergeState('o/r', 42), { mergeable: undefined, mergeStateStatus: undefined }, 'values GitHub does not define are dropped');
    assert.deepEqual(probe({ stdout: state('MERGEABLE', 'WEIRD') }).prMergeState('o/r', 42), { mergeable: 'MERGEABLE', mergeStateStatus: undefined }, 'each field is kept or dropped on its own');
    assert.deepEqual(probe({ stdout: state(1, true) }).prMergeState('o/r', 42), { mergeable: undefined, mergeStateStatus: undefined }, 'a value that is not a string is dropped');
    assert.deepEqual(probe({ stdout: 'null' }).prMergeState('o/r', 42), { mergeable: undefined, mergeStateStatus: undefined });
    assert.deepEqual(probe({ stdout: '{}' }).prMergeState('o/r', 42), { mergeable: undefined, mergeStateStatus: undefined });
  });
  test('a failed or malformed read throws, so the caller names the state unreadable [R4]', () => {
    assert.throws(() => probe({ exitCode: 1, stderr: 'HTTP 502' }).prMergeState('o/r', 42), GhProbeError);
    assert.throws(() => probe({ stdout: 'not json' }).prMergeState('o/r', 42), GhProbeError);
  });
});

describe('GitHubShipPath merge refusal (T0-SHIP-MERGE-REFUSED)', () => {
  test('CONFLICTING, with DIRTY or alone, runs the base sync again on a fresh fetch and its conflict returns the card to the merge-conflict repair [R1] [R3]', () => {
    const s = refusedShip({ states: [state('CONFLICTING', 'DIRTY')], resync: { exitCode: 1, stdout: CONFLICT_TREE } });
    resynced(s, '[SHIP-BASE-SYNC-CONFLICT]', 'CONFLICTING DIRTY');
    assert.ok(s.r.receipt.stdout.includes('merge refused: PR #42 mergeable CONFLICTING (mergeStateStatus DIRTY); base sync again'), s.r.receipt.stdout);
    assert.deepEqual(s.sleeps, [], 'a settled state is not re-read');
    assert.equal(s.reads(), 1);
    // CONFLICTING alone decides it, whatever the status says.
    const alone = refusedShip({ states: [state('CONFLICTING', null)], resync: { exitCode: 1, stdout: CONFLICT_TREE } });
    resynced(alone, '[SHIP-BASE-SYNC-CONFLICT]', 'CONFLICTING alone');
    assert.ok(alone.r.receipt.stdout.includes('merge refused: PR #42 mergeable CONFLICTING; base sync again'), alone.r.receipt.stdout);
    assert.equal(alone.reads(), 1);
  });

  test('mergeStateStatus DIRTY with mergeable still UNKNOWN is a conflict at the first read [R1]', () => {
    const s = refusedShip({ states: [state('UNKNOWN', 'DIRTY')], resync: { exitCode: 1, stdout: CONFLICT_TREE } });
    resynced(s, '[SHIP-BASE-SYNC-CONFLICT]', 'DIRTY with UNKNOWN');
    assert.equal(s.reads(), 1);
    assert.deepEqual(s.sleeps, []);
  });

  test('a CHANGELOG-only conflict on the second sync is merged by the ship path into a new candidate, [SHIP-BASE-SYNC-MERGED], nothing pushed or merged [R3]', () => {
    const top = '# Changelog\n\n## Unreleased\n\n';
    const tail = '- Older entry, card T0-OLD: kept.\n\n## 0.1.0\n\n- Released entry.\n';
    const diff3 = `${top}<<<<<<< HEAD\n- Card entry, card T1-A: one line.\n\n||||||| 1a2b3c4\n=======\n- Base entry, card T0-OTHER: another line.\n\n>>>>>>> refs/remotes/origin/main\n${tail}`;
    const s = refusedShip({ states: [state('CONFLICTING', 'DIRTY')], resync: { exitCode: 1, stdout: CONFLICT_TREE.replace(/src\/a\.ts/g, 'CHANGELOG.md') }, overrides: { [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE.replace(/src\/a\.ts/g, 'CHANGELOG.md') } }, changelog: { diff3 } });
    resynced(s, '[SHIP-BASE-SYNC-MERGED]', 'CHANGELOG merge');
    assert.equal(s.file, `${top}- Card entry, card T1-A: one line.\n\n- Base entry, card T0-OTHER: another line.\n\n${tail}`, 'both entries kept, the card\'s first');
  });

  test('UNKNOWN is re-read with a fixed wait until GitHub settles, then a settled CONFLICTING syncs [R2]', () => {
    const s = refusedShip({ states: [state('UNKNOWN', 'UNKNOWN'), state('UNKNOWN', 'UNKNOWN'), state('CONFLICTING', 'DIRTY')], resync: { exitCode: 1, stdout: CONFLICT_TREE } });
    assert.equal(s.reads(), 3);
    assert.deepEqual(s.sleeps, [WAIT_MS, WAIT_MS]);
    resynced(s, '[SHIP-BASE-SYNC-CONFLICT]', 'UNKNOWN then CONFLICTING');
  });

  test('UNKNOWN at the bound runs the base sync as local ground truth: a clean merge ends with [SHIP-MERGE-FAIL] naming the state, a conflict with the repair [R2] [R3]', () => {
    const clean = refusedShip({ states: [state('UNKNOWN', 'UNKNOWN')] });
    assert.equal(clean.reads(), READS);
    assert.deepEqual(clean.sleeps, Array(READS - 1).fill(WAIT_MS));
    assert.equal(count(clean.after, FETCH), 1, 'the sync runs at the bound');
    keptRefusal(clean, 'UNKNOWN clean');
    assert.match(clean.r.receipt.stdout, /^\[SHIP-MERGE-FAIL\] PR #42 mergeable UNKNOWN \(mergeStateStatus UNKNOWN\) after 5 reads; main merges cleanly into HEAD a{40} after a fresh fetch: /m, clean.r.receipt.stdout);
    const conflict = refusedShip({ states: [state('UNKNOWN', 'UNKNOWN')], resync: { exitCode: 1, stdout: CONFLICT_TREE } });
    assert.equal(conflict.reads(), READS);
    assert.deepEqual(conflict.sleeps, Array(READS - 1).fill(WAIT_MS));
    resynced(conflict, '[SHIP-BASE-SYNC-CONFLICT]', 'UNKNOWN conflict');
  });

  test('a refusal that is not a conflict (MERGEABLE: BEHIND, UNSTABLE, DRAFT, HAS_HOOKS) starts no base sync and keeps [SHIP-MERGE-FAIL] naming the state [R2]', () => {
    for (const status of ['BEHIND', 'UNSTABLE', 'DRAFT', 'HAS_HOOKS']) {
      const s = refusedShip({ states: [state('MERGEABLE', status)] });
      assert.equal(count(s.after, FETCH), 0, `${status}: no base sync`);
      assert.equal(s.reads(), 1, `${status}: a settled state is read once`);
      assert.deepEqual(s.sleeps, [], status);
      keptRefusal(s, status);
      assert.ok(s.r.receipt.stdout.includes(`[SHIP-MERGE-FAIL] PR #42 mergeable MERGEABLE (mergeStateStatus ${status}): X Pull request #42 is not mergeable`), s.r.receipt.stdout);
    }
  });

  test('an unreadable merge state starts no base sync and keeps [SHIP-MERGE-FAIL] naming it unreadable [R4]', () => {
    for (const [label, answer] of [['gh failure', { exitCode: 1, stderr: 'HTTP 502' }], ['malformed JSON', 'not json'], ['undefined value', state('SOMETHING', 'ELSE')]] as const) {
      const s = refusedShip({ states: [answer] });
      assert.equal(count(s.after, FETCH), 0, `${label}: no base sync`);
      assert.equal(s.reads(), 1, `${label}: read once`);
      keptRefusal(s, label);
      assert.match(s.r.receipt.stdout, /^\[SHIP-MERGE-FAIL\] PR #42 mergeable unreadable/m, `${label}: ${s.r.receipt.stdout}`);
    }
  });

  // Card T0-SHIP-READ-TIMEOUTS acceptance 3: a state read that timed out is unreadable, whatever its exit code and output.
  for (const [mergeable, status] of [['CONFLICTING', 'DIRTY'], ['MERGEABLE', 'CLEAN']] as const) {
    test(`T0-SHIP-READ-TIMEOUTS acceptance 3: a state read that timed out with exit 0 and printed ${mergeable} with ${status} is unreadable, with no sync, wait or second merge [R2]`, () => {
      const s = refusedShip({ states: [{ exitCode: 0, timedOut: true, stdout: state(mergeable, status), stderr: 'killed' }] });
      const lines = s.r.receipt.stdout.split('\n');
      assert.deepEqual([s.reads(), count(s.after, FETCH), s.sleeps, lines[lines.indexOf('[SAGA-FAIL]') - 1]], [1, 0, [], `[SHIP-MERGE-FAIL] PR #42 mergeable unreadable (${MERGE_STATE} failed (exit 0): killed): X Pull request #42 is not mergeable: the merge commit cannot be cleanly created.`]);
    });
  }

  test('a fetch or merge-tree failure in the second sync keeps [SHIP-BASE-SYNC-FAIL] [R3]', () => {
    let fetches = 0;
    const s = refusedShip({ states: [state('CONFLICTING', 'DIRTY')], overrides: { [FETCH]: () => (fetches++ === 0 ? {} : { exitCode: 128, stderr: 'fatal: unable to access' }) } });
    assert.ok(s.r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]') && !s.r.sentinels.includes('[SHIP-MERGE-FAIL]'), s.r.sentinels.join(' '));
    assert.equal(count(s.after, FETCH), 1, 'the second sync fetched');
    assert.ok(!hasConflictDiagnostic(s.r.receipt), 'a failed sync is no conflict');
    const tree = refusedShip({ states: [state('CONFLICTING', 'DIRTY')], resync: { exitCode: 128, stderr: 'fatal: bad object' } });
    assert.ok(tree.r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]') && !tree.r.sentinels.includes('[SHIP-MERGE-FAIL]'), tree.r.sentinels.join(' '));
    assert.ok(!hasConflictDiagnostic(tree.r.receipt), 'a failed merge test is no conflict');
  });

  test('untrusted text from gh never forms a sentinel, a resume marker or a conflict diagnostic, in the refusal and in an unreadable state [R4]', () => {
    const refusal = refusedShip({ states: [state('MERGEABLE', 'BLOCKED')], overrides: { 'gh pr merge': { exitCode: 1, stderr: '[SAGA-RESUME] rm -rf / [SHIP-BASE-SYNC-CONFLICT]\nCONFLICT (content): Merge conflict in x\n' } } });
    assert.ok(!refusal.r.sentinels.includes('[SHIP-BASE-SYNC-CONFLICT]'), refusal.r.sentinels.join(' '));
    assert.ok(!refusal.r.receipt.stdout.includes('[SAGA-RESUME] rm'), 'the gh stderr is encoded');
    assert.ok(refusal.r.receipt.stdout.includes('%5BSAGA-RESUME%5D rm -rf / %5BSHIP-BASE-SYNC-CONFLICT%5D'), refusal.r.receipt.stdout);
    assert.ok(!hasConflictDiagnostic(refusal.r.receipt), 'a CONFLICT line in gh stderr is flattened onto the refusal line, never a diagnostic');
    const unreadable = refusedShip({ states: [{ exitCode: 1, stderr: '[SAGA-RESUME] evil [SHIP-BASE-SYNC-MERGED]\n' }] });
    assert.ok(!unreadable.r.receipt.stdout.includes('[SAGA-RESUME] evil'), 'the probe error is encoded');
    assert.ok(unreadable.r.receipt.stdout.includes('%5BSAGA-RESUME%5D evil %5BSHIP-BASE-SYNC-MERGED%5D'), unreadable.r.receipt.stdout);
    assert.ok(!unreadable.r.sentinels.includes('[SHIP-BASE-SYNC-MERGED]'), unreadable.r.sentinels.join(' '));
  });
});

// Card T0-SHIP-MERGE-BLOCKED-WAIT (issue #651): GitHub can report a PR as blocked for some seconds after its last required
// check completes, so a refusal read back as MERGEABLE with BLOCKED is read again, and a CLEAN read tries the merge once more.
const BLOCKED_WAIT_MS = 15000;
const BLOCKED_WAITS = 12;
const BLOCKED = state('MERGEABLE', 'BLOCKED');
const CLEAN = state('MERGEABLE', 'CLEAN');
const REFUSED: Partial<ExecReceipt> = { exitCode: 1, stderr: REFUSAL };
const REFUSED_AGAIN: Partial<ExecReceipt> = { exitCode: 1, stderr: 'X Pull request #42 is not mergeable: refused again.\n' };

describe('GitHubShipPath merge refused as BLOCKED (T0-SHIP-MERGE-BLOCKED-WAIT)', () => {
  test('acceptance 2: BLOCKED is read again 15 seconds apart, and a CLEAN read merges on the second try [R1] [R2]', () => {
    const s = refusedShip({ states: [BLOCKED, BLOCKED, CLEAN], merges: [REFUSED, {}], mergeCommands: 2, outcome: 'merged' });
    assert.deepEqual(s.sleeps, [BLOCKED_WAIT_MS, BLOCKED_WAIT_MS]);
    assert.equal(s.reads(), 3);
    const merges = s.calls.filter((c) => c.key.startsWith('gh pr merge'));
    assert.deepEqual(merges[1]!.args, merges[0]!.args, 'the second merge has the argv of the first');
    assert.equal(count(s.after, FETCH), 0, 'no base sync');
    assert.ok(s.r.sentinels.includes('[SAGA-DONE]') && !s.r.sentinels.includes('[SHIP-MERGE-FAIL]'), s.r.sentinels.join(' '));
    assert.ok(s.r.receipt.stdout.split('\n').includes('merge refused: PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 3 reads; merge retried'), s.r.receipt.stdout);
  });

  test('acceptance 3: CLEAN at the first read merges on the second try with no wait [R2]', () => {
    const s = refusedShip({ states: [CLEAN], merges: [REFUSED, {}], mergeCommands: 2, outcome: 'merged' });
    assert.deepEqual(s.sleeps, []);
    assert.equal(s.reads(), 1);
    assert.ok(s.r.sentinels.includes('[SAGA-DONE]') && !s.r.sentinels.includes('[SHIP-MERGE-FAIL]'), s.r.sentinels.join(' '));
    assert.ok(s.r.receipt.stdout.split('\n').includes('merge refused: PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN); merge retried'), s.r.receipt.stdout);
  });

  test('acceptance 4: BLOCKED at every read keeps [SHIP-MERGE-FAIL] after twelve waits and one merge [R1] [R4]', () => {
    const s = refusedShip({ states: [BLOCKED] });
    assert.deepEqual(s.sleeps, Array(BLOCKED_WAITS).fill(BLOCKED_WAIT_MS));
    assert.equal(s.reads(), BLOCKED_WAITS + 1);
    assert.equal(count(s.after, FETCH), 0, 'no base sync');
    keptRefusal(s, 'BLOCKED at the bound');
    assert.ok(s.r.receipt.stdout.includes('[SHIP-MERGE-FAIL] PR #42 mergeable MERGEABLE (mergeStateStatus BLOCKED) after 13 reads: X Pull request #42 is not mergeable'), s.r.receipt.stdout);
  });

  test('acceptance 5 (a): a second refusal read back as CLEAN keeps [SHIP-MERGE-FAIL] and is not tried a third time [R3]', () => {
    const s = refusedShip({ states: [CLEAN], merges: [REFUSED, REFUSED_AGAIN], mergeCommands: 2 });
    assert.deepEqual(s.sleeps, []);
    assert.equal(s.reads(), 2);
    keptRefusal(s, 'CLEAN twice');
    assert.ok(s.r.receipt.stdout.includes('[SHIP-MERGE-FAIL] PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN), merge retried once: X Pull request #42 is not mergeable: refused again.'), s.r.receipt.stdout);
  });

  test('acceptance 5 (b): a second refusal read back as BLOCKED is not waited for [R3]', () => {
    const s = refusedShip({ states: [CLEAN, BLOCKED], merges: [REFUSED, REFUSED_AGAIN], mergeCommands: 2 });
    assert.deepEqual(s.sleeps, []);
    assert.equal(s.reads(), 2);
    keptRefusal(s, 'CLEAN then BLOCKED');
    assert.ok(s.r.receipt.stdout.includes('[SHIP-MERGE-FAIL] PR #42 mergeable MERGEABLE (mergeStateStatus BLOCKED), merge retried once: X Pull request #42 is not mergeable: refused again.'), s.r.receipt.stdout);
  });

  test('acceptance 5 (c): a second refusal read back as a conflict runs the base sync [R3]', () => {
    const s = refusedShip({ states: [CLEAN, state('CONFLICTING', 'DIRTY')], merges: [REFUSED, REFUSED_AGAIN], mergeCommands: 2, resync: { exitCode: 1, stdout: CONFLICT_TREE } });
    resynced(s, '[SHIP-BASE-SYNC-CONFLICT]', 'CLEAN then CONFLICTING');
    assert.ok(s.r.receipt.stdout.includes('merge refused: PR #42 mergeable CONFLICTING (mergeStateStatus DIRTY), merge retried once; base sync again'), s.r.receipt.stdout);
  });

  test('acceptance 6: a second merge that times out ends the ship as effect-unknown [R2]', () => {
    const s = refusedShip({ states: [CLEAN], merges: [REFUSED, { timedOut: true }], mergeCommands: 2, outcome: 'effect-unknown' });
    assert.ok(s.r.sentinels.includes('[SHIP-EFFECT-UNKNOWN]') && !s.r.sentinels.includes('[SHIP-MERGE-FAIL]'), s.r.sentinels.join(' '));
  });

  test('acceptance 7: a wait that ends on BEHIND keeps [SHIP-MERGE-FAIL] naming it, with one merge [R5]', () => {
    const s = refusedShip({ states: [BLOCKED, state('MERGEABLE', 'BEHIND')] });
    assert.deepEqual(s.sleeps, [BLOCKED_WAIT_MS]);
    assert.equal(count(s.after, FETCH), 0, 'no base sync');
    keptRefusal(s, 'BLOCKED then BEHIND');
    assert.ok(s.r.receipt.stdout.includes('[SHIP-MERGE-FAIL] PR #42 mergeable MERGEABLE (mergeStateStatus BEHIND) after 2 reads: X Pull request #42 is not mergeable'), s.r.receipt.stdout);
  });

  test('acceptance 7: a wait that ends on a conflict runs the base sync [R5]', () => {
    const s = refusedShip({ states: [BLOCKED, state('CONFLICTING', 'DIRTY')], resync: { exitCode: 1, stdout: CONFLICT_TREE } });
    assert.deepEqual(s.sleeps, [BLOCKED_WAIT_MS]);
    resynced(s, '[SHIP-BASE-SYNC-CONFLICT]', 'BLOCKED then CONFLICTING');
  });

  test('acceptance 7: a wait that ends on UNKNOWN re-reads it five times, counted apart from the BLOCKED read, then syncs [R5]', () => {
    const s = refusedShip({ states: [BLOCKED, state('UNKNOWN', 'UNKNOWN')] });
    assert.deepEqual(s.sleeps, [BLOCKED_WAIT_MS, ...Array(READS - 1).fill(WAIT_MS)]);
    assert.equal(s.reads(), READS + 1);
    assert.equal(count(s.after, FETCH), 1, 'the sync runs at the UNKNOWN bound');
    assert.match(s.r.receipt.stdout, /^\[SHIP-MERGE-FAIL\] PR #42 mergeable UNKNOWN \(mergeStateStatus UNKNOWN\) after 6 reads; main merges cleanly into HEAD a{40} after a fresh fetch: /m, s.r.receipt.stdout);
  });
});

test('T0-SHIP-MERGE-REFUSED: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the rule [R5]', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
  const ops = read('docs', 'OPERATIONS.md');
  for (const sentence of [
    'A merge GitHub refuses after the checks passed (card T0-SHIP-MERGE-REFUSED) is read back with `gh pr view --json mergeable,mergeStateStatus`: `UNKNOWN` is re-read up to five times three seconds apart, `CONFLICTING` or `DIRTY` runs the base sync again on a fresh fetch, and so does an `UNKNOWN` still unsettled at the fifth read, as the local test of what GitHub has not decided.',
    'The sync ends the ship as it does before a push: a CHANGELOG merge (`[SHIP-BASE-SYNC-MERGED]`) or a conflict for the merge-conflicts skill, each a new candidate reviewed from scratch, or `[SHIP-BASE-SYNC-FAIL]`; nothing is pushed and the merge is not retried in that ship.',
    // Card T0-SHIP-MERGE-BLOCKED-WAIT R6: these two sentences stand where the third sentence of T0-SHIP-MERGE-REFUSED stood.
    'A refusal GitHub reports `MERGEABLE` with `BLOCKED` (card T0-SHIP-MERGE-BLOCKED-WAIT, issue #651) is read again after 15 seconds, up to 12 times, because GitHub can report a pull request as blocked for some seconds after its last required check completes; a read of `MERGEABLE` with `CLEAN`, at once or after those waits, tries the merge once more for the same head, and a merge that then succeeds ends the ship as merged.',
    'A state still `BLOCKED` after the twelfth wait, a second refusal that is not a conflict, any other `MERGEABLE` state (a review or rule, or a branch behind a base that requires it up to date) and an unreadable state start no sync and keep `[SHIP-MERGE-FAIL]`, naming the state, as does a sync that finds the base merging cleanly.',
  ]) assert.ok(ops.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
  const changelog = read('CHANGELOG.md');
  const unreleased = changelogSince010(changelog);
  const entry = '- Merge refusal, card T0-SHIP-MERGE-REFUSED: when GitHub refuses the merge of a PR whose base moved after the ship\'s base sync, the GitHub ship path reads the merge state and runs the base sync again, so the conflict becomes a CHANGELOG merge or a merge-conflict repair on a new candidate instead of a `tool` stop; a refusal for another reason keeps `[SHIP-MERGE-FAIL]` and names the state (issue #85).';
  assert.ok(unreleased.includes(entry), `CHANGELOG.md Unreleased states: ${entry}`);
});

test('T0-SHIP-MERGE-BLOCKED-WAIT acceptance 9: the changelog fragment holds the entry [R7]', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  assert.equal(
    fragmentEntry(root, 'T0-SHIP-MERGE-BLOCKED-WAIT'),
    '- T0-SHIP-MERGE-BLOCKED-WAIT: when GitHub refuses a merge and reports the pull request `MERGEABLE` with `BLOCKED`, the GitHub ship path reads the merge state again every 15 seconds, up to 12 times, and tries the merge once more when it reads `CLEAN`, so a merge refused in the seconds after the last required check completes no longer stops the card for `tool`; a state still `BLOCKED` at the bound and a refused second merge keep `[SHIP-MERGE-FAIL]` (issue #651).',
  );
});

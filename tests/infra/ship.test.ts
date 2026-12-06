import { after, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs, { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DryRunShipPath, ScaffoldShipPath, classifyShipOutput, encodeUntrusted, type ShipOutcomeClass } from '../../src/delivery/ship.ts';
import * as shipApi from '../../src/delivery/ship.ts';
import type { ExecReceipt } from '../../src/probes/exec.ts';
import { normaliseCause } from '../../src/core/effort.ts';
import { cleanup, tmpDir } from './helpers.ts';
import { changelogSince010 } from './changelog.ts';

function receipt(stdout: string, exitCode = 1, extra: Partial<ExecReceipt> = {}): ExecReceipt {
  const now = new Date().toISOString();
  return { command: 'pwsh', args: [], cwd: '', exitCode, signal: null, timedOut: false, stdout, stderr: '', startedAt: now, finishedAt: now, durationMs: 0, outputSha256: '', ...extra };
}

// One representative sentinel per class of the (module-private) SENTINEL_MAP, in its precedence order.
const SENTINELS: Array<[string, ShipOutcomeClass]> = [
  ['[SHIP-MERGE-FAIL]', 'merge-failed'],
  ['[SHIP-BASE-SYNC-CONFLICT]', 'merge-failed'],
  ['[SHIP-BASE-SYNC-FAIL]', 'merge-failed'],
  ['[SHIP-BASE-SYNC-COMMITTED]', 'merge-failed'],
  ['[CI-GATE-TIMEOUT]', 'ci-timeout'],
  ['[CI-GATE-RED]', 'ci-red'],
  ['[CI-GATE-HEAD-MOVED]', 'ci-red'],
  ['[R3-SPEC-BLOCK]', 'review-blocked'],
  ['[R3-ROUND-CAP]', 'review-blocked'],
  ['[R3-REVIEWER-TIMEOUT]', 'review-no-verdict'],
  ['[R3-STALE-VERDICT-SHA]', 'review-no-verdict'],
  ['[R3-BAD-VERDICT-JSON]', 'review-no-verdict'],
  ['[SHIP-NO-REVIEWER]', 'no-reviewer'],
  ['[SHIP-PR-RETARGET]', 'pr-failed'],
  ['[SHIP-PUSH-FAIL]', 'push-failed'],
  ['[CARD-BUDGET-OVER]', 'budget-over'],
  ['[R3-DIFF-TOO-LARGE]', 'budget-over'],
  ['[SHIP-SCOPE-BLOCK]', 'scope-blocked'],
  ['[SHIP-SCOPE-ALLOW-EMPTY]', 'scope-blocked'],
  ['先跑：gh auth login', 'auth-failed'],
  ['缺少 RED 证据（.review\\T1-FOO.red）', 'red-missing'],
  ['检出疑似机密（见上 check-secrets）', 'secrets-blocked'],
  ['依赖许可不合规（见 docs/LICENSE-POLICY.md）', 'license-blocked'],
  ['verify: FAIL', 'verify-failed'],
  ['DoD 未通过（退出码 1）。修绿再 ship。', 'dod-failed'],
];

describe('delivery/ship (classification of the scaffold ship saga)', () => {
  it('maps every known sentinel to its outcome class', () => {
    for (const [sentinel, cls] of SENTINELS) {
      const r = classifyShipOutput(receipt(`[SAGA-FAIL] leg failed\n${sentinel}\n`));
      assert.equal(r.outcome, cls, `${sentinel} -> ${r.outcome}`);
      if (sentinel.startsWith('[')) assert.ok(r.sentinels.includes(sentinel), `sentinels should list ${sentinel}`);
    }
  });

  it('exit 0 is merged only on the [SAGA-DONE] contract; exit 0 with SAGA-FAIL still classifies the sentinel', () => {
    const merged = classifyShipOutput(receipt('[SHIP-TIME] merge 3s\n[SAGA-DONE]\n', 0));
    assert.equal(merged.outcome, 'merged');
    assert.match(merged.detail, /exited 0/);
    // T0-EXIT-ZERO-NOT-MERGED acceptance 1: the defect's own assertion. This line asserted merged; an exit 0 that prints no
    // merge contract is not a merge.
    const plain = classifyShipOutput(receipt('all good', 0));
    assert.equal(plain.outcome, 'merge-unconfirmed');
    const contradictory = classifyShipOutput(receipt('[SAGA-FAIL]\n[CI-GATE-RED]\n', 0));
    assert.equal(contradictory.outcome, 'ci-red');
  });

  it('captures the resume command and PR number; timeouts and unknown exits are unclassified', () => {
    const r = classifyShipOutput(receipt('[SAGA-FAIL] CI-gate\n[CI-GATE-RED] job ci red\nPR #17 opened\n[SAGA-RESUME] pwsh -File scripts\\task.ps1 -TaskId T1-FOO -Phase ship -Base main\n'));
    assert.equal(r.outcome, 'ci-red');
    assert.equal(r.prNumber, 17);
    assert.equal(r.resumeCommand, 'pwsh -File scripts\\task.ps1 -TaskId T1-FOO -Phase ship -Base main');
    const timeout = classifyShipOutput(receipt('[SHIP-TIME] DoD 12s', null as unknown as number, { timedOut: true }));
    assert.equal(timeout.outcome, 'unclassified');
    assert.match(timeout.detail, /timed out; reconcile before retry/);
    const unknown = classifyShipOutput(receipt('something odd happened', 1));
    assert.equal(unknown.outcome, 'unclassified');
    assert.match(unknown.detail, /exit 1 with no known sentinel/);
  });
});

describe('delivery/ship merge contract (T0-EXIT-ZERO-NOT-MERGED)', () => {
  it('acceptance 1: each alternative that read an exit 0 as merged without the contract is merge-unconfirmed; a failure sentinel on exit 0 fails closed [R1]', () => {
    const scaffoldSuccess = 'PR #7 已 squash 合并（远端分支由仓库设置自动删；已铸 T24-MERGETOKEN 合并凭据）。合并后跑：scripts\\task.ps1 -TaskId T1-FOO -Phase cleanup';
    for (const text of ['PR #7 MERGED', scaffoldSuccess, 'merged_pr=#7', 'done', '', '[SHIP-TIME] merge 3s']) {
      const r = classifyShipOutput(receipt(text, 0));
      assert.equal(r.outcome, 'merge-unconfirmed', JSON.stringify(text));
      assert.match(r.detail, /exit 0 without the adapter's merge contract/, JSON.stringify(text));
    }
    assert.equal(classifyShipOutput(receipt('PR #7 MERGED', 0)).prNumber, 7, 'the PR the ship reported travels to the reconcile');
    // Ruling of aidlc-37: main read an exit 0 without [SAGA-FAIL] as merged, so a failure sentinel on it is verified, not a failure.
    assert.equal(classifyShipOutput(receipt('[SHIP-MERGE-FAIL] PR #7 state OPEN after merge', 0)).outcome, 'merge-unconfirmed');
    // R3 decision 1 F1: [SAGA-FAIL] with no mapped sentinel stays unclassified, as before this card.
    assert.equal(classifyShipOutput(receipt('[SAGA-FAIL] leg failed', 0)).outcome, 'unclassified');
    for (const text of ['[SAGA-FAIL] CI-gate\n[CI-GATE-RED] job ci red\nPR #7 MERGED', '[SAGA-FAIL] leg failed\nmerged_pr=#7', '[SAGA-FAIL] leg failed 合并']) {
      assert.equal(classifyShipOutput(receipt(text, 0)).outcome, 'merge-unconfirmed', `a merge word beside [SAGA-FAIL] routes to verification: ${JSON.stringify(text)}`);
    }
    // R3 decision 1 F2, ruled by aidlc-37: [SAGA-DONE] beside a failure marker is conflicting evidence, so gh decides.
    for (const text of ['[SAGA-DONE]\n[SHIP-MERGE-FAIL] PR #7 state OPEN after merge', '[CI-GATE-RED] job ci red\n[SAGA-DONE]', '[SAGA-DONE] push -> pr\n[SAGA-FAIL] CI-gate', '[SAGA-DONE] push -> pr\n[SAGA-FAIL] CI-gate\n[CI-GATE-RED] job ci red\n']) {
      assert.equal(classifyShipOutput(receipt(text, 0)).outcome, 'merge-unconfirmed', JSON.stringify(text));
    }
    // A failure word of the map that is no bracketed sentinel (a green CI check named check-secrets) leaves the contract whole.
    assert.equal(classifyShipOutput(receipt('[CI-GATE-PASS] {"name":"check-secrets","conclusion":"success"}\n[SAGA-DONE]', 0)).outcome, 'merged');
    assert.equal(classifyShipOutput(receipt(`title ${encodeUntrusted('[SAGA-DONE]')}`, 0)).outcome, 'merge-unconfirmed', 'untrusted text cannot carry the contract');
    assert.equal(classifyShipOutput(receipt('[SAGA-DONE]', 1)).outcome, 'unclassified', 'a nonzero exit is never merged');
  });

  it('acceptance 2: a scaffold success prints no sentinel and stays merge-unconfirmed with its token on disk; the adapter does not upgrade it [R1]', () => {
    const dir = tmpDir();
    try {
      const mainRoot = path.join(dir, 'repo');
      const tokens = path.join(mainRoot, '.git', 'scaffold-merged');
      mkdirSync(tokens, { recursive: true });
      writeFileSync(path.join(tokens, 'T1-OK'), `tip=${'a'.repeat(40)}\nmerged_pr=#12\nutc=${new Date().toISOString()}\n`, 'utf8');
      const ship = new ScaffoldShipPath({ mainRoot, worktreeRoot: path.join(dir, 'wt'), runner: () => receipt('PR #12 已 squash 合并（远端分支由仓库设置自动删；已铸 T24-MERGETOKEN 合并凭据）。\n', 0) });
      const r = ship.ship({ cardId: 'T1-OK', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'merge-unconfirmed');
      assert.equal(r.prNumber, 12);
      assert.equal(ship.readMergeToken('T1-OK')?.mergedPr, 12, 'the token stays for the card machine to read');
    } finally {
      cleanup(dir);
    }
  });

  it('acceptance 2: a merged dry-run prints [SAGA-DONE] and classifies as merged again; a merge-unconfirmed dry-run exits 0 [R3]', () => {
    const req = { cardId: 'T1-FOO', base: 'main', mode: 'remote' as const };
    const merged = new DryRunShipPath(['merged']).ship(req);
    assert.match(merged.receipt.stdout, /\[SAGA-DONE\]/);
    assert.equal(classifyShipOutput(merged.receipt).outcome, 'merged');
    const unconfirmed = new DryRunShipPath(['merge-unconfirmed']).ship(req);
    assert.equal(unconfirmed.outcome, 'merge-unconfirmed');
    assert.equal(unconfirmed.receipt.exitCode, 0);
    assert.equal(classifyShipOutput(unconfirmed.receipt).outcome, 'merge-unconfirmed');
    assert.equal(new DryRunShipPath(['ci-red']).ship(req).receipt.exitCode, 1, 'a failure still exits 1');
  });
});

describe('delivery/ship merge contract rule (T0-EXIT-ZERO-NOT-MERGED-3)', () => {
  /** What main read as merged on exit 0: [SAGA-DONE], a merge word, no sentinel, or no [SAGA-FAIL] (ship.ts on main 390d43e). */
  const mainReadMerged = (text: string) => /\[SAGA-DONE\]|merged_pr=|MERGED|合并/.test(text) || [...text.matchAll(/\[[A-Z0-9-]+\]/g)].length === 0 || !/\[SAGA-FAIL\]/.test(text);
  /**
   * main's SENTINEL_MAP (ship.ts on 390d43e) for the corpus's failure markers, frozen in main's order: the first entry that
   * matches decides, else unclassified (card T0-SHIP-FAILURE-ORACLE). Never the classifier under test.
   */
  const MAIN_FAILURES: Array<[RegExp, ShipOutcomeClass]> = [
    [/\[SHIP-MERGE-FAIL\]/, 'merge-failed'],
    [/\[CI-GATE-RED\]/, 'ci-red'],
    [/\[SHIP-PUSH-FAIL\]/, 'push-failed'],
    [/check-secrets/, 'secrets-blocked'],
    [/DoD 未通过/, 'dod-failed'],
  ];
  const mainFailure = (text: string): ShipOutcomeClass => MAIN_FAILURES.find(([re]) => re.test(text))?.[1] ?? 'unclassified';
  const parts = ['[SAGA-DONE]', '[SAGA-FAIL] leg', '[CI-GATE-RED] ci', '[SHIP-MERGE-FAIL] x', '[SHIP-PUSH-FAIL] push', '[SHIP-TIME] 3s', '[CI-GATE-PASS] {"name":"check-secrets"}', 'PR #7 MERGED', '合并', 'merged_pr=#7', 'DoD 未通过', 'all good'];
  const texts: string[] = [''];
  for (let a = 0; a < parts.length; a++) {
    texts.push(parts[a]!);
    for (let b = a + 1; b < parts.length; b++) {
      texts.push(`${parts[a]}\n${parts[b]}`);
      for (let c = b + 1; c < parts.length; c++) texts.push(`${parts[a]}\n${parts[b]}\n${parts[c]}`);
    }
  }
  it('a receipt carrying several failure markers classifies by main\'s precedence (T0-SHIP-FAILURE-ORACLE)', () => {
    for (const [text, expected] of [
      ['[SAGA-FAIL] leg\n[CI-GATE-RED] ci\n[SHIP-MERGE-FAIL] x', 'merge-failed'],
      ['[SHIP-PUSH-FAIL] push\n[CI-GATE-RED] ci', 'ci-red'],
      ['DoD 未通过\n[SHIP-PUSH-FAIL] push', 'push-failed'],
      ['DoD 未通过\n[CI-GATE-PASS] {"name":"check-secrets"}', 'secrets-blocked'],
    ] as const) {
      assert.equal(mainFailure(text), expected, `the oracle: ${JSON.stringify(text)}`);
      assert.equal(classifyShipOutput(receipt(text, 1)).outcome, expected, `nonzero exit: ${JSON.stringify(text)}`);
    }
    assert.equal(classifyShipOutput(receipt('[SAGA-FAIL] leg\n[CI-GATE-RED] ci\n[SHIP-MERGE-FAIL] x', 0)).outcome, 'merge-failed', 'exit 0 with [SAGA-FAIL] keeps main\'s class');
  });

  it('every exit-0 receipt main read as merged is merged or merge-unconfirmed, and every other keeps its failure class', () => {
    assert.ok(texts.length > 200, `${texts.length} receipts`);
    for (const text of texts) {
      const outcome = classifyShipOutput(receipt(text, 0)).outcome;
      // The expectation comes from the frozen copy of main's map, never from the classifier under test (T0-SHIP-FAILURE-ORACLE).
      const expected = mainFailure(text);
      assert.equal(classifyShipOutput(receipt(text, 1)).outcome, expected, `a nonzero exit keeps main's class ${expected}: ${JSON.stringify(text)}`);
      if (mainReadMerged(text)) assert.ok(outcome === 'merged' || outcome === 'merge-unconfirmed', `main read merged, now ${outcome}: ${JSON.stringify(text)}`);
      else assert.equal(outcome, expected, `main read the failure ${expected}: ${JSON.stringify(text)}`);
      if (outcome === 'merged') {
        assert.ok(text.includes('[SAGA-DONE]') && !text.includes('[SAGA-FAIL]'), `merged only on the contract: ${JSON.stringify(text)}`);
        for (const [token] of text.matchAll(/\[[A-Z0-9-]+\]/g)) {
          if (token !== '[SAGA-DONE]') assert.equal(mainFailure(token), 'unclassified', `merged beside the mapped sentinel ${token}: ${JSON.stringify(text)}`);
        }
      }
    }
  });
});

describe('delivery/ship ScaffoldShipPath (file contracts)', () => {
  const dir = tmpDir();
  const mainRoot = path.join(dir, 'repo');
  const worktreeRoot = path.join(dir, 'wt');
  after(() => cleanup(dir));

  it('readVerdict reads .review/<branch>.json and .rounds from the card worktree', () => {
    const review = path.join(worktreeRoot, 'T1-FOO', '.review');
    mkdirSync(review, { recursive: true });
    writeFileSync(path.join(review, 'T1-FOO.json'), JSON.stringify({ verdict: 'block', reasons: ['[spec] 6 tests missing'], sha: 'abc', branch: 'T1-FOO', run_status: 'success', axes: { spec: { verdict: 'block', reasons: ['tests'] }, standards: { verdict: 'pass', reasons: [] } } }), 'utf8');
    writeFileSync(path.join(review, 'T1-FOO.rounds'), '2\n', 'utf8');
    const ship = new ScaffoldShipPath({ mainRoot, worktreeRoot });
    const v = ship.readVerdict('T1-FOO');
    assert.equal(v.file, path.join(review, 'T1-FOO.json'));
    assert.equal(v.rounds, 2);
    assert.equal(v.verdict?.verdict, 'block');
    assert.equal(v.verdict?.axes?.spec?.verdict, 'block');
    assert.equal(v.verdict?.run_status, 'success');
    // malformed or wrongly-cased verdicts are not verdicts
    writeFileSync(path.join(review, 'T1-FOO.json'), JSON.stringify({ verdict: 'BLOCK', reasons: [] }), 'utf8');
    assert.equal(ship.readVerdict('T1-FOO').verdict, undefined);
    writeFileSync(path.join(review, 'T1-FOO.json'), 'prose, not json', 'utf8');
    const raw = ship.readVerdict('T1-FOO');
    assert.equal(raw.verdict, undefined);
    assert.equal(raw.raw, 'prose, not json');
    assert.deepEqual(ship.readVerdict('T2-NONE'), { file: path.join(worktreeRoot, 'T2-NONE', '.review', 'T2-NONE.json'), rounds: undefined });
  });

  it('readVerdict keeps a run_status outside the five values as malformed, never as a review that completed', () => {
    const review = path.join(worktreeRoot, 'T1-STATUS', '.review');
    mkdirSync(review, { recursive: true });
    const ship = new ScaffoldShipPath({ mainRoot, worktreeRoot });
    for (const run_status of ['failed', '', null, 0]) {
      writeFileSync(path.join(review, 'T1-STATUS.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: 'abc', run_status }), 'utf8');
      assert.equal(ship.readVerdict('T1-STATUS').verdict?.run_status, 'malformed', JSON.stringify(run_status));
    }
    writeFileSync(path.join(review, 'T1-STATUS.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: 'abc' }), 'utf8');
    assert.equal(ship.readVerdict('T1-STATUS').verdict?.run_status, undefined);
  });

  it('readRedReceipt reads the RED phase receipt', () => {
    const review = path.join(worktreeRoot, 'T1-RED', '.review');
    mkdirSync(review, { recursive: true });
    writeFileSync(path.join(review, 'T1-RED.red'), JSON.stringify({ taskId: 'T1-RED', sha: '(no-commit-yet)', dodExit: 1, phase: 'red' }), 'utf8');
    const ship = new ScaffoldShipPath({ mainRoot, worktreeRoot });
    assert.deepEqual(ship.readRedReceipt('T1-RED'), { taskId: 'T1-RED', sha: '(no-commit-yet)', dodExit: 1, phase: 'red' });
    assert.equal(ship.readRedReceipt('T1-NONE'), undefined);
  });

  it('readMergeToken parses the T24 merge credential from the git common dir', () => {
    const tokens = path.join(mainRoot, '.git', 'scaffold-merged');
    mkdirSync(tokens, { recursive: true });
    writeFileSync(path.join(tokens, 'T1-FOO'), 'tip=abcdef0123456789abcdef0123456789abcdef01\nmerged_pr=#12\nutc=2026-09-11T10:00:00Z\n', 'utf8');
    writeFileSync(path.join(tokens, 'T1-LOCAL'), 'tip=1111\nmerged=2222\nutc=2026-09-11T11:00:00Z', 'utf8');
    const ship = new ScaffoldShipPath({ mainRoot, worktreeRoot });
    assert.deepEqual(ship.readMergeToken('T1-FOO'), { tip: 'abcdef0123456789abcdef0123456789abcdef01', mergedPr: 12, utc: '2026-09-11T10:00:00Z' });
    assert.deepEqual(ship.readMergeToken('T1-LOCAL'), { tip: '1111', merged: '2222', utc: '2026-09-11T11:00:00Z' });
    assert.equal(ship.readMergeToken('T1-NONE'), undefined);
  });

  it('ship() drives task.ps1 from the main checkout with preserved base and mode', () => {
    const seen: Array<{ cmd: string; args: string[]; cwd?: string }> = [];
    const ship = new ScaffoldShipPath({
      mainRoot,
      worktreeRoot,
      pwsh: 'pwsh-test',
      runner: (cmd, args, options) => {
        seen.push({ cmd, args, cwd: options?.cwd });
        return receipt('[SAGA-DONE]\n', 0);
      },
    });
    const r = ship.ship({ cardId: 'T1-FOO', base: 'origin/main', mode: 'local', skipRed: true, noAutoMerge: true });
    assert.equal(r.outcome, 'merged');
    assert.equal(seen[0]!.cmd, 'pwsh-test');
    assert.equal(seen[0]!.cwd, mainRoot);
    assert.deepEqual(seen[0]!.args, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(mainRoot, 'scripts', 'task.ps1'), '-TaskId', 'T1-FOO', '-Phase', 'ship', '-Base', 'origin/main', '-Local', '-SkipRed', '-NoAutoMerge']);
    ship.phase('T1-FOO', 'cleanup', ['-Force']);
    assert.deepEqual(seen[1]!.args.slice(-3), ['-Phase', 'cleanup', '-Force']);
    assert.equal(ship.worktreePath('T1-FOO'), path.join(worktreeRoot, 'T1-FOO'));
  });
});

describe('delivery/ship ScaffoldShipPath -SkipRed only when task.ps1 declares it (T0-SHIP-SKIPRED-DECLARED)', () => {
  const SKIP_LINE = '  [switch]$SkipRed,    # compat no-op (kept so documented commands still bind)';
  const D = ['[CmdletBinding()]', 'param(', '  [Parameter(Mandatory)]', '  [string]$TaskId,', "  [string]$Base = '',", '  [switch]$Local,', SKIP_LINE, '  [switch]$NoAutoMerge', ')', ''].join('\n');
  const LESS = D.replace(`${SKIP_LINE}\n`, '');
  const P = ['#requires -Version 7', '<#', '.SYNOPSIS', '  Card phase driver. Run with -Phase ship to ship a card.', '#>', '[CmdletBinding()]', 'param(', '  [Parameter(Mandatory)]', '  [string]$TaskId,', "  [ValidateSet('start', 'red', 'ship', 'cleanup')][string]$Phase = 'start',", '  [switch]$SkipRed,', '  [switch]$Force', ')', ''].join('\n');
  const dirs: string[] = [];
  after(() => dirs.forEach(cleanup));
  /** Ships T1-FOO from a new main root whose `scripts/task.ps1` is `script` (a directory when null); returns the root and the argv. */
  function shipWith(script: string | null, req: { skipRed?: boolean } = { skipRed: true }): { root: string; args: string[] } {
    const root = tmpDir('aidlc-skipred-');
    dirs.push(root);
    const file = path.join(root, 'scripts', 'task.ps1');
    mkdirSync(script === null ? file : path.dirname(file), { recursive: true });
    if (script !== null) writeFileSync(file, script, 'utf8');
    let args: string[] = [];
    new ScaffoldShipPath({ mainRoot: root, worktreeRoot: root, runner: (_cmd, a) => ((args = a), receipt('[SAGA-DONE]\n', 0)) }).ship({ cardId: 'T1-FOO', base: 'origin/main', mode: 'local', noAutoMerge: true, ...req });
    return { root, args };
  }
  const argv = (root: string, skip: boolean): string[] => ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(root, 'scripts', 'task.ps1'), '-TaskId', 'T1-FOO', '-Phase', 'ship', '-Base', 'origin/main', '-Local', ...(skip ? ['-SkipRed'] : []), '-NoAutoMerge'];

  it('1: a script whose parameter block declares $SkipRed gets the argv of the base', () => {
    const { root, args } = shipWith(D);
    assert.deepEqual(args, argv(root, true));
  });
  it('2: a script read without $SkipRed in its parameter block gets no -SkipRed, other arguments in order', () => {
    const { root, args } = shipWith(LESS);
    assert.deepEqual(args, argv(root, false));
  });
  const undeclared: Array<[string, string]> = [
    ['3a: $SkipRed only in a comment line of the block', LESS.replace('param(\n', 'param(\n  # [switch]$SkipRed,\n')],
    ['3b: $SkipRed only after a # on a parameter line of the block', LESS.replace('[switch]$Local,', '[switch]$Local,  # was [switch]$SkipRed')],
    ['3c: $SkipRed only in the parameter block of a function below the block', `${LESS}function Invoke-Ship {\n  param(\n    [switch]$SkipRed\n  )\n}\n`],
    ['3d: $SkipRed only in the script body below the block', `${LESS}if ($SkipRed) { Write-Host 'skip' }\n`],
    ['3e: only $SkipRedirect in the block', D.replace('$SkipRed,', '$SkipRedirect,')],
    ['3f: a script with no param( line', "[CmdletBinding()]\n$SkipRed = $true\nWrite-Host $SkipRed\n"],
    ['G6: a script with no param( line whose last line holds $SkipRed and no line feed', '[CmdletBinding()]\nWrite-Host $SkipRed'],
    ['G10: $SkipRed only in a param( that follows other text on its line', 'function Run { param([switch]$SkipRed) }\n'],
    ['G11: a one-line param( block without $SkipRed, and $SkipRed on a later line', 'param([string]$TaskId)\nWrite-Host $SkipRed\n'],
  ];
  for (const [name, script] of undeclared) {
    it(`${name}: no -SkipRed`, () => {
      const { root, args } = shipWith(script);
      assert.deepEqual(args, argv(root, false), name);
    });
  }
  const declared: Array<[string, string]> = [
    ['4a: [Switch] $skipred', "param(\n  [string]$TaskId,\n  [Switch] $skipred\n)\n"],
    ['4b: the one-line block param([string]$TaskId, [switch]$SkipRed)', 'param([string]$TaskId, [switch]$SkipRed)\n'],
    ['4c: fixture D with CRLF line ends', D.replace(/\n/g, '\r\n')],
    ['4d: fixture D after a UTF-8 byte order mark', `﻿${D}`],
    ['4e: fixture P', P],
    ['4f: a block that closes on the line   [switch]$SkipRed)', "param(\n  [string]$TaskId,\n  [switch]$SkipRed)\nWrite-Host $TaskId\n"],
    ['G9: a block that opens with Param(', 'Param(\n  [string]$TaskId,\n  [switch]$SkipRed\n)\n'],
  ];
  for (const [name, script] of declared) {
    it(`${name}: -SkipRed`, () => {
      const { root, args } = shipWith(script);
      assert.deepEqual(args, argv(root, true), name);
    });
  }
  it('5: a directory at scripts/task.ps1, which cannot be read, gets -SkipRed as on the base', () => {
    const { root, args } = shipWith(null);
    assert.deepEqual(args, argv(root, true));
  });
  for (const [name, req] of [['6a: a request without skipRed', {}], ['6b: a request with skipRed false', { skipRed: false }]] as const) {
    it(`${name}, with fixture D: no -SkipRed`, () => {
      const { root, args } = shipWith(D, req);
      assert.deepEqual(args, argv(root, false), name);
    });
  }
});

describe('delivery/ship DryRunShipPath', () => {
  it('returns scripted outcomes in order, clamping to the last one, and records requests', () => {
    const dry = new DryRunShipPath(['dod-failed', 'review-blocked', 'merged'], { verdict: 'pass', reasons: [] });
    const req = { cardId: 'T1-FOO', base: 'main', mode: 'remote' as const };
    assert.equal(dry.ship(req).outcome, 'dod-failed');
    assert.equal(dry.ship(req).outcome, 'review-blocked');
    assert.equal(dry.ship(req).outcome, 'merged');
    assert.equal(dry.ship(req).outcome, 'merged');
    assert.equal(dry.requests.length, 4);
    assert.equal(dry.ship(req).receipt.exitCode, 0);
    assert.equal(new DryRunShipPath(['ci-red']).ship(req).receipt.exitCode, 1);
    assert.equal(dry.readVerdict().verdict?.verdict, 'pass');
    assert.equal(dry.readMergeToken(), undefined);
    assert.equal(new DryRunShipPath().ship(req).outcome, 'merged');
  });
});

describe('delivery/ship failing line (T0-SHIP-FAILING-LINE-2)', () => {
  type Counted = 'dod-failed' | 'verify-failed' | 'scope-blocked' | 'budget-over';
  // The constant detail each counted outcome had before this card: the first alternative of its sentinel pattern.
  const SENT: Record<Counted, string> = {
    'dod-failed': 'sentinel DoD 未通过',
    'verify-failed': 'sentinel verify\\.ps1 未过',
    'scope-blocked': 'sentinel \\[SHIP-SCOPE-BLOCK\\]',
    'budget-over': 'sentinel \\[CARD-BUDGET-OVER\\]',
  };
  const SAGA = '[SAGA-FAIL] ship\n[SAGA-RESUME] pwsh -File scripts\\task.ps1 -TaskId T1-FOO -Phase ship -Base main';
  const dodText = (...lines: string[]) => ['=== R2 DoD 闸门（必须全绿） ===', '运行: node --test', 'TAP version 13', 'ok 1 - passes', ...lines, '# fail 1', 'DoD 未通过（退出码 1）。修绿再 ship。', SAGA].join('\n');
  const verifyText = (...lines: string[]) => ['ok 1 - the card DoD', '=== R2 verify 总闸 ===', ...lines, 'WARNING: pytest 失败（退出码 1）', 'verify: FAIL', 'verify.ps1 未过（项目级回归红）。修绿再 ship。', SAGA].join('\n');
  const TEXT: Record<'dod-failed' | 'verify-failed', (...lines: string[]) => string> = { 'dod-failed': dodText, 'verify-failed': verifyText };

  /** The one check of a counted outcome: its class, and a detail naming the line (or the constant detail when `line` is undefined). */
  function expectDetail(outcome: Counted, r: ReturnType<typeof classifyShipOutput>, line: string | undefined, label: string): void {
    assert.equal(r.outcome, outcome, `${label}: outcome`);
    assert.equal(r.detail, line === undefined ? SENT[outcome] : `${SENT[outcome]}; failing line: ${line}`, `${label}: detail`);
  }

  /** Classify a receipt: the input is never changed and the result carries it as given (T0-SHIP-FAILING-LINE R3 decision 1 F1). */
  function kept(input: ExecReceipt): ReturnType<typeof classifyShipOutput> {
    const snapshot = structuredClone(input);
    const r = classifyShipOutput(input);
    assert.deepEqual(input, snapshot, 'the input receipt is unchanged');
    assert.deepEqual(r.receipt, snapshot, 'the result carries the receipt as given');
    return r;
  }

  // Each failing-line shape R1 lists, and the line it gives: ANSI-free, normalised as causes are, encoded.
  const SHAPES: Array<[string, string]> = [
    ['not ok 3 - parses the header', 'not ok N - parses the header'],
    ['    not ok 12 - a nested case', 'not ok N - a nested case'],
    ['not ok 8 - handles \\#skip tags', 'not ok N - handles \\#skip tags'],
    ['✖ parses the header (1.234ms)', '✖ parses the header (N.Nms)'],
    ["src/a.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.", "src/a.ts(N,N): error tsN: type 'string' is not assignable to type 'number'."],
    ["src/a.ts:3:7 - error TS2304: Cannot find name 'x'.", "src/a.ts:N:N - error tsN: cannot find name 'x'."],
    ['error TS5083: Cannot read file tsconfig.json.', 'error tsN: cannot read file tsconfig.json.'],
    ['C:\\x\\a.ts(3,7): error TS2322: y', 'c:\\x\\a.ts(N,N): error tsN: y'],
    ['--- FAIL: TestParse (0.00s)', '--- fail: testparse (N.Ns)'],
    ['FAIL  src/a.test.ts', 'fail src/a.test.ts'],
    ['FAILED tests/test_a.py::test_parse - AssertionError: x', 'failed tests/test_a.py::test_parse - assertionerror: x'],
    // A directive is a word: a description with a longer word after the hash is not one; a spec test may be named like the heading.
    ['not ok 10 - counts # todos', 'not ok N - counts # todos'],
    ['✖ failing tests are reported (2ms)', '✖ failing tests are reported (Nms)'],
    // Controls, the Unicode line separator included, are spaces before the shape is matched.
    ['✖\u2028a separated name', '✖ a separated name'],
  ];

  it('acceptance 1: a dod-failed or verify-failed receipt names its first failing test or compile line, for every shape', () => {
    for (const outcome of ['dod-failed', 'verify-failed'] as const) {
      for (const [raw, line] of SHAPES) expectDetail(outcome, kept(receipt(TEXT[outcome](raw))), line, `${outcome} ${raw}`);
      // The first failing line in receipt order, whatever its shape; stdout is read before stderr.
      const several = TEXT[outcome]('ok 2 - also passes', "src/b.ts(1,1): error TS1005: ';' expected.", 'not ok 3 - b', '✖ c (1ms)', 'FAILED tests/d.py::d');
      expectDetail(outcome, kept(receipt(several)), "src/b.ts(N,N): error tsN: ';' expected.", `${outcome} several`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](), 1, { stderr: 'not ok 1 - from stderr' })), 'not ok N - from stderr', `${outcome} stderr`);
      expectDetail(outcome, kept(receipt(TEXT[outcome]('not ok 1 - from stdout'), 1, { stderr: 'not ok 2 - from stderr' })), 'not ok N - from stdout', `${outcome} stdout first`);
    }
  });

  it('acceptance 1: a passing line, a TODO or SKIP line, the spec heading and a FAIL word inside a line are never the failing line', () => {
    const NOT_FAILING = [
      'ok 1 - passes', 'not ok 4 - pending # TODO later', 'not ok 5 - no db # SKIP', 'not ok 6 - lower # todo', 'not ok 7 - tight #SKIP', 'not okay 1 - x', 'not ok', 'not ok   ',
      '✖ failing tests:', '✖ failing tests', '✖', '✖   ', '--- FAIL:', '--- FAIL:   ', 'the FAIL count is 0', 'FAIL', 'FAIL   ', 'FAILED', 'FAILURE: x', 'FAILEDx y',
      'error TS: x', 'errorTS2322: x', '# fail 1', 'failed tests/a.py::t', 'WARNING: gate 2 integration/e2e failed (exit code 1)',
      // Each shape is matched at the start of the line, in its own letter case, with its number and word boundaries.
      'not ok - no number', 'not ok 1x - y', 'ok 3 - says not ok 4 - inside', 'NOT OK 1 - x', 'suberror TS2322: x', 'Error TS2322: x', 'see --- FAIL: TestX above',
      // A TAP test line carrying another shape is still judged by the TAP rule (T0-SHIP-FAILING-LINE R3 decision 1 F3), and a TypeScript
      // diagnostic is read only at the start of the line or after a location without spaces.
      'ok 1 - error TS2322: handled', 'not ok 1 - error TS2322: pending # TODO later', 'not ok 2 - error TS2322: skipped # SKIP',
      'ok 3 - src/a.ts(1,2): error TS2322: x', 'not ok 4 - FAIL src/a.test.ts # SKIP', 'ok 5 - --- FAIL: TestX', 'not ok 6 - ✖ x # TODO',
      '# Subtest: src/a.ts(1,2): error TS2322: x', '✔ src/a.ts(1,2): error TS2322: handled (1ms)', 'reported error TS2322: in a log line',
      'C:/My Project/a.ts(1,2): error TS2322: x',
    ];
    for (const outcome of ['dod-failed', 'verify-failed'] as const) {
      for (const raw of NOT_FAILING) expectDetail(outcome, kept(receipt(TEXT[outcome](raw))), undefined, `${outcome} ${JSON.stringify(raw)}`);
      // A non-failing line before a failing one is skipped, not taken.
      expectDetail(outcome, kept(receipt(TEXT[outcome](...NOT_FAILING, 'not ok 9 - the real one'))), 'not ok N - the real one', `${outcome} after non-failing lines`);
    }
  });

  it('acceptance 2: a scope-blocked or budget-over receipt names its gate line; two budget lines that differ only in their counts are one detail', () => {
    const scope = "[SHIP-SCOPE-BLOCK] out-of-scope changes (not under the card's allow_paths): src/a.ts, docs/b.md";
    const scopeText = (gate: string) => ['[SAGA-FAIL] scope', 'not ok 1 - a DoD line is not a gate line', gate, 'Fix (L18): revert card-external changes out of this branch with a reverse commit', SAGA].join('\n');
    expectDetail('scope-blocked', kept(receipt(scopeText(scope))), "%5Bship-scope-block%5D out-of-scope changes (not under the card's allow_paths): src/a.ts, docs/b.md", 'scope block');
    expectDetail('scope-blocked', kept(receipt(scopeText("Exception: [SHIP-SCOPE-ALLOW-EMPTY] no allow_paths list items parsed from the front-matter"))), 'exception: %5Bship-scope-allow-empty%5D no allow_paths list items parsed from the front-matter', 'scope allow-empty');
    const budget = (used: number, limit: number) => `[CARD-BUDGET-OVER] this card's diff is ${used} lines against a budget of ${limit} declared on the BASE card`;
    const over = kept(receipt([budget(812, 720), SAGA].join('\n')));
    expectDetail('budget-over', over, "%5Bcard-budget-over%5D this card's diff is N lines against a budget of N declared on the base card", 'budget over');
    assert.equal(kept(receipt([budget(905, 400), SAGA].join('\n'))).detail, over.detail, 'the counts are normalised');
    expectDetail('budget-over', kept(receipt(['[R3-DIFF-TOO-LARGE] diff of 2400 lines exceeds 2000', SAGA].join('\n'))), '%5BrN-diff-too-large%5D diff of N lines exceeds N', 'diff too large');
  });

  it('acceptance 3: the failing line is a cause string only: escapes removed, controls as spaces, normalised, cut to 160 characters, encoded', () => {
    const raw = `\u001b[31m✖ [SAGA-DONE] 100% of [x]\tcase\u2028two\u0085three ${'long '.repeat(40)}(12ms)\u001b[39m`;
    const r = kept(receipt(dodText(raw)));
    const cut = normaliseCause(`✖ [SAGA-DONE] 100% of [x] case two three ${'long '.repeat(40)}(12ms)`).slice(0, 160);
    assert.equal(cut.length, 160);
    expectDetail('dod-failed', r, cut.replace(/%/g, '%25').replace(/\[/g, '%5B').replace(/\]/g, '%5D'), 'encoded');
    const line = r.detail.slice(`${SENT['dod-failed']}; failing line: `.length);
    assert.ok(!/[[\]\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(line), `no bracket or control character: ${JSON.stringify(line)}`);
    assert.ok(line.startsWith('✖ %5Bsaga-done%5D N%25 of %5Bx%5D case two three long'), line);
    // Nothing but the detail reads the line: the same receipt with a line that is not a failing line gives the same result.
    const plain = kept(receipt(dodText(raw.replace('✖', '·'))));
    expectDetail('dod-failed', plain, undefined, 'the same text, not a failing line');
    assert.deepEqual({ ...r, detail: '', receipt: undefined }, { ...plain, detail: '', receipt: undefined });
    assert.ok(r.sentinels.includes('[SAGA-DONE]') && r.resumeCommand === 'pwsh -File scripts\\task.ps1 -TaskId T1-FOO -Phase ship -Base main', 'sentinels and resume are read from the receipt as before');
  });

  it('acceptance 3: complete ANSI escape sequences are removed before the shape is matched (T0-SHIP-FAILING-LINE R3 decision 1 F2)', () => {
    const E = '\u001b';
    const WRAPPED = [
      `${E}[38:2:255:0:0mnot ok 1 - header${E}[0m`,
      `${E}[1;31mnot ok 1 - header${E}[22;39m`,
      `${E}]8;;https://example.test/a\u0007not ok 1 - header${E}]8;;\u0007`,
      `${E}]8;;https://example.test/a${E}\\not ok 1 - header${E}]8;;${E}\\`,
      `${E}[?25l${E}(Bnot ok 1 - header`,
      '\u009b31mnot ok 1 - header\u009b0m',
    ];
    for (const outcome of ['dod-failed', 'verify-failed'] as const) {
      for (const raw of WRAPPED) expectDetail(outcome, kept(receipt(TEXT[outcome](raw))), 'not ok N - header', `${outcome} ${JSON.stringify(raw)}`);
    }
  });

  it('acceptance 3: every terminal control sequence is removed from the whole receipt before it is split, so no payload line is read (T0-SHIP-FAILING-LINE R3 decision 2)', () => {
    const E = '\u001b';
    // OSC, DCS, SOS, PM and APC, with their 7-bit and 8-bit introducers; BEL, the 7-bit ST and the 8-bit ST.
    const INTRODUCERS = [`${E}]`, `${E}P`, `${E}X`, `${E}^`, `${E}_`, '\u009d', '\u0090', '\u0098', '\u009e', '\u009f'];
    const TERMINATORS = ['\u0007', `${E}\\`, '\u009c'];
    for (const outcome of ['dod-failed', 'verify-failed'] as const) {
      for (const intro of INTRODUCERS) {
        for (const end of TERMINATORS) {
          const text = TEXT[outcome](`${intro}8;;payload`, 'not ok 9 - hidden', `still payload${end}ok 2 - after`, 'not ok 1 - real');
          expectDetail(outcome, kept(receipt(text)), 'not ok N - real', `${outcome} ${JSON.stringify(intro)} ${JSON.stringify(end)}`);
        }
      }
      // CAN, SUB and the next ESC end a control string: its payload is dropped and what follows is read.
      for (const cut of ['\u0018', '\u001a', `${E}[0m`]) {
        const text = TEXT[outcome](`${E}Ppayload`, `not ok 9 - hidden${cut}not ok 3 - after the cut`, 'not ok 1 - real');
        expectDetail(outcome, kept(receipt(text)), 'not ok N - after the cut', `${outcome} cut by ${JSON.stringify(cut)}`);
      }
      // An unterminated control string removes the rest of the text; a failing line before it is still read.
      expectDetail(outcome, kept(receipt(TEXT[outcome](`${E}]8;;payload`, 'not ok 9 - hidden', 'not ok 1 - after'))), undefined, `${outcome} unterminated`);
      expectDetail(outcome, kept(receipt(TEXT[outcome]('not ok 1 - before', `${E}]8;;payload`, 'not ok 9 - hidden'))), 'not ok N - before', `${outcome} before an unterminated string`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](), 1, { stderr: `${E}Ppayload\nnot ok 9 - hidden` })), undefined, `${outcome} unterminated in stderr`);
    }
  });

  it('acceptance 3: a C0 control inside a sequence is executed as the terminal parser does, so the sequence is removed whole (T0-SHIP-FAILING-LINE-2 R3 decision 1 F2)', () => {
    const E = '\u001b';
    const SI = '\u000f';
    // Each form carries C0 controls (SI, SO, DEL) inside it: 7-bit and 8-bit CSI, a charset escape, and controls
    // between ESC and the byte that picks the sequence.
    const FORMS = [`${E}[3${SI}1m`, `${E}[${SI}38:2\u000e:255;0;0m`, `${E}[3\u007f1m`, `\u009b3${SI}1m`, `${E}(${SI}B`, `${E}${SI}[31m`, `${E}${SI}]8;;https://example.test/a\u0007`, `${E}[1 ${SI}2m`, `${E}(0`, `${E}[2@`];
    for (const outcome of ['dod-failed', 'verify-failed'] as const) {
      for (const form of FORMS) {
        for (const name of ['alpha', 'beta']) {
          expectDetail(outcome, kept(receipt(TEXT[outcome](`${form}not ok 1 - ${name}`))), `not ok N - ${name}`, `${outcome} ${JSON.stringify(form)} ${name}`);
        }
        // Inside a test name no parameter or final byte of the sequence reaches the cause.
        expectDetail(outcome, kept(receipt(TEXT[outcome](`not ok 1 - alpha ${form}tail`))), 'not ok N - alpha tail', `${outcome} ${JSON.stringify(form)} in a name`);
      }
      // A line feed inside a sequence is executed, so it keeps its line; a C1 control ends a sequence, and CAN or SUB cancels it.
      expectDetail(outcome, kept(receipt(TEXT[outcome](`ok 1 - passes${E}[3\n1mnot ok 2 - two`))), 'not ok N - two', `${outcome} line feed inside a CSI`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`${E}[31\u0085not ok 3 - after a C1 control`))), 'not ok N - after a cN control', `${outcome} C1 control ends a CSI`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`${E}[31\u0018not ok 4 - after CAN`, `${E}(\u001anot ok 5 - after SUB`))), 'not ok N - after can', `${outcome} CAN cancels a CSI`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`${E}(\u001anot ok 5 - after SUB`))), 'not ok N - after sub', `${outcome} SUB cancels an escape`);
      // Inside a word: DEL inside a sequence is ignored, an executed C0 control (SI, CAN) and an executed C1 control become
      // spaces, and a character above DEL that is not a C1 control ends a sequence and is printed.
      expectDetail(outcome, kept(receipt(TEXT[outcome](`not ok 1 - al${E}[3\u007f1mpha`))), 'not ok N - alpha', `${outcome} DEL inside a word`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`not ok 1 - al${E}[3${SI}1mpha`))), 'not ok N - al pha', `${outcome} SI inside a word`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`not ok 1 - al${E}[3\u0018pha`))), 'not ok N - al pha', `${outcome} CAN inside a word`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`not ok 1 - al\u009b3\u0085pha`))), 'not ok N - al pha', `${outcome} C1 control inside a word`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`not ok 1 - caf${E}[3é`))), 'not ok N - café', `${outcome} a letter ends a CSI`);
      expectDetail(outcome, kept(receipt(TEXT[outcome](`not ok 1 - al\u009cpha`))), 'not ok N - alpha', `${outcome} a stray ST is consumed`);
    }
  });

  it('acceptance 3: the cut to 160 characters counts code points, so it never splits a character (T0-SHIP-FAILING-LINE R2 cycle 0 advisory)', () => {
    const r = kept(receipt(dodText(`✖ ${'a'.repeat(157)}\u{1F600}\u{1F600}`)));
    const line = r.detail.slice(`${SENT['dod-failed']}; failing line: `.length);
    assert.equal(line, `✖ ${'a'.repeat(157)}\u{1F600}`);
    assert.equal(Array.from(line).length, 160);
    assert.doesNotMatch(line, /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/);
  });

  it('acceptance 4: with no failing line the four outcomes keep their constant detail, and every other outcome keeps its detail', () => {
    expectDetail('dod-failed', kept(receipt(dodText('Error: something broke'))), undefined, 'dod no line');
    expectDetail('verify-failed', kept(receipt(verifyText('Traceback (most recent call last):'))), undefined, 'verify no line');
    expectDetail('dod-failed', kept(receipt('RED 检查失败：dod_command 退出 0（已是 GREEN）。')), undefined, 'red check');
    for (const [sentinel, cls] of SENTINELS) {
      if (cls === 'dod-failed' || cls === 'verify-failed' || cls === 'scope-blocked' || cls === 'budget-over') continue;
      const without = kept(receipt(`[SAGA-FAIL] leg failed\n${sentinel}\n`));
      const withLine = kept(receipt(`[SAGA-FAIL] leg failed\n${sentinel}\nnot ok 1 - a failing test\n✖ a failing test\n`));
      assert.equal(withLine.outcome, cls);
      assert.deepEqual({ ...withLine, receipt: undefined }, { ...without, receipt: undefined }, `${cls}: the detail and every other field are unchanged`);
      assert.doesNotMatch(withLine.detail, /failing line/);
    }
    // Merged, unclassified and timed-out results with failing lines equal those of the same receipt without them.
    for (const [text, exit, extra] of [['[SAGA-DONE]', 0, {}], ['something odd happened', 1, {}], ['something odd happened', 1, { timedOut: true }]] as const) {
      const without = kept(receipt(text, exit, extra));
      const withLine = kept(receipt(`not ok 1 - a failing test\n✖ a failing test\n${text}`, exit, extra));
      assert.deepEqual({ ...withLine, receipt: undefined }, { ...without, receipt: undefined }, `${without.outcome}: the detail and every other field are unchanged`);
      assert.doesNotMatch(withLine.detail, /failing line/, `${withLine.outcome}: ${withLine.detail}`);
    }
  });

  it('acceptance 5: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the rule and its limit', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const operations = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    const unreleased = changelogSince010(changelog);
    assert.equal(FAILING_LINE_DOC_SENTENCES.length, 5);
    for (const sentence of FAILING_LINE_DOC_SENTENCES) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    assert.ok(unreleased.includes(FAILING_LINE_CHANGELOG_SENTENCE), `CHANGELOG.md Unreleased states: ${FAILING_LINE_CHANGELOG_SENTENCE}`);
  });
});

/** The sentences card T0-SHIP-FAILING-LINE-2 adds to docs/OPERATIONS.md, after the ship repair paragraph. */
const FAILING_LINE_DOC_SENTENCES = [
  "The detail of a `dod-failed` or `verify-failed` ship names the first failing test or compile line of the ship output, and the detail of a `scope-blocked` or `budget-over` ship names its gate line, the first line matching the outcome's sentinel (card T0-SHIP-FAILING-LINE-2): `sentinel <sentinel>; failing line: <line>`.",
  'A failing line is a TAP `not ok <n>` line without a `# TODO` or `# SKIP` directive (a TAP `ok <n>` or `not ok <n>` line is judged by that rule alone, whatever else it carries), a node:test `✖ ` line other than the `✖ failing tests:` heading, a TypeScript diagnostic at the start of the line (`error TS<code>: `, bare or after a location without spaces such as `src/a.ts(3,7): ` or `src/a.ts:3:7 - `), a Go `--- FAIL: ` line, or a line starting with `FAIL` or `FAILED`, whitespace and more text.',
  'The line is a cause string only: every terminal control sequence is removed from the whole ship output before it is split into lines (a control string such as an OSC or a DCS through its BEL or ST, or through the end of the output when it has none), its control characters become spaces, it is normalised as causes are (lower case, digit runs as `N`), cut to 160 code points, and its brackets and percent signs are encoded, so it never forms a sentinel.',
  'Two ship failures on different lines are two causes, and the same line twice without progress stops the card as same-cause-stop; a `dod-failed` or `verify-failed` ship with no failing line keeps the constant detail `sentinel <sentinel>`, so two of them in a row are still one cause.',
  'The failing line picks the cause the ladder counts and never gates a merge: a line of another shape (a TypeScript diagnostic whose path has a space, among them) is not read, two lines that differ only in their digits or after 160 code points are one cause, a failing-shaped line printed by passing output is read as the failing line, and an unterminated control string removes the rest of the output, so a failing line printed after it is not read; each misread costs at most one attempt, a card stopped one attempt early for a person to resume, or one more attempt within the ladder.',
];
const FAILING_LINE_CHANGELOG_SENTENCE =
  '- Ship failing line, card T0-SHIP-FAILING-LINE-2 (issue #67 item 1): the cause of a `dod-failed`, `verify-failed`, `scope-blocked` or `budget-over` ship names the failing line of the ship output (the first failing test or compile line, or the gate line) instead of one constant detail per outcome, so two ship failures on different lines no longer stop the card as same-cause-stop at the second failure; the same line twice without progress still does, as do two failures with no failing line.';

describe('delivery/ship effect of unknown outcome (T0-SHIP-TIMEOUT)', () => {
  /**
   * main's rule (ship.ts at c29c594a) for the markers of this table, frozen: the exit-zero merge contract, then a whole-receipt
   * timeout as unclassified, then the first matching entry of main's SENTINEL_MAP, else unclassified. Never the classifier under test.
   */
  const MAIN_MAP: Array<[RegExp, ShipOutcomeClass]> = [
    [/\[SHIP-MERGE-FAIL\]/, 'merge-failed'],
    [/\[CI-GATE-RED\]/, 'ci-red'],
    [/\[SHIP-PUSH-FAIL\]/, 'push-failed'],
  ];
  const mainClass = (text: string, exitCode: number | null, timedOut: boolean): ShipOutcomeClass => {
    const sentinels = [...text.matchAll(/\[[A-Z0-9-]+\]/g)].map((m) => m[0]);
    if (exitCode === 0 && !timedOut) {
      const failed = sentinels.includes('[SAGA-FAIL]') || MAIN_MAP.some(([re]) => re.test(text));
      if (sentinels.includes('[SAGA-DONE]') && !failed) return 'merged';
      if (/\[SAGA-DONE\]|merged_pr=|MERGED|合并/.test(text) || sentinels.length === 0 || !/\[SAGA-FAIL\]/.test(text)) return 'merge-unconfirmed';
    }
    if (timedOut) return 'unclassified';
    return MAIN_MAP.find(([re]) => re.test(text))?.[1] ?? 'unclassified';
  };
  const LINE = '[SHIP-EFFECT-UNKNOWN] git push -u origin T1-A timed out after 300000 ms; it may have taken effect (PR #7)';
  const BESIDE = ['', '[SAGA-DONE]', '[SAGA-FAIL]', '[SHIP-PUSH-FAIL] rejected', '[CI-GATE-RED] [{"name":"ci","conclusion":"failure"}]', '[SHIP-MERGE-FAIL] refused'];

  it('effect-unknown precedence [R4]', () => {
    const rows = [0, 1, null].flatMap((exitCode) => [true, false].flatMap((timedOut) => BESIDE.map((beside) => ({ exitCode, timedOut, beside }))));
    assert.equal(rows.length, 36);
    // Without the line every row is classified as main classifies it.
    for (const { exitCode, timedOut, beside } of rows) {
      const text = beside || 'ship output';
      assert.equal(classifyShipOutput(receipt(text, exitCode as number, { timedOut })).outcome, mainClass(text, exitCode, timedOut), `without the line: ${JSON.stringify({ exitCode, timedOut, beside })}`);
    }
    for (const { exitCode, timedOut, beside } of rows) {
      const withLine = classifyShipOutput(receipt([beside, LINE].filter(Boolean).join('\n'), exitCode as number, { timedOut }));
      assert.deepEqual([withLine.outcome, withLine.detail], ['effect-unknown', LINE], JSON.stringify({ exitCode, timedOut, beside }));
    }
    // On stderr alone, with CRLF line ends, and as the second of two such lines: the detail is the first line as printed.
    const onStderr = classifyShipOutput(receipt('[SAGA-FAIL]', 1, { stderr: `noise\r\n${LINE}\r\n` }));
    assert.deepEqual([onStderr.outcome, onStderr.detail], ['effect-unknown', LINE]);
    const second = '[SHIP-EFFECT-UNKNOWN] gh pr merge 7 timed out after 120000 ms; it may have taken effect (PR #7)';
    const twice = classifyShipOutput(receipt(`${LINE}\n${second}\n[SAGA-FAIL]\n[SAGA-RESUME] aidlc card next T1-A`, 1));
    assert.deepEqual([twice.outcome, twice.detail, twice.prNumber, twice.resumeCommand], ['effect-unknown', LINE, 7, 'aidlc card next T1-A']);
    assert.deepEqual(twice.sentinels, ['[SHIP-EFFECT-UNKNOWN]', '[SAGA-FAIL]', '[SAGA-RESUME]']);
  });
});

describe('delivery/ship saga leg report (T0-SHIP-SAGA-LEG)', () => {
  const LICENSE = '依赖许可不合规（见 docs/LICENSE-POLICY.md）';
  const SECRETS = '检出疑似机密（见上 check-secrets）';
  const VERIFY = 'verify.ps1 未过（项目级回归红）。修绿再 ship。';
  const DOD = 'DoD 未通过（退出码 1）。修绿再 ship。';
  /** The issue 347 shape, built from task.ps1: the card text, the DoD output, the saga report, then the throw text. */
  const ISSUE_347 = [
    'card T0-SCRIPTS-ORPHAN-FUNCS: allow_paths docs/LICENSE-POLICY.md',
    `forbid: ${LICENSE}`,
    'TAP version 13',
    'ok 1 - keeps the orphan list',
    'not ok 2 - removes the orphan functions',
    '-- ship saga report [T26-SHIPSAGA] --',
    '  [SAGA-DONE] card-check',
    '  [SHIP-TIME] (incomplete leg) 41.2s',
    '  [SAGA-FAIL] DoD (= first pending leg)',
    '  [SAGA-TODO] verify -> commit -> scope-gate -> budget-gate -> license-gate -> leak-gate -> push+PR -> R3-review -> CI-gate -> merge',
    DOD,
  ].join('\n');
  const withoutReport = (text: string) => text.split('\n').filter((l) => !l.includes('[SAGA-FAIL]')).join('\n');
  const classify = (text: string) => classifyShipOutput(receipt(text, 1));

  it('acceptance 1: the issue 347 DoD-leg failure holding license words is dod-failed with the DoD sentinel and the failing TAP line [R2]', () => {
    const r = classify(ISSUE_347);
    assert.equal(r.outcome, 'dod-failed');
    assert.equal(r.detail, 'sentinel DoD 未通过; failing line: not ok N - removes the orphan functions');
    // Without its leg report the output is classified as main classifies it: the license words decide.
    assert.equal(classify(withoutReport(ISSUE_347)).outcome, 'license-blocked');
  });

  /** Per leg of R2: its class, its own throw text, and the texts of the other three leg-bound rules. */
  const LEG_ROWS: Array<[string, ShipOutcomeClass, string, string[]]> = [
    ['DoD', 'dod-failed', DOD, [LICENSE, SECRETS, VERIFY]],
    ['verify', 'verify-failed', VERIFY, [LICENSE, SECRETS, DOD]],
    ['license-gate', 'license-blocked', LICENSE, [SECRETS, VERIFY, DOD]],
    ['leak-gate', 'secrets-blocked', SECRETS, [LICENSE, VERIFY, DOD]],
  ];

  it('acceptance 2: a leg report naming DoD, verify, license-gate or leak-gate decides that class over every other rule; without its throw text the detail is saga leg <leg> [R1] [R2]', () => {
    for (const [leg, cls, own, others] of LEG_ROWS) {
      for (const earlier of ['[SHIP-MERGE-FAIL] PR #7 state OPEN', '[CI-GATE-RED] [{"name":"ci","conclusion":"failure"}]']) {
        const r = classify([...others, earlier, `  [SAGA-FAIL] ${leg} (= first pending leg)`, own].join('\n'));
        assert.equal(r.outcome, cls, `${leg} beside ${earlier}`);
        assert.match(r.detail, /^sentinel /, `${leg}: the detail of the class's own rule`);
      }
      const bare = classify([...others, '[SHIP-MERGE-FAIL] x', `[SAGA-FAIL] ${leg} (= first pending leg)`].join('\n'));
      assert.deepEqual([bare.outcome, bare.detail], [cls, `saga leg ${leg}`], `${leg} without its throw text`);
    }
  });

  it('acceptance 2: the report decides alike with or without its suffix and with leading or trailing spaces; the last [SAGA-FAIL] line decides [R1]', () => {
    const body = [LICENSE, SECRETS, DOD].join('\n');
    for (const line of ['[SAGA-FAIL] DoD', '[SAGA-FAIL] DoD (= first pending leg)', '    [SAGA-FAIL] DoD (= first pending leg)', '\t[SAGA-FAIL] DoD  ', '  [SAGA-FAIL] DoD (= first pending leg)\r']) {
      assert.equal(classify(`${body}\n${line}\n`).outcome, 'dod-failed', JSON.stringify(line));
    }
    assert.equal(classify(`${body}\n[SAGA-FAIL] DoD\n${VERIFY}\n[SAGA-FAIL] verify (= first pending leg)`).outcome, 'verify-failed', 'two reports: the last decides');
    assert.equal(classify(`${body}\n[SAGA-FAIL] verify\n[SAGA-FAIL] DoD (= first pending leg)`).outcome, 'dod-failed', 'two reports, reversed: the last decides');
    assert.equal(classify(`${body}\n[SAGA-FAIL] DoD (= first pending leg)\n[SAGA-FAIL]`).outcome, 'secrets-blocked', "a bare [SAGA-FAIL] after a report is the last line and no report: main's class");
    const onStderr = classifyShipOutput(receipt(body, 1, { stderr: '  [SAGA-FAIL] DoD (= first pending leg)\r\n' }));
    assert.equal(onStderr.outcome, 'dod-failed', 'the report on stderr');
  });

  it('acceptance 3: a report naming another leg leaves the bracketed sentinels to decide, and the four text rules never decide [R3]', () => {
    const texts = [LICENSE, SECRETS, VERIFY, DOD];
    for (const [leg, sentinel, cls] of [
      ['scope-gate', "[SHIP-SCOPE-BLOCK] out-of-scope changes (not under the card's allow_paths): src/a.ts", 'scope-blocked'],
      ['budget-gate', "[CARD-BUDGET-OVER] this card's diff is 812 lines against a budget of 720", 'budget-over'],
      ['CI-gate', '[CI-GATE-RED] [{"name":"ci","conclusion":"failure"}]', 'ci-red'],
      ['R3-review', '[R3-SPEC-BLOCK] spec finding', 'review-blocked'],
    ] as const) {
      assert.equal(classify([...texts, sentinel, `  [SAGA-FAIL] ${leg} (= first pending leg)`].join('\n')).outcome, cls, leg);
    }
    for (const leg of ['card-check', 'commit', 'scope-gate', 'budget-gate', 'push+PR', 'R3-review', 'CI-gate', 'merge', 'local-merge']) {
      assert.equal(classify(`${LICENSE}\n${DOD}\n  [SAGA-FAIL] ${leg} (= first pending leg)`).outcome, 'unclassified', `${leg} with only the license and DoD texts`);
    }
    assert.equal(classify(`${LICENSE}\n  [SAGA-FAIL] commit (= first pending leg)`).outcome, 'unclassified', 'commit with only the license text');
    const between = '  [SAGA-FAIL] preflight (review-backend availability / account guard / env bootstrap - between card-check and DoD); first pending leg after it = DoD';
    assert.equal(classify(`${LICENSE}\n${between}`).outcome, 'unclassified', 'a between-legs failure with only the license text');
    assert.equal(classify(`${LICENSE}\n${DOD}\n[SAGA-FAIL] preflight; first pending leg after it = license-gate  `).outcome, 'unclassified', 'a between-legs failure naming a leg-bound leg after it');
    // R3 decision 1 F1: each of the four text rules alone, with no other leg-bound text and no bracketed sentinel.
    for (const own of [DOD, VERIFY, LICENSE, SECRETS]) {
      for (const line of ['[SAGA-FAIL] commit (= first pending leg)', between]) assert.equal(classify(`${own}\n${line}`).outcome, 'unclassified', `${own} alone under ${line}`);
    }
  });

  it("acceptance 3: a last [SAGA-FAIL] line that is neither a leg report nor a between-legs failure keeps main's class [R1] [R3]", () => {
    const body = `${LICENSE}\n${DOD}`;
    for (const line of [
      '[SAGA-FAIL]',
      '[SAGA-FAIL] ship',
      '[SAGA-FAIL] leg failed',
      '[SAGA-FAIL] dod',
      '[SAGA-FAIL] DOD (= first pending leg)',
      '[SAGA-FAIL] DoD failed',
      '[SAGA-FAIL] DoD (= first pending)',
      '[SAGA-FAIL]DoD',
      '[SAGA-FAIL]  DoD',
      'saga [SAGA-FAIL] DoD',
      '[SAGA-FAIL] preflight; first pending leg after it = (undecidable: every leg already marked done)',
      '[SAGA-FAIL] preflight; first pending leg after it = dod',
      '[SAGA-FAIL] ; first pending leg after it = DoD',
    ]) {
      assert.equal(classify(`${body}\n${line}`).outcome, 'license-blocked', JSON.stringify(line));
    }
    assert.equal(classify(body).outcome, 'license-blocked', 'no [SAGA-FAIL] line');
    assert.equal(classify(`${body}\n[SAGA-FAIL] DoD (= first pending leg)\nnote: [SAGA-FAIL] DoD`).outcome, 'license-blocked', 'a later line holding [SAGA-FAIL] inside its text is the last [SAGA-FAIL] line');
    assert.equal(classify(`${body}\n[SAGA-FAIL] commit (= first pending leg)\n[SAGA-FAIL] ship`).outcome, 'license-blocked', 'a non-report after a report of another leg');
  });

  it('acceptance 3: the exit-0 contract, [SHIP-EFFECT-UNKNOWN] and the whole-receipt timeout come before the leg report [R2]', () => {
    assert.equal(classifyShipOutput(receipt(`${LICENSE}\n[SAGA-FAIL] DoD\nPR #7 MERGED`, 0)).outcome, 'merge-unconfirmed');
    assert.equal(classifyShipOutput(receipt(`${LICENSE}\n[SAGA-FAIL] DoD\n[SHIP-EFFECT-UNKNOWN] git push timed out`, 1)).outcome, 'effect-unknown');
    assert.equal(classifyShipOutput(receipt(`${LICENSE}\n[SAGA-FAIL] DoD`, 1, { timedOut: true })).outcome, 'unclassified');
  });

  it('acceptance 5: docs/OPERATIONS.md, docs/ARCHITECTURE.md and CHANGELOG.md Unreleased state the rule under this card id [R4]', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
    const operations = read('docs', 'OPERATIONS.md');
    assert.equal(SAGA_LEG_OPERATIONS_SENTENCES.length, 4);
    for (const sentence of SAGA_LEG_OPERATIONS_SENTENCES) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    assert.equal(SAGA_LEG_ARCHITECTURE_SENTENCES.length, 3);
    for (const sentence of SAGA_LEG_ARCHITECTURE_SENTENCES) assert.ok(read('docs', 'ARCHITECTURE.md').includes(sentence), `docs/ARCHITECTURE.md states: ${sentence}`);
    assert.ok(changelogSince010(read('CHANGELOG.md')).split('\n').includes(SAGA_LEG_CHANGELOG_ENTRY), 'CHANGELOG.md Unreleased carries the entry');
  });
});

/** The sentences card T0-SHIP-SAGA-LEG adds to docs/OPERATIONS.md, after the merge contract paragraph. */
const SAGA_LEG_OPERATIONS_SENTENCES = [
  "A scaffold ship is classified by the leg its saga report names (card T0-SHIP-SAGA-LEG): the leg report is the last line of the ship output holding `[SAGA-FAIL]` when, with leading and trailing white space removed, it reads `[SAGA-FAIL] <leg>` or `[SAGA-FAIL] <leg> (= first pending leg)`, where `<leg>` is one of the scaffold's leg names `card-check`, `DoD`, `verify`, `commit`, `scope-gate`, `budget-gate`, `license-gate`, `leak-gate`, `push+PR`, `R3-review`, `CI-gate`, `merge` and `local-merge`, matched exactly.",
  "A leg report naming `DoD`, `verify`, `license-gate` or `leak-gate` makes that leg's class the outcome (`dod-failed`, `verify-failed`, `license-blocked` or `secrets-blocked`), whatever other rule of the sentinel map the output also matches, so a word of the card text or of the DoD output cannot turn a DoD failure into a license or secrets stop; the detail and the failing line are those of that class's rule when the rule matches the output, else the detail is `saga leg <leg>`.",
  'A leg report naming any other leg, or a between-legs failure `[SAGA-FAIL] <operation>; first pending leg after it = <leg>`, keeps the license, secrets, verify and DoD text rules from deciding: every other rule decides in the existing order, and an output none of them matches is `unclassified`.',
  "An output with no `[SAGA-FAIL]` line, or whose last `[SAGA-FAIL]` line has neither form (the github path's bare `[SAGA-FAIL]`, for one), is classified as before; the `[SHIP-EFFECT-UNKNOWN]` rule, the exit-0 contract and the whole-receipt timeout are read first, unchanged.",
];
/** The sentences card T0-SHIP-SAGA-LEG adds to the `ScaffoldShipPath` item of docs/ARCHITECTURE.md (R3 decision 1 F2: R1 to R3 in full). */
const SAGA_LEG_ARCHITECTURE_SENTENCES = [
  "The saga leg report comes before the order of the map (card T0-SHIP-SAGA-LEG): it is the last line holding `[SAGA-FAIL]` when, trimmed of white space, it reads `[SAGA-FAIL] <leg>` or `[SAGA-FAIL] <leg> (= first pending leg)`, with `<leg>` exactly one of `card-check`, `DoD`, `verify`, `commit`, `scope-gate`, `budget-gate`, `license-gate`, `leak-gate`, `push+PR`, `R3-review`, `CI-gate`, `merge` and `local-merge`.",
  "A report naming `DoD`, `verify`, `license-gate` or `leak-gate` makes that leg's class (`dod-failed`, `verify-failed`, `license-blocked`, `secrets-blocked`) the outcome, with the detail and failing line of that class's rule when the rule matches the output, else the detail `saga leg <leg>`.",
  'A report naming another leg, or a between-legs failure `[SAGA-FAIL] <operation>; first pending leg after it = <leg>`, keeps the license, secrets, verify and DoD text rules from deciding; any other last `[SAGA-FAIL]` line, or none, leaves the map unchanged.',
];
/** The CHANGELOG entry of card T0-SHIP-SAGA-LEG, one line under Unreleased. */
const SAGA_LEG_CHANGELOG_ENTRY =
  "- T0-SHIP-SAGA-LEG (bugfix, issue 347): `classifyShipOutput` reads the scaffold's saga report, the last `[SAGA-FAIL] <leg>` line, before the order of the sentinel map. A ship that failed at its `DoD`, `verify`, `license-gate` or `leak-gate` leg gets that leg's class (`dod-failed`, `verify-failed`, `license-blocked`, `secrets-blocked`), so a DoD failure whose output holds license words, such as a card text naming docs/LICENSE-POLICY.md, is a counted failed attempt instead of a final risk stop. A report naming another leg, or a between-legs failure, keeps the license, secrets, verify and DoD text rules from deciding; an output with no leg report is classified as before.";

describe('T0-MERGE-TOKEN-ONE: one merge-token path, format and reader', () => {
  const root = tmpDir('aidlc-mtoken-');
  after(() => cleanup(root));
  const read = (text: string) => {
    const file = path.join(root, '.git', 'scaffold-merged', 'T1-A');
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text, 'utf8');
    return shipApi.readMergeTokenFile(root, 'T1-A');
  };

  it('T0-MERGE-TOKEN-ONE acceptance 1: the token path is under the git common dir and the text lists tip, merge and time [R1] [R2]', () => {
    assert.equal(shipApi.mergeTokenPath('M', 'T1-A'), path.join('M', '.git', 'scaffold-merged', 'T1-A'));
    assert.equal(shipApi.formatMergeToken({ tip: 'a', merged: 'b', utc: 'u' }), 'tip=a\nmerged=b\nutc=u');
    assert.equal(shipApi.formatMergeToken({ tip: 'a', mergedPr: 42, utc: 'u' }), 'tip=a\nmerged_pr=#42\nutc=u');
  });

  it('T0-MERGE-TOKEN-ONE acceptance 2: readMergeTokenFile reads a token file by the parse rule and throws a read error [R3]', () => {
    assert.equal(shipApi.readMergeTokenFile(root, 'T1-NONE'), undefined);
    const rows: Array<[string, Record<string, unknown>]> = [
      ['tip=a\nmerged=b\nutc=u', { tip: 'a', merged: 'b', utc: 'u' }], ['tip=a\r\nmerged=b\r\nutc=u\r\n', { tip: 'a', merged: 'b', utc: 'u' }],
      ['tip=a\nmerged_pr=#42\nutc=u\n', { tip: 'a', mergedPr: 42, utc: 'u' }], ['tip=a\r\nmerged_pr=#42\r\nutc=u\r\n', { tip: 'a', mergedPr: 42, utc: 'u' }],
      ['tip= a \nmerged= b \nutc= u =ignored', { tip: 'a', merged: 'b', utc: 'u' }], [' tip=x', {}], ['tip=a\ntip=b', { tip: 'b' }],
      ['merged_pr=x', { mergedPr: NaN }], ['merged_pr=##7', { mergedPr: NaN }], ['other=1\ntip', {}], ['', {}],
    ];
    for (const [text, fields] of rows) assert.deepEqual(read(text), fields, JSON.stringify(text));
    mkdirSync(path.join(root, '.git', 'scaffold-merged', 'T1-DIR'));
    assert.throws(() => shipApi.readMergeTokenFile(root, 'T1-DIR'), { code: 'EISDIR' });
  });
});

describe('T0-WORKTREE-PATH-ONE: one verdict-file reader', () => {
  const wt = tmpDir('aidlc-verdict-');
  after(() => cleanup(wt));
  const review = path.join(wt, '.review');
  mkdirSync(review, { recursive: true });

  it('T0-WORKTREE-PATH-ONE acceptance 4: readVerdictFile reads <worktree>/.review/<card id, each / and \\ as ->.json by the base rule [R3]', () => {
    const file = path.join(review, 'T1-A.json');
    assert.deepEqual(shipApi.readVerdictFile(wt, 'T1/A'), { file });
    assert.deepEqual(shipApi.readVerdictFile(wt, 'T1\\A'), { file });
    const doc = JSON.stringify({ verdict: 'pass', reasons: [], sha: 'abc', branch: 'T1-A', run_status: 'success' });
    writeFileSync(file, doc, 'utf8');
    const read = shipApi.readVerdictFile(wt, 'T1/A');
    assert.deepEqual({ ...read, verdict: read.verdict?.verdict }, { verdict: 'pass', raw: doc, file });
    writeFileSync(file, 'prose, not json', 'utf8');
    assert.deepEqual(shipApi.readVerdictFile(wt, 'T1/A'), { raw: 'prose, not json', file });
    writeFileSync(file, '{}', 'utf8');
    assert.deepEqual(shipApi.readVerdictFile(wt, 'T1/A'), { verdict: undefined, raw: '{}', file });
    mkdirSync(path.join(review, 'T1-D.json'));
    assert.throws(() => shipApi.readVerdictFile(wt, 'T1-D'), { code: 'EISDIR' });
  });

  it('T0-WORKTREE-PATH-ONE acceptance 5: ScaffoldShipPath.readVerdict reads the .rounds file before the verdict file [R5]', () => {
    const worktreeRoot = path.join(wt, 'wt');
    const dir = path.join(worktreeRoot, 'T1-B', '.review');
    mkdirSync(path.join(dir, 'T1-B.rounds'), { recursive: true });
    mkdirSync(path.join(dir, 'T1-B.json'));
    const reads: string[] = [];
    const real = fs.readFileSync as (...args: unknown[]) => unknown;
    const spy = mock.method(fs, 'readFileSync', (...args: unknown[]) => (reads.push(String(args[0])), real(...args)));
    syncBuiltinESMExports();
    try {
      assert.throws(() => new ScaffoldShipPath({ mainRoot: wt, worktreeRoot }).readVerdict('T1-B'), { code: 'EISDIR' });
    } finally {
      spy.mock.restore();
      syncBuiltinESMExports();
    }
    assert.deepEqual(reads, [path.join(dir, 'T1-B.rounds')]);
  });
});

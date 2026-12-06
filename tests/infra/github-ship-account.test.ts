import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { classifyShipOutput } from '../../src/delivery/ship.ts';
import { GhProbe } from '../../src/probes/gh.ts';
import { scriptedRunner, type ExecOptions, type ExecReceipt } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

/** The account lookup of a github ship (cards T0-SHIP-AUTH-EXIT-CODE, T0-SHIP-AUTH-HTTP-401): exit code 4 of `gh api user`, or exit 1 with a `gh: ... (HTTP 401)` line, is not logged in. */
const LOOKUP = 'gh api user -q .login';
const UNAVAILABLE = '[SHIP-GH-UNAVAILABLE]';

interface Call {
  key: string;
  options: ExecOptions;
}

function shipWith(answer: Partial<ExecReceipt>) {
  const root = tmpDir('aidlc-ghship-account-');
  const wtRoot = path.join(root, 'wt');
  const wt = path.join(wtRoot, 'T1-A');
  mkdirSync(wt, { recursive: true });
  const calls: Call[] = [];
  const scripted = scriptedRunner({ [LOOKUP]: answer });
  const runner = (command: string, args: string[], options: ExecOptions = {}): ExecReceipt => {
    calls.push({ key: [command, ...args].join(' '), options });
    return scripted(command, args, options);
  };
  const result = new GitHubShipPath({ mainRoot: root, worktreeRoot: wtRoot, repository: 'o/r', runner, sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
  return { result, calls, wt, out: result.receipt.stdout, first: result.receipt.stdout.split('\n')[0] };
}

/** The one call of the ship: the lookup, in the worktree, with main's 60 s bound, the tokens of the environment emptied and no tree kill. */
function assertOneLookup(calls: Call[], wt: string): void {
  assert.deepEqual(calls.map((c) => c.key), [LOOKUP]);
  const options = calls[0]!.options;
  assert.equal(options.cwd, wt);
  assert.equal(options.timeoutMs, 60_000);
  assert.equal(options.killTree, undefined);
  assert.equal(options.env?.GH_TOKEN, '');
  assert.equal(options.env?.GITHUB_TOKEN, '');
}

function assertUnavailable(answer: Partial<ExecReceipt>, line: string): void {
  const s = shipWith(answer);
  assert.equal(s.first, line, s.out);
  assert.equal(s.result.outcome, 'pr-failed');
  assert.equal(s.result.detail, 'sentinel \\[SHIP-GH-UNAVAILABLE\\]');
  assert.equal(s.result.failureText, `%5BSHIP-GH-UNAVAILABLE%5D${line.slice(UNAVAILABLE.length)}`);
  assert.ok(!s.out.includes('[SHIP-AUTH]'), s.out);
  assertOneLookup(s.calls, s.wt);
}

/** The auth stop of main: the [SHIP-AUTH] line first, class auth-failed, and no call after the lookup. */
function assertAuthStop(answer: Partial<ExecReceipt>): void {
  const s = shipWith(answer);
  assert.equal(s.first, '[SHIP-AUTH] gh auth login required (无法确认 GitHub 账号)', s.out);
  assert.equal(s.result.outcome, 'auth-failed');
  assertOneLookup(s.calls, s.wt);
}

describe('T0-SHIP-AUTH-EXIT-CODE acceptance 1: a failed account lookup other than exit 4 or exit 1 with an HTTP 401 line is [SHIP-GH-UNAVAILABLE], class pr-failed', () => {
  test('exit 1 with a server error ends with the text gh printed', () => {
    assertUnavailable({ exitCode: 1, stderr: 'gh: Server Error (HTTP 502)' }, '[SHIP-GH-UNAVAILABLE] gh api user exit 1: gh: Server Error (HTTP 502)');
  });

  test('exit 1 with a token GitHub rejects ends with the [SHIP-AUTH] line of main (card T0-SHIP-AUTH-HTTP-401)', () => {
    assertAuthStop({ exitCode: 1, stderr: 'gh: Bad credentials (HTTP 401)' });
  });

  test('exit 1 whose text names gh auth login stays pr-failed, its brackets and percent signs encoded', () => {
    assertUnavailable({ exitCode: 1, stderr: 'run gh auth login [x] 5%' }, '[SHIP-GH-UNAVAILABLE] gh api user exit 1: run gh auth login %5Bx%5D 5%25');
  });

  test('a lookup that timed out names the 60000 ms bound', () => {
    assertUnavailable({ timedOut: true, exitCode: null }, '[SHIP-GH-UNAVAILABLE] gh api user timed out after 60000 ms');
  });

  test('a lookup that ended without an exit code says so', () => {
    assertUnavailable({ exitCode: null }, '[SHIP-GH-UNAVAILABLE] gh api user ended without an exit code');
  });

  test('exit 0 with a blank login is no login, not an auth failure', () => {
    assertUnavailable({ exitCode: 0, stdout: ' \n' }, '[SHIP-GH-UNAVAILABLE] gh api user exit 0 with no login');
  });
});

describe('T0-SHIP-AUTH-EXIT-CODE acceptance 2: exit 4 stays the auth stop of main, and GhProbe.login reads as on main', () => {
  test('exit 4 ends with the [SHIP-AUTH] line of main, class auth-failed', () => {
    const s = shipWith({ exitCode: 4, stderr: 'To get started with GitHub CLI, please run gh auth login' });
    assert.equal(s.first, '[SHIP-AUTH] gh auth login required (无法确认 GitHub 账号)', s.out);
    assert.equal(s.result.outcome, 'auth-failed');
    assertOneLookup(s.calls, s.wt);
  });

  test('GhProbe.login returns the login, an empty string for a blank one, and undefined for any failed call', () => {
    const login = (answer: Partial<ExecReceipt>): string | undefined => new GhProbe(scriptedRunner({ [LOOKUP]: answer })).login();
    assert.equal(login({ exitCode: 0, stdout: 'alice\n' }), 'alice');
    assert.equal(login({ exitCode: 0, stdout: ' \n' }), '');
    assert.equal(login({ exitCode: 4, stderr: 'To get started with GitHub CLI, please run gh auth login' }), undefined);
    assert.equal(login({ exitCode: 1, stderr: 'gh: Server Error (HTTP 502)' }), undefined);
    assert.equal(login({ exitCode: null }), undefined);
  });
});

const REJECTED = 'gh: Bad credentials (HTTP 401)\n';

describe('T0-SHIP-AUTH-HTTP-401 acceptance 1: exit 1 with a stderr line gh: ... (HTTP 401) is the auth stop of main', () => {
  test('(a) one line gh: Bad credentials (HTTP 401)', () => {
    assertAuthStop({ exitCode: 1, stderr: REJECTED });
  });

  test('(b) the 401 line with other words, a later line after it', () => {
    assertAuthStop({ exitCode: 1, stderr: 'gh: other words (HTTP 401)\nA new release of gh is available\n' });
  });

  test('(c) the 401 line second, each line ended by CRLF', () => {
    assertAuthStop({ exitCode: 1, stderr: 'warning\r\ngh: Bad credentials (HTTP 401)\r\n' });
  });
});

describe('T0-SHIP-AUTH-HTTP-401 acceptance 2: every other receipt gives what it gives on main', () => {
  const assertGhUnavailableLine = (answer: Partial<ExecReceipt>): void => {
    const s = shipWith(answer);
    assert.ok(s.first?.startsWith('[SHIP-GH-UNAVAILABLE] gh api user '), s.out);
    assert.equal(s.result.outcome, 'pr-failed');
    assertOneLookup(s.calls, s.wt);
  };

  test('exit 1 with no HTTP status', () => {
    assertGhUnavailableLine({ exitCode: 1, stderr: 'gh: Bad credentials' });
  });

  test('exit 1 with HTTP 403', () => {
    assertGhUnavailableLine({ exitCode: 1, stderr: 'gh: Bad credentials (HTTP 403)' });
  });

  test('exit 1 with text before gh: on the 401 line', () => {
    assertGhUnavailableLine({ exitCode: 1, stderr: 'x gh: Bad credentials (HTTP 401)' });
  });

  test('exit 1 with text after (HTTP 401) on the line', () => {
    assertGhUnavailableLine({ exitCode: 1, stderr: 'gh: Bad credentials (HTTP 401) x' });
  });

  test('exit 2 with the 401 line', () => {
    assertGhUnavailableLine({ exitCode: 2, stderr: REJECTED });
  });

  test('exit 1 with the 401 line that timed out', () => {
    assertGhUnavailableLine({ exitCode: 1, timedOut: true, stderr: REJECTED });
  });

  test('exit 4 with the 401 line stays the [SHIP-AUTH] line', () => {
    assertAuthStop({ exitCode: 4, stderr: REJECTED });
  });

  test('GhProbe.login returns undefined for exit 1 with the 401 line', () => {
    assert.equal(new GhProbe(scriptedRunner({ [LOOKUP]: { exitCode: 1, stderr: REJECTED } })).login(), undefined);
  });
});

describe('T0-TIMEOUT-SHIP-READS acceptance 3: a lookup that timed out with exit 0 is gh unavailable, whatever it printed [R2]', () => {
  const late: Partial<ExecReceipt> = { exitCode: 0, timedOut: true, stdout: 'alice\n' };

  test('the ship ends with [SHIP-GH-UNAVAILABLE] naming the 60000 ms bound after one lookup', () => {
    assertUnavailable(late, '[SHIP-GH-UNAVAILABLE] gh api user timed out after 60000 ms');
  });
  test('GhProbe.login returns undefined', () => {
    assert.equal(new GhProbe(scriptedRunner({ [LOOKUP]: late })).login(), undefined);
  });
});

/** A ship receipt with these output lines; exit code 1 unless the test sets another answer. */
function receipt(lines: string[], answer: Partial<ExecReceipt> = {}): ExecReceipt {
  return { command: 'github-ship', args: [], cwd: '.', exitCode: 1, signal: null, timedOut: false, stdout: lines.join('\n'), stderr: '', startedAt: '2026-11-29T08:00:00.000Z', finishedAt: '2026-11-29T08:00:01.000Z', durationMs: 1000, outputSha256: '', ...answer };
}

const LINE = '[SHIP-GH-UNAVAILABLE] gh api user exit 1: gh: Server Error (HTTP 502)';
const QUOTED = '%5BSHIP-GH-UNAVAILABLE%5D gh api user exit 1: gh: Server Error (HTTP 502)';
const TAIL = ['[SAGA-FAIL]', '[SAGA-RESUME] aidlc card next T1-A'];

function assertGhUnavailable(r: ReturnType<typeof classifyShipOutput>): void {
  assert.deepEqual({ outcome: r.outcome, detail: r.detail, failureText: r.failureText }, { outcome: 'pr-failed', detail: 'sentinel \\[SHIP-GH-UNAVAILABLE\\]', failureText: QUOTED });
}

describe('T0-SHIP-AUTH-EXIT-CODE R3 decision 1 F1: a receipt that holds the [SHIP-GH-UNAVAILABLE] line is pr-failed before every other rule', () => {
  test('with exit code 0 and no [SAGA-FAIL] (the exit-0 merge contract)', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE], { exitCode: 0 })));
  });

  test('with exit code 0 and [SAGA-DONE] beside it', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE, '[SAGA-DONE]'], { exitCode: 0 })));
  });

  test('with timedOut true (the whole-receipt timeout)', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE, ...TAIL], { exitCode: 1, timedOut: true })));
  });

  test('with a [SHIP-PUSH-FAIL] line after it (a sentinel entry above it)', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE, '[SHIP-PUSH-FAIL] git push exit 1', ...TAIL])));
  });

  test('with a [SHIP-PR-NUMBER-FAIL] line after it (an entry of the same class with another detail)', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE, '[SHIP-PR-NUMBER-FAIL] no number', ...TAIL])));
  });

  test('with a [SHIP-MERGE-FAIL] line after it (the first entry of the sentinel map)', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE, '[SHIP-MERGE-FAIL] gh pr merge exit 1', ...TAIL])));
  });

  test('with a [SHIP-EFFECT-UNKNOWN] line after it', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE, '[SHIP-EFFECT-UNKNOWN] git push timed out after 300000 ms; it may have taken effect', ...TAIL])));
  });

  test('with a scaffold saga report that names a leg-bound leg', () => {
    assertGhUnavailable(classifyShipOutput(receipt([LINE, 'DoD 未通过', '[SAGA-FAIL] DoD'])));
  });

  test('a sentinel a terminal does not print (inside an OSC string) is still pr-failed and has no failureText member', () => {
    const r = classifyShipOutput(receipt(['\u001b]0;[SHIP-GH-UNAVAILABLE] hidden\u0007', ...TAIL]));
    assert.deepEqual({ outcome: r.outcome, detail: r.detail, hasFailureText: Object.hasOwn(r, 'failureText') }, { outcome: 'pr-failed', detail: 'sentinel \\[SHIP-GH-UNAVAILABLE\\]', hasFailureText: false });
  });
});

describe('T0-SHIP-AUTH-EXIT-CODE R3: the same receipts without the [SHIP-GH-UNAVAILABLE] line classify as on main', () => {
  test('each earlier rule keeps its class', () => {
    const outcome = (lines: string[], answer: Partial<ExecReceipt> = {}): string => classifyShipOutput(receipt(lines, answer)).outcome;
    assert.deepEqual(
      [
        outcome([], { exitCode: 0 }),
        outcome(['[SAGA-DONE]'], { exitCode: 0 }),
        outcome(TAIL, { exitCode: 1, timedOut: true }),
        outcome(['[SHIP-PUSH-FAIL] git push exit 1', ...TAIL]),
        outcome(['[SHIP-PR-NUMBER-FAIL] no number', ...TAIL]),
        outcome(['[SHIP-MERGE-FAIL] gh pr merge exit 1', ...TAIL]),
        outcome(['[SHIP-EFFECT-UNKNOWN] git push timed out after 300000 ms; it may have taken effect', ...TAIL]),
        outcome(['DoD 未通过', '[SAGA-FAIL] DoD']),
        outcome(['[SHIP-AUTH] gh auth login required (无法确认 GitHub 账号)', ...TAIL]),
        outcome(['run gh auth login', ...TAIL]),
      ],
      ['merge-unconfirmed', 'merged', 'unclassified', 'push-failed', 'pr-failed', 'merge-failed', 'effect-unknown', 'dod-failed', 'auth-failed', 'auth-failed'],
    );
  });
});

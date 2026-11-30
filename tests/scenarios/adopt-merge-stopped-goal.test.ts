// Card T0-ADOPT-MERGE-STOPPED-GOAL (issue 652): `aidlc card adopt-merge` records a merge made by hand on a goal in STOP whose
// stop names the card, and re-admits the goal, so the goal reaches VERIFY_ARC with no hand edit of the card file.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import fs, { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture as fixture, writeCard, goalForCards, candidateShaFor, T0 } from './_harness.ts';
import { tmpDir } from '../infra/helpers.ts';
import { hostName } from '../../src/state/paths.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { StoreError } from '../../src/state/store.ts';
import { Journal } from '../../src/state/journal.ts';
import { GoalController } from '../../src/loop/controller.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { classifyShipOutput, DryRunShipPath, type ShipRequest, type ShipResult } from '../../src/delivery/ship.ts';
import { scriptedRunner, type SyncRunner } from '../../src/probes/exec.ts';
import { terminalGoalRefusal } from '../../src/core/card-goal.ts';
import { verifyAudit } from '../../src/audit/verifier.ts';
import { Goal, StopRecord, type CardRun } from '../../src/core/types.ts';

type Stored = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));
const A = 'T1-AM';
const B = 'T1-BM';
const SESSION = 'adopt-merge-stopped-goal';
const FAR = '2099-01-01T00:00:00.000Z';
const HEAD = 'a'.repeat(40);
const MERGE = 'c'.repeat(40);
const TREE = 'd'.repeat(40);
const MERGED_AT = '2026-09-10T12:00:00Z';
const PR = 41;
/** A refused merge that names no PR number and has no conflict diagnostic. */
const NO_PR = '[SHIP-MERGE-FAIL] the base branch policy prohibits the merge';
/** The refused-merge line of tests/scenarios/ship-failure-text.test.ts, which names PR 7. */
const REFUSED = '[SHIP-MERGE-FAIL] PR #7 mergeable MERGEABLE (mergeStateStatus BLOCKED): X Pull request #7 is not mergeable: the base branch policy prohibits the merge';
const replacement = (goalId: string, cause: string) => `${cause}; this stop is final for card ${A}: fix the cause, register a replacement card that carries the candidate, then run \`aidlc goal resume ${goalId} --reason "..." --replace '{"${A}":"<replacement>"}'\``;
const clause = (pr: string) => `; when the card's PR was merged outside the loop, run \`aidlc card adopt-merge ${A} --pr ${pr}\` in place of the replacement card`;

/** Faults: a throw from fs.renameSync onto the file `record`, from fs.appendFileSync of an event of type `event`, and a call before the exclusive create of the lock file `lock`. */
const fault: { record?: string; event?: string; lock?: string; onLock?: () => void } = {};
const real = { renameSync: fs.renameSync, appendFileSync: fs.appendFileSync, openSync: fs.openSync };
const eio = () => Object.assign(new Error('EIO: injected'), { code: 'EIO' });
before(() => {
  const target = fs as unknown as Record<string, unknown>;
  target['renameSync'] = (from: fs.PathLike, to: fs.PathLike) => {
    if (fault.record && path.resolve(String(to)) === path.resolve(fault.record)) throw eio();
    return real.renameSync(from, to);
  };
  target['appendFileSync'] = (...args: Parameters<typeof fs.appendFileSync>) => {
    if (fault.event && typeof args[1] === 'string' && args[1].includes(`"type":"${fault.event}"`)) throw eio();
    return real.appendFileSync(...args);
  };
  target['openSync'] = (...args: Parameters<typeof fs.openSync>) => {
    if (fault.lock && args[1] === 'wx' && path.resolve(String(args[0])) === path.resolve(fault.lock)) {
      const run = fault.onLock;
      fault.lock = undefined;
      fault.onLock = undefined;
      run?.();
    }
    return real.openSync(...args);
  };
  syncBuiltinESMExports();
});
after(() => {
  Object.assign(fs, real);
  syncBuiltinESMExports();
});
/** `body` with the fault `f` set, cleared after it. */
function faulted<T>(f: typeof fault, body: () => T): T {
  Object.assign(fault, f);
  try {
    return body();
  } finally {
    for (const k of Object.keys(fault) as Array<keyof typeof fault>) fault[k] = undefined;
  }
}

/** A ship whose result the real classifier reads from `lines`, as tests/scenarios/ship-failure-text.test.ts does. */
class TextShipPath extends DryRunShipPath {
  private readonly lines: string[];
  constructor(lines: string[]) {
    super(['merged']);
    this.lines = lines;
  }
  override ship(req: ShipRequest): ShipResult {
    const r = super.ship(req);
    return classifyShipOutput({ ...r.receipt, exitCode: 1, stdout: this.lines.join('\n'), stderr: '' });
  }
}

/** gh and git as an adoption of PR 41 of `branch` into main reads them (`probes()` of tests/scenarios/adopt-merge.test.ts); `calls` records each call. */
function probes(branch: string, calls: string[], o: { listFails?: boolean } = {}): SyncRunner {
  const view = { number: PR, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: MERGED_AT, mergeCommit: { oid: MERGE }, url: `https://github.com/o/r/pull/${PR}` };
  const list = [{ number: PR, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: MERGED_AT, url: '' }];
  const script = scriptedRunner({
    [`gh pr list --repo o/r --state all --head ${branch} --base main`]: o.listFails ? { exitCode: 1, stderr: 'HTTP 502' } : { stdout: JSON.stringify(list) },
    [`gh pr view ${PR} --repo o/r`]: { stdout: JSON.stringify(view) },
    'git fetch': { exitCode: 0 },
    [`git merge-base --is-ancestor ${MERGE} origin/main`]: { exitCode: 0 },
    [`git rev-parse ${MERGE}^{tree}`]: { stdout: `${TREE}\n` },
  });
  return (command, args, options) => {
    calls.push([command, ...args].join(' '));
    return script(command, args, options);
  };
}

/**
 * A goal of card A (with `two`, also card B, which depends on A) whose run of A shipped through `lines` and stopped. With
 * `stopGoal`, `aidlc next` (GoalController.next on the fixture clock) then stops the goal.
 */
function setup(o: { two?: boolean; lines?: string[] } = {}) {
  const fx = fixture({ actor: { session: SESSION, pid: 1, processStart: T0, host: hostName() } });
  writeCard(fx, { id: A, title: 'adopted card' });
  if (o.two) writeCard(fx, { id: B, title: 'dependent card', dependsOn: [A] });
  const goal = goalForCards(fx, o.two ? [A, B] : [A]);
  // The CLI's configuration names no repository, so the runner of the CLI refuses before gh is asked. Its ship path is not
  // dry-run, under which `card close --metadata` writes no status; no CLI call here ships.
  writeFileSync(path.join(fx.tmp, 'aidlc.config.json'), JSON.stringify({ cardsDir: 'specs/tasks', shipPath: 'github', worktreeRoot: path.join(fx.tmp, 'wt') }));
  const ship = fx.runner(new TextShipPath(o.lines ?? [NO_PR, '[SAGA-FAIL]']));
  const g = () => fx.goal(goal.id);
  const card = (id = A) => fx.card(id);
  let r = ship.next(g(), card(), fx.controller.ensureCardRun(g(), A));
  r = ship.next(g(), card(), r.run);
  const out = ship.next(g(), card(), ship.recordAttempt(g(), card(), r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: candidateShaFor(A) }));
  fx.store.updateCardRun(goal.id, A, (run) => ({ ...run!, deadline: FAR }));
  const persisted = (id = A) => fx.store.getCardRun(goal.id, id)!;
  const calls: string[] = [];
  const runnerWith = (exec: SyncRunner) => new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, repository: 'o/r' }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, runner: exec });
  const runner = (o2: { listFails?: boolean } = {}) => runnerWith(probes(persisted().branch || A, calls, o2));
  const goalFile = fx.store.goalFile(goal.id);
  const runFile = fx.store.cardFile(goal.id, A);
  const journalFile = path.join(fx.paths.journal, `${goal.id}.jsonl`);
  const events = (type?: string): Stored[] => readFileSync(journalFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((e) => !type || e['type'] === type);
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: SESSION };
  const cli = (...args: string[]) => spawnSync(process.execPath, [MAIN, ...args, '--goal', goal.id], { cwd: fx.tmp, env, encoding: 'utf8', timeout: 120_000, windowsHide: true });
  const read = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
  return {
    fx, goal, g, card, out, persisted, runner, calls, events, cli, goalFile, runFile,
    /** The adoption through the GoalController method that `aidlc card adopt-merge` calls. */
    adopt: (pr = PR, with_: CardRunner = runner(), controller: GoalController = fx.controller) => controller.adoptMerge(with_, goal.id, card(), persisted(), pr),
    stopGoal: () => fx.controller.next(goal.id) as Stored,
    seedRun: (change: (run: Stored) => void) => { const run = JSON.parse(readFileSync(runFile, 'utf8')); change(run); writeFileSync(runFile, JSON.stringify(run, null, 2), 'utf8'); },
    seedGoal: (change: (goal: Stored) => void) => { const rec = JSON.parse(readFileSync(goalFile, 'utf8')); change(rec); writeFileSync(goalFile, JSON.stringify(rec, null, 2), 'utf8'); },
    bytes: () => [goalFile, runFile, journalFile, fx.store.cardFile(goal.id, B)].map(read),
  };
}
type S = ReturnType<typeof setup>;
function scenario(body: (s: S) => void, o: { two?: boolean; lines?: string[]; stopGoal?: boolean } = {}) {
  const s = setup(o);
  try {
    if (o.stopGoal ?? true) {
      const d = s.stopGoal();
      assert.deepEqual([d['kind'], d['stop']?.reason, s.g().state], ['stop', 'tool', 'STOP'], JSON.stringify(d));
    }
    body(s);
  } finally {
    s.fx.cleanup();
  }
}
/** Asserts `act` throws `cause` and that the goal file, the card-run files and the journal are byte-identical. */
const unchanged = (s: S, cause: RegExp | ((err: unknown) => boolean), act: () => unknown) => {
  const held = s.bytes();
  assert.throws(act, cause);
  assert.deepEqual(s.bytes(), held);
};
/** One refused CLI act: exit 1, `cause` on stderr, and no byte changed. */
const refusedCli = (s: S, cause: RegExp, args: string[]) => {
  const held = s.bytes();
  const r = s.cli(...args);
  assert.equal(r.status, 1, String(r.stdout));
  assert.match(String(r.stderr), cause);
  assert.deepEqual(s.bytes(), held);
};
const adoptions = (s: S) => s.events('GOAL_STATE').filter((e) => e['data'].adoption);
const isCode = (code: string) => (err: unknown) => err instanceof StoreError && err.code === code;

// ------------------------------------------------------------------ item 1 (R6)

test('1a: a refused merge that names no PR number stops STOP/tool with the replacement text followed by the adopt-merge clause with --pr <n> [R6]', () => scenario((s) => {
  const stop = s.persisted().stop!;
  assert.equal(stop.reason, 'tool');
  assert.equal(stop.nextAction, `${replacement(s.goal.id, "read the ship failure text in this stop's detail")}${clause('<n>')}`);
}, { stopGoal: false }));

test('1b: a refused merge that names PR 7 has the clause with --pr 7 [R6]', () => scenario((s) => {
  assert.equal(s.persisted().stop!.nextAction, `${replacement(s.goal.id, "read the ship failure text in this stop's detail")}${clause('7')}`);
}, { lines: [REFUSED, '[SAGA-FAIL]'], stopGoal: false }));

test('1c: an unclassified ship outcome that is not merge-failed keeps the next action of main [R6]', () => scenario((s) => {
  assert.equal(s.persisted().stop!.nextAction, replacement(s.goal.id, 'inspect the ship output and the retained receipt'));
}, { lines: ['something broke', '[SAGA-FAIL]'], stopGoal: false }));

// ------------------------------------------------------------------ item 2 (R1)

test('2a: aidlc next stops the goal for tool; its stop and its one GOAL_STOPPED hold cards [A], and the next action names the adoption [R1]', () => scenario((s) => {
  const d = s.stopGoal();
  assert.deepEqual([d['kind'], d['stop']?.reason], ['stop', 'tool']);
  const g = s.g();
  assert.deepEqual([g.state, g.terminal, g.stop?.cards], ['STOP', true, [A]]);
  assert.deepEqual(s.events('GOAL_STOPPED').map((e) => e['data'].cards), [[A]]);
  assert.ok(g.stop!.nextAction.includes(`aidlc card adopt-merge ${A} --pr <n>`), g.stop!.nextAction);
}, { stopGoal: false }));

test('2b: past the goal deadline, aidlc next stops the goal for time with no cards [R1]', () => scenario((s) => {
  s.fx.clock.now = FAR;
  const d = s.stopGoal();
  assert.deepEqual([d['kind'], d['stop']?.reason], ['stop', 'time']);
  assert.equal('cards' in s.g().stop!, false);
  assert.deepEqual(s.events('GOAL_STOPPED').map((e) => 'cards' in e['data']), [false]);
}, { stopGoal: false }));

const STOP = { reason: 'tool', detail: 'd', nextAction: 'n', global: false, at: T0, unresolvedOperations: [] };

test('2c: a goal stop holding cards [T0-A] keeps it through Goal.parse and a save and a reload of the goal store [R1]', () => scenario((s) => {
  const stopped = { ...s.g(), state: 'STOP' as const, terminal: true, stop: { ...STOP, cards: ['T0-A'] } } as Goal;
  assert.deepEqual(Goal.parse(JSON.parse(JSON.stringify(stopped))).stop?.cards, ['T0-A']);
  s.fx.store.saveGoal(stopped);
  assert.deepEqual(new GoalStore(s.fx.paths).getGoal(s.goal.id)?.stop?.cards, ['T0-A']);
}, { stopGoal: false }));

test('2d: StopRecord.parse refuses a stop whose cards is a string [R1]', () => {
  assert.equal(StopRecord.safeParse({ ...STOP, cards: 'T0-A' }).success, false);
});

test('2e: StopRecord.parse refuses a stop whose cards holds bogus, not a card id [R1]', () => {
  assert.equal(StopRecord.safeParse({ ...STOP, cards: ['bogus'] }).success, false);
});

test('2f: a stop without cards parses with none [R1]', () => {
  assert.equal(StopRecord.parse(STOP).cards, undefined);
});

// ------------------------------------------------------------------ item 3 (R2)

test('3a: aidlc card adopt-merge on a goal whose stop names the card is admitted by the goal check and refused by the runner for no repository [R2]', () => scenario((s) => {
  refusedCli(s, /no repository is configured/, ['card', 'adopt-merge', A, '--pr', String(PR)]);
}));

test('3b: on a two-card goal stopped with cards [A], aidlc card adopt-merge B is refused naming aidlc goal resume [R2]', () => scenario((s) => {
  assert.deepEqual(s.g().stop?.cards, [A]);
  refusedCli(s, /card commands do no card work on it; re-admit it with `aidlc goal resume/, ['card', 'adopt-merge', B, '--pr', String(PR)]);
}, { two: true }));

test('3c: a goal stop without cards, as written before this card, is refused naming aidlc goal resume [R2]', () => scenario((s) => {
  s.seedGoal((g) => { delete g['stop'].cards; });
  refusedCli(s, /card commands do no card work on it; re-admit it with `aidlc goal resume/, ['card', 'adopt-merge', A, '--pr', String(PR)]);
}));

test('3d: the time stop of 2b is refused naming aidlc goal extend [R2]', () => scenario((s) => {
  s.fx.clock.now = FAR;
  assert.equal(s.stopGoal()['stop']?.reason, 'time');
  refusedCli(s, /card commands do no card work on it; re-admit it with `aidlc goal extend/, ['card', 'adopt-merge', A, '--pr', String(PR)]);
}, { stopGoal: false }));

const C = 'T0-C';
const at = (state: string, terminal: boolean, stop?: { reason: string; cards?: string[] }) => ({ id: 'g-1', state, terminal, ...(stop ? { stop } : {}) });
const adoption = { adopt: C };

test('3e, 3f, 3g: with the adoption of C, terminalGoalRefusal returns nothing on a goal in STOP for tool, review or time whose stop holds cards [C] [R2]', () => {
  for (const reason of ['tool', 'review', 'time']) assert.equal(terminalGoalRefusal(at('STOP', true, { reason, cards: [C] }), adoption), undefined, reason);
});

test('3h, 3i, 3j, 3k: with the adoption of C, terminalGoalRefusal returns the no-flag refusal on STOP with cards [D], STOP with no cards, DONE with cards [C] and terminal not in STOP [R2]', () => {
  const rows = [at('STOP', true, { reason: 'tool', cards: ['T0-D'] }), at('STOP', true, { reason: 'tool' }), at('DONE', true, { reason: 'tool', cards: [C] }), at('VERIFY_ARC', true)];
  for (const goal of rows) {
    const expected = terminalGoalRefusal(goal);
    assert.match(expected ?? '', /card commands do no card work on it/);
    assert.equal(terminalGoalRefusal(goal, adoption), expected, JSON.stringify(goal));
  }
});

test('3l, 3m, 3n, 3o: true, false, continue and no flag return the refusal of main on a goal in STOP for tool whose stop holds cards [C] [R2]', () => {
  const goal = at('STOP', true, { reason: 'tool', cards: [C] });
  const expected = 'goal g-1 is STOP (stop reason: tool); card commands do no card work on it; re-admit it with `aidlc goal resume g-1 --reason "..."`';
  for (const flag of [true, false, 'continue'] as const) assert.equal(terminalGoalRefusal(goal, flag), expected, String(flag));
  assert.equal(terminalGoalRefusal(goal), expected);
});

// ------------------------------------------------------------------ item 4 (R3)

test('4a: issue 652, the adoption on the stopped goal re-admits it; card next, card close --metadata and aidlc next reach verify-arc with no hand edit of the card file [R3]', () => scenario((s) => {
  const { run, goal, readmitted } = s.adopt();
  assert.equal(readmitted, true);
  assert.deepEqual([run.state, run.mergeVerified, run.stop, run.pr?.number], ['CLOSE', true, undefined, PR]);
  assert.deepEqual([goal.state, goal.terminal, goal.stop], ['CARDS', false, undefined]);
  assert.deepEqual([s.g().state, s.g().terminal, s.g().stop], ['CARDS', false, undefined]);
  assert.deepEqual(s.events('MERGE_ADOPTED').map((e) => e['data'].priorStop), ['tool']);
  assert.deepEqual(adoptions(s).map((e) => [e['data'].from, e['data'].to, e['data'].adoption]), [['STOP', 'CARDS', { cardId: A, pr: PR }]]);
  const next = s.cli('card', 'next', A);
  assert.equal(next.status, 0, next.stderr);
  assert.equal(JSON.parse(next.stdout)['directive'].kind, 'close');
  const close = s.cli('card', 'close', A, '--metadata');
  assert.equal(close.status, 0, close.stderr);
  assert.match(readFileSync(path.join(s.fx.cardsDir, `${A}.md`), 'utf8'), /^status: merged$/m);
  assert.equal(s.fx.controller.next(s.goal.id).kind, 'verify-arc');
}));

test('4b: a runner refusal on the stopped goal (gh pr list failing) is thrown with no byte changed and the goal still in STOP [R3]', () => scenario((s) => {
  unchanged(s, /gh pr list failed/, () => s.adopt(PR, s.runner({ listFails: true })));
  assert.equal(s.g().state, 'STOP');
}));

// ------------------------------------------------------------------ item 5 (R3, R4)

test('5a: a goal write failing after the runner\'s write leaves the run verified and the goal in STOP; the call made again re-admits it with no gh or git call [R3] [R4]', () => scenario((s) => {
  faulted({ record: s.goalFile }, () => assert.throws(() => s.adopt(), /EIO: injected/));
  assert.deepEqual([s.persisted().state, s.persisted().mergeVerified, s.g().state, s.g().stop?.cards], ['CLOSE', true, 'STOP', [A]]);
  s.calls.length = 0;
  const again = s.adopt();
  assert.deepEqual([again.readmitted, s.g().state, s.calls], [true, 'CARDS', []]);
  assert.deepEqual([s.events('MERGE_ADOPTED').length, adoptions(s).length], [1, 1]);
}));

test('5b: a GOAL_STATE append failing once is appended by the adoption made again [R4]', () => scenario((s) => {
  faulted({ event: 'GOAL_STATE' }, () => assert.throws(() => s.adopt(), /EIO: injected/));
  assert.deepEqual([s.g().state, adoptions(s).length], ['STOP', 0]);
  s.calls.length = 0;
  const again = s.adopt();
  assert.deepEqual([again.readmitted, s.g().state, adoptions(s).length, s.calls], [true, 'CARDS', 1, []]);
}));

test('5c: a MERGE_ADOPTED append failing once leaves it owed; the call made again re-admits with no gh or git call and the next card next appends it once [R4]', () => scenario((s) => {
  faulted({ event: 'MERGE_ADOPTED' }, () => assert.throws(() => s.adopt(), /EIO: injected/));
  assert.deepEqual([s.persisted().journalOwed?.some((o) => o.type === 'MERGE_ADOPTED'), s.g().state, adoptions(s).length, s.events('MERGE_ADOPTED').length], [true, 'STOP', 0, 0]);
  s.calls.length = 0;
  const again = s.adopt();
  assert.deepEqual([again.readmitted, s.g().state, s.calls], [true, 'CARDS', []]);
  s.runner().next(s.g(), s.card(), s.persisted());
  assert.equal(s.events('MERGE_ADOPTED').length, 1);
}));

test('5d: after the failed goal write of 5a, the call with --pr 42 is refused with the merge is already verified and writes nothing [R4]', () => scenario((s) => {
  faulted({ record: s.goalFile }, () => assert.throws(() => s.adopt(), /EIO: injected/));
  unchanged(s, /the merge is already verified/, () => s.adopt(42));
}));

const VERIFIED = (run: Stored) => Object.assign(run, { state: 'CLOSE', mergeVerified: true, pr: { number: PR, state: 'MERGED' } }) && delete run['stop'];

test('5e: a verified run with no MERGE_ADOPTED since the goal stop and none owed is refused with the merge is already verified [R4]', () => scenario((s) => {
  s.seedRun(VERIFIED);
  unchanged(s, /the merge is already verified/, () => s.adopt());
  assert.equal(s.g().state, 'STOP');
}));

test('5f: an old delivered MERGE_ADOPTED still in journalOwed, journaled before the goal stop, does not count: refused with the merge is already verified [R4]', () => scenario((s) => {
  const stop = s.persisted().stop;
  const { readmitted } = s.adopt();
  assert.equal(readmitted, false);
  assert.ok(s.persisted().journalOwed?.some((o) => o.type === 'MERGE_ADOPTED'));
  s.seedRun((run) => Object.assign(run, { state: 'STOP', stop, mergeVerified: false }));
  assert.equal(s.stopGoal()['stop']?.reason, 'tool');
  s.seedRun(VERIFIED);
  unchanged(s, /the merge is already verified/, () => s.adopt());
}, { stopGoal: false }));

test('5g: a goal write that lands after the method read the goal is refused with GOAL_STALE, with no gh or git call and the run and the journal unchanged [R3]', () => scenario((s) => {
  const [, run, journal] = s.bytes();
  faulted({ lock: `${s.goalFile}.lock`, onLock: () => s.seedGoal((g) => { g['writes'] += 1; }) }, () => assert.throws(() => s.adopt(), isCode('GOAL_STALE')));
  assert.deepEqual([s.calls, s.bytes()[1], s.bytes()[2]], [[], run, journal]);
}));

test('5h: a goal lock held by another writer is refused with LOCKED, with no gh or git call and nothing written [R3]', () => scenario((s) => {
  const held = `${s.goalFile}.lock`;
  writeFileSync(held, `pid=${process.pid} at=${s.fx.now()} nonce=00000000`);
  const fx = s.fx;
  const impatient = new GoalController({ paths: fx.paths, repo: fx.repo, config: fx.config, store: new GoalStore(fx.paths, { lockTimeoutMs: 30 }), leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, cards: fx.registry });
  unchanged(s, isCode('LOCKED'), () => s.adopt(PR, s.runner(), impatient));
  assert.deepEqual(s.calls, []);
  rmSync(held);
}));

test('5i: a goal that owes its GOAL_STOPPED refuses the adoption naming aidlc next with nothing written; after aidlc next appends it, the adoption re-admits the goal [R3]', () => scenario((s) => {
  faulted({ event: 'GOAL_STOPPED' }, () => { try { s.stopGoal(); } catch { /* the append failed after the goal write */ } });
  assert.deepEqual([s.g().state, s.events('GOAL_STOPPED').length], ['STOP', 0]);
  unchanged(s, /aidlc next/, () => s.adopt());
  assert.deepEqual(s.calls, []);
  s.stopGoal();
  assert.equal(s.events('GOAL_STOPPED').length, 1);
  assert.equal(s.adopt().readmitted, true);
  assert.equal(s.g().state, 'CARDS');
}, { stopGoal: false }));

// ------------------------------------------------------------------ item 6 (R5)

function audited(events: Array<[string, number, Record<string, unknown>]>, goalId: string) {
  const journal = Journal.forGoal(path.join(tmpDir('aidlc-adopt-audit-'), 'journal'), goalId);
  for (const [type, generation, data] of events) journal.append({ type, goalId, generation, data } as Parameters<Journal['append']>[0]);
  return verifyAudit({ goalId, journal, now: T0 }).findings.find((f) => f.code === 'WORK_AFTER_TERMINAL')?.detail;
}
const readmit = (adopted: unknown, stop: Record<string, unknown>, generations: [number, number] = [0, 0]): Array<[string, number, Record<string, unknown>]> => [
  ['GOAL_STOPPED', generations[0], stop],
  ['GOAL_STATE', generations[1], { from: 'STOP', to: 'CARDS', reason: 'adoption', ...(adopted === undefined ? {} : { adoption: adopted }) }],
  ['CARD_DISPATCHED', generations[0], { childRef: 'card:T0-A' }],
];

test('6a, 6b: an adoption of a card the GOAL_STOPPED names, with pr 41, ends a stop for tool or review [R5]', () => {
  for (const reason of ['tool', 'review']) assert.equal(audited(readmit({ cardId: 'T0-A', pr: 41 }, { reason, cards: ['T0-A'] }), `g-adopt-${reason}`), undefined, reason);
});

test('6c to 6i: an adoption not associated with the stop or malformed ends no stop for tool [R5]', () => {
  const tool = { reason: 'tool', cards: ['T0-A'] };
  const rows: Array<[string, Array<[string, number, Record<string, unknown>]>]> = [
    ['6c another card', readmit({ cardId: 'T0-B', pr: 41 }, tool)],
    ['6d no cards on the stop', readmit({ cardId: 'T0-A', pr: 41 }, { reason: 'tool' })],
    ['6e pr absent', readmit({ cardId: 'T0-A' }, tool)],
    ['6f pr 0', readmit({ cardId: 'T0-A', pr: 0 }, tool)],
    ['6g pr the string 41', readmit({ cardId: 'T0-A', pr: '41' }, tool)],
    ['6h cardId not a string', readmit({ cardId: 7, pr: 41 }, tool)],
    ['6i another generation', readmit({ cardId: 'T0-A', pr: 41 }, tool, [1, 0])],
  ];
  rows.forEach(([name, events], i) => assert.equal(audited(events, `g-bad-${i}`), '1 mutation event(s) after terminal disposition', name));
});

// ------------------------------------------------------------------ item 7 (R5)

test('7a: on the two-card goal, after the adoption of A, its closure and the dispatch of B, the audit reports no WORK_AFTER_TERMINAL [R5]', () => scenario((s) => {
  assert.equal(s.adopt().readmitted, true);
  for (const args of [['card', 'next', A], ['card', 'close', A, '--metadata']]) {
    const r = s.cli(...args);
    assert.equal(r.status, 0, r.stderr);
  }
  const d = s.fx.controller.next(s.goal.id) as Stored;
  assert.deepEqual([d['kind'], d['cardId']], ['run-card', B]);
  const dispatched = s.events('CARD_DISPATCHED').length;
  const b: CardRun = s.fx.controller.ensureCardRun(s.g(), B);
  s.fx.runner().next(s.g(), s.card(B), b);
  assert.ok(s.events('CARD_DISPATCHED').length > dispatched, 'the card next of B journals CARD_DISPATCHED');
  const report = verifyAudit({ goalId: s.goal.id, journal: s.fx.journal(s.goal.id), now: s.fx.now() });
  assert.deepEqual(report.findings.filter((f) => f.code === 'WORK_AFTER_TERMINAL'), []);
}, { two: true }));

// ------------------------------------------------------------------ guards the change adds (tdd skill, Guards)

test('R1 guard: a goal stop of aidlc next with no stopped card run (a prerequisite outside the goal, open) holds no cards [R1]', () => {
  const fx = fixture();
  try {
    writeCard(fx, { id: 'T1-CA', title: 'open prerequisite outside the goal' });
    writeCard(fx, { id: 'T1-CB', title: 'dependent', dependsOn: ['T1-CA'] });
    const goal = goalForCards(fx, ['T1-CB']);
    const d = fx.controller.next(goal.id) as Stored;
    assert.deepEqual([d['kind'], d['stop']?.reason], ['stop', 'card'], JSON.stringify(d));
    assert.equal('cards' in fx.goal(goal.id).stop!, false);
  } finally {
    fx.cleanup();
  }
});

test('R3 guard: on a goal not in STOP the adoption runs outside the goal lock, so a held goal lock does not refuse it [R3]', () => scenario((s) => {
  const held = `${s.goalFile}.lock`;
  writeFileSync(held, `pid=${process.pid} at=${s.fx.now()} nonce=00000000`);
  const fx = s.fx;
  const impatient = new GoalController({ paths: fx.paths, repo: fx.repo, config: fx.config, store: new GoalStore(fx.paths, { lockTimeoutMs: 30 }), leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, cards: fx.registry });
  try {
    const { run, readmitted } = s.adopt(PR, s.runner(), impatient);
    assert.deepEqual([run.state, run.mergeVerified, readmitted], ['CLOSE', true, false]);
  } finally {
    rmSync(held);
  }
}, { stopGoal: false }));

test('R4 guard: after the failed goal write of 5a, a run seeded without mergeVerified is adopted again through gh and git, and one seeded back to STOP is refused with the merge is already verified [R4]', () => scenario((s) => {
  const stop = s.persisted().stop;
  faulted({ record: s.goalFile }, () => assert.throws(() => s.adopt(), /EIO: injected/));
  s.seedRun((run) => Object.assign(run, { state: 'STOP', stop }));
  unchanged(s, /the merge is already verified/, () => s.adopt());
  s.seedRun((run) => { Object.assign(run, { state: 'CLOSE', mergeVerified: false }); delete run['stop']; });
  s.calls.length = 0;
  assert.equal(s.adopt().readmitted, true);
  assert.ok(s.calls.some((c) => c.startsWith('gh pr view')), JSON.stringify(s.calls));
}));

test('5i, R3 order through the CLI: on a goal that owes its GOAL_STOPPED, aidlc card adopt-merge refuses naming aidlc next before it reads the card run or the card file [R3]', () => scenario((s) => {
  faulted({ event: 'GOAL_STOPPED' }, () => { try { s.stopGoal(); } catch { /* the append failed after the goal write */ } });
  assert.deepEqual([s.g().state, s.events('GOAL_STOPPED').length], ['STOP', 0]);
  // A card-run record and a card file that cannot be read: a read of either would fail with its own cause.
  writeFileSync(s.runFile, '{ not json', 'utf8');
  rmSync(path.join(s.fx.cardsDir, `${A}.md`));
  refusedCli(s, /owes GOAL_STOPPED to its journal; run `aidlc next --goal /, ['card', 'adopt-merge', A, '--pr', String(PR)]);
}, { stopGoal: false }));

test('R3 guard: on a goal not in STOP whose record owes a journal event, the adoption runs as before and is not refused [R3]', () => scenario((s) => {
  s.seedGoal((g) => { g['journalOwed'] = [{ key: `${s.goal.id}:99:0`, type: 'NOTE', generation: 0, data: { eventKey: `${s.goal.id}:99:0` } }]; });
  const { run, readmitted } = s.adopt();
  assert.deepEqual([run.state, run.mergeVerified, readmitted], ['CLOSE', true, false]);
}, { stopGoal: false }));

/**
 * Card T0-DIRTY-SUCCESS: `card attempt --outcome success` on a card worktree whose probe reports uncommitted or untracked
 * entries is refused before any write and names the entries, so the implementer commits, removes or ignores them and records
 * the success again with no counted failure. Everything outside that case is recorded as before the card.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import fs, { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { goalForCards, makeFixture, writeCard, type Fixture } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { mutantsMarkerPath } from '../../src/review/mutants.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import type { Card, CardRun, Goal, JournalEvent } from '../../src/core/types.ts';

const CARD = 'T0-DS';
const HEAD = 'a'.repeat(40), B = 'b'.repeat(40), BASE = 'c'.repeat(40);
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const T = '2026-09-11T00:00:00.000Z';

/** The entry lists of R1, as `git status --porcelain=v1 --untracked-files=all` prints them, and the paths each names. */
const DIRTY: { name: string; status: string; named: string[]; more: boolean }[] = [
  { name: 'modified in the worktree', status: ' M src/a.ts\n', named: ['src/a.ts'], more: false },
  { name: 'modified in the index', status: 'M  src/a.ts\n', named: ['src/a.ts'], more: false },
  { name: 'added', status: 'A  src/n.ts\n', named: ['src/n.ts'], more: false },
  { name: 'deleted', status: ' D src/gone.ts\n', named: ['src/gone.ts'], more: false },
  { name: 'renamed', status: 'R  src/old.ts -> src/new.ts\n', named: ['src/old.ts -> src/new.ts'], more: false },
  { name: 'unmerged after a base-sync merge repair', status: 'UU CHANGELOG.md\n', named: ['CHANGELOG.md'], more: false },
  { name: 'an untracked file alone', status: '?? scratch.txt\n', named: ['scratch.txt'], more: false },
  {
    name: 'seven entries',
    status: ' M src/1.ts\n M src/2.ts\nA  src/3.ts\n D src/4.ts\n?? src/5.ts\n?? src/6.ts\n?? src/7.ts\n',
    named: ['src/1.ts', 'src/2.ts', 'src/3.ts', 'src/4.ts', 'src/5.ts'],
    more: true,
  },
];

interface Ctx {
  fx: Fixture;
  runner: CardRunner;
  goalId: string;
  card: Card;
  g: () => Goal;
  run: () => CardRun;
  worktree: string;
  cardFile: string;
  /** The scripted HEAD and `git status` output, exit code and timeout; `probes` counts the status calls, `dods` the DoD runs. */
  git: { head: string; status: string; exit: number; timedOut: boolean; probes: number; dods: number };
  patch: (change: (run: CardRun) => CardRun) => CardRun;
}

/** A card at BUILD with attempt 1 running and an existing worktree directory, driven by a runner on `ship`. */
function atBuild(ship: 'github' | 'scaffold' | 'dry-run' = 'github', options: { tdd?: boolean; gates?: string } = {}): Ctx {
  const gate = (name: string, command: string[]) => ((options.gates ?? 'R2 R3').includes(name) ? command : []);
  const fx = makeFixture({
    config: {
      gateRequired: (options.gates ?? 'R3').includes('R3'),
      preReview: { command: gate('R2', ['fake-r2']), reviewer: 'fake-r2', rounds: 1, timeoutMs: 1000, onExhausted: 'stop', shell: false },
      formalReview: { command: gate('R3', ['fake-p', '--schema', '{schema}', '{instructions}']), reviewer: 'primary', timeoutMs: 1000, shell: false, baseSync: { command: ['fake-p'], reviewer: 'codex-bs', timeoutMs: 1000, shell: false } },
    },
  });
  writeCard(fx, { id: CARD, title: 'dirty success', allowPaths: ['src/t0-ds.ts'], ...(options.tdd === false ? { tdd: false } : {}) });
  const goalId = goalForCards(fx, [CARD]).id;
  const card = fx.card(CARD);
  const g = () => fx.goal(goalId);
  const dry = fx.runner();
  let r = dry.next(g(), card, fx.controller.ensureCardRun(g(), CARD));
  assert.equal(r.directive.kind, 'prepare', r.directive.narration);
  r = dry.next(g(), card, r.run);
  assert.equal(r.directive.kind, 'build', r.directive.narration);
  const worktree = r.run.worktree!;
  mkdirSync(worktree, { recursive: true });
  const git = { head: HEAD, status: '', exit: 0, timedOut: false, probes: 0, dods: 0 };
  const dod = () => (git.dods++, { exitCode: 0, stdout: '', stderr: '' });
  const script = scriptedRunner({
    'git rev-parse --verify HEAD': () => ({ stdout: `${git.head}\n` }),
    'git status --porcelain=v1 --untracked-files=all': () => (git.probes++, { stdout: git.status, exitCode: git.exit, timedOut: git.timedOut, stderr: git.exit ? 'fatal: not a git repository' : '' }),
    'git diff --numstat': { stdout: '0\t0\tsrc/t0-ds.ts\n' },
    'git diff --name-only': { stdout: 'src/t0-ds.ts\u0000' },
    'git diff': { stdout: 'diff --git a/src/t0-ds.ts b/src/t0-ds.ts\n+export const ds = 1;\n' },
    'fake-r2': { stdout: PASS },
    'fake-p': { stdout: PASS },
    'node --test tests/t0-ds.test.ts': dod,
    "pwsh -NoProfile -Command $ErrorActionPreference='Stop'; $PSNativeCommandUseErrorActionPreference=$true; node --test tests/t0-ds.test.ts": dod,
    // B is a clean merge of a base commit into HEAD.
    'git rev-list --first-parent': { stdout: `${B}\n` }, 'git log --first-parent': { stdout: '' }, 'git rev-list --parents -n 1': { stdout: `${B} ${HEAD} ${BASE}\n` },
    'git merge-tree --write-tree': { stdout: `${BASE}\n` }, [`git rev-parse ${B}^{tree}`]: { stdout: `${BASE}\n` },
    'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { stdout: `${BASE}\n` }, 'git merge-base --is-ancestor': { stdout: '' },
  });
  const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, shipPath: ship, ...(ship === 'github' ? { repository: 'o/r' } : {}) }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, runner: script });
  return {
    fx,
    runner,
    goalId,
    card,
    g,
    run: () => fx.store.getCardRun(goalId, CARD)!,
    worktree,
    cardFile: path.resolve(fx.paths.cards, goalId, `${CARD}.json`),
    git,
    patch: (change) => fx.store.updateCardRun(goalId, CARD, (run) => change(run!)),
  };
}

async function withCtx(make: () => Ctx, body: (c: Ctx) => void | Promise<void>): Promise<void> {
  const c = make();
  try {
    await body(c);
  } finally {
    c.fx.cleanup();
  }
}

type Input = Parameters<CardRunner['recordAttempt']>[3];
const SUCCESS: Input = { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1' };
const attempt = (c: Ctx, input: Input = SUCCESS): CardRun => c.runner.recordAttempt(c.g(), c.card, c.run(), input);
const next = (c: Ctx) => c.runner.next(c.g(), c.card, c.run());
const events = (c: Ctx): JournalEvent[] => c.fx.events(c.goalId);
const ofType = (c: Ctx, type: string): JournalEvent[] => events(c).filter((e) => e.type === type);
const bytes = (c: Ctx): string => readFileSync(c.cardFile, 'utf8');

/** `act` throws a message matching `expected`; the card-run file is byte-identical and the journal holds the same events. */
function refused(c: Ctx, act: () => unknown, expected: RegExp | ((e: Error) => boolean)): Error {
  const before = bytes(c);
  const journal = JSON.stringify(events(c));
  let thrown: Error | undefined;
  assert.throws(act, (e: unknown) => {
    thrown = e as Error;
    return expected instanceof RegExp ? expected.test(thrown.message) : expected(thrown);
  });
  assert.equal(bytes(c), before, 'the card-run file is byte-identical');
  assert.equal(JSON.stringify(events(c)), journal, 'the journal holds the same events');
  return thrown!;
}

/** The refusal of R1 for a worktree whose status lists `named`, ending with `, ...` when there are more. */
function dirtyRefusal(c: Ctx, named: string[], more: boolean): (e: Error) => boolean {
  return (e) => {
    const m = e.message;
    assert.ok(m.includes(c.worktree), `names the worktree: ${m}`);
    for (const p of named) assert.ok(m.includes(p), `names ${p}: ${m}`);
    assert.equal(m.includes(', ...'), more, `ends the list with ", ..." only past five entries: ${m}`);
    if (more) assert.ok(!m.includes('src/6.ts') && !m.includes('src/7.ts'), `names only the first five: ${m}`);
    assert.match(m, /nothing (was|is) recorded/i);
    assert.match(m, /commit/);
    assert.match(m, /remove/);
    assert.match(m, /ignore/);
    return true;
  };
}

const PROBE_FAILED = /the candidate probe of the worktree .* failed \(.*\).*nothing was recorded.*fresh clean read/;

/** Run `body` with the first journal append of `event` throwing an injected error. */
function failingAppend(event: string, body: () => unknown): unknown {
  const target = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = target['appendFileSync']!;
  let fired = false;
  target['appendFileSync'] = (...args: unknown[]) => {
    if (!fired && String(args[0]).endsWith('.jsonl') && String(args[1]).includes(`"type":"${event}"`)) {
      fired = true;
      throw Object.assign(new Error('EIO: injected appendFileSync'), { code: 'EIO' });
    }
    return real(...args);
  };
  syncBuiltinESMExports();
  try {
    body();
    return undefined;
  } catch (error) {
    return error;
  } finally {
    target['appendFileSync'] = real;
    syncBuiltinESMExports();
  }
}

describe('T0-DIRTY-SUCCESS: a success on a dirty card worktree is refused before any write and names the entries', () => {
  for (const ship of ['github', 'scaffold'] as const) {
    for (const d of DIRTY) {
      it(`${ship}: a success with ${d.name} is refused with nothing recorded; the same call on a clean worktree records it and card next leaves BUILD [acceptance 1] [R1] [R2]`, () =>
        withCtx(
          () => atBuild(ship),
          (c) => {
            c.git.status = d.status;
            refused(c, () => attempt(c), dirtyRefusal(c, d.named, d.more));
            assert.equal(c.run().effort?.attempts.at(-1)?.outcome, 'running', 'attempt 1 is still running');
            c.git.status = '';
            const saved = attempt(c);
            assert.equal(saved.effort?.terminal, 'succeeded');
            assert.deepEqual([saved.candidate?.sha, saved.candidate?.dirty], [HEAD, false]);
            const directive = next(c).directive;
            assert.notEqual(directive.kind, 'build', directive.narration);
          },
        ));
    }
  }

  it('after a recorded fail, a dirty success opens no attempt, journals no ATTEMPT_STARTED and leaves the card-run file byte-identical [acceptance 2] [R1]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        attempt(c, { outcome: 'fail', cause: 'red' });
        assert.ok(!c.run().effort?.attempts.some((a) => a.outcome === 'running'), 'no attempt is running');
        const started = ofType(c, 'ATTEMPT_STARTED').length;
        c.git.status = ' M src/a.ts\n';
        refused(c, () => attempt(c), dirtyRefusal(c, ['src/a.ts'], false));
        assert.equal(ofType(c, 'ATTEMPT_STARTED').length, started);
        assert.deepEqual(c.run().effort?.attempts.map((a) => a.outcome), ['fail']);
      },
    ));

  it('a dirty success delivers the ATTEMPT_FINISHED a failed append of the fail left owed, once and completed, and then refuses; only the owed entry is cleared [acceptance 2] [R1]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        const error = failingAppend('ATTEMPT_FINISHED', () => attempt(c, { outcome: 'fail', cause: 'red' }));
        assert.match(String(error), /EIO: injected/);
        const before = c.run() as CardRun & { journalOwed?: { key: string; type: string }[] };
        assert.deepEqual(before.journalOwed?.map((o) => o.type), ['ATTEMPT_FINISHED']);
        assert.equal(ofType(c, 'ATTEMPT_FINISHED').length, 0);
        const started = ofType(c, 'ATTEMPT_STARTED').length;
        c.git.status = '?? scratch.txt\n';
        assert.throws(() => attempt(c), dirtyRefusal(c, ['scratch.txt'], false));
        const finished = ofType(c, 'ATTEMPT_FINISHED');
        assert.equal(finished.length, 1, 'the owed event is journaled once');
        assert.deepEqual([finished[0]!.data['outcome'], finished[0]!.data['eventKey'], finished[0]!.data['completed']], ['fail', before.journalOwed![0]!.key, true]);
        assert.equal(ofType(c, 'ATTEMPT_STARTED').length, started, 'no ATTEMPT_STARTED of this call');
        const after = c.run() as CardRun & { journalOwed?: unknown[] };
        assert.deepEqual({ ...after, journalOwed: undefined }, { ...before, journalOwed: undefined }, 'the run differs only in the owed entry');
        // The delivery writes nothing to the run: the entry is cleared in that the journal now holds it, so no later command
        // appends it again (card T0-JOURNAL-FAULT-EVENTS R2).
        assert.throws(() => attempt(c), dirtyRefusal(c, ['scratch.txt'], false));
        assert.equal(ofType(c, 'ATTEMPT_FINISHED').length, 1, 'the delivered entry is owed no more');
      },
    ));
});

describe('T0-DIRTY-SUCCESS: the refusals before it keep their order and messages [R3]', () => {
  // R9: only ENOTDIR reads as no marker. A .review directory with mode 0o000 makes the marker lstat fail with EACCES on POSIX;
  // Windows has no such mode bits and root bypasses them, so the test runs only as a non-root POSIX user.
  const noEacces = process.platform === 'win32' ? 'Windows has no POSIX mode bits, so lstat cannot fail with EACCES' : process.getuid?.() === 0 ? 'root bypasses directory permissions, so lstat cannot fail with EACCES' : false;
  it('a marker check that fails with EACCES propagates the error, records nothing and probes nothing [acceptance 9] [R9]', { skip: noEacces }, () =>
    withCtx(
      () => atBuild(),
      (c) => {
        c.git.status = ' M src/a.ts\n';
        const review = path.dirname(mutantsMarkerPath(c.worktree, CARD));
        mkdirSync(review, { recursive: true });
        chmodSync(review, 0o000);
        try {
          refused(c, () => attempt(c), (e) => (e as NodeJS.ErrnoException).code === 'EACCES');
          assert.equal(c.git.probes, 0);
        } finally {
          chmodSync(review, 0o755);
        }
      },
    ));

  it('a mutant marker is refused first and nothing is probed [acceptance 3]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        c.git.status = ' M src/a.ts\n';
        const marker = mutantsMarkerPath(c.worktree, CARD);
        mkdirSync(path.dirname(marker), { recursive: true });
        writeFileSync(marker, '');
        refused(c, () => attempt(c), /a mutant run is in progress or was interrupted/);
        assert.equal(c.git.probes, 0);
      },
    ));

  it('lost checks on a success are refused with the message of main and nothing is probed [acceptance 3]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        c.git.status = ' M src/a.ts\n';
        refused(c, () => attempt(c, { ...SUCCESS, checksLost: ['t1'] }), /a successful attempt cannot report lost checks \(t1\)/);
        assert.equal(c.git.probes, 0);
      },
    ));

  it('a tdd success without a RED receipt is refused with the message of main and nothing is probed [acceptance 3]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        c.git.status = ' M src/a.ts\n';
        refused(c, () => attempt(c, { outcome: 'success', dodReceipt: 'dod:1' }), new RegExp(`a successful attempt on tdd card ${CARD} needs a RED receipt`));
        assert.equal(c.git.probes, 0);
      },
    ));

  it('a success after a recorded success is refused by the admission and nothing is probed [acceptance 3]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        attempt(c);
        const probes = c.git.probes;
        c.git.status = ' M src/a.ts\n';
        refused(c, () => attempt(c), /episode already succeeded/);
        assert.equal(c.git.probes, probes);
      },
    ));

  it('after card withdraw a dirty success gets the refusal of R1, and the withdrawn candidate on a clean worktree the withdrawn refusal [acceptance 3]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        attempt(c);
        c.runner.withdrawCandidate(c.g(), c.card, c.run(), 'the empty input is not covered');
        assert.equal(c.run().pendingRepair?.kind, 'withdrawn');
        next(c);
        c.git.status = ' M src/a.ts\n';
        refused(c, () => attempt(c), dirtyRefusal(c, ['src/a.ts'], false));
        c.git.status = '';
        refused(c, () => attempt(c), /is the withdrawn one/);
      },
    ));
});

describe('T0-DIRTY-SUCCESS: every case outside R1 is recorded as before [R4] [R5]', () => {
  for (const outcome of ['fail', 'not-counted'] as const) {
    it(`--outcome ${outcome} on a dirty worktree is recorded and probes nothing [acceptance 4]`, () =>
      withCtx(
        () => atBuild(),
        (c) => {
          c.git.status = ' M src/a.ts\n?? scratch.txt\n';
          const saved = attempt(c, outcome === 'fail' ? { outcome, cause: 'red' } : { outcome, notCountedReason: 'tool-outage' });
          assert.equal(saved.effort?.attempts.at(-1)?.outcome, outcome);
          assert.equal(saved.candidate, undefined);
          assert.equal(c.git.probes, 0);
        },
      ));
  }

  it('the dry-run ship path never reads the dirty status and binds --candidate-sha [acceptance 4]', () =>
    withCtx(
      () => atBuild('dry-run'),
      (c) => {
        c.git.status = ' M src/a.ts\n';
        const saved = attempt(c, { ...SUCCESS, candidateSha: 'sha-dry' });
        assert.equal(saved.effort?.terminal, 'succeeded');
        assert.deepEqual([saved.candidate?.sha, saved.candidate?.dirty], ['sha-dry', false]);
        assert.equal(c.git.probes, 0);
      },
    ));

  it('a run whose worktree is unset, and one whose worktree names nothing, bind --candidate-sha [acceptance 4]', async () => {
    for (const worktree of [undefined, 'missing'] as const) {
      await withCtx(
        () => atBuild(),
        (c) => {
          c.git.status = ' M src/a.ts\n';
          c.patch((run) => ({ ...run, worktree: worktree === undefined ? undefined : path.join(c.fx.tmp, 'nothing-here') }));
          const saved = attempt(c, { ...SUCCESS, candidateSha: 'sha-bound' });
          assert.equal(saved.effort?.terminal, 'succeeded');
          assert.deepEqual([saved.candidate?.sha, saved.candidate?.dirty], ['sha-bound', false]);
          assert.equal(c.git.probes, 0);
        },
      );
    }
  });

  it('a worktree path that is a file is probed, the probe fails and, with no prior candidate, the success is refused as binding none (T0-SUCCESS-NO-CANDIDATE) [acceptance 4]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        rmSync(c.worktree, { recursive: true, force: true });
        writeFileSync(c.worktree, 'not a directory');
        c.git.status = ' M src/a.ts\n';
        c.git.exit = 128;
        refused(c, () => attempt(c), /binds no candidate/);
        assert.equal(c.git.probes, 1, 'the probe runs');
      },
    ));

  for (const prior of ['absent', 'clean', 'dirty'] as const) {
    it(`a probe whose git status exits 128 refuses the success with the ${prior} prior candidate [acceptance 4]`, () =>
      withCtx(
        () => atBuild(),
        (c) => {
          const kept = prior === 'absent' ? undefined : { sha: 'b'.repeat(40), dirty: prior === 'dirty', untracked: prior === 'dirty' ? ['scratch.txt'] : [], digest: `digest-${prior}` };
          c.patch((run) => ({ ...run, candidate: kept }));
          c.git.status = ' M src/a.ts\n';
          c.git.exit = 128;
          if (prior === 'absent') return void (refused(c, () => attempt(c), /binds no candidate/), assert.equal(c.git.probes, 1, 'the probe runs'));
          refused(c, () => attempt(c), PROBE_FAILED);
          assert.equal(c.git.probes, 1, 'the probe runs');
        },
      ));
  }

  it('a dirty success with a pending merge-conflict repair is refused and leaves the repair; a clean one records it and clears the repair [acceptance 4]', () =>
    withCtx(
      () => atBuild(),
      (c) => {
        const repair = { kind: 'merge-conflict' as const, detail: 'CHANGELOG.md conflicts with main', at: T };
        c.patch((run) => ({ ...run, pendingRepair: repair }));
        c.git.status = 'UU CHANGELOG.md\n';
        refused(c, () => attempt(c), dirtyRefusal(c, ['CHANGELOG.md'], false));
        assert.deepEqual(c.run().pendingRepair, repair);
        c.git.status = '';
        const saved = attempt(c);
        assert.equal(saved.effort?.terminal, 'succeeded');
        assert.equal(saved.pendingRepair, undefined);
        assert.equal(saved.candidate?.baseSync, true);
      },
    ));
});

describe('T0-DIRTY-SUCCESS: a run stored before the card with a dirty candidate [R7]', () => {
  it('gets build from card next, and review pre and review r3 refuse it as dirty [acceptance 5]', () =>
    withCtx(
      () => atBuild(),
      async (c) => {
        attempt(c);
        c.patch((run) => ({ ...run, candidate: { ...run.candidate!, dirty: true, untracked: ['scratch.txt'] } }));
        assert.equal(c.run().effort?.terminal, 'succeeded');
        assert.ok(c.run().dodReceipt);
        assert.equal(next(c).directive.kind, 'build');
        await assert.rejects(c.runner.preReview(c.g(), c.card, c.run()), /the candidate has uncommitted or untracked inputs \(scratch\.txt\)/);
        await assert.rejects(c.runner.formalReview(c.g(), c.card, c.run()), /the candidate has uncommitted or untracked inputs \(scratch\.txt\)/);
      },
    ));
});

describe('T1-DOD-GATE-FIXTURES: the loop-run DoD of the github fixture [R1]', () => {
  it('T1-DOD-GATE-FIXTURES acceptance 1 - a clean success of the github fixture carries a loop-run DoD that ran and exited 0', () =>
    withCtx(
      () => atBuild('github'),
      (c) => {
        const dod = attempt(c, SUCCESS).effort?.attempts.at(-1)?.loopDod;
        assert.deepEqual(dod?.ran === true ? [dod.ran, dod.exitCode, dod.expectedExit, dod.timedOut] : dod, [true, 0, 0, false]);
      },
    ));
});

describe('T1-DOD-GATE-FIXTURES-SCAFFOLD: the loop-run DoD of the scaffold fixture [R1]', () => {
  it('T1-DOD-GATE-FIXTURES-SCAFFOLD acceptance 1 - a clean success of the scaffold fixture carries a loop-run DoD that ran and exited 0', () =>
    withCtx(
      () => atBuild('scaffold'),
      (c) => {
        const dod = attempt(c, SUCCESS).effort?.attempts.at(-1)?.loopDod;
        assert.deepEqual(dod?.ran === true ? [dod.ran, dod.exitCode, dod.expectedExit, dod.timedOut] : dod, [true, 0, 0, false]);
      },
    ));
});

describe('T0-ATTEMPT-PROBE-REQUIRED: a gated success needs the candidate probe of its own call', () => {
  const prior = (dirty = false) => ({ sha: HEAD, dirty, untracked: dirty ? ['scratch.txt'] : [], digest: 'digest-prior' });

  for (const gates of ['R2', 'R3']) {
    it(`R2 only and R3 only reject prior evidence after a probe failure: ${gates} [acceptance 1]`, async () => {
      for (const dirty of [false, true]) for (const failure of [{ exit: 128 }, { timedOut: true }]) {
        await withCtx(() => atBuild('github', { gates }), (c) => {
          c.patch((run) => ({ ...run, candidate: prior(dirty) }));
          Object.assign(c.git, failure);
          refused(c, () => attempt(c, { ...SUCCESS, candidateSha: B }), PROBE_FAILED);
        });
      }
    });
  }

  it('probe failure leaves the repair open without new evidence [acceptance 2]', () =>
    withCtx(atBuild, (c) => {
      assert.match(String(failingAppend('ATTEMPT_FINISHED', () => attempt(c, { outcome: 'fail', cause: 'red' }))), /EIO: injected/);
      c.patch((run) => ({ ...run, candidate: prior(), pendingRepair: { kind: 'merge-conflict', detail: 'conflicts with main', at: T } }));
      c.git.exit = 128;
      const before = bytes(c), started = ofType(c, 'ATTEMPT_STARTED').length, act = () => attempt(c, { ...SUCCESS, evidence: 'review:1. proof' });
      assert.throws(act, PROBE_FAILED);
      assert.equal(bytes(c), before, 'the run and its repair are unchanged');
      assert.deepEqual(ofType(c, 'ATTEMPT_FINISHED').map((e) => e.data['outcome']), ['fail'], 'only the owed event is delivered');
      assert.equal(ofType(c, 'ATTEMPT_STARTED').length, started);
      refused(c, act, PROBE_FAILED);
      assert.deepEqual([c.git.dods, fs.existsSync(path.join(c.fx.paths.evidence, c.goalId, 'attempts'))], [0, false], 'no DoD run and no artifact');
    }));

  for (const [used, baseSync] of [[1, undefined], [2, true]] as const) {
    it(`a clean retry binds the fresh candidate: a clean merge into the passed one, ${used} decision(s) used [acceptance 3]`, () =>
      withCtx(() => atBuild('github', { gates: 'R3' }), async (c) => {
        const { effort } = c.run();
        attempt(c);
        await c.runner.formalReview(c.g(), c.card, c.run());
        c.patch((run) => ({ ...run, effort, review: { ...run.review, substantiveDecisions: used } }));
        Object.assign(c.git, { head: B, exit: 128 });
        refused(c, () => attempt(c), PROBE_FAILED);
        c.git.exit = 0;
        const saved = attempt(c), dod = saved.effort?.attempts.at(-1)?.loopDod;
        assert.deepEqual([saved.candidate?.sha, saved.candidate?.baseSync, dod?.ran && dod.commit], [B, baseSync, B]);
        assert.equal(next(c).directive.kind, 'review', 'the pass of the prior candidate does not ship B');
      }));
  }

  it('skipped probes and no-prior errors retain their contracts [acceptance 5]', async () => {
    const row = (ship: 'github' | 'dry-run', gates: string, body: (c: Ctx) => void) => withCtx(() => atBuild(ship, { gates }), (c) => (c.patch((run) => ({ ...run, candidate: prior() })), (c.git.exit = 128), body(c)));
    const kept = (c: Ctx) => assert.deepEqual([attempt(c).candidate, c.run().effort?.terminal], [prior(), 'succeeded']);
    await row('dry-run', 'R2 R3', kept);
    await row('github', '', kept);
    await row('github', 'R2 R3', (c) => (rmSync(c.worktree, { recursive: true }), kept(c)));
    await row('github', 'R2 R3', (c) => (c.patch((run) => ({ ...run, candidate: undefined })), refused(c, () => attempt(c, { ...SUCCESS, candidateSha: B }), /binds no candidate/)));
    const prSummary = ['What', 'Why / Intent', 'How / Behaviour', 'System impact', 'Security', 'Tests and review', 'Risk', 'Ownership', 'Docs'].map((h) => `### ${h}\ntext\n`).join('');
    await row('github', 'R2 R3', (c) => void refused(c, () => attempt(c, { ...SUCCESS, prSummary }), /--pr-summary refused: no probe/));
    await row('github', 'R2 R3', (c) => (c.patch((run) => ({ ...run, pendingRepair: { kind: 'withdrawn', detail: 'a gap', at: T, candidateDigest: 'digest-prior' } })), refused(c, () => attempt(c), /is the withdrawn one/)));
  });
});

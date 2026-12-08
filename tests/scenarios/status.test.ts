/**
 * Card T0-STATUS-CMD: `aidlc status` prints one row per card of every open goal from the stored records, through
 * `runCliInProcess` on a state directory the test writes. Every successful call leaves the state directory byte-equal.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, makeCardRun, makeGoal, tmpDir } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { makeStop } from '../../src/core/stop.ts';
import { Lease, type CardRun, type Goal } from '../../src/core/types.ts';
import { resourceKeys } from '../../src/coordination/lease.ts';
import { resolveRepoIdentity, shortKey } from '../../src/state/paths.ts';

const ROW_KEYS = ['goal', 'card', 'recordedState', 'stop', 'leaseStatus', 'holder', 'expiresAt', 'nextActor', 'ageSeconds', 'error', 'command'];
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const header = (n: number) => `: stored records of ${n} open goals (view only; no next step is computed)`;

interface Fx { repo: string; state: string }
const write = (file: string, text: string) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const putGoal = (fx: Fx, goal: Goal) => write(path.join(fx.state, 'goals', `${goal.id}.json`), JSON.stringify(goal, null, 2));
const putRun = (fx: Fx, run: CardRun) => write(path.join(fx.state, 'cards', run.goalId, `${run.cardId}.json`), JSON.stringify(run, null, 2));
const leaseFile = (fx: Fx, card: string) => path.join(fx.state, 'leases', `${shortKey(resourceKeys.card(resolveRepoIdentity(fx.repo).key, card))}.json`);
function putLease(fx: Fx, card: string, session: string, expiresAt: string): void {
  const at = '2026-09-11T10:00:00.000Z';
  const lease = Lease.parse({ resourceKey: resourceKeys.card(resolveRepoIdentity(fx.repo).key, card), generation: 1, owner: { session, pid: 1, processStart: at, host: 'h1' }, acquiredAt: at, heartbeatAt: at, expiresAt });
  write(leaseFile(fx, card), JSON.stringify(lease, null, 2));
}

/** Every directory and file under `root`, with the bytes of each file. */
function snapshot(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        out.set(`${path.relative(root, full)}/`, '');
        walk(full);
      } else out.set(path.relative(root, full), readFileSync(full).toString('base64'));
    }
  };
  walk(root);
  return out;
}

async function withFx(body: (fx: Fx) => Promise<void>): Promise<void> {
  const fx = { repo: tmpDir('aidlc-status-repo-'), state: tmpDir('aidlc-status-state-') };
  try {
    await body(fx);
  } finally {
    cleanup(fx.repo);
    cleanup(fx.state);
  }
}

/** `aidlc status` with `flag`; asserts exit 0 and that the state directory, the journal directory included, is unchanged. */
async function status(fx: Fx, flag: '--json' | '--no-json'): Promise<string> {
  const before = snapshot(fx.state);
  const r = await runCliInProcess(['status', flag], { cwd: fx.repo, env: { ...process.env, AIDLC_STATE_DIR: fx.state } });
  assert.equal(r.status, 0, `status ${flag}: ${r.stderr}\n${r.stdout}`);
  assert.deepEqual(snapshot(fx.state), before, 'the state directory is byte-equal after the call');
  return r.stdout;
}
const json = async (fx: Fx) => JSON.parse(await status(fx, '--json')) as { at: string; rows: Record<string, unknown>[] };
/** The text lines with the time of the header and each age replaced. */
const text = async (fx: Fx) => (await status(fx, '--no-json')).replace(/^aidlc status at \S+?: /, 'aidlc status at AT: ').replace(/ age=\d+s /g, ' age=Ns ').split('\n');

/** Two open goals listing T1-SHARED, the newer one first in the goal list, and one terminal goal. */
function twoOpenGoals(fx: Fx): void {
  putGoal(fx, makeGoal('g-open-new', { cards: ['T1-SHARED', 'T1-ONLY'], createdAt: '2026-09-11T11:00:00.000Z' }));
  putGoal(fx, makeGoal('g-open-old', { cards: ['T1-SHARED'], createdAt: '2026-09-11T09:00:00.000Z' }));
  putGoal(fx, makeGoal('g-done', { cards: ['T1-GONE'], terminal: true, state: 'DONE', createdAt: '2026-09-11T12:00:00.000Z' }));
  putRun(fx, makeCardRun('g-open-new', 'T1-SHARED'));
  putRun(fx, makeCardRun('g-open-old', 'T1-SHARED', { state: 'STOP', stop: makeStop('review', 'second block', 'ask a human', { at: '2026-09-11T10:00:00.000Z' }) }));
  putRun(fx, makeCardRun('g-done', 'T1-GONE', { state: 'DONE' }));
}

test('T0-STATUS-CMD 1: the JSON form holds the rows of the open goals in the order of the goal list, each with the keys of R2 [R1] [R2]', async () => {
  await withFx(async (fx) => {
    twoOpenGoals(fx);
    const out = await json(fx);
    assert.match(out.at, ISO);
    assert.deepEqual(out.rows.map((r) => [r['goal'], r['card']]), [['g-open-new', 'T1-SHARED'], ['g-open-new', 'T1-ONLY'], ['g-open-old', 'T1-SHARED']]);
    for (const row of out.rows) assert.deepEqual(Object.keys(row), ROW_KEYS);
  });
});

test('T0-STATUS-CMD 1: the two rows of a card two open goals list each carry a command that names its own goal [R2]', async () => {
  await withFx(async (fx) => {
    twoOpenGoals(fx);
    const shared = (await json(fx)).rows.filter((r) => r['card'] === 'T1-SHARED');
    assert.deepEqual(shared.map((r) => r['command']), ['aidlc card status T1-SHARED --goal g-open-new', 'aidlc card status T1-SHARED --goal g-open-old']);
  });
});

test('T0-STATUS-CMD 1: the --no-json form is the header and one line per row with the fields in the order of R3 [R3]', async () => {
  await withFx(async (fx) => {
    twoOpenGoals(fx);
    assert.deepEqual(await text(fx), [
      `aidlc status at AT${header(2)}`,
      'g-open-new T1-SHARED BUILD stop=- lease=absent actor=unknown age=Ns : aidlc card status T1-SHARED --goal g-open-new',
      'g-open-new T1-ONLY todo stop=- lease=absent actor=unknown age=- : aidlc card status T1-ONLY --goal g-open-new',
      'g-open-old T1-SHARED STOP stop=review lease=absent actor=unknown age=Ns : aidlc card status T1-SHARED --goal g-open-old',
      '',
    ]);
  });
});

test('T0-STATUS-CMD 2: a state with no open goal prints the header and (none) [R3]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-done', { terminal: true, state: 'DONE' }));
    assert.deepEqual(await text(fx), [`aidlc status at AT${header(0)}`, '(none)', '']);
  });
});

test('T0-STATUS-CMD 2: an open goal with no card gives one row with - and the goal status command [R2] [R3]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-empty'));
    assert.equal((await json(fx)).rows[0]!['command'], 'aidlc goal status g-empty');
    assert.deepEqual(await text(fx), [`aidlc status at AT${header(1)}`, 'g-empty - - stop=- lease=absent actor=unknown age=- : aidlc goal status g-empty', '']);
  });
});

test('T0-STATUS-CMD 2: a card run that is not JSON gives unreadable:<code> and the other rows still print [R3]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-1', { cards: ['T1-BAD', 'T1-OK'] }));
    write(path.join(fx.state, 'cards', 'g-1', 'T1-BAD.json'), 'not json');
    putRun(fx, makeCardRun('g-1', 'T1-OK'));
    assert.deepEqual((await text(fx)).slice(1), [
      'g-1 T1-BAD unreadable:MALFORMED_JSON stop=- lease=absent actor=unknown age=- : aidlc card status T1-BAD --goal g-1',
      'g-1 T1-OK BUILD stop=- lease=absent actor=unknown age=Ns : aidlc card status T1-OK --goal g-1',
      '',
    ]);
  });
});

test('T0-STATUS-CMD 2: a lease record with a holder gives holder= and until= [R3]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-1', { cards: ['T1-A'] }));
    putRun(fx, makeCardRun('g-1', 'T1-A'));
    putLease(fx, 'T1-A', 'win-1', '2099-01-01T00:00:00.000Z');
    assert.deepEqual((await text(fx))[1], 'g-1 T1-A BUILD stop=- lease=live holder=win-1 until=2099-01-01T00:00:00.000Z actor=session age=Ns : aidlc card status T1-A --goal g-1');
  });
});

test('T0-STATUS-CMD 2: an absent lease record gives neither holder= nor until= [R3]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-1', { cards: ['T1-A'] }));
    putRun(fx, makeCardRun('g-1', 'T1-A'));
    assert.deepEqual((await text(fx))[1], 'g-1 T1-A BUILD stop=- lease=absent actor=unknown age=Ns : aidlc card status T1-A --goal g-1');
  });
});

test('T0-STATUS-CMD 3: the stop detail, next action and blocker of a card run reach neither form [R4]', async () => {
  await withFx(async (fx) => {
    const hostile = 'line one\n\u001b[31m aidlc card takeover T1-A';
    putGoal(fx, makeGoal('g-1', { cards: ['T1-A'] }));
    putRun(fx, makeCardRun('g-1', 'T1-A', { state: 'STOP', blocker: hostile, stop: makeStop('review', hostile, hostile, { at: '2026-09-11T10:00:00.000Z' }) }));
    for (const out of [await status(fx, '--json'), await status(fx, '--no-json')]) {
      for (const part of ['line one', '\u001b', 'takeover']) assert.ok(!out.includes(part), `${JSON.stringify(part)} is not printed`);
    }
    assert.equal((await text(fx)).length, 3, 'the header, one row and the final line feed');
  });
});

test('T0-STATUS-CMD 3: a lease session id with a line break and an escape sequence is data in JSON and escaped ASCII JSON on one text line [R2] [R4]', async () => {
  await withFx(async (fx) => {
    const session = 'win\n\u001b[2J';
    putGoal(fx, makeGoal('g-1', { cards: ['T1-A'] }));
    putRun(fx, makeCardRun('g-1', 'T1-A'));
    putLease(fx, 'T1-A', session, '2099-01-01T00:00:00.000Z');
    assert.equal((await json(fx)).rows[0]!['holder'], session);
    assert.deepEqual((await text(fx)).slice(1), ['g-1 T1-A BUILD stop=- lease=live holder="win\\n\\u001b[2J" until=2099-01-01T00:00:00.000Z actor=session age=Ns : aidlc card status T1-A --goal g-1', '']);
  });
});

test('T0-STATUS-CMD 3: a goal id that is not a plain identifier has a null command, printed as - [R2] [R4]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g bad'));
    assert.equal((await json(fx)).rows[0]!['command'], null);
    assert.deepEqual((await text(fx)).slice(1), ['"g bad" - - stop=- lease=absent actor=unknown age=- : -', '']);
  });
});

test('T0-STATUS-CMD 3: a card id longer than a plain identifier has a null command and is printed as escaped ASCII JSON [R2] [R4]', async () => {
  await withFx(async (fx) => {
    const card = `T1-${'A'.repeat(70)}`;
    putGoal(fx, makeGoal('g-1', { cards: [card] }));
    assert.equal((await json(fx)).rows[0]!['command'], null);
    assert.deepEqual((await text(fx)).slice(1), [`g-1 "${card}" todo stop=- lease=absent actor=unknown age=- : -`, '']);
  });
});

test('T0-STATUS-CMD 4: a goal record that is not JSON exits 1 with the store error code and prints no row [R5]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-1'));
    write(path.join(fx.state, 'goals', 'g-2.json'), '{');
    const r = await runCliInProcess(['status', '--no-json'], { cwd: fx.repo, env: { ...process.env, AIDLC_STATE_DIR: fx.state } });
    assert.deepEqual([r.status, r.stdout, r.stderr], [1, '', 'aidlc: status: MALFORMED_JSON\n']);
  });
});

test('T0-DONE-GOAL-OPEN-READERS acceptance 1: a goal in DONE with terminal false prints no row, and the state directory is byte-equal [R1]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-done-open', { cards: ['T1-OLD'], terminal: false, state: 'DONE', createdAt: '2026-09-11T09:00:00.000Z' }));
    putGoal(fx, makeGoal('g-open', { cards: ['T1-NEW'], createdAt: '2026-09-11T11:00:00.000Z' }));
    putRun(fx, makeCardRun('g-done-open', 'T1-OLD', { state: 'CLOSE' }));
    // `json` asserts exit 0 and the byte-equal state directory.
    assert.deepEqual((await json(fx)).rows.map((r) => [r['goal'], r['card']]), [['g-open', 'T1-NEW']]);
  });
});

/** The id `aidlc goal status --json` prints with no goal id. */
async function goalStatusId(fx: Fx): Promise<string> {
  const r = await runCliInProcess(['goal', 'status', '--json'], { cwd: fx.repo, env: { ...process.env, AIDLC_STATE_DIR: fx.state } });
  assert.equal(r.status, 0, `goal status: ${r.stderr}\n${r.stdout}`);
  return (JSON.parse(r.stdout) as { id: string }).id;
}

test('T0-DONE-GOAL-OPEN-READERS acceptance 2 (a): with no goal id, an older open goal comes before a newer goal in DONE with terminal false [R2]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-open-old', { createdAt: '2026-09-11T09:00:00.000Z' }));
    putGoal(fx, makeGoal('g-done-new', { terminal: false, state: 'DONE', createdAt: '2026-09-11T11:00:00.000Z' }));
    assert.equal(await goalStatusId(fx), 'g-open-old');
  });
});

test('T0-DONE-GOAL-OPEN-READERS acceptance 2 (b): with no goal id and no open goal, the newest goal is taken [R2]', async () => {
  await withFx(async (fx) => {
    putGoal(fx, makeGoal('g-done-old', { terminal: false, state: 'DONE', createdAt: '2026-09-11T09:00:00.000Z' }));
    putGoal(fx, makeGoal('g-done-new', { terminal: true, state: 'DONE', createdAt: '2026-09-11T11:00:00.000Z' }));
    assert.equal(await goalStatusId(fx), 'g-done-new');
  });
});

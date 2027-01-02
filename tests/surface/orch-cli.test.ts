import assert from 'node:assert/strict';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { makeGoal, tmpDir } from '../infra/helpers.ts';
import { renderCard } from '../../src/artifacts/card.ts';
import { ProjectConfig } from '../../src/config.ts';
import { LeaseStore, resourceKeys } from '../../src/coordination/lease.ts';
import { OrchDirective, OrchLedger } from '../../src/core/types.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { resolveRepoIdentity, statePathsFromRoot } from '../../src/state/paths.ts';
import { setLockObserverForTests } from '../../src/state/store.ts';

// T1-ORCH-CLI: `aidlc orch` prints one OrchDirective of the lanes, items and holds, and writes no file (R1 to R8).

for (const name of Object.keys(process.env).filter((n) => /^GIT_/i.test(n))) delete process.env[name]; // such a name can set an option or move git off the fixture
process.env['HOME'] = process.env['XDG_CONFIG_HOME'] = path.join(import.meta.dirname, 'no-git-settings'); // absent: git reads no settings of the user
const AT = '2026-12-05T06:00:00.000Z';
/** The CLI reads the real clock, so an unbound claim lives only when its time is the time of the test. */
const NOW = new Date().toISOString();
const claim = (item: string, extra: object = {}) => ({ item, cards: [item], session: 'S2', at: AT, generation: 1, ...extra });

interface Setup { cards: { id: string; dependsOn?: string[]; merged?: true; paths?: string[]; diagnosis?: true }[]; goals?: { id: string; terminal?: boolean; cards?: string[] }[]; ledger?: object }

/** A canonical root with no git and no config: cards, goal records and the ledger under `.aidlc/`. */
function fixture(s: Setup): string {
  const root = tmpDir('aidlc-orch-cli-');
  for (const c of s.cards) {
    const dir = path.join(root, 'specs', c.merged ? 'archive/tasks' : 'tasks');
    mkdirSync(dir, { recursive: true });
    const text = renderCard({ id: c.id, title: c.id, allowPaths: c.paths ?? [`src/${c.id.toLowerCase()}.ts`], dodCommand: 'npm test', acceptance: ['1. holds. [dod arm 1]'], dependsOn: c.dependsOn, diagnosis: c.diagnosis && { root_cause: 'r' }, deliverable: c.id });
    writeFileSync(path.join(dir, `${c.id}.md`), c.merged ? text.replace('status: todo', 'status: merged') : text);
  }
  const state = path.join(root, '.aidlc');
  const store = new GoalStore(statePathsFromRoot(state));
  for (const g of s.goals ?? []) store.updateGoal(g.id, () => makeGoal(g.id, { terminal: g.terminal ?? false, cards: g.cards ?? [] }));
  mkdirSync(path.join(state, 'orch'), { recursive: true });
  writeFileSync(path.join(state, 'orch', 'ledger.json'), JSON.stringify(OrchLedger.parse(s.ledger ?? {})));
  return root;
}

/** Every file and directory under `dir`, a file with its bytes. */
function snapshot(dir: string): Record<string, string> {
  return Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).map((e) => {
    const p = path.join(e.parentPath, e.name);
    return [path.relative(dir, p), e.isFile() ? readFileSync(p).toString('base64') : 'dir'];
  }));
}

/** `aidlc orch` and `argv` with `os.cpus` scripted to `busy` percent, no session variable, and the checks of acceptance 2; returns standard output. */
async function orchOut(root: string, busy: number, ...argv: string[]): Promise<string> {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^aidlc_|^claude_code_session_id$/i.test(k)));
  const readings = [{ user: 0, nice: 0, sys: 0, idle: 0, irq: 0 }, { user: busy, nice: 0, sys: 0, idle: 100 - busy, irq: 0 }];
  const saved = os.cpus;
  let n = 0;
  os.cpus = () => [{ model: 'cpu', speed: 1, times: readings[Math.min(n++, 1)]! }];
  const before = snapshot(root);
  let r: Awaited<ReturnType<typeof runCliInProcess>>;
  try {
    r = await runCliInProcess(['orch', ...argv], { cwd: root, env });
  } finally {
    os.cpus = saved;
  }
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(snapshot(root), before);
  assert.equal(existsSync(path.join(root, '.aidlc', 'session-default')), false);
  return r.stdout;
}
const orch = async (root: string, busy: number, ...argv: string[]): Promise<OrchDirective> => OrchDirective.parse(JSON.parse(await orchOut(root, busy, ...argv)));

test('dispatch: the ready cards are items, a held card and an unmet dependency are not, and the holds are copied', async () => {
  const hold = { card: 'T1-H', item: 'T1-H', reason: 'owner hold', by: 'S1', at: AT };
  const root = fixture({ cards: [{ id: 'T1-A' }, { id: 'T1-B', dependsOn: ['T0-M'] }, { id: 'T0-M', merged: true }, { id: 'T1-D', dependsOn: ['T1-A'] }, { id: 'T1-H' }], ledger: { holds: [hold] } });
  const d = await orch(root, 50);
  assert.deepEqual({ kind: d.kind, cpuBusy: d.cpuBusy, lanes: d.lanes, holds: d.holds }, { kind: 'dispatch', cpuBusy: 50, lanes: { target: 4, running: 0, free: 4 }, holds: [hold] });
  assert.deepEqual(d.items, ['T1-A', 'T1-B'].map((id) => ({ id, kind: 'card', cards: [id], model: 'claude-opus-5-6', effort: 'medium' })));
});

const cases: { name: string; setup: Setup; want: Partial<OrchDirective> & { item?: string[] } }[] = [
  { name: 'wait: five unbound live claims fill the five lanes', setup: { cards: [{ id: 'T1-Q' }], ledger: { claims: ['T1-1', 'T1-2', 'T1-3', 'T1-4', 'T1-5'].map((id) => claim(id, { at: NOW })) } }, want: { kind: 'wait', lanes: { target: 5, running: 5, free: 0 }, items: [] } },
  { name: 'idle: no ready card leaves the five lanes free', setup: { cards: [{ id: 'T1-W', dependsOn: ['T1-V'] }] }, want: { kind: 'idle', lanes: { target: 5, running: 0, free: 5 }, items: [] } },
  {
    name: 'goal statuses: a claim bound to a terminal goal ends, one bound to a missing or open goal runs',
    setup: { cards: [{ id: 'T1-X' }, { id: 'T1-Y' }, { id: 'T1-Z' }], goals: [{ id: 'g-done', terminal: true }, { id: 'g-open', cards: ['T1-Z'] }], ledger: { claims: [claim('T1-X', { goals: { 'T1-X': 'g-done' } }), claim('T1-Y', { goals: { 'T1-Y': 'g-missing' } }), claim('T1-Z', { goals: { 'T1-Z': 'g-open' } })] } },
    want: { kind: 'dispatch', lanes: { target: 5, running: 2, free: 3 }, item: ['T1-X'] },
  },
  {
    name: 'busy cards: a group member bound to a terminal goal blocks no ready card on its paths, an unbound member does',
    setup: { cards: [{ id: 'T1-GA', merged: true }, { id: 'T1-GB' }, { id: 'T1-QA', paths: ['src/t1-ga.ts'] }, { id: 'T1-QB', paths: ['src/t1-gb.ts'] }], goals: [{ id: 'g-done', terminal: true }], ledger: { claims: [claim('group:T1-GA+T1-GB', { cards: ['T1-GA', 'T1-GB'], goals: { 'T1-GA': 'g-done' } })] } },
    want: { kind: 'dispatch', lanes: { target: 5, running: 1, free: 4 }, item: ['T1-QA'] },
  },
];
for (const c of cases) {
  test(c.name, async () => {
    const d = await orch(fixture(c.setup), 0);
    assert.deepEqual({ kind: d.kind, lanes: d.lanes, ...(c.want.item ? { item: d.items.map((i) => i.id) } : { items: d.items }) }, c.want);
  });
}

// T0-ORCH-BRIEF: `aidlc orch --brief` prints the directive with `holdCount` in place of the hold records, after the same validation (R1 to R5).
/** The full and the brief directive of one fixture with the same scripted CPU sample. */
async function both(root: string, busy: number): Promise<{ full: Record<string, unknown>; brief: Record<string, unknown> }> {
  const full = JSON.parse(await orchOut(root, busy));
  assert.deepEqual(full, OrchDirective.parse(full));
  return { full, brief: JSON.parse(await orchOut(root, busy, '--brief')) };
}

test('brief: dispatch, wait and idle give the scheduling fields of the full directive and the count of the holds', async () => {
  const hold = (card: string) => ({ card, item: card, reason: 'owner hold', by: 'S1', at: AT });
  const rows: [Setup, number, string[]][] = [
    [{ cards: [{ id: 'T1-A' }, { id: 'T1-H' }, { id: 'T1-J' }], ledger: { holds: [hold('T1-H'), hold('T1-J')] } }, 2, ['T1-A']],
    [cases[0]!.setup, 0, []], [cases[1]!.setup, 0, []],
  ];
  for (const [setup, holdCount, items] of rows) {
    const { full, brief } = await both(fixture(setup), 0);
    assert.deepEqual(Object.keys(brief), ['kind', 'cpuBusy', 'lanes', 'items', 'reasons', 'holdCount', 'unattendedCount']);
    const { holds, unattended, ...rest } = full;
    assert.deepEqual(brief, { ...rest, holdCount: (holds as unknown[]).length, unattendedCount: (unattended as unknown[]).length });
    assert.deepEqual({ holdCount: brief.holdCount, items: (full.items as { id: string }[]).map((i) => i.id) }, { holdCount, items });
  }
});

test('brief: a hold reason 1000 characters longer keeps the brief size, and the full directive keeps the reason', async () => {
  const setup = (reason: string): Setup => ({ cards: [{ id: 'T1-A' }, { id: 'T1-H' }], ledger: { holds: [{ card: 'T1-H', item: 'T1-H', reason, by: 'S1', at: AT }] } });
  const short = await both(fixture(setup('owner hold')), 0);
  const big = await both(fixture(setup(`owner hold${'x'.repeat(1000)}`)), 0);
  assert.deepEqual([JSON.stringify(big.brief).length, big.brief.holdCount, short.brief.holdCount], [JSON.stringify(short.brief).length, 1, 1]);
  assert.equal((big.full.holds as { reason: string }[])[0]!.reason.length, 1010);
});

test('brief: a ledger the schema refuses fails as the full directive does', async () => {
  const root = fixture({ cards: [{ id: 'T1-A' }] });
  writeFileSync(path.join(root, '.aidlc', 'orch', 'ledger.json'), JSON.stringify({ holds: [{ card: 'T1-A', item: 'T1-A', reason: ' ', by: 'S1', at: AT }] }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^aidlc_|^claude_code_session_id$/i.test(k)));
  const before = snapshot(root);
  const run = async (...argv: string[]) => ((r) => (assert.deepEqual([snapshot(root), existsSync(path.join(root, '.aidlc', 'session-default'))], [before, false]), r))(await runCliInProcess(['orch', ...argv], { cwd: root, env }));
  const full = await run();
  const brief = await run('--brief');
  assert.ok(full.status !== 0 && /ledger\.json/.test(full.stderr), full.stderr);
  assert.deepEqual({ status: brief.status, stdout: brief.stdout, stderr: brief.stderr }, { status: full.status, stdout: '', stderr: full.stderr });
});

// T0-ORCH-UNATTENDED (issue 1762): the list and its count come from the stored goals, runs, leases and live claims (none for g-old: a later claim replaced the first one and has ended); `orchOut` checks that no file changes.
test('unattended: an old open goal is listed and counted until a lease of its card is live, and the other fields stay those of a fresh goal', async () => {
  const root = fixture({ cards: [{ id: 'T1-A' }, { id: 'T1-B' }, { id: 'T1-C' }, { id: 'T1-D' }], goals: [{ id: 'g-new', cards: ['T1-B'] }, { id: 'g-old', cards: ['T1-A'] }, { id: 'g-two', cards: ['T1-A', 'T1-D'] }, { id: 'g-end', terminal: true }], ledger: { claims: [claim('T1-D', { goals: { 'T1-D': 'g-two' } }), claim('T1-A', { goals: { 'T1-A': 'g-old' } }), claim('T1-A', { generation: 2, goals: { 'T1-A': 'g-old' }, ended: { at: AT, by: 'S2', cause: 'release' } })] } });
  const fresh = await both(root, 0);
  for (const id of ['g-old', 'g-two', 'g-end']) ((f) => writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), updatedAt: AT })))(path.join(root, '.aidlc', 'goals', `${id}.json`));
  mkdirSync(path.join(root, '.aidlc', 'cards', 'g-old'), { recursive: true });
  writeFileSync(path.join(root, '.aidlc', 'cards', 'g-old', 'T1-A.json'), '{');
  const entry = { goal: 'g-old', cards: ['T1-A'], claim: null, updatedAt: AT, unreadable: [{ card: 'T1-A', record: 'run' }], show: 'aidlc goal status g-old' };
  const second = { goal: 'g-two', cards: ['T1-A', 'T1-D'], claim: { item: 'T1-D', generation: 1 }, updatedAt: AT, unreadable: [], show: 'aidlc goal status g-two' };
  assert.deepEqual([fresh.full.unattended, fresh.brief.unattendedCount, await both(root, 0)], [[], 0, { full: { ...fresh.full, unattended: [entry, second] }, brief: { ...fresh.brief, unattendedCount: 2 } }]);
  new LeaseStore(path.join(root, '.aidlc', 'leases')).claim(resourceKeys.card(resolveRepoIdentity(root).key, 'T1-A'), { actor: { session: 'S2', pid: 2, processStart: AT, host: 'h' } });
  assert.deepEqual(await both(root, 0), fresh);
});

// T0-ORCH-LANE-CAP (issue 1141): `aidlc orch --lane-cap N` sets the lane target of this call to the smaller of the CPU target and N, and writes nothing.
test('lane cap: cap 1 dispatches one of two ready items at a CPU target of 5, and waits beside two running lanes', async () => {
  const one = await orch(fixture({ cards: [{ id: 'T1-A' }, { id: 'T1-B' }] }), 0, '--lane-cap', '1');
  assert.deepEqual({ kind: one.kind, lanes: one.lanes, item: one.items.map((i) => i.id) }, { kind: 'dispatch', lanes: { target: 1, running: 0, free: 1 }, item: ['T1-A'] });
  const busy = await orch(fixture({ cards: [{ id: 'T1-Q' }], ledger: { claims: ['T1-1', 'T1-2'].map((id) => claim(id, { at: NOW })) } }), 0, '--lane-cap', '1');
  assert.deepEqual({ kind: busy.kind, lanes: busy.lanes, items: busy.items }, { kind: 'wait', lanes: { target: 1, running: 2, free: 0 }, items: [] });
});

test('lane cap: a cap at or above the CPU target changes no byte, a lower cap equals lane bounds of the cap, and the brief view shows the capped target', async () => {
  const hold = { card: 'T1-H', item: 'T1-H', reason: 'owner hold', by: 'S1', at: AT };
  const root = fixture({
    cards: [{ id: 'T1-A' }, { id: 'T1-B' }, { id: 'T1-E', paths: ['src/t1-b.ts'] }, { id: 'T1-G1', paths: ['src/grp/a.ts'], diagnosis: true }, { id: 'T1-G2', paths: ['src/grp/b.ts'], diagnosis: true }, { id: 'T1-H' }],
    ledger: { claims: [claim('T1-B', { at: NOW })], holds: [hold] },
  });
  const loaded = await orchOut(root, 80); // CPU target 3: orch.minLanes
  for (const cap of ['3', '4', '16']) assert.equal(await orchOut(root, 80, '--lane-cap', cap), loaded, cap);
  const capped = await orchOut(root, 0, '--lane-cap', '3');
  const brief = JSON.parse(await orchOut(root, 0, '--brief', '--lane-cap', '1'));
  writeFileSync(path.join(root, 'aidlc.config.json'), JSON.stringify({ orch: { minLanes: 3, maxLanes: 3 } }));
  assert.equal(capped, await orchOut(root, 0));
  const d = OrchDirective.parse(JSON.parse(capped));
  assert.deepEqual([d.lanes, d.items.map((i) => i.id), d.reasons, d.holds], [{ target: 3, running: 1, free: 2 }, ['T1-A', 'group:T1-G1+T1-G2'], ['T1-E: not resourcesDisjoint with T1-B'], [hold]]);
  assert.deepEqual([brief.kind, brief.lanes, brief.items, brief.holdCount], ['wait', { target: 1, running: 1, free: 0 }, [], 1]);
});

test('lane cap: a missing, fractional, zero, negative, out-of-range or non-decimal value exits 1, prints nothing on standard output and writes nothing', async () => {
  const root = fixture({ cards: [{ id: 'T1-A' }] });
  const before = snapshot(root);
  const run = async (...argv: string[]) => ((r) => [r.status, r.stdout, r.stderr])(await lane(root, 'S1', ...argv));
  for (const v of ['1.5', '0', '-1', '17', '', ' 2', '+2', '02', '1e1', '0x2']) assert.deepEqual(await run('--lane-cap', v), [1, '', `aidlc: --lane-cap must be an integer from 1 to 16, not ${JSON.stringify(v)}\n`], v);
  assert.deepEqual(await run('--lane-cap'), [1, '', "error: option '--lane-cap <n>' argument missing\n"]);
  assert.deepEqual(snapshot(root), before);
});

// T1-ORCH-CLAIM-CLI: `orch claim`, `bind` and `release` change the ledger in one section after their checks, or exit 1 with the failed check.
const ledgerFile = (root: string) => path.join(root, '.aidlc', 'orch', 'ledger.json');
const claims = (root: string) => OrchLedger.parse(JSON.parse(readFileSync(ledgerFile(root), 'utf8'))).claims;
const laneEnv = (session: string) => ({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^aidlc_|^claude_code_session_id$/i.test(k))), AIDLC_SESSION: session });
const lane = (root: string, session: string, ...argv: string[]) => runCliInProcess(['orch', ...argv], { cwd: root, env: laneEnv(session) });
const addGoal = (root: string, id: string, cards = ['T1-A'], terminal = false) => new GoalStore(statePathsFromRoot(path.join(root, '.aidlc'))).updateGoal(id, () => makeGoal(id, { terminal, cards }));
const REL = ['release', 'T1-A', '--generation', '1'];
const BIND = (goal: string, card = 'T1-A', generation = '1') => ['bind', 'T1-A', '--card', card, '--goal', goal, '--generation', generation];
const within = (t0: string, at: string | undefined) => (assert.ok(at !== undefined && t0 <= at && at <= new Date().toISOString(), at), at); // `at` between t0 and now: the CLI reads the real clock
const mine = (extra: object = {}) => claim('T1-A', { session: 'S1', at: NOW, ...extra }); // as `claim T1-A` by S1 records it
const seeded = (stored: object[] = [mine()]) => base({ claims: [claim('T1-B', { at: NOW }), ...stored] });
/** The Test cases section: a live claim of T1-B by S2, the open goal g-c of T1-C, a hold on T1-H, and T1-E and T1-F on the paths of T1-B and T1-C. */
function base(ledger: object = {}): string {
  const root = fixture({ cards: [{ id: 'T1-A' }, { id: 'T1-B' }, { id: 'T1-C' }, { id: 'T1-D', dependsOn: ['T1-A'] }, { id: 'T1-E' }, { id: 'T1-F' }, { id: 'T1-H' }], goals: [{ id: 'g-c', cards: ['T1-C'] }], ledger: { claims: [claim('T1-B', { at: NOW })], holds: [{ card: 'T1-H', item: 'T1-H', reason: 'owner hold', by: 'S1', at: AT }], ...ledger } });
  for (const [id, other] of [['T1-E', 't1-b'], ['T1-F', 't1-c']] as const) ((f) => writeFileSync(f, readFileSync(f, 'utf8').replaceAll(`src/${id.toLowerCase()}.ts`, `src/${other}.ts`)))(path.join(root, 'specs', 'tasks', `${id}.md`));
  return root;
}

/** A call with the lock observer set; each lock as [its file ends with orch/ledger.json, sections open]. `onLedger` runs before the ledger lock. */
async function observed(root: string, session: string, argv: string[], onLedger = () => {}) {
  const seen: [boolean, number][] = [];
  setLockObserverForTests((lock, held) => void (seen.push([lock.file.endsWith(path.join('orch', 'ledger.json')), held.length]), seen.at(-1)![0] && onLedger()));
  try { return { r: await lane(root, session, ...argv), seen }; } finally { setLockObserverForTests(undefined); }
}
/** The call exits 1 with `aidlc: <name>` on stderr and leaves the ledger file byte-equal. */
async function refused(root: string, session: string, argv: string[], name: string, onLedger?: () => void): Promise<void> {
  const before = readFileSync(ledgerFile(root));
  const { r } = await observed(root, session, argv, onLedger);
  assert.deepEqual([r.status, r.stderr, readFileSync(ledgerFile(root))], [1, `aidlc: ${name}\n`, before]);
}

test('claim', async () => {
  const [root, t0] = [base(), new Date().toISOString()];
  const { r, seen } = await observed(root, 'S1', ['claim', 'T1-A']);
  assert.equal(r.status, 0, r.stderr);
  const want = { item: 'T1-A', cards: ['T1-A'], session: 'S1', at: within(t0, JSON.parse(r.stdout).at), generation: 1, goals: {} };
  assert.deepEqual([JSON.parse(r.stdout), claims(root).at(-1), seen, existsSync(`${ledgerFile(root)}.lock`)], [want, want, [[true, 0]], false]);
});
for (const [item, name] of [['T1-D', 'ready: T1-D depends on T1-A, which is not merged'], ['T1-H', 'ready: T1-H is held: "owner hold"'], ['T1-TYPO', 'ready: "T1-TYPO" is not in the card registry'], ['T1-E', 'disjoint: T1-E and T1-B: allow_paths "src/t1-b.ts" and "src/t1-b.ts" overlap'], ['T1-F', 'disjoint: T1-F and T1-C: allow_paths "src/t1-c.ts" and "src/t1-c.ts" overlap']] as const) {
  test(`claim ${item} refuses ${name}`, () => refused(base(), 'S1', ['claim', item], name));
}
test('claim of a group item records its members', async () => {
  const root = base();
  for (const id of ['T1-G1', 'T1-G2']) writeFileSync(path.join(root, 'specs', 'tasks', `${id}.md`), renderCard({ id, title: id, allowPaths: [`src/grp/${id}.ts`], dodCommand: 'npm test', acceptance: ['1. holds. [dod arm 1]'], diagnosis: { root_cause: 'bug' }, deliverable: id }));
  assert.deepEqual(await lane(root, 'S1', 'claim', 'group:T1-G1+T1-G2').then((r) => [r.status, JSON.parse(r.stdout || '{}').cards]), [0, ['T1-G1', 'T1-G2']]);
});
test('claim reads goals in the section', () => ((root) => refused(root, 'S1', ['claim', 'T1-A'], 'ready: T1-A is in the open goal g-late', () => addGoal(root, 'g-late')))(base()));
test('two claim processes', async () => {
  const root = base();
  const kids = ['S1', 'S3'].map((s) => ({ s, child: spawn(process.execPath, [path.join(import.meta.dirname, '..', '..', 'bin', 'aidlc.js'), 'orch', 'claim', 'T1-A'], { cwd: root, env: laneEnv(s), windowsHide: true }), err: '', code: null as number | null }));
  try {
    const ends = await Promise.all(kids.map((k) => new Promise<typeof k>((resolve) => (k.child.stderr.on('data', (d) => (k.err += d)), k.child.on('close', (code) => resolve(Object.assign(k, { code })))))));
    const [won, lost] = [ends.find((e) => e.code === 0), ends.find((e) => e.code === 1)];
    assert.ok(won && lost && /^aidlc: ready: T1-A is in the running claim of T1-A at generation 1$/m.test(lost.err), JSON.stringify(ends.map(({ s, code, err }) => ({ s, code, err }))));
    assert.deepEqual(claims(root).filter((c) => c.item === 'T1-A').map((c) => [c.generation, c.session]), [[1, won.s]]);
  } finally { // a child still running is ended by its own pid
    for (const { child } of kids) if (child.exitCode === null && child.signalCode === null && child.pid !== undefined) process.kill(child.pid); }
});
test('bind', async () => {
  const root = seeded();
  addGoal(root, 'g-a');
  const { r, seen } = await observed(root, 'S1', BIND('g-a'));
  assert.deepEqual([r.status, JSON.parse(r.stdout || '{}').goals, claims(root).at(-1)!.goals, seen], [0, { 'T1-A': 'g-a' }, { 'T1-A': 'g-a' }, [[true, 0]]]);
});
/** Section Bind rows on the live claim of T1-B by S2 and the `stored` claims of T1-A (default: `mine()`), with open goals g-a and g-b and terminal g-t that list T1-A. */
const bindRows: [name: string, argv: string[], session?: string, stored?: object[]][] = [['goal', BIND('g-none')], ['terminal', BIND('g-t')], ['lists', BIND('g-c')], ['member', BIND('g-c', 'T1-C')], ['bound', BIND('g-b'), 'S1', [mine({ goals: { 'T1-A': 'g-a' } })]], ['generation', BIND('g-a', 'T1-A', '2')], ['session', BIND('g-a'), 'S2'],
  ['live', BIND('g-a'), 'S1', [mine({ at: AT })]], ['live', BIND('g-a', 'T1-A', '2'), 'S1', [mine({ at: AT, goals: { 'T1-A': 'g-a' } }), mine({ at: AT, generation: 2 })]]];
for (const [name, argv, session, stored] of bindRows) {
  test(`bind refuses ${name}${name === 'live' ? ` on ${stored!.length} stored claims` : ''}`, async () => {
    const root = seeded(stored);
    for (const [id, terminal] of [['g-a', false], ['g-b', false], ['g-t', true]] as const) addGoal(root, id, ['T1-A'], terminal);
    await refused(root, session ?? 'S1', argv, name);
  });
}
test('release', async () => {
  const root = seeded();
  for (const [argv, name] of [[REL, 'session'], [[...REL, '--force'], 'reason'], [['release', 'T1-A', '--generation', '9', '--force'], 'reason'], [[...REL, '--force', '--reason', '  '], 'reason']] as const) await refused(root, 'S2', [...argv], name);
  const [t0, r] = [new Date().toISOString(), await lane(root, 'S1', ...REL)];
  const ended = claims(root).at(-1)!.ended;
  assert.deepEqual([r.status, JSON.parse(r.stdout || '{}').ended, ended], [0, { at: within(t0, ended?.at), by: 'S1', cause: 'release' }, { at: ended?.at, by: 'S1', cause: 'release' }]);
  await refused(root, 'S1', REL, 'ended');
  assert.equal(JSON.parse((await lane(root, 'S1', 'claim', 'T1-A')).stdout).generation, 2); // a new claim replaces generation 1
  await refused(root, 'S1', REL, 'generation');
});
test('release --force', async () => {
  const [root, t0] = [base(), new Date().toISOString()];
  const r = await lane(root, 'S1', 'release', 'T1-B', '--generation', '1', '--force', '--reason', 'lane lost');
  assert.equal(r.status, 0, r.stderr);
  const ended = claims(root).find((c) => c.item === 'T1-B')!.ended;
  assert.deepEqual(ended, { at: within(t0, ended?.at), by: 'S1', cause: 'release', reason: 'lane lost' });
});
test('release of an expired claim', () => refused(seeded([claim('T1-A', { session: 'S1' })]), 'S1', REL, 'live'));
test('with -C and no session variable, claim, bind and release act as the default session of the -C repository', async () => {
  const [root, other] = [base(), tmpDir('aidlc-orch-other-')];
  writeFileSync(path.join(root, '.aidlc', 'session-default'), 'default-root\n'); // the session of the -C repository; `other` gets no state
  for (const argv of [['claim', 'T1-A'], BIND('g-a'), REL, ['release', 'T1-B', '--generation', '1', '--force', '--reason', 'r']]) {
    if (argv[0] === 'bind') addGoal(root, 'g-a'); // after the claim: an open goal that lists T1-A makes it not ready
    assert.equal((await runCliInProcess(['--cwd', root, 'orch', ...argv], { cwd: other, env: laneEnv('') })).status, 0, argv.join(' ')); }
  assert.deepEqual([claims(root).map((c) => [c.item, c.session, c.ended?.by]), existsSync(path.join(other, '.aidlc'))], [[['T1-B', 'S2', 'default-root'], ['T1-A', 'default-root', 'default-root']], false]);
});

// T1-ORCH-HOLDS-CLI: `orch hold` holds the members of an item and ends its claim, `unhold` removes one hold, `holds` prints them.
const ledgerOf = (root: string) => OrchLedger.parse(JSON.parse(readFileSync(ledgerFile(root), 'utf8')));
const HELD = { card: 'T1-H', item: 'T1-H', reason: 'owner hold', by: 'S1', at: AT }; // the hold of `base()`
test('hold group', async () => {
  const group = claim('group:T1-A+T1-B', { cards: ['T1-A', 'T1-B'], at: NOW });
  const [root, t0] = [base({ claims: [group] }), new Date().toISOString()];
  const r = await lane(root, 'S1', 'hold', 'group:T1-A+T1-B', '--reason', 'overlaps T1-C');
  assert.equal(r.status, 0, r.stderr);
  const l = ledgerOf(root);
  const at = within(t0, l.holds.at(-1)?.at);
  const holds = ['T1-A', 'T1-B'].map((card) => ({ card, item: 'group:T1-A+T1-B', reason: 'overlaps T1-C', by: 'S1', at }));
  assert.deepEqual([JSON.parse(r.stdout), l.holds, l.claims], [holds, [HELD, ...holds], [{ ...group, goals: {}, ended: { at, by: 'S1', cause: 'hold', reason: 'overlaps T1-C' } }]]);
});
test('hold card', async () => {
  const [root, t0] = [base(), new Date().toISOString()]; // no claim of T1-C; the live claim of T1-B stays as it is
  const before = ledgerOf(root).claims;
  const r = await lane(root, 'S1', 'hold', 'T1-C', '--reason', 'r');
  assert.equal(r.status, 0, r.stderr);
  const l = ledgerOf(root);
  const hold = { card: 'T1-C', item: 'T1-C', reason: 'r', by: 'S1', at: within(t0, l.holds[1]?.at) };
  assert.deepEqual([JSON.parse(r.stdout), l.holds, l.claims], [[hold], [HELD, hold], before]);
});
/** Refusal rows on `base()`, where T1-H is held and T1-C is not; a row with no `--reason` gets `--reason r`. */
const holdRows: [argv: string[], name: string][] = [[['hold', 'group:T1-B+T1-A'], 'item'], [['hold', 'group:T1-A'], 'item'], [['hold', 'T9-NONE'], 'card'], [['hold', 'T1-H'], 'held'], [['hold', 'group:T1-A+T1-H'], 'held'],
  [['hold', 'T1-A', '--reason', '  '], 'reason'], [['unhold', 'T1-C'], 'not-held'], [['unhold', 'T1-H', '--reason', '  '], 'reason']];
for (const [argv, name] of holdRows) test(`${argv.join(' ')} refuses ${name}`, () => refused(base(), 'S1', argv.includes('--reason') ? argv : [...argv, '--reason', 'r'], name));
test('unhold', async () => {
  const [root, t0] = [base({ holds: [{ ...HELD, card: 'T1-A', item: 'T1-A' }, HELD] }), new Date().toISOString()];
  const r = await lane(root, 'S3', 'unhold', 'T1-A', '--reason', 'owner ruling');
  assert.equal(r.status, 0, r.stderr);
  const l = ledgerOf(root);
  const want = { card: 'T1-A', reason: 'owner ruling', by: 'S3', at: within(t0, l.unholds[0]?.at) };
  assert.deepEqual([JSON.parse(r.stdout), l.holds, l.unholds], [want, [HELD], [want]]);
});
test('holds', async () => {
  const two = [{ card: 'T1-H', item: 'T1-H', reason: 'owner hold', by: 'S1', at: AT }, { card: 'T1-A', item: 'group:T1-A+T1-B', reason: 'overlap', by: 'S2', at: AT }];
  const [root, none] = [base({ holds: two }), tmpDir('aidlc-orch-none-')];
  const [before, r] = [snapshot(none), await lane(root, 'S1', 'holds')];
  assert.equal(r.status, 0, r.stderr);
  const empty = await lane(none, 'S1', 'holds');
  assert.deepEqual([JSON.parse(r.stdout), empty.status, JSON.parse(empty.stdout || '{}'), snapshot(none)], [{ holds: two }, 0, { holds: [] }, before]);
});

// T0-ORCH-REFUSED-NO-SESSION: with no session, a refused change makes none, and an admitted one makes the default session and acts as it.
const defaultFile = (root: string) => path.join(root, '.aidlc', 'session-default');
const FORCE = (generation: string, reason = 'r') => ['release', 'T1-A', '--generation', generation, '--force', '--reason', reason];
const noSessionRows: [argv: string[], name: string, stored?: object][] = [[['claim', 'T1-TYPO'], 'ready: "T1-TYPO" is not in the card registry'], [BIND('g-a'), 'session'], [BIND('g-a', 'T1-A', '2'), 'generation'], [REL, 'session'],
  [FORCE('2'), 'generation'], [FORCE('1', ' '), 'reason'], [[...REL, '--force'], 'reason'], [FORCE('1'), 'live', { at: AT }], [['hold', 'T9-NONE', '--reason', 'r'], 'card'], [['hold', 'group:T1-A+T1-H', '--reason', 'r'], 'held'], [['unhold', 'T1-H', '--reason', ' '], 'reason'], [['unhold', 'T1-C', '--reason', 'r'], 'not-held']];
for (const [argv, name, stored] of noSessionRows) {
  test(`with no session, ${argv.join(' ')} refuses ${name} and writes nothing`, async () => {
    const root = seeded([mine(stored)]);
    addGoal(root, 'g-a');
    const state = snapshot(path.join(root, '.aidlc'));
    await refused(root, '', argv, name);
    assert.deepEqual(snapshot(path.join(root, '.aidlc')), state);
  });
}
for (const argv of [['claim', 'T1-A'], ['release', 'T1-B', '--generation', '1', '--force', '--reason', 'r'], ['hold', 'T1-C', '--reason', 'r'], ['unhold', 'T1-H', '--reason', 'r']]) {
  test(`with no session, an admitted ${argv[0]} acts as the default session of the moment it is admitted`, async () => {
    for (const [start, late] of [[], [' \n'], [undefined, 'default-late']]) { // `late`: another process makes the default session while this one waits for the lock
      const root = base();
      if (start) writeFileSync(defaultFile(root), start);
      const { r } = await observed(root, '', argv, () => late && writeFileSync(defaultFile(root), `${late}\n`));
      const id = readFileSync(defaultFile(root), 'utf8').trim();
      assert.match(id, /^default-/);
      assert.deepEqual([r.status, late ?? id, [r.stdout, readFileSync(ledgerFile(root), 'utf8')].map((text) => text.split(`"${id}"`).length - 1)], [0, id, [1, 1]]);
    }
  });
}

// T1-ORCH-AGREE: `orch agree` runs orch.agree.command on the item prompt, records its verdict, and exits 0 for agree and 2 for disagree.
const QUESTION = 'Can this work item start now beside the running lanes without a conflict of intent or design? Reply on the last line only.';
const AGREE_LINE = '{"verdict":"agree","reason":"disjoint"}';
/** Section Test cases: reads stdin to its end into prompt.txt, then prints the lines of its mode; `swap` first copies swap.json over the ledger.
 * `linger` and `hang` did their part when pids.txt has two lines, their pid and that of a child. The child and the `hang` stub end when the stub file is gone,
 * or after 60 s. The child is detached, because on Windows a child that is not detached ends with the stub, also when production ends the stub alone. */
const STUB = `const fs = require('node:fs'), p = require('node:path'); let input = '';
process.stdin.on('data', (d) => (input += d)).on('end', () => {
  fs.writeFileSync(p.join(__dirname, 'prompt.txt'), input);
  const [mode, ledger] = process.argv.slice(2), note = (pid) => fs.appendFileSync(p.join(__dirname, 'pids.txt'), pid + '\\n');
  const wait = (file) => { setInterval(() => fs.existsSync(file) || process.exit(), 100); setTimeout(() => process.exit(), 60000); };
  const waiter = (stdout) => {
    const child = require('node:child_process').spawn(process.execPath, ['-e', 'const fs = require("node:fs"); (' + wait + ')(process.argv[1])', __filename], { cwd: p.dirname(__dirname), stdio: ['ignore', stdout, 'ignore'], detached: true, windowsHide: true });
    note(child.pid); return child; };
  if (mode === 'swap') fs.copyFileSync(p.join(__dirname, 'swap.json'), ledger);
  if (mode === 'linger') waiter('inherit').unref(); // the child holds stdout; the stub ends
  if (mode === 'hang') { note(process.pid); waiter('ignore'); return void wait(__filename); }
  const lines = { agree: ['thinking', ${JSON.stringify(AGREE_LINE)}], disagree: ['{"verdict":"disagree","reason":"same design"}'], exit3: [${JSON.stringify(AGREE_LINE)}], none: ['thinking'],
    malformed: ['{"verdict":"maybe","reason":"x"}'], blank: ['{"verdict":"agree","reason":" "}'], swap: [${JSON.stringify(AGREE_LINE)}], linger: [${JSON.stringify(AGREE_LINE)}] }[mode];
  process.stdout.write(lines.join('\\n') + '\\n', (error) => { if (mode === 'linger' && !error) process.on('exit', () => note(process.pid)); }); process.exitCode = mode === 'exit3' ? 3 : 0; });\n`;
/** `base(ledger)` with the stub and a config that runs it in `mode` with `timeoutMs`; `command` replaces the stub argv. `roots` gets the root before the stub is written. */
function agreeRoot(mode: string, ledger: object, command?: string[], timeoutMs = 30000, roots: string[] = []): string {
  const root = base(ledger);
  roots.push(root);
  writeFileSync(path.join(root, 'agree-stub.cjs'), STUB);
  const argv = command ?? [process.execPath, path.join(root, 'agree-stub.cjs'), mode, ...(mode === 'swap' ? [ledgerFile(root)] : [])];
  writeFileSync(path.join(root, 'aidlc.config.json'), JSON.stringify({ orch: { agree: { command: argv, timeoutMs } } }));
  return root;
}
const runningB = () => claim('T1-B', { at: NOW, goals: { 'T1-B': 'g-b' } }); // bound to the open goal g-b, so g-b adds no running card
// T0-ORCH-AGREE-NO-LANE (issue 1013): with no running card the prompt says no other lane runs; a running card with no card file is named with an unknown scope.
const REPLY = '{"verdict":"agree"|"disagree","reason":TEXT}';
const NO_LANE = 'No other lane is running, so no running card follows.';
const UNKNOWN = (id: string) => `${id} has no card file in the card registry, so its scope is unknown.`;
test('agree', async () => {
  const root = agreeRoot('agree', { claims: [runningB(), claim('T9-NONE', { at: NOW }), mine()] }); // T9-NONE is in no registry: its scope is unknown
  addGoal(root, 'g-b', ['T1-B']);
  const [before, t0] = [ledgerOf(root), new Date().toISOString()];
  const { r, seen } = await observed(root, 'S1', ['agree', 'T1-A']);
  assert.equal(r.status, 0, r.stderr);
  const l = ledgerOf(root);
  const want = { item: 'T1-A', generation: 1, verdict: 'agree', reason: 'disjoint', by: 'S1', at: within(t0, l.verdicts[0]?.at) };
  assert.deepEqual([r.status, r.stderr, JSON.parse(r.stdout || '{}'), l.verdicts, l.holds, l.claims, seen], [0, '', want, [want], before.holds, before.claims, [[true, 0]]]);
  const text = (id: string) => readFileSync(path.join(root, 'specs', 'tasks', `${id}.md`), 'utf8');
  const prompt = [QUESTION, '== member T1-A ==', text('T1-A'), '== running T1-B ==', text('T1-B'), '== running T9-NONE ==', UNKNOWN('T9-NONE'), '== running T1-C ==', text('T1-C'), '{"verdict":"agree"|"disagree","reason":TEXT}'];
  assert.equal(readFileSync(path.join(root, 'prompt.txt'), 'utf8'), prompt.join('\n'));
});
/** The prompt of `agree T1-A` by S1 on `base()` with the open goal g-c made terminal, the claims `others` beside `mine(own)` and the open goals `goals`. */
async function agreePrompt(others: object[], goals: [id: string, cards: string[], terminal?: boolean][] = [], own: object = {}): Promise<{ prompt: string; member: string }> {
  const root = agreeRoot('agree', { claims: [...others, mine(own)] });
  addGoal(root, 'g-c', ['T1-C'], true);
  for (const [id, cards, terminal] of goals) addGoal(root, id, cards, terminal);
  const r = await lane(root, 'S1', 'agree', (own as { item?: string }).item ?? 'T1-A');
  assert.equal(r.status, 0, r.stderr);
  return { prompt: readFileSync(path.join(root, 'prompt.txt'), 'utf8'), member: readFileSync(path.join(root, 'specs', 'tasks', 'T1-A.md'), 'utf8') };
}
test('agree with no other lane running says so in place of the running cards', async () => {
  const { prompt, member } = await agreePrompt([]);
  assert.equal(prompt, [QUESTION, '== member T1-A ==', member, NO_LANE, REPLY].join('\n'));
});
test('agree names each running card with no card file and says its scope is unknown, and does not say no lane runs', async () => {
  const { prompt, member } = await agreePrompt([claim('T9-NONE', { at: NOW })], [['g-x', ['T9-GONE']]]);
  assert.equal(prompt, [QUESTION, '== member T1-A ==', member, '== running T9-NONE ==', UNKNOWN('T9-NONE'), '== running T9-GONE ==', UNKNOWN('T9-GONE'), REPLY].join('\n'));
});
// T0-ORCH-AGREE-EMPTY-GOAL (issue 1139): an open goal no live claim binds and that lists no card is named after the running cards with an unknown scope.
const EMPTY = (id: string) => [`== running goal ${id} ==`, `Goal ${id} lists no card, so its scope is unknown.`];
test('agree names an open goal with no card and says its scope is unknown, and does not say no lane runs', async () => {
  const { prompt, member } = await agreePrompt([], [['g-planning', []]]);
  assert.equal(prompt, [QUESTION, '== member T1-A ==', member, ...EMPTY('g-planning'), REPLY].join('\n'));
});
test('agree names an empty unbound goal after the running cards, and no bound or terminal goal', async () => {
  const { prompt } = await agreePrompt([runningB()], [['g-b', []], ['g-x', ['T9-GONE']], ['g-planning', []], ['g-done', [], true]]); // g-c is terminal here
  const lines = prompt.split('\n');
  assert.deepEqual(lines.filter((l) => l.startsWith('== ') || l.endsWith('so its scope is unknown.') || l.startsWith('No other lane')), ['== member T1-A ==', '== running T1-B ==', '== running T9-GONE ==', UNKNOWN('T9-GONE'), ...EMPTY('g-planning')]);
  assert.equal(lines.at(-1), REPLY);
});
test('agree names no running group member bound to a terminal goal', async () => {
  const { prompt } = await agreePrompt([claim('group:T1-B+T1-C', { at: NOW, cards: ['T1-B', 'T1-C'], goals: { 'T1-C': 'g-c' } })]); // g-c is terminal here
  assert.deepEqual(prompt.split('\n').filter((l) => l.startsWith('== ')), ['== member T1-A ==', '== running T1-B ==']);
});
test('agree adds no text for a member with no card file', async () => {
  const { prompt, member } = await agreePrompt([], [], { item: 'group:T1-A+T9-X', cards: ['T1-A', 'T9-X'] });
  assert.equal(prompt, [QUESTION, '== member T1-A ==', member, NO_LANE, REPLY].join('\n'));
});
test('disagree', async () => {
  const item = 'group:T1-A+T1-D';
  const [root, t0] = [agreeRoot('disagree', { claims: [claim('T1-B', { at: NOW }), mine({ item, cards: ['T1-A', 'T1-D'] })] }), new Date().toISOString()];
  const r = await lane(root, 'S1', 'agree', item);
  assert.equal(r.status, 2, r.stderr);
  const l = ledgerOf(root);
  const at = within(t0, l.verdicts[0]?.at);
  const verdict = { item, generation: 1, verdict: 'disagree', reason: 'same design', by: 'S1', at };
  const holds = ['T1-A', 'T1-D'].map((card) => ({ card, item, reason: 'same design', by: 'S1', at }));
  assert.deepEqual([r.status, r.stderr, JSON.parse(r.stdout || '{}'), l.verdicts, l.holds, l.claims.at(-1)!.ended], [2, '', verdict, [verdict], [HELD, ...holds], { at, by: 'S1', cause: 'disagree', reason: 'same design' }]);
});
// T0-ORCH-AGREE-DEPS-STATE acceptance 1: after the question, the prompt says readiness is not asked and lists each depends_on card with its registry status.
test('agree lists the depends_on cards of the members with their registry status', async () => {
  const item = 'group:T1-A+T1-G';
  const root = agreeRoot('agree', { claims: [mine({ item, cards: ['T1-A', 'T1-G'] })] });
  for (const [dir, id, deps] of [['tasks', 'T1-G', ['T1-M', 'T1-E', 'T9-NONE']], ['archive/tasks', 'T1-M', undefined]] as const) {
    mkdirSync(path.join(root, 'specs', dir), { recursive: true });
    const text = renderCard({ id, title: id, allowPaths: [`src/${id.toLowerCase()}.ts`], dodCommand: 'npm test', acceptance: ['1. holds. [dod arm 1]'], dependsOn: deps && [...deps], deliverable: id });
    writeFileSync(path.join(root, 'specs', dir, `${id}.md`), deps ? text : text.replace('status: todo', 'status: merged'));
  }
  const r = await lane(root, 'S1', 'agree', item);
  assert.equal(r.status, 0, r.stderr);
  const lines = [QUESTION, 'Claim admission checked dependency readiness, so readiness is not part of this question; each depends_on card of a member follows with its current card registry status.',
    'T1-G depends_on T1-M: merged', 'T1-G depends_on T1-E: todo', 'T1-G depends_on T9-NONE: not in the card registry'];
  assert.deepEqual(readFileSync(path.join(root, 'prompt.txt'), 'utf8').split('\n').slice(0, 5), lines);
});
/** Refusal rows on the live claims of T1-B by S2 and T1-A by S1; the state directory stays as it was, and only rows as S1 with a command write prompt.txt. */
const agreeRows: [mode: string, session: string, name: string, command?: string[], defaultSession?: string][] = [['exit3', 'S1', 'agreement command exited 3'], ['none', 'S1', 'no verdict line'], ['malformed', 'S1', 'malformed verdict'],
  ['blank', 'S1', 'malformed verdict'], ['linger', 'S1', 'agreement timed out'], ['agree', 'S2', 'claim'], ['agree', '', 'claim'], ['agree', '', 'claim', undefined, ' \n'], ['agree', 'S1', 'orch.agree.command is empty and --verdict is missing', []]];
for (const [mode, session, name, command, defaultSession] of agreeRows) {
  test(`agree ${mode} as ${session || 'no session'}${command ? ' with an empty command' : ''}${defaultSession ? ' and a blank session-default' : ''} refuses ${name}`, async () => {
    if (mode === 'linger') return timesOut('linger');
    const root = agreeRoot(mode, { claims: [claim('T1-B', { at: NOW }), mine()] }, command);
    if (defaultSession) writeFileSync(path.join(root, '.aidlc', 'session-default'), defaultSession);
    const state = snapshot(path.join(root, '.aidlc')); // no session variable and no session-default: no default session is created
    await refused(root, session, ['agree', 'T1-A'], name);
    assert.deepEqual(snapshot(path.join(root, '.aidlc')), state);
    if (session !== 'S1' || command) assert.equal(existsSync(path.join(root, 'prompt.txt')), false);
  });
}
test('agree as the default session of the state directory', async () => {
  const root = agreeRoot('agree', { claims: [mine({ session: 'default-s1' })] });
  writeFileSync(path.join(root, '.aidlc', 'session-default'), 'default-s1\n');
  assert.deepEqual(await lane(root, '', 'agree', 'T1-A').then((r) => [r.status, JSON.parse(r.stdout || '{}').by]), [0, 'default-s1']);
});
/** Section Run rows: swap.json replaces the ledger while the stub runs; the ledger file ends equal to it. */
const STORED = { item: 'T1-A', generation: 1, verdict: 'disagree', reason: 'same design', by: 'S1', at: AT };
const swapRows: [name: string, swap: object, status: number, stderr: string, stdout: unknown][] = [['expired during the run', { claims: [mine({ at: AT })] }, 1, 'aidlc: live\n', ''],
  ['generation replaced', { claims: [mine({ ended: { at: AT, by: 'S1', cause: 'release' } }), mine({ generation: 2 })] }, 1, 'aidlc: generation\n', ''],
  ['recorded by another process', { claims: [mine({ ended: { at: AT, by: 'S1', cause: 'disagree', reason: 'same design' } })], verdicts: [STORED], holds: [{ ...HELD, card: 'T1-A', item: 'T1-A', reason: 'same design' }] }, 2, '', STORED]];
for (const [name, swap, status, stderr, stdout] of swapRows) {
  test(`agree after a ledger swap: ${name}`, async () => {
    const root = agreeRoot('swap', { claims: [mine()] });
    const bytes = JSON.stringify(OrchLedger.parse(swap));
    writeFileSync(path.join(root, 'swap.json'), bytes);
    const r = await lane(root, 'S1', 'agree', 'T1-A');
    assert.deepEqual([r.status, r.stderr, stdout === '' ? r.stdout : JSON.parse(r.stdout || '{}'), readFileSync(ledgerFile(root), 'utf8')], [status, stderr, stdout, bytes]);
  });
}

// T1-ORCH-AGREE-2: a timeout ends the command tree, a stored verdict replays, and an empty command takes --verdict and --reason.
const alive = (pid: number) => { try { return process.kill(pid, 0); } catch { return false; } };
const notedPids = (root: string) => ((f) => (existsSync(f) ? readFileSync(f, 'utf8').match(/^\d+(?=\n)/gm) ?? [] : []))(path.join(root, 'pids.txt')).map(Number);
/** For each of `pids`, whether it was dead in a look that ended by `until`, a time of `performance.now()`. */
async function deadBy(pids: number[], until: number): Promise<boolean[]> {
  for (;; await new Promise((r) => setTimeout(r, 100))) {
    const [dead, inTime] = [pids.map((pid) => !alive(pid)), performance.now() <= until];
    if (!inTime || dead.every(Boolean)) return dead.map((d) => d && inTime);
  }
}
/** `orch.agree.timeoutMs` runs from the spawn of the stub, so on a loaded machine it can end the stub before its part. Every attempt must refuse and
 * write nothing; when its stub did not note both pids, the next attempt has a longer time. Both processes of `hang` are dead within 5 s of the refusal. */
async function timesOut(mode: 'linger' | 'hang'): Promise<void> {
  const [roots, errors]: [string[], unknown[]] = [[], []];
  try {
    let [pids, until]: [number[], number] = [[], 0];
    for (const timeoutMs of [1000, 5000, 25000]) {
      if (pids.length === 2) break;
      const root = agreeRoot(mode, { claims: [claim('T1-B', { at: NOW }), mine()] }, undefined, timeoutMs, roots);
      const [state, before] = [snapshot(path.join(root, '.aidlc')), readFileSync(ledgerFile(root))];
      const r = await lane(root, 'S1', 'agree', 'T1-A');
      until = performance.now() + 5000; // before any read, so that a slow read does not move it
      assert.deepEqual([r.status, r.stderr, readFileSync(ledgerFile(root))], [1, 'aidlc: agreement timed out\n', before]);
      pids = notedPids(root);
      assert.deepEqual(snapshot(path.join(root, '.aidlc')), state);
    }
    assert.equal(pids.length, 2, `the ${mode} stub did not note both pids within 25000 ms: the start failed, not the timeout`);
    if (mode === 'hang') assert.deepEqual(await deadBy(pids, until), [true, true], 'the stub and its child were not both seen dead within 5 s of the refusal');
  } catch (error) { errors.push(error); }
  for (const root of roots) { // a child that was not noted ends too; a failed removal does not keep the other files
    try { rmSync(path.join(root, 'agree-stub.cjs'), { force: true, maxRetries: 3 }); } catch (error) { errors.push(error); }
  }
  await deadBy(roots.flatMap(notedPids), performance.now() + 5000);
  if (errors.length > 0) throw errors.length === 1 ? errors[0] : new AggregateError(errors, errors.join('\n'));
}
test('timeout', () => timesOut('hang'));
const VERDICT_A = { item: 'T1-A', generation: 1, verdict: 'agree', reason: 'disjoint', by: 'S1', at: AT };
const VERDICT_B = { item: 'T1-B', generation: 1, verdict: 'disagree', reason: 'same design', by: 'S1', at: AT };
for (const [item, status, stored] of [['T1-A', 0, VERDICT_A], ['T1-B', 2, VERDICT_B]] as const) {
  test(`agree of ${item} by S2 replays the stored verdict and exits ${status}`, async () => {
    const root = agreeRoot('agree', { claims: [mine(), mine({ item: 'T1-B', cards: ['T1-B'], ended: { at: AT, by: 'S1', cause: 'disagree', reason: 'same design' } })], verdicts: [VERDICT_A, VERDICT_B] });
    const before = readFileSync(ledgerFile(root));
    const r = await lane(root, 'S2', 'agree', item);
    assert.deepEqual([r.status, r.stderr, JSON.parse(r.stdout || '{}'), existsSync(path.join(root, 'prompt.txt')), readFileSync(ledgerFile(root))], [status, '', stored, false, before]);
  });
}
test('replay is per generation', async () => {
  const root = agreeRoot('agree', { claims: [mine({ ended: { at: AT, by: 'S1', cause: 'release' } }), mine({ generation: 2 })], verdicts: [VERDICT_A] });
  const r = await lane(root, 'S1', 'agree', 'T1-A');
  assert.deepEqual([r.status, r.stderr, JSON.parse(r.stdout || '{}').generation, ledgerOf(root).verdicts.map((v) => v.generation), existsSync(path.join(root, 'prompt.txt'))], [0, '', 2, [1, 2], true]);
});
test('manual verdict', async () => {
  const root = agreeRoot('agree', { claims: [claim('T1-B', { at: NOW }), mine(), mine({ item: 'T1-D', cards: ['T1-D'] })] }, []);
  const a = await lane(root, 'S1', 'agree', 'T1-A', '--verdict', 'agree', '--reason', 'owner ran Codex');
  const d = await lane(root, 'S1', 'agree', 'T1-D', '--verdict', 'disagree', '--reason', 'same design');
  const l = ledgerOf(root);
  assert.deepEqual([a.status, a.stderr, d.status, d.stderr, l.verdicts.map((v) => [v.item, v.verdict, v.reason, v.by]), l.holds.map((h) => [h.card, h.reason]), l.claims.at(-1)!.ended?.cause],
    [0, '', 2, '', [['T1-A', 'agree', 'owner ran Codex', 'S1'], ['T1-D', 'disagree', 'same design', 'S1']], [['T1-H', 'owner hold'], ['T1-D', 'same design']], 'disagree']);
});
const manualRows: [name: string, command: string[] | undefined, argv: string[]][] = [['orch.agree.command is set and --verdict is given', undefined, ['--verdict', 'agree', '--reason', 'x']],
  ['orch.agree.command is empty and --verdict is missing', [], ['--reason', 'x']], ['orch.agree.command is empty and --reason has no text', [], ['--verdict', 'agree', '--reason', '  ']]];
for (const [name, command, argv] of manualRows) {
  for (const session of ['S1', '']) test(`agree as ${session || 'no session'} refuses ${name}`, async () => {
    const root = agreeRoot('agree', { claims: [claim('T1-B', { at: NOW }), mine()] }, command);
    const state = snapshot(path.join(root, '.aidlc')); // no session-default: none is created
    await refused(root, session, ['agree', 'T1-A', ...argv], name);
    assert.deepEqual(snapshot(path.join(root, '.aidlc')), state);
  });
}
test('repository config', () => {
  const agree = (...file: string[]) => ProjectConfig.parse(JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', ...file), 'utf8'))).orch.agree;
  const codex = ['codex', 'exec', '-m', 'gpt-6.3-astra', '-c', 'model_reasoning_effort=medium', '--sandbox', 'read-only', '-'];
  assert.deepEqual([agree('aidlc.config.json'), agree('templates', 'aidlc.config.json').command], [{ command: codex, timeoutMs: 1_200_000 }, []]);
});

// T0-ORCH-AGREE-METRICS (issue 1145): `aidlc orch agree ITEM --metrics` writes one JSON line of counts to standard error before it runs orch.agree.command.
const NON_ASCII = 'Non-ASCII: café, 字, 🙂';
/** `agree --metrics` by S1 beside the claims `others` and the open goals `goals` (g-c terminal), with NON_ASCII added to T1-A; the root, the run, the captured prompt and its UTF-8 bytes. */
async function metered(others: object[], goals: [id: string, cards: string[]][] = [], own: object = {}, mode = 'agree') {
  const root = agreeRoot(mode, { claims: [...others, mine(own)] });
  appendFileSync(path.join(root, 'specs', 'tasks', 'T1-A.md'), `${NON_ASCII}\n`);
  addGoal(root, 'g-c', ['T1-C'], true);
  for (const [id, cards] of goals) addGoal(root, id, cards);
  const r = await lane(root, 'S1', 'agree', (own as { item?: string }).item ?? 'T1-A', '--metrics');
  const prompt = existsSync(path.join(root, 'prompt.txt')) ? readFileSync(path.join(root, 'prompt.txt'), 'utf8') : '';
  return { root, r, prompt, bytes: Buffer.byteLength(prompt) };
}
const METRICS = (otherLanes: number, memberCards: number, promptBytes: number) => `${JSON.stringify({ otherLanes, memberCards, promptBytes })}\n`;
test('agree --metrics: solo, grouped, bound and empty-goal attempts each write one line of counts, the size in UTF-8 bytes of the prompt sent', async () => {
  const rows: [others: object[], goals: [string, string[]][], own: object, otherLanes: number, memberCards: number][] = [[[], [], {}, 0, 1],
    [[claim('group:T1-B+T1-E', { at: NOW, cards: ['T1-B', 'T1-E'] })], [], { item: 'group:T1-A+T1-D', cards: ['T1-A', 'T1-D'] }, 1, 2], [[runningB()], [['g-b', ['T1-B']]], {}, 1, 1],
    [[], [['g-planning', []]], {}, 1, 1], [[runningB(), claim('T9-NONE', { at: NOW })], [['g-b', ['T1-B']], ['g-x', ['T9-GONE']], ['g-planning', []]], {}, 4, 1]];
  for (const [others, goals, own, otherLanes, memberCards] of rows) {
    const { r, prompt, bytes } = await metered(others, goals, own);
    assert.deepEqual([r.status, r.stderr, prompt.includes(NON_ASCII), bytes > prompt.length], [0, METRICS(otherLanes, memberCards, bytes), true, true]);
  }
});
// T0-ORCH-AGREE-OWN-GOAL: a member is no running card, and an open goal with only members is no other lane. Each row: the claims before `mine(own)`, the open goals, `own`, the running cards or the lines after the members, and `otherLanes`.
const PAIR = { item: 'group:T1-A+T1-E', cards: ['T1-A', 'T1-E'] };
const ownRows: [name: string, others: object[], goals: [string, string[]][], own: object, rest: string[], otherLanes: number][] = [
  ['an open goal with only the member', [], [['g-own', ['T1-A']]], {}, [NO_LANE], 0],
  ['the re-admitted goal that an earlier claim of the item binds', [claim('T1-A', { session: 'S1', goals: { 'T1-A': 'g-own' } })], [['g-own', ['T1-A']]], { generation: 2 }, [NO_LANE], 0],
  ['an empty open goal beside it', [], [['g-own', ['T1-A']], ['g-planning', []]], {}, EMPTY('g-planning'), 1],
  ['an open goal with the member and another card', [], [['g-own', ['T1-A', 'T1-E']]], {}, ['T1-E'], 1],
  ['the same goal when the claim of the item binds it', [], [['g-own', ['T1-A', 'T1-E']]], { goals: { 'T1-A': 'g-own' } }, [NO_LANE], 0],
  ['one open goal for each member of a group', [], [['g-1', ['T1-A']], ['g-2', ['T1-E']]], PAIR, [NO_LANE], 0],
  ['another live claim with the member and another running card', [claim('group:T1-A+T1-B', { cards: ['T1-A', 'T1-B'], goals: { 'T1-A': 'g-own', 'T1-B': 'g-b' } })], [['g-own', ['T1-A']], ['g-b', ['T1-B']]], {}, ['T1-B'], 1],
  ['another live claim with only a member, which does not say that no lane runs', [claim('T1-E', { at: NOW })], [], PAIR, [], 1],
];
for (const [name, others, goals, own, rest, otherLanes] of ownRows) {
  test(`agree lists no member as a running card: ${name}`, async () => {
    const { root, r, prompt, bytes } = await metered(others, goals, own);
    const members = (own as { cards?: string[] }).cards ?? ['T1-A'];
    const card = (kind: string, id: string) => [`== ${kind} ${id} ==`, readFileSync(path.join(root, 'specs', 'tasks', `${id}.md`), 'utf8')];
    const want = [QUESTION, ...members.flatMap((id) => card('member', id)), ...rest.flatMap((x) => (x.startsWith('T1-') ? card('running', x) : [x])), REPLY].join('\n');
    assert.deepEqual([r.status, r.stderr, prompt], [0, METRICS(otherLanes, members.length, bytes), want]);
  });
}
test('agree --metrics: a stored replay, a manual verdict and a refused claim write no line; a command that fails after dispatch writes one', async () => {
  const replay = await lane(agreeRoot('agree', { claims: [mine()], verdicts: [VERDICT_A] }), 'S2', 'agree', 'T1-A', '--metrics');
  const manual = await lane(agreeRoot('agree', { claims: [mine()] }, []), 'S1', 'agree', 'T1-A', '--verdict', 'agree', '--reason', 'x', '--metrics');
  const refused = await lane(agreeRoot('agree', { claims: [mine()] }), 'S2', 'agree', 'T1-A', '--metrics');
  const failed = await metered([], [], {}, 'exit3');
  assert.deepEqual([replay, manual, refused, failed.r].map((r) => [r.status, r.stderr]), [[0, ''], [0, ''], [1, 'aidlc: claim\n'], [1, `${METRICS(0, 1, failed.bytes)}aidlc: agreement command exited 3\n`]]);
});

// T0-DONE-GOAL-TERMINAL (acceptance 1, R1): a goal in DONE is terminal for orch, claim and bind, whatever its `terminal` field holds.
/** Merged T1-A, the DONE goal g-d with `terminal` false that lists it, the claim of T1-A by S2 bound to g-d, and T1-E on the path of T1-A. */
function doneLane(): string {
  const root = fixture({ cards: [{ id: 'T1-A', merged: true }, { id: 'T1-E' }], ledger: { claims: [claim('T1-A', { goals: { 'T1-A': 'g-d' } })] } });
  ((f) => writeFileSync(f, readFileSync(f, 'utf8').replaceAll('src/t1-e.ts', 'src/t1-a.ts')))(path.join(root, 'specs', 'tasks', 'T1-E.md'));
  new GoalStore(statePathsFromRoot(path.join(root, '.aidlc'))).updateGoal('g-d', () => makeGoal('g-d', { state: 'DONE', terminal: false, cards: ['T1-A'] }));
  return root;
}
test('orch counts no running lane for a claim bound to a DONE goal with terminal false and dispatches a card on its paths', async () => {
  const d = await orch(doneLane(), 0);
  assert.deepEqual({ kind: d.kind, lanes: d.lanes, item: d.items.map((i) => i.id) }, { kind: 'dispatch', lanes: { target: 5, running: 0, free: 5 }, item: ['T1-E'] });
});
test('claim admits a card on the paths of a claim bound to a DONE goal with terminal false', async () => {
  const root = doneLane();
  const r = await lane(root, 'S1', 'claim', 'T1-E');
  assert.deepEqual([r.status, r.stderr, claims(root).at(-1)?.item], [0, '', 'T1-E']);
});
test('bind to a DONE goal with terminal false refuses terminal', () => refused(doneLane(), 'S2', ['bind', 'T1-A', '--card', 'T1-A', '--goal', 'g-d', '--generation', '1'], 'terminal'));

test('T0-REVIEWER-ENV-NAMES acceptance 4: orch.agree.command starts without the variables a reviewer does not get, and with its login [R4]', async () => {
  const root = agreeRoot('agree', { claims: [mine()] }, [process.execPath, '-e', `process.stdout.write(JSON.stringify({ verdict: 'agree', reason: ['GITHUB_TOKEN', 'MIRROR', 'OPENAI_API_KEY', 'AZURE_CLIENT_SECRET', 'PLAIN'].filter((k) => process.env[k]?.includes('made-up')).join() }))`]);
  const r = await runCliInProcess(['orch', 'agree', 'T1-A'], { cwd: root, env: { ...laneEnv('S1'), GITHUB_TOKEN: 'made-up', MIRROR: 'https://u:made-up@host/', OPENAI_API_KEY: 'made-up', CLAUDE_CODE_USE_FOUNDRY: '1', AZURE_CLIENT_SECRET: 'made-up', PLAIN: 'made-up' } });
  assert.deepEqual([r.status, JSON.parse(r.stdout || '{}').reason], [0, 'OPENAI_API_KEY,AZURE_CLIENT_SECRET,PLAIN'], r.stderr);
});

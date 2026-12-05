import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { makeGoal, tmpDir } from '../infra/helpers.ts';
import { renderCard } from '../../src/artifacts/card.ts';
import { OrchDirective, OrchLedger } from '../../src/core/types.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { statePathsFromRoot } from '../../src/state/paths.ts';
import { setLockObserverForTests } from '../../src/state/store.ts';

// T1-ORCH-CLI: `aidlc orch` prints one OrchDirective of the lanes, items and holds, and writes no file (R1 to R8).

const AT = '2026-12-05T06:00:00.000Z';
/** The CLI reads the real clock, so an unbound claim lives only when its time is the time of the test. */
const NOW = new Date().toISOString();
const claim = (item: string, extra: object = {}) => ({ item, cards: [item], session: 'S2', at: AT, generation: 1, ...extra });

interface Setup { cards: { id: string; dependsOn?: string[]; merged?: true }[]; goals?: { id: string; terminal?: boolean; cards?: string[] }[]; ledger?: object }

/** A canonical root with no git and no config: cards, goal records and the ledger under `.aidlc/`. */
function fixture(s: Setup): string {
  const root = tmpDir('aidlc-orch-cli-');
  for (const c of s.cards) {
    const dir = path.join(root, 'specs', c.merged ? 'archive/tasks' : 'tasks');
    mkdirSync(dir, { recursive: true });
    const text = renderCard({ id: c.id, title: c.id, allowPaths: [`src/${c.id.toLowerCase()}.ts`], dodCommand: 'npm test', acceptance: ['1. holds. [dod arm 1]'], dependsOn: c.dependsOn, deliverable: c.id });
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

/** `aidlc orch` with `os.cpus` scripted to `busy` percent, no session variable, and the checks of acceptance 2. */
async function orch(root: string, busy: number): Promise<OrchDirective> {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^aidlc_|^claude_code_session_id$/i.test(k)));
  const readings = [{ user: 0, nice: 0, sys: 0, idle: 0, irq: 0 }, { user: busy, nice: 0, sys: 0, idle: 100 - busy, irq: 0 }];
  const saved = os.cpus;
  let n = 0;
  os.cpus = () => [{ model: 'cpu', speed: 1, times: readings[Math.min(n++, 1)]! }];
  const before = snapshot(root);
  let r: Awaited<ReturnType<typeof runCliInProcess>>;
  try {
    r = await runCliInProcess(['orch'], { cwd: root, env });
  } finally {
    os.cpus = saved;
  }
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(snapshot(root), before);
  assert.equal(existsSync(path.join(root, '.aidlc', 'session-default')), false);
  return OrchDirective.parse(JSON.parse(r.stdout));
}

test('dispatch: the ready cards are items, a held card and an unmet dependency are not, and the holds are copied', async () => {
  const hold = { card: 'T1-H', item: 'T1-H', reason: 'owner hold', by: 'S1', at: AT };
  const root = fixture({ cards: [{ id: 'T1-A' }, { id: 'T1-B', dependsOn: ['T0-M'] }, { id: 'T0-M', merged: true }, { id: 'T1-D', dependsOn: ['T1-A'] }, { id: 'T1-H' }], ledger: { holds: [hold] } });
  const d = await orch(root, 50);
  assert.deepEqual({ kind: d.kind, cpuBusy: d.cpuBusy, lanes: d.lanes, holds: d.holds }, { kind: 'dispatch', cpuBusy: 50, lanes: { target: 4, running: 0, free: 4 }, holds: [hold] });
  assert.deepEqual(d.items, ['T1-A', 'T1-B'].map((id) => ({ id, kind: 'card', cards: [id], model: 'claude-opus-5-5', effort: 'medium' })));
});

const cases: { name: string; setup: Setup; want: Partial<OrchDirective> & { item?: string[] } }[] = [
  { name: 'wait: five unbound live claims fill the five lanes', setup: { cards: [{ id: 'T1-Q' }], ledger: { claims: ['T1-1', 'T1-2', 'T1-3', 'T1-4', 'T1-5'].map((id) => claim(id, { at: NOW })) } }, want: { kind: 'wait', lanes: { target: 5, running: 5, free: 0 }, items: [] } },
  { name: 'idle: no ready card leaves the five lanes free', setup: { cards: [{ id: 'T1-W', dependsOn: ['T1-V'] }] }, want: { kind: 'idle', lanes: { target: 5, running: 0, free: 5 }, items: [] } },
  {
    name: 'goal statuses: a claim bound to a terminal goal ends, one bound to a missing or open goal runs',
    setup: { cards: [{ id: 'T1-X' }, { id: 'T1-Y' }, { id: 'T1-Z' }], goals: [{ id: 'g-done', terminal: true }, { id: 'g-open', cards: ['T1-Z'] }], ledger: { claims: [claim('T1-X', { goals: { 'T1-X': 'g-done' } }), claim('T1-Y', { goals: { 'T1-Y': 'g-missing' } }), claim('T1-Z', { goals: { 'T1-Z': 'g-open' } })] } },
    want: { kind: 'dispatch', lanes: { target: 5, running: 2, free: 3 }, item: ['T1-X'] },
  },
];
for (const c of cases) {
  test(c.name, async () => {
    const d = await orch(fixture(c.setup), 0);
    assert.deepEqual({ kind: d.kind, lanes: d.lanes, ...(c.want.item ? { item: d.items.map((i) => i.id) } : { items: d.items }) }, c.want);
  });
}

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
for (const [item, name] of [['T1-D', 'ready'], ['T1-H', 'ready'], ['T1-E', 'disjoint'], ['T1-F', 'disjoint']] as const) {
  test(`claim ${item} refuses ${name}`, () => refused(base(), 'S1', ['claim', item], name));
}
test('claim of a group item records its members', async () => {
  const root = base();
  for (const id of ['T1-G1', 'T1-G2']) writeFileSync(path.join(root, 'specs', 'tasks', `${id}.md`), renderCard({ id, title: id, allowPaths: [`src/grp/${id}.ts`], dodCommand: 'npm test', acceptance: ['1. holds. [dod arm 1]'], diagnosis: { root_cause: 'bug' }, deliverable: id }));
  assert.deepEqual(await lane(root, 'S1', 'claim', 'group:T1-G1+T1-G2').then((r) => [r.status, JSON.parse(r.stdout || '{}').cards]), [0, ['T1-G1', 'T1-G2']]);
});
test('claim reads goals in the section', () => ((root) => refused(root, 'S1', ['claim', 'T1-A'], 'ready', () => addGoal(root, 'g-late')))(base()));
test('two claim processes', async () => {
  const root = base();
  const kids = ['S1', 'S3'].map((s) => ({ s, child: spawn(process.execPath, [path.join(import.meta.dirname, '..', '..', 'bin', 'aidlc.js'), 'orch', 'claim', 'T1-A'], { cwd: root, env: laneEnv(s), windowsHide: true }), err: '', code: null as number | null }));
  try {
    const ends = await Promise.all(kids.map((k) => new Promise<typeof k>((resolve) => (k.child.stderr.on('data', (d) => (k.err += d)), k.child.on('close', (code) => resolve(Object.assign(k, { code })))))));
    const [won, lost] = [ends.find((e) => e.code === 0), ends.find((e) => e.code === 1)];
    assert.ok(won && lost && /^aidlc: ready$/m.test(lost.err), JSON.stringify(ends.map(({ s, code, err }) => ({ s, code, err }))));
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

// T1-ORCH-AGREE: `orch agree` runs orch.agree.command on the item prompt, records its verdict, and exits 0 for agree and 2 for disagree.
const QUESTION = 'Can this work item start now beside the running lanes without a conflict of intent or design? Reply on the last line only.';
const AGREE_LINE = '{"verdict":"agree","reason":"disjoint"}';
/** Section Test cases: reads stdin to its end into prompt.txt, then prints the lines of its mode; `swap` first copies swap.json over the ledger. */
const STUB = `const fs = require('node:fs'), p = require('node:path'); let input = '';
process.stdin.on('data', (d) => (input += d)).on('end', () => {
  fs.writeFileSync(p.join(__dirname, 'prompt.txt'), input);
  const [mode, ledger] = process.argv.slice(2);
  if (mode === 'swap') fs.copyFileSync(p.join(__dirname, 'swap.json'), ledger);
  if (mode === 'linger') require('node:child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 2500)'], { stdio: ['ignore', 'inherit', 'ignore'], detached: true, windowsHide: true }).unref(); // holds stdout past the timeout, ends itself
  const lines = { agree: ['thinking', ${JSON.stringify(AGREE_LINE)}], disagree: ['{"verdict":"disagree","reason":"same design"}'], exit3: [${JSON.stringify(AGREE_LINE)}], none: ['thinking'],
    malformed: ['{"verdict":"maybe","reason":"x"}'], blank: ['{"verdict":"agree","reason":" "}'], swap: [${JSON.stringify(AGREE_LINE)}], linger: [${JSON.stringify(AGREE_LINE)}] }[mode];
  process.stdout.write(lines.join('\\n') + '\\n'); process.exitCode = mode === 'exit3' ? 3 : 0; });\n`;
/** `base(ledger)` with the stub and a config that runs it in `mode` with timeoutMs 30000 (1000 for `linger`); `command` replaces the stub argv. */
function agreeRoot(mode: string, ledger: object, command?: string[]): string {
  const root = base(ledger);
  writeFileSync(path.join(root, 'agree-stub.cjs'), STUB);
  const argv = command ?? [process.execPath, path.join(root, 'agree-stub.cjs'), mode, ...(mode === 'swap' ? [ledgerFile(root)] : [])];
  writeFileSync(path.join(root, 'aidlc.config.json'), JSON.stringify({ orch: { agree: { command: argv, timeoutMs: mode === 'linger' ? 1000 : 30000 } } }));
  return root;
}
const runningB = () => claim('T1-B', { at: NOW, goals: { 'T1-B': 'g-b' } }); // bound to the open goal g-b, so g-b adds no running card
test('agree', async () => {
  const root = agreeRoot('agree', { claims: [runningB(), claim('T9-NONE', { at: NOW }), mine()] }); // T9-NONE is in no registry: no text
  addGoal(root, 'g-b', ['T1-B']);
  const [before, t0] = [ledgerOf(root), new Date().toISOString()];
  const { r, seen } = await observed(root, 'S1', ['agree', 'T1-A']);
  assert.equal(r.status, 0, r.stderr);
  const l = ledgerOf(root);
  const want = { item: 'T1-A', generation: 1, verdict: 'agree', reason: 'disjoint', by: 'S1', at: within(t0, l.verdicts[0]?.at) };
  assert.deepEqual([r.status, r.stderr, JSON.parse(r.stdout || '{}'), l.verdicts, l.holds, l.claims, seen], [0, '', want, [want], before.holds, before.claims, [[true, 0]]]);
  const text = (id: string) => readFileSync(path.join(root, 'specs', 'tasks', `${id}.md`), 'utf8');
  const prompt = [QUESTION, '== member T1-A ==', text('T1-A'), '== running T1-B ==', text('T1-B'), '== running T1-C ==', text('T1-C'), '{"verdict":"agree"|"disagree","reason":TEXT}'];
  assert.equal(readFileSync(path.join(root, 'prompt.txt'), 'utf8'), prompt.join('\n'));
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
/** Refusal rows on the live claims of T1-B by S2 and T1-A by S1; the state directory stays as it was, and only rows as S1 with a command write prompt.txt. */
const agreeRows: [mode: string, session: string, name: string, command?: string[], defaultSession?: string][] = [['exit3', 'S1', 'agreement command exited 3'], ['none', 'S1', 'no verdict line'], ['malformed', 'S1', 'malformed verdict'],
  ['blank', 'S1', 'malformed verdict'], ['linger', 'S1', 'agreement command timed out'], ['agree', 'S2', 'claim'], ['agree', '', 'claim'], ['agree', '', 'claim', undefined, ' \n'], ['agree', 'S1', 'orch.agree.command is empty', []]];
for (const [mode, session, name, command, defaultSession] of agreeRows) {
  test(`agree ${mode} as ${session || 'no session'}${command ? ' with an empty command' : ''}${defaultSession ? ' and a blank session-default' : ''} refuses ${name}`, async () => {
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

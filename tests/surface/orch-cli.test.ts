import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { makeGoal, tmpDir } from '../infra/helpers.ts';
import { renderCard } from '../../src/artifacts/card.ts';
import { OrchDirective, OrchLedger } from '../../src/core/types.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { statePathsFromRoot } from '../../src/state/paths.ts';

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

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleCpuBusy, type CpuTimes } from '../../src/probes/cpu.ts';

const cpu = (t: Partial<CpuTimes>): { times: CpuTimes } => ({ times: { user: 0, nice: 0, sys: 0, idle: 0, irq: 0, ...t } });

/** A reader that returns the readings in order and a wait that settles one turn later, all writing to one trace. */
function scripted(readings: { times: CpuTimes }[][]) {
  const trace: string[] = [];
  let next = 0;
  return {
    trace,
    read: () => { trace.push('read'); return readings[next++]!; },
    wait: async (ms: number) => { trace.push(`wait ${ms}`); await Promise.resolve(); trace.push('waited'); },
  };
}

describe('sampleCpuBusy: busy percentage from two readings (T1-ORCH-LANES R3-R7)', () => {
  const rows: [name: string, first: { times: CpuTimes }[], second: { times: CpuTimes }[], busy: number][] = [
    ['(a) two CPUs, idle 600 and 900 of 1000 each', [cpu({}), cpu({})], [cpu({ user: 400, idle: 600 }), cpu({ sys: 100, idle: 900 })], 25],
    ['(b) nice and irq count as busy, idle not', [cpu({})], [cpu({ nice: 100, irq: 200, idle: 100 })], 75],
    ['(c) two CPUs, then one', [cpu({}), cpu({})], [cpu({ idle: 100 })], 100],
    ['(d) the same reading twice', [cpu({ user: 50, idle: 50 })], [cpu({ user: 50, idle: 50 })], 100],
    ['(e) every time lower in the second reading', [cpu({ user: 50, nice: 50, sys: 50, idle: 50, irq: 50 })], [cpu({ user: 10, nice: 10, sys: 10, idle: 10, irq: 10 })], 100],
    ['(f) user -100 and idle 200 clamps to 0', [cpu({ user: 500 })], [cpu({ user: 400, idle: 200 })], 0],
    ['(g) only idle grows', [cpu({ idle: 10 })], [cpu({ idle: 110 })], 0],
    ['(h) idle unchanged, user grows', [cpu({ idle: 10 })], [cpu({ idle: 10, user: 100 })], 100],
    ['(i) an empty list twice', [], [], 100],
    ['(m) idle falls while the total grows clamps to 100', [cpu({ idle: 100 })], [cpu({ user: 100, idle: 50 })], 100],
  ];
  for (const [name, first, second, busy] of rows) {
    test(`${name}: ${busy}`, async () => {
      const s = scripted([first, second]);
      assert.equal(await sampleCpuBusy({ read: s.read, wait: s.wait }), busy);
    });
  }

  const traces: [name: string, intervalMs: number | undefined, calls: string[]][] = [
    ['(j) no intervalMs waits 1000 ms between the reads', undefined, ['read', 'wait 1000', 'waited', 'read']],
    ['(k) intervalMs 250 waits 250 ms between the reads', 250, ['read', 'wait 250', 'waited', 'read']],
  ];
  for (const [name, intervalMs, calls] of traces) {
    test(name, async () => {
      const s = scripted([[cpu({})], [cpu({ user: 1 })]]);
      const busy = await sampleCpuBusy({ read: s.read, wait: s.wait, ...(intervalMs === undefined ? {} : { intervalMs }) });
      assert.deepEqual({ busy, trace: s.trace }, { busy: 100, trace: calls });
    });
  }

  test('(l) the defaults read os.cpus() and give a number from 0 to 100', async () => {
    const busy = await sampleCpuBusy({ intervalMs: 1 });
    assert.ok(Number.isFinite(busy) && busy >= 0 && busy <= 100, String(busy));
  });
});

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { laneTarget } from '../../src/core/orch.ts';
import { ProjectConfig } from '../../src/config.ts';

describe('laneTarget: lanes for a CPU busy percentage (T1-ORCH-LANES R1, R2)', () => {
  const rows: [min: number, max: number, cpuBusy: number, lanes: number][] = [
    [3, 5, 0, 5], [3, 5, 39.9, 5], [3, 5, 40, 4], [3, 5, 70, 4], [3, 5, 70.1, 3], [3, 5, 100, 3], [3, 5, NaN, 3],
    [4, 4, 0, 4], [4, 4, 50, 4], [4, 4, 100, 4],
    [3, 4, 0, 4], [3, 4, 50, 3], [3, 4, 100, 3],
    [1, 16, 50, 15],
  ];
  for (const [min, max, cpuBusy, lanes] of rows) {
    test(`(${min}, ${max}) at ${cpuBusy}% busy gives ${lanes} lanes`, () => {
      assert.equal(laneTarget(cpuBusy, min, max), lanes);
    });
  }
});

describe('ProjectConfig orch block (T1-ORCH-LANES R8, R9, R10)', () => {
  const accepted: [input: object, orch: object][] = [
    [{}, { minLanes: 3, maxLanes: 5, claimTtlMs: 1800000, agree: { command: [], timeoutMs: 600000 } }],
    [{ orch: { agree: {} } }, { minLanes: 3, maxLanes: 5, claimTtlMs: 1800000, agree: { command: [], timeoutMs: 600000 } }],
    [{ orch: { minLanes: 4, maxLanes: 4 } }, { minLanes: 4, maxLanes: 4, claimTtlMs: 1800000, agree: { command: [], timeoutMs: 600000 } }],
    [{ orch: { minLanes: 1, maxLanes: 16, agree: { command: ['codex', 'exec'] } } }, { minLanes: 1, maxLanes: 16, claimTtlMs: 1800000, agree: { command: ['codex', 'exec'], timeoutMs: 600000 } }],
  ];
  for (const [input, orch] of accepted) {
    test(`accepts ${JSON.stringify(input)}`, () => {
      assert.deepEqual(ProjectConfig.parse(input).orch, orch);
    });
  }
  const refused: [orch: object, path: string][] = [
    [{ minLanes: 0 }, 'orch.minLanes'],
    [{ minLanes: 2.5 }, 'orch.minLanes'],
    [{ maxLanes: 17 }, 'orch.maxLanes'],
    [{ maxLanes: 4.5 }, 'orch.maxLanes'],
    [{ minLanes: 4, maxLanes: 3 }, 'orch.minLanes'],
    [{ maxLanes: 2 }, 'orch.minLanes'],
    [{ claimTtlMs: 0 }, 'orch.claimTtlMs'],
    [{ claimTtlMs: 1.5 }, 'orch.claimTtlMs'],
    [{ agree: { timeoutMs: 0 } }, 'orch.agree.timeoutMs'],
    [{ agree: { timeoutMs: 1.5 } }, 'orch.agree.timeoutMs'],
    [{ agree: { command: [''] } }, 'orch.agree.command.0'],
    [{ agree: { command: ['  '] } }, 'orch.agree.command.0'],
    [{ agree: { command: 'codex' } }, 'orch.agree.command'],
  ];
  for (const [orch, issuePath] of refused) {
    test(`refuses orch ${JSON.stringify(orch)} at ${issuePath}`, () => {
      const parsed = ProjectConfig.safeParse({ orch });
      assert.equal(parsed.success ? 'accepted' : parsed.error.issues[0]!.path.join('.'), issuePath);
    });
  }
});

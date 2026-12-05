/**
 * CPU busy percentage for the orchestrator's lane count (card T1-ORCH-LANES). `os.loadavg()` reads zeros on Windows,
 * so `sampleCpuBusy` reads the times of `os.cpus()` twice, one interval apart.
 */
import os from 'node:os';

export interface CpuTimes { user: number; nice: number; sys: number; idle: number; irq: number }
export interface SampleCpuOptions {
  /** Reads the times of every CPU; `os.cpus()` when absent. */
  read?: () => { times: CpuTimes }[];
  /** Waits the interval; a `setTimeout` promise when absent. */
  wait?: (ms: number) => Promise<void>;
  /** The interval between the two readings; 1000 ms when absent. */
  intervalMs?: number;
}

const total = (t: CpuTimes): number => t.user + t.nice + t.sys + t.idle + t.irq;

/** 100 times the summed busy time difference over the summed total time difference; 100 when that cannot be read. */
export async function sampleCpuBusy(options: SampleCpuOptions = {}): Promise<number> {
  const read = options.read ?? (() => os.cpus());
  const wait = options.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const first = read();
  await wait(options.intervalMs ?? 1000);
  const second = read();
  if (first.length !== second.length) return 100;
  let busy = 0;
  let all = 0;
  second.forEach((cpu, i) => {
    const dTotal = total(cpu.times) - total(first[i]!.times);
    all += dTotal;
    busy += dTotal - (cpu.times.idle - first[i]!.times.idle);
  });
  if (all <= 0) return 100;
  return Math.min(100, Math.max(0, (100 * busy) / all));
}

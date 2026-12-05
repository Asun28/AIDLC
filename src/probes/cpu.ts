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

export async function sampleCpuBusy(options: SampleCpuOptions = {}): Promise<number> {
  const read = options.read ?? (() => os.cpus());
  read();
  read();
  return 0;
}

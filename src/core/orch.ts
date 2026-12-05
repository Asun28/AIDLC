/**
 * Orchestrator decisions (plans/orchestrator.md, card T1-ORCH-LANES): `laneTarget` gives the number of lanes to keep
 * busy for a CPU busy percentage, between the `orch.minLanes` and `orch.maxLanes` of `ProjectConfig`.
 */
export function laneTarget(cpuBusy: number, minLanes: number, maxLanes: number): number {
  if (Number.isNaN(cpuBusy) || cpuBusy > 70) return minLanes;
  if (cpuBusy >= 40) return Math.max(maxLanes - 1, minLanes);
  return maxLanes;
}

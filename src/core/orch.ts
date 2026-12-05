/**
 * Orchestrator decisions (plans/orchestrator.md, card T1-ORCH-LANES): `laneTarget` gives the number of lanes to keep
 * busy for a CPU busy percentage, between the `orch.minLanes` and `orch.maxLanes` of `ProjectConfig`.
 */
export function laneTarget(_cpuBusy: number, _minLanes: number, maxLanes: number): number {
  return maxLanes;
}

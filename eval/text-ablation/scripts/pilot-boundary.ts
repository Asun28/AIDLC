// Card T1-TEXT-PILOT-BOUNDARY: the pilot worker's filesystem boundary (plans/agent-text-audit.md, section Pilot).
export interface BoundaryInput { distro: string; root: string; run: string; tools: string; env: Record<string, string>; pass: string[]; argv: string[]; host: NodeJS.ProcessEnv }

export function boundaryCommand(_i: BoundaryInput): { command: string; args: string[]; env: Record<string, string> } {
  throw new Error('not implemented');
}

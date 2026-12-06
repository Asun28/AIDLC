// Card T1-INSTALL-GIT-DEP: seam for the RED run. The script follows in the next commit.
import type { SyncRunner } from '../src/probes/exec.ts';

export interface SmokeDeps {
  checkout: string;
  version: string;
  runner: SyncRunner;
  tmpRoot: string;
  now: () => number;
}

export interface SmokeResult {
  ok: boolean;
  lines: string[];
}

export function gitInstallSpec(_checkout: string, _sha: string, _windows: boolean): string {
  return '';
}

export function smoke(_deps: SmokeDeps): SmokeResult {
  return { ok: false, lines: [] };
}

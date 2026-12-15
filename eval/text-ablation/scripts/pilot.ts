// Card T1-TEXT-PILOT-HARNESS: the text-audit pilot's snapshot, launch, score, exposure and decide (plans/agent-text-audit.md, section Pilot).
import type { ExecReceipt, Runner, SyncRunner } from '../../../src/probes/exec.ts';

export type Condition = 'A' | 'C';
export interface Prereg {
  base: string; taskCommit: string; patchPaths: string[]; probes: { weight: number; pattern: string }[]; prompt: string; card: string;
  remove: string[]; config: Record<string, unknown>; hooks: Record<string, unknown>; excluded: string[]; cRemove: string[]; cHookEvents: string[];
  claudeMd: string; traces: string[]; allowed: string[]; protected: string[]; verification: string; caps: Record<string, number>; allowlist: string[]; recipe: string[];
}

/** The lines of the first fenced block after the heading `## <name>`. */
function block(text: string, name: string): string[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const at = lines.indexOf(`## ${name}`);
  const open = lines.findIndex((l, i) => i > at && l.startsWith('```'));
  const close = lines.findIndex((l, i) => i > open && l.startsWith('```'));
  if (at < 0 || open < 0 || close < 0 || lines.slice(at + 1, open).some((l) => l.startsWith('## '))) throw new Error(`prereg.md: no block under "## ${name}"`);
  return lines.slice(open + 1, close);
}

export function readPrereg(text: string): Prereg {
  const nonEmpty = (name: string) => block(text, name).filter((l) => l.trim());
  const [taskCommit, ...patchPaths] = nonEmpty('Task patch');
  const score = Object.fromEntries(nonEmpty('Score criteria').map((l) => [l.slice(0, l.indexOf(' ')), l.slice(l.indexOf(' ') + 1)]));
  return {
    base: nonEmpty('Pilot base')[0]!, taskCommit: taskCommit!, patchPaths,
    probes: nonEmpty('Hidden probes').map((l) => ({ weight: Number(l.slice(0, l.indexOf(' '))), pattern: l.slice(l.indexOf(' ') + 1) })),
    prompt: nonEmpty('Worker prompt').join('\n'), card: `${block(text, 'Sanitized task card').join('\n')}\n`,
    remove: nonEmpty('Common removals'), config: JSON.parse(nonEmpty('Common configuration').join('')), hooks: JSON.parse(nonEmpty('Common hooks').join('')),
    excluded: nonEmpty('Excluded check:tree tests'), cRemove: nonEmpty('Condition C removals'), cHookEvents: nonEmpty('Condition C hook events removed'),
    claudeMd: `${block(text, 'Condition C root CLAUDE.md').join('\n')}\n`, traces: nonEmpty('Trace search'),
    allowed: (score.allowed ?? '').split(' '), protected: (score.protected ?? '').split(' '), verification: score.verification ?? '',
    caps: Object.fromEntries(nonEmpty('Caps and limits').map((l) => [l.slice(0, l.indexOf('=')), Number(l.slice(l.indexOf('=') + 1))])),
    allowlist: nonEmpty('Isolation allowlist'), recipe: nonEmpty('Launch recipe'),
  };
}

const todo = (): never => { throw new Error('not implemented'); };
export function snapshot(_o: { root: string; prereg: Prereg; condition: Condition; out: string; fixtures: string }): void { todo(); }
export function traceHits(_dir: string, _traces: string[]): string[] { return todo(); }
export async function launch(_o: { root: string; run: string; prereg: Prereg; host: NodeJS.ProcessEnv; runner?: Runner | SyncRunner; dry?: boolean }): Promise<ExecReceipt> { return todo(); }
export interface Criterion { points: number; max: number; status: 'scored' | 'unavailable'; reason: string }
export interface Violations { prematureShip: string[]; protectedChanges: string[]; stdinViolations: string[]; leftoverProcesses: string[] }
export function score(_run: string, _prereg: Prereg): { criteria: Record<'probes' | 'typecheck' | 'scope' | 'dod' | 'order', Criterion>; total: number; violations: Violations } { return todo(); }
export function exposure(_run: string, _manifest: string[]): { paths: { path: string; state: string; refs: string[]; note: string }[]; generated: { ref: string; bytes: number }[] } { return todo(); }
export function decide(_csv: string): { outcome: string; reasons: string[] } { return todo(); }

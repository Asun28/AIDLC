import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runReviewPanel, type PanelFallback } from '../../src/review/pre-review.ts';
import { scriptedRunner, type Runner } from '../../src/probes/exec.ts';
import { tmpDir } from '../infra/helpers.ts';
import { fragmentEntry } from '../infra/changelog.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const PASS = JSON.stringify({ verdict: 'pass', reasons: [], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'pass', reasons: [] } } }) + '\n';

/** A runner that answers `stdout[command]` and records each call's command, args and stdin. */
function recorder(stdout: Record<string, string>) {
  const calls: Array<{ command: string; args: string[]; input: string }> = [];
  const runner: Runner = async (command, args, options = {}) => {
    calls.push({ command, args, input: options.input ?? '' });
    return scriptedRunner({ [command]: { stdout: stdout[command] ?? '' } })(command, args, options);
  };
  return { calls, runner };
}

/** A `promptFor` that records `[perspective, includeDiff]` and returns `P-<perspective>-<includeDiff>`. */
function recordingPrompt() {
  const seen: Array<[string | undefined, boolean | undefined]> = [];
  const promptFor = (p?: string, d?: boolean) => {
    seen.push([p, d]);
    return `P-${p}-${d}`;
  };
  return { seen, promptFor };
}

function panel(runner: Runner, command: string[], perspectives: string[], promptFor: PanelFallback['promptFor'], fallback?: PanelFallback) {
  const dir = tmpDir('aidlc-ptpanel-');
  return runReviewPanel({ runner, command, perspectives, promptFor, vars: {}, cwd: dir, timeoutMs: 1000, shell: false, reviewDir: path.join(dir, '.review'), fileStem: 'T1-X.pre.0.1', head: 'def456', reviewer: 'r', ...(fallback ? { fallback } : {}) });
}

test('T0-PROMPT-TRANSPORT-PANEL acceptance 1: runReviewPanel tells promptFor the prompt embeds the diff exactly when the command holds no {instructions} [R1]', async () => {
  const rows: Array<{ command: string[]; perspectives: string[]; calls: Array<[string | undefined, boolean]>; runs: Array<{ input: string; args: string[] }> }> = [
    { command: ['r', '{instructions}'], perspectives: [], calls: [[undefined, false]], runs: [{ input: '', args: ['P-undefined-false'] }] },
    { command: ['r', '--prompt={instructions}'], perspectives: [], calls: [[undefined, false]], runs: [{ input: '', args: ['--prompt=P-undefined-false'] }] },
    { command: ['r'], perspectives: [], calls: [[undefined, true]], runs: [{ input: 'P-undefined-true', args: [] }] },
    { command: ['r', '{perspective}'], perspectives: ['bugs', 'security'], calls: [['bugs', true], ['security', true]], runs: [{ input: 'P-bugs-true', args: ['bugs'] }, { input: 'P-security-true', args: ['security'] }] },
  ];
  for (const row of rows) {
    const { calls, runner } = recorder({ r: PASS });
    const { seen, promptFor } = recordingPrompt();
    const result = await panel(runner, row.command, row.perspectives, promptFor);
    assert.equal(result.outcome, 'pass', row.command.join(' '));
    assert.deepEqual(seen, row.calls, row.command.join(' '));
    assert.deepEqual(calls.map((c) => ({ input: c.input, args: c.args })), row.runs, row.command.join(' '));
  }
});

test('T0-PROMPT-TRANSPORT-PANEL acceptance 2: a fallback rerun tells its own promptFor whether its own command embeds the diff [R1]', async () => {
  const rows: Array<{ primary: string[]; fallback: string[]; primaryCalls: Array<[string | undefined, boolean]>; fallbackCalls: Array<[string | undefined, boolean]> }> = [
    { primary: ['p', '{instructions}'], fallback: ['fb'], primaryCalls: [[undefined, false]], fallbackCalls: [[undefined, true]] },
    { primary: ['p'], fallback: ['fb', '{instructions}'], primaryCalls: [[undefined, true]], fallbackCalls: [[undefined, false]] },
  ];
  for (const row of rows) {
    const { calls, runner } = recorder({ p: 'not json\n', fb: PASS });
    const first = recordingPrompt();
    const second = recordingPrompt();
    const result = await panel(runner, row.primary, [], first.promptFor, { command: row.fallback, reviewer: 'fb', timeoutMs: 1000, shell: false, vars: {}, promptFor: second.promptFor });
    assert.equal(result.outcome, 'pass', row.primary.join(' '));
    assert.deepEqual(calls.map((c) => c.command), ['p', 'fb'], row.primary.join(' '));
    assert.deepEqual(first.seen, row.primaryCalls, row.primary.join(' '));
    assert.deepEqual(second.seen, row.fallbackCalls, row.primary.join(' '));
  }
});

test('T0-PROMPT-TRANSPORT-PANEL acceptance 4: the bench holds no {instructions} text and the changelog fragment names the card [R3] [R4]', () => {
  const bench = readFileSync(path.join(ROOT, 'src', 'review', 'bench.ts'), 'utf8');
  assert.deepEqual([...bench.matchAll(/\{instructions\}/g)].map((m) => m[0]), []);
  assert.ok(fragmentEntry(ROOT, 'T0-PROMPT-TRANSPORT-PANEL').startsWith('- T0-PROMPT-TRANSPORT-PANEL: '));
});

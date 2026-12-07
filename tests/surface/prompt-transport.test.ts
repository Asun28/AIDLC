import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { runReviewPanel, type PanelFallback } from '../../src/review/pre-review.ts';
import { scriptedRunner, type Runner } from '../../src/probes/exec.ts';
import { tmpDir } from '../infra/helpers.ts';
import { fragmentEntry } from '../infra/changelog.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const PASS = JSON.stringify({ verdict: 'pass', reasons: [], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'pass', reasons: [] } } }) + '\n';
type Calls = Array<[string | undefined, boolean | undefined]>;

/** A runner that answers `stdout[command]` and records each call; a `promptFor` that records `[perspective, includeDiff]` and returns `P-<perspective>-<includeDiff>`. */
function recorder(stdout: Record<string, string>) {
  const calls: Array<{ command: string; args: string[]; input: string }> = [];
  const runner: Runner = async (command, args, options = {}) => (calls.push({ command, args, input: options.input ?? '' }), scriptedRunner({ [command]: { stdout: stdout[command] ?? '' } })(command, args, options));
  return { calls, runner };
}
function recordingPrompt() {
  const seen: Calls = [];
  return { seen, promptFor: (p?: string, d?: boolean) => (seen.push([p, d]), `P-${p}-${d}`) };
}

function panel(runner: Runner, command: string[], perspectives: string[], promptFor: PanelFallback['promptFor'], fallback?: PanelFallback) {
  const dir = tmpDir('aidlc-ptpanel-');
  return runReviewPanel({ runner, command, perspectives, promptFor, vars: {}, cwd: dir, timeoutMs: 1000, shell: false, reviewDir: path.join(dir, '.review'), fileStem: 'T1-X.pre.0.1', head: 'def456', reviewer: 'r', ...(fallback ? { fallback } : {}) });
}

test('T0-PROMPT-TRANSPORT-PANEL acceptance 1: runReviewPanel tells promptFor the prompt embeds the diff exactly when the command holds no {instructions} [R1]', async () => {
  const rows: Array<{ command: string[]; perspectives: string[]; calls: Calls; runs: Array<{ input: string; args: string[] }> }> = [
    { command: ['r', '{instructions}'], perspectives: [], calls: [[undefined, false]], runs: [{ input: '', args: ['P-undefined-false'] }] },
    { command: ['r', '--prompt={instructions}'], perspectives: [], calls: [[undefined, false]], runs: [{ input: '', args: ['--prompt=P-undefined-false'] }] },
    { command: ['r'], perspectives: [], calls: [[undefined, true]], runs: [{ input: 'P-undefined-true', args: [] }] },
    { command: ['r', '{perspective}'], perspectives: ['bugs', 'security'], calls: [['bugs', true], ['security', true]], runs: [{ input: 'P-bugs-true', args: ['bugs'] }, { input: 'P-security-true', args: ['security'] }] },
  ];
  for (const row of rows) {
    const { calls, runner } = recorder({ r: PASS });
    const { seen, promptFor } = recordingPrompt();
    assert.equal((await panel(runner, row.command, row.perspectives, promptFor)).outcome, 'pass', row.command.join(' '));
    assert.deepEqual(seen, row.calls, row.command.join(' '));
    assert.deepEqual(calls.map((c) => ({ input: c.input, args: c.args })), row.runs, row.command.join(' '));
  }
});

test('T0-PROMPT-TRANSPORT-PANEL acceptance 2: a fallback rerun tells its own promptFor whether its own command embeds the diff [R1]', async () => {
  const rows: Array<{ primary: string[]; fallback: string[]; primaryCalls: Calls; fallbackCalls: Calls }> = [
    { primary: ['p', '{instructions}'], fallback: ['fb'], primaryCalls: [[undefined, false]], fallbackCalls: [[undefined, true]] },
    { primary: ['p'], fallback: ['fb', '{instructions}'], primaryCalls: [[undefined, true]], fallbackCalls: [[undefined, false]] },
  ];
  for (const row of rows) {
    const { calls, runner } = recorder({ p: 'not json\n', fb: PASS });
    const [first, second] = [recordingPrompt(), recordingPrompt()];
    const result = await panel(runner, row.primary, [], first.promptFor, { command: row.fallback, reviewer: 'fb', timeoutMs: 1000, shell: false, vars: {}, promptFor: second.promptFor });
    assert.deepEqual([result.outcome, calls.map((c) => c.command)], ['pass', ['p', 'fb']], row.primary.join(' '));
    assert.deepEqual([first.seen, second.seen], [row.primaryCalls, row.fallbackCalls], row.primary.join(' '));
  }
});

test('T0-PROMPT-TRANSPORT-PANEL acceptance 4: the bench holds no {instructions} text and the changelog fragment names the card [R3] [R4]', () => {
  assert.deepEqual([...readFileSync(path.join(ROOT, 'src', 'review', 'bench.ts'), 'utf8').matchAll(/\{instructions\}/g)].map((m) => m[0]), []);
  assert.ok(fragmentEntry(ROOT, 'T0-PROMPT-TRANSPORT-PANEL').startsWith('- T0-PROMPT-TRANSPORT-PANEL: '));
});

test('T0-PROMPT-TRANSPORT-LOOP acceptance 3: only src/review/pre-review.ts holds a {instructions} string literal, once, and the changelog fragment names the card [R2] [R3]', () => {
  const files = readdirSync(path.join(ROOT, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).sort();
  const counts = files.map((f) => [`src/${f.replaceAll('\\', '/')}`, [...readFileSync(path.join(ROOT, 'src', f), 'utf8').matchAll(/['"]\{instructions\}['"]/g)].length] as const);
  assert.deepEqual(counts.filter(([, n]) => n > 0), [['src/review/pre-review.ts', 1]]);
  assert.ok(fragmentEntry(ROOT, 'T0-PROMPT-TRANSPORT-LOOP').startsWith('- T0-PROMPT-TRANSPORT-LOOP: '));
});

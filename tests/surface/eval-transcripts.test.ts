// Card T0-EVAL-TRANSCRIPT-FIXTURES (issue 1111): each agent eval case has a hand-written pass and fail transcript that its
// own checks judge with no model call, and the eval job says by its name and summary that no model ran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadEvals, runEval } from '../../src/evals/runner.ts';
import { ClaudeCodeProvider } from '../../src/providers/claude-code.ts';
import type { Runner } from '../../src/probes/exec.ts';
import { git, tmpDir } from '../infra/helpers.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const DIR = path.join(ROOT, 'evals', 'agent', 'transcripts');
const cases = () => loadEvals(path.join(ROOT, 'evals', 'agent'));
const read = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8');

/** A runner that starts no process: it prints the transcript as the claude CLI would. */
const printing = (stdout: string): Runner => async (command, args, options = {}) => ({ command, args, cwd: options.cwd ?? ROOT, exitCode: 0, signal: null, timedOut: false, stdout, stderr: '', startedAt: '2026-12-19T00:00:00.000Z', finishedAt: '2026-12-19T00:00:00.000Z', durationMs: 0, outputSha256: '' });

test('T0-EVAL-TRANSCRIPT-FIXTURES acceptance 1: the transcripts directory holds a pass and a fail transcript for each agent case and nothing else [R1]', () => {
  const expected = cases().flatMap((c) => [`${c.id}.fail.jsonl`, `${c.id}.pass.jsonl`]).sort();
  assert.ok(expected.length >= 6, `${expected.length} names`);
  assert.deepEqual(existsSync(DIR) ? readdirSync(DIR).sort() : [], expected);
});

test('T0-EVAL-TRANSCRIPT-FIXTURES acceptance 2: the case checks pass the pass transcript and fail the fail transcript, with no model call [R2] [R3] [R4] [R5]', async () => {
  const repo = tmpDir('aidlc-trs-');
  git(repo, ['init', '-q']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', 'init']);
  for (const c of cases()) {
    for (const side of ['pass', 'fail'] as const) {
      const transcript = readFileSync(path.join(DIR, `${c.id}.${side}.jsonl`), 'utf8');
      const events = transcript.split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l) as { type?: string; is_error?: boolean; message?: { content?: Array<{ type?: string }> } });
      assert.ok(events.filter((e) => e.type === 'assistant').flatMap((e) => e.message?.content ?? []).filter((b) => b.type === 'tool_use').length >= 2, `${c.id} ${side}: at least two tool_use blocks in assistant events`);
      assert.deepEqual([events.at(-1)?.type, events.at(-1)?.is_error], ['result', false], `${c.id} ${side}: the last event is a result that is not an error`);
      const result = await runEval(c, new ClaudeCodeProvider({ runner: printing(transcript) }), { cwd: repo });
      assert.equal(result.passed, side === 'pass', `${c.id} ${side}: ${JSON.stringify(result.checks)}`);
      assert.deepEqual(result.checks.map((k) => k.check.split(' ')[0]), c.checks.map((k) => k.type), `${c.id} ${side}: the case's own checks`);
    }
  }
});

test('T0-EVAL-TRANSCRIPT-FIXTURES acceptance 3: the eval job is named for what it runs and lists the case ids run in the job summary [R6] [R7] [R8] [R9]', () => {
  const live = read('.github/workflows/agent-evals.yml');
  assert.equal(read('templates/github/workflows/agent-evals.yml'), live);
  assert.match(live, /^ {4}name: Deterministic eval checks, no model run$/m);
  const step = /^ {6}- name: List the case ids run\n {8}if: always\(\)\n {8}run: \|\n {10}node -e "(.*)" >> "\$GITHUB_STEP_SUMMARY"$/m.exec(live.replace(/\r\n/g, '\n'));
  assert.ok(step, 'the step List the case ids run');
  const dir = tmpDir('aidlc-trs-');
  const summary = (results: unknown[]) => {
    writeFileSync(path.join(dir, 'evals-result.json'), JSON.stringify({ results }));
    const r = spawnSync(process.execPath, ['-e', step[1]!], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  assert.equal(summary([{ id: 'a', passed: true }, { id: 'b', passed: false }]), 'Deterministic eval checks, no model run. Case ids run: a (pass), b (fail).');
  assert.equal(summary([]), 'Deterministic eval checks, no model run. Case ids run: none.');
});

// Card T0-HOOK-GH-READ (issue 981): a bare gh with a subcommand that only reads is a read-only segment, so a production phrase
// in its arguments does not trip the production gate; every other gh segment, gh api included, is tested as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { dispatchHook } from '../../src/hooks/entry.ts';
import { DEFAULT_HOOK_CONFIG, mutatingSegments, productionGate, runHook, type HookResult } from '../../src/hooks/index.ts';
import { tmpDir } from '../infra/helpers.ts';

const context = () => {
  const cwd = tmpDir('aidlc-gh-read-');
  return { cwd, env: { PATH: process.env['PATH'], AIDLC_STATE_DIR: path.join(cwd, 'state') } };
};
const event = (command: string, tool: string) => ({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { command } });
/** The exit codes of the gate, of its classic pass and of the whole PreToolUse dispatch. */
const decide = (command: string, tool: string): number[] => {
  const { cwd, env } = context(), ev = event(command, tool);
  return [
    productionGate(ev, env, DEFAULT_HOOK_CONFIG, cwd).exitCode,
    runHook('production-gate', ev, { cwd, env, config: DEFAULT_HOOK_CONFIG, classic: true }).exitCode,
    dispatchHook(ev, { cwd, env, loadConfig: () => DEFAULT_HOOK_CONFIG }).exitCode,
  ];
};
const TOOLS = ['Bash', 'PowerShell'];
const GATE = /^Production deploys need a named release authorization/;
const refusedEverywhere = (commands: string[]) => {
  for (const tool of TOOLS) assert.deepEqual(commands.map((c) => [c, decide(c, tool)]), commands.map((c) => [c, [2, 2, 2]]), tool);
};

const READS = [
  'gh issue list --search "release to production"',
  'gh issue view 959 --json title --jq ".title" deploy-prod',
  'gh pr list --search "deploy prod" --state all',
  'gh pr view deploy-prod-fix --json title',
  'gh pr checks deploy-prod-fix --watch',
  'gh pr diff deploy-prod-fix',
  'gh run list --workflow deploy-production.yml',
  'gh run view 48449056913 --log --job deploy-to-production',
];

test('T0-HOOK-GH-READ acceptance 1: a listed gh subcommand with a production phrase passes the gate, its classic pass and the dispatch [R1] [R2]', () => {
  for (const tool of TOOLS) assert.deepEqual(READS.map((c) => [c, decide(c, tool)]), READS.map((c) => [c, [0, 0, 0]]), tool);
  assert.deepEqual(READS.map((c) => mutatingSegments(c)), READS.map(() => []));
});

const WRITES = [
  'gh release create v1 --notes "deploy to production"',
  'gh workflow run deploy-live.yml',
  'gh issue create --title "deploy to production"',
  'gh issue comment 981 --body "release to live"',
  'gh pr merge 5 --subject "release to production"',
  'gh pr create --title "deploy to prod"',
  'gh run rerun 1 --job deploy-production',
  'gh api repos/o/r/actions/workflows/deploy.yml/runs?branch=production',
  'gh api repos/o/production/git/refs/heads/deploy "-X" DELETE',
  'gh api -iX DELETE repos/o/r/git/refs/heads/deploy-production',
  'gh api repos/o/r/actions/workflows/deploy.yml/dispatches -f ref=production',
  '/usr/bin/gh issue list --search "release to production"',
  'C:\\tools\\gh.exe pr view deploy-prod-fix',
  'gh -R o/r issue list --search "release to production"',
  'gh "issue" list --search "release to production"',
  'gh issue list --search x && make deploy production',
  'gh pr view 5; gh pr merge 5 --subject "release to prod"',
];

test('T0-HOOK-GH-READ acceptance 2: every other gh segment with a production phrase is refused by the gate, its classic pass and the dispatch [R3]', () => {
  refusedEverywhere(WRITES);
});

test('T0-HOOK-GH-READ R3: another subcommand, a listed verb of another noun, another case, name, prefix or .exe, and a non-gh deploy stay refused; mutatingSegments keeps each', () => {
  const p = ' --search "release to production"';
  const others = [
    'gh issue edit 981 --title "deploy to production"', 'gh pr close 5 --comment "release to production"', 'gh run cancel 1 --job deploy-production',
    'gh release view deploy-production', 'gh workflow view deploy-production.yml', `gh search issues${p}`, `gh PR list${p}`, `gh issue LIST${p}`,
    `ghx issue list${p}`, `hub issue list${p}`, `GH issue list${p}`, `gh.exe issue list${p}`, `sudo gh issue list${p}`, `env A=1 gh pr list${p}`,
    'time gh run list --workflow deploy-production.yml', 'make deploy production',
  ];
  refusedEverywhere(others);
  for (const c of [...WRITES, ...others]) assert.notDeepEqual(mutatingSegments(c), [], c);
});

test('T0-HOOK-GH-READ acceptance 3: after a gh read joined by a line break or a lone &, the second pass refuses the deploy [R4]', () => {
  for (const tool of TOOLS) {
    for (const command of ['gh issue list --search x\nmake deploy production', 'gh issue list --search x & make deploy production']) {
      const { cwd, env } = context(), ev = event(command, tool);
      assert.equal(runHook('production-gate', ev, { cwd, env, config: DEFAULT_HOOK_CONFIG, classic: true }).exitCode, 0, `${tool} classic ${JSON.stringify(command)}`);
      const r: HookResult = dispatchHook(ev, { cwd, env, loadConfig: () => DEFAULT_HOOK_CONFIG });
      assert.equal(r.exitCode, 2, `${tool} ${JSON.stringify(command)}`);
      assert.match(r.stderr ?? '', GATE);
    }
  }
});

test('T0-HOOK-GH-READ acceptance 4: a gh read that writes a frozen path gets the protect-paths denial, where main gave the gate denial [R4]', () => {
  const { cwd, env } = context(), config = { ...DEFAULT_HOOK_CONFIG, frozenPaths: ['contracts/'] };
  const r = dispatchHook(event('gh issue list --search "release to production" > contracts/issues.txt', 'Bash'), { cwd, env, loadConfig: () => config });
  assert.equal(r.exitCode, 0);
  assert.match(JSON.parse(r.stdout ?? '{}').hookSpecificOutput?.permissionDecisionReason ?? '', /^FROZEN: /);
});

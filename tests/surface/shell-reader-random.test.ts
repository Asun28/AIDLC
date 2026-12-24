// Card T0-HOOK-RANDOM-TEXT (issue 1562): the guards that read shell text end on random texts and on long runs, and harmless commands before a refused one do not change the refusal.
// The reads run in a child process with a time limit, since a reader that loops would hold this one. The child prints each text before the read, into a file: a full pipe refuses a write on Linux (EAGAIN).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { closeSync, openSync, readFileSync, writeSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHook } from '../../src/hooks/index.ts';
import { tmpDir } from '../infra/helpers.ts';

const SEED = 20261224, ROUNDS = 5_000, LIMIT_MS = 120_000;
const GUARDS = ['protect-git', 'stdin-script', 'production-gate', 'protect-paths'] as const;
/** Pieces the readers treat in a special way; a random text joins fewer than 60 of them. */
const PIECES = ['git', 'push', '--force', '-f', 'checkout', '--', 'reset', '--hard', 'python', '-', '<<EOF', 'EOF', '\n', '\r\n', '$(', ')', '`', '"', "'", "$'", '\\', '|', '&&', ';', '{', '}', 'node', 'bash', '-c', '<', '>', ' ', '\t', '@"', '"@', '\0', '\uFFFF', '`u{1F600}', '#', 'env', 'A=1', 'sudo', '((', '))', '[[', 'é'];
const HARMLESS = ['echo a', 'ls -la', "echo 'x y'", 'echo "$(date)"', 'true', 'A=1 env', '# note'];

let state = SEED;
/** A number from 0 to n - 1. It uses the high bits: the low 16 bits of this generator repeat after 65,536 numbers. */
const below = (n: number): number => Math.floor(((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n);
const join = (most: number, from: string[], end: () => string): string => Array.from({ length: below(most) }, () => from[below(from.length)]! + end()).join('');
const read = (guard: (typeof GUARDS)[number], tool: string, command: string) => runHook(guard, { hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { command } }, { cwd: '.', env: {}, config: { frozenPaths: ['.'], testPathPatterns: [], productionPatterns: ['push'] } });
const readAll = (command: string, guards: readonly (typeof GUARDS)[number][] = GUARDS) => {
  writeSync(1, `${JSON.stringify(command.slice(0, 1_000))}\n`);
  return guards.flatMap((guard) => ['Bash', 'PowerShell'].map((tool) => read(guard, tool, command)));
};

/** `runHook` turns a throw into a refusal with this text, so the exit code alone does not show one. */
const THREW = /could not decide/;
const RUNS: Record<string, () => void> = {
  'no guard throws on a random text': () => {
    for (let n = 0; n < ROUNDS; n += 1) for (const r of readAll(join(60, PIECES, () => (below(3) ? ' ' : '')))) assert.doesNotMatch(r.stderr ?? '', THREW);
  },
  'a refused command after harmless ones stays refused': () => {
    for (let n = 0; n < ROUNDS; n += 1) {
      const before = join(8, HARMLESS, () => '\n');
      for (const [guard, refused] of [['protect-git', 'git push --force'], ['stdin-script', 'echo 1 | python -']] as const) {
        for (const r of readAll(before + refused, [guard])) assert.deepEqual([r.exitCode, THREW.test(r.stderr ?? '')], [2, false], guard);
      }
    }
  },
  // A nesting this deep can end the stack, and the guard then refuses the command.
  'each guard ends on a long run of one piece': () => {
    for (const long of ['"'.repeat(20_000), '$('.repeat(4_000), '`'.repeat(20_000), '<<A '.repeat(3_000), '('.repeat(8_000), 'bash -c "'.repeat(500)]) for (const r of readAll(long)) assert.ok(r.exitCode === 0 || r.exitCode === 2);
  },
};

if (process.argv[2] !== undefined) RUNS[process.argv[2]]!();
else for (const name of Object.keys(RUNS)) test(`T0-HOOK-RANDOM-TEXT: ${name} (seed ${SEED})`, () => {
  const file = path.join(tmpDir('aidlc-shell-reader-'), 'texts');
  const out = openSync(file, 'w');
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), name], { encoding: 'utf8', timeout: LIMIT_MS, stdio: ['ignore', out, 'pipe'], windowsHide: true });
  closeSync(out);
  assert.equal(r.status, 0, `exit ${r.status}, signal ${r.signal}, ${r.error?.message}; the last text read: ${readFileSync(file, 'utf8').trimEnd().split('\n').at(-1)}\n${r.stderr}`);
});

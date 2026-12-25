// Card T0-HOOK-EXIT-AFTER-LOOKUP (issue 645): the process of bin/aidlc-hook.js ends only when the git lookup it started
// (`prefetchRepoIdentity`) has ended, on every route through `main`, with the exit code, stdout and stderr unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { benchEnv } from '../../bench/journeys.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const blockLine = (message: string) => `[aidlc hook] the hook could not decide; the tool call is blocked: ${message}`;

/** The message of the throw `fn` makes, so the expected block line comes from Node and not from the entry. */
function thrown(fn: () => unknown): string {
  try {
    fn();
  } catch (err) {
    return (err as Error).message;
  }
  throw new Error('no throw');
}

/** The child environment without any variable the loop reads or that changes what Node loads. */
function childEnv(extra: Record<string, string>): NodeJS.ProcessEnv {
  return benchEnv(process.env, extra);
}

/**
 * A preload that replaces each `spawn` of `git` by a stand-in: a node child that waits 1500 ms, writes the file
 * `EXIT_MARKER` names and exits 128 with no output. A `spawnSync` of `git` runs the real git. `EXIT_ENTRY`, when set, is the
 * source of the entry module.
 */
const PRELOAD = `import cp from 'node:child_process';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
const realSpawn = cp.spawn;
const STAND_IN = "setTimeout(() => { require('node:fs').writeFileSync(process.env.EXIT_MARKER, 'ended'); process.exit(128); }, 1500);";
cp.spawn = function (cmd, args, options) {
  if (cmd !== 'git') return realSpawn.call(this, cmd, args, options);
  return realSpawn.call(this, process.execPath, ['-e', STAND_IN], options);
};
syncBuiltinESMExports();
const source = process.env.EXIT_ENTRY;
if (source) registerHooks({ load: (url, context, next) => (/\\/hooks\\/entry\\.(js|ts)$/.test(url) ? { format: 'module', source, shortCircuit: true } : next(url, context)) });
`;

const preload = path.join(tmpDir('aidlc-hook-exit-preload-'), 'preload.mjs');
writeFileSync(preload, PRELOAD);

interface Expected {
  status: number;
  stdout: string;
  stderr: string | RegExp;
}

/** Runs the hook entry in a new directory of `tmpDir` under the preload, with the event `event(dir)` on stdin and `entry` as `EXIT_ENTRY`. */
function runEntry(event: (dir: string) => string, entry: string) {
  const dir = tmpDir('aidlc-hook-exit-');
  const marker = path.join(dir, 'lookup-ended');
  const r = spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, path.join(root, 'bin', 'aidlc-hook.js')], {
    cwd: dir,
    input: event(dir),
    env: childEnv({ AIDLC_STATE_DIR: path.join(dir, 'state'), AIDLC_SESSION: 'hook-exit', EXIT_MARKER: marker, EXIT_ENTRY: entry }),
    encoding: 'utf8',
    windowsHide: true,
    timeout: 60_000,
  });
  return { r, marker };
}

function check(event: (dir: string) => string, expected: Expected, entry = ''): void {
  const { r, marker } = runEntry(event, entry);
  assert.equal(r.error, undefined);
  assert.equal(r.status, expected.status, r.stderr);
  assert.equal(r.stdout, expected.stdout);
  if (typeof expected.stderr === 'string') assert.equal(r.stderr, expected.stderr);
  else assert.match(r.stderr, expected.stderr);
  assert.ok(existsSync(marker), 'the git lookup was still running when the hook entry process ended');
}

const routes: { name: string; event: (dir: string) => string; expected: () => Expected }[] = [
  {
    name: '(a) hookNamesFor throws on a PreToolUse event whose tool_name cannot be made a string: exit 2 and the block line',
    event: (dir) => `{"hook_event_name":"PreToolUse","tool_name":{"toString":1,"valueOf":1},"tool_input":{"command":"npm test"},"session_id":"hook-exit","cwd":${JSON.stringify(dir)}}`,
    expected: () => ({ status: 2, stdout: '', stderr: blockLine(thrown(() => String({ toString: 1, valueOf: 1 }))) + '\n' }),
  },
  {
    name: '(b) the settlement throws on a PreToolUse event whose cwd is not a string: exit 2 and the block line',
    event: () => '{"hook_event_name":"PreToolUse","tool_name":"Read","session_id":"hook-exit","cwd":{}}',
    expected: () => ({ status: 2, stdout: '', stderr: blockLine(thrown(() => path.resolve({} as unknown as string))) + '\n' }),
  },
  {
    name: '(c) the settlement throws on a Stop event whose cwd is not a string: exit 0 and one line that is not a block',
    event: () => '{"hook_event_name":"Stop","session_id":"hook-exit","cwd":{}}',
    expected: () => ({ status: 0, stdout: '', stderr: /^\[aidlc hook\] (?!.*the hook could not decide).+\n$/ }),
  },
  {
    name: '(d) an event no guard reads: exit 0 with no output',
    event: () => '{"hook_event_name":"Notification"}',
    expected: () => ({ status: 0, stdout: '', stderr: '' }),
  },
  {
    name: '(e) a PreToolUse Bash event whose cwd is not the process directory: exit 0 with no output',
    event: () => `{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"},"session_id":"hook-exit","cwd":${JSON.stringify(tmpDir('aidlc-hook-exit-other-'))}}`,
    expected: () => ({ status: 0, stdout: '', stderr: '' }),
  },
];

for (const route of routes) {
  test(`acceptance 1 ${route.name}, and the process ends only after the git lookup has ended [R1] [R2]`, () => {
    check(route.event, route.expected());
  });
}

test('acceptance 2: a PreToolUse Bash event in the process directory waits for the lookup as before: exit 0 with no output [R2]', () => {
  check((dir) => `{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"},"session_id":"hook-exit","cwd":${JSON.stringify(dir)}}`, { status: 0, stdout: '', stderr: '' });
});

// Card T0-HOOK-LOAD-FAILURE-EXIT (issue 1595): the entry module fails to load, or its `main` throws.
const STOP = '{"hook_event_name":"Stop"}';
const PRE = '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"}}';
const failures: [name: string, entry: string, event: string, expected: Expected][] = [
  ['1 [R1] [R2]: a syntax error on a Stop event gives exit 1 and names the file and line', 'const x = ;', STOP, { status: 1, stdout: '', stderr: /^file:\S+\/hooks\/entry\.[jt]s:1\r?\nconst x = ;[^]*SyntaxError/ }],
  ['1 [R1] [R2]: an entry with no callable main gives exit 1 on a Stop event', 'export const main = 42;', STOP, { status: 1, stdout: '', stderr: /TypeError: mod\.main is not a function/ }],
  ['1 [R1] [R2]: a main that throws gives exit 1 on a PreToolUse event', "export async function main() { throw new Error('boom'); }", PRE, { status: 1, stdout: '', stderr: /^file:\S+\/hooks\/entry\.[jt]s:1\r?\nexport async[^]*Error: boom/ }],
  ['2 [R3]: a load failure on a PreToolUse event gives exit 2 and the block line', "throw new Error('boom');", PRE, { status: 2, stdout: '', stderr: '[aidlc hook] cannot load the hook modules; the tool call is blocked: boom\n' }],
];
for (const [name, entry, event, expected] of failures) {
  test(`T0-HOOK-LOAD-FAILURE-EXIT acceptance ${name}, after the git lookup has ended`, () => {
    check(() => event, expected, entry);
  });
}

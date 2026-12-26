import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ClaudeCodeProvider } from '../../src/providers/claude-code.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = tmpDir('aidlc-json-errors-');
const goals = path.join(root, 'state', 'goals');
const env = { ...process.env, AIDLC_STATE_DIR: path.join(root, 'state'), AIDLC_SESSION: 's' };
const incidents = path.join(root, 'state', 'incidents', 'incidents.json');
for (const dir of [goals, path.dirname(incidents)]) mkdirSync(dir, { recursive: true });
for (const [file, text] of [[path.join(goals, 'g1.json'), '{'], [incidents, '{'], ['bands.yaml', 'metric: m\nmin_samples: 1\ntiers:\n  3sigma: { action: log }\n'], ['data.json', '{"baseline":[1],"recent":[]}'], ['aidlc.config.json', '{"provider":"claude-code"}']] as const) writeFileSync(path.resolve(root, file), text);
// The program that the CLI starts: its error has a code that is a number.
for (const name of ['available', 'complete'] as const) mock.method(ClaudeCodeProvider.prototype, name, () => Promise.reject(Object.assign(new Error('no claude'), { code: 5, syscall: 'spawn claude', path: 'claude' })));
const run = (...args: string[]) => runCliInProcess(args, { cwd: root, env });

test('T0-CLI-JSON-ERRORS acceptance 1: with --json an error is one line with a JSON object that has a code, and without it the text of before [R1] [R2] [R3] [R4]', async () => {
  const { goal } = JSON.parse((await run('goal', 'new', 'write release notes', '--size', 'T1')).stdout) as { goal: string };
  for (const [args, code, text, file] of [
    [['init', '--ship-path', 'nowhere'], 'REFUSED', /^aidlc: init: --ship-path must be /, undefined],
    [['-C', path.join(root, 'none'), 'status'], 'REFUSED', /^aidlc: --cwd /, undefined],
    [['next', '--goal', 'g1'], 'MALFORMED_JSON', /^aidlc: MALFORMED_JSON: /, path.join(goals, 'g1.json')],
    [['init', '--profile', 'nope'], 'ERROR', /^aidlc: unknown profile/, undefined],
    [['doctor'], 'ERROR', /^aidlc: no claude\n$/, undefined],
    [['next', '--gaol', 'g1'], 'USAGE', /^error: unknown option '--gaol'/, undefined],
    [['card', 'close'], 'USAGE', /^error: missing required argument/, undefined],
    [['monitor', 'check', '--bands', 'bands.yaml', '--data', 'data.json', '--file-intent'], 'MALFORMED_JSON', /^aidlc: MALFORMED_JSON: /, incidents],
    [['run', '--goal', goal], 'ERROR', /^aidlc run: provider error: no claude\n$/, undefined],
  ] as const) {
    const plain = await run(...args);
    assert.match(plain.stderr, text);
    assert.deepEqual([plain.status, plain.stdout === ''], [1, !['monitor', 'run'].includes(args[0])], 'monitor and run print a result too');
    const message = plain.stderr.replace(/^(aidlc|aidlc run|error): /, '').trim();
    for (const flags of [['--json', ...args], [...args, '--json'], ['--no-json', ...args, '--json']]) {
      assert.deepEqual(await run(...flags), { ...plain, stderr: `${JSON.stringify({ error: { code, message, file } })}\n` }, flags.join(' '));
    }
    assert.equal((await run('--json', ...args, '--no-json')).stderr, plain.stderr);
  }
  const web = await run('web', 'nope');
  assert.match(web.stderr, /^web: refused: /);
  assert.deepEqual(await run('--json', 'web', 'nope'), web);
});

test('T0-SMALL-ISSUES-1618-1620 acceptance 1: the JSON line names the file of a system error and of a config that cannot be used [R1]', async () => {
  const cwd = tmpDir('aidlc-json-errors-');
  const config = path.join(cwd, 'aidlc.config.json');
  const line = async (...args: string[]) => {
    const { error } = JSON.parse((await runCliInProcess([...args, '--json'], { cwd, env })).stderr) as { error: { code: string; file?: string } };
    return [error.code, error.file];
  };
  const got = [await line('monitor', 'check', '--bands', path.join(cwd, 'none.yaml'), '--data', 'none.json')];
  for (const text of ['{', '{"hooks":1}']) {
    writeFileSync(config, text);
    got.push(await line('status'));
  }
  rmSync(config);
  mkdirSync(config); // Node's error for the read of a directory has no path
  got.push(await line('status'));
  assert.deepEqual(got, [['ENOENT', path.join(cwd, 'none.yaml')], ['ERROR', config], ['ERROR', config], ['EISDIR', config]]);
});

test('T0-CLI-JSON-ERRORS acceptance 2: the entry prints the same line, and exits with the same code [R1] [R2]', () => {
  const cli = path.resolve(import.meta.dirname, '../../bin/aidlc.js');
  const [json, text] = [['--json', 'next', '--goal', 'g1'], ['monitor', 'check', '--bands', 'data.json', '--data', 'data.json']].map((args) => spawnSync(process.execPath, [cli, ...args], { cwd: root, env, encoding: 'utf8' }));
  assert.deepEqual([json!.status, json!.stdout, (JSON.parse(json!.stderr) as { error: { code: string } }).error.code], [1, '', 'MALFORMED_JSON']);
  // Without the flag the entry still joins the lines of a message.
  assert.match(text!.stderr, /^aidlc: \[ \| [^\n]+\n$/);
});

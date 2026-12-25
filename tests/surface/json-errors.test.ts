import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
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
for (const name of ['available', 'complete'] as const) mock.method(ClaudeCodeProvider.prototype, name, () => Promise.reject(Object.assign(new Error('no claude'), { code: 5 })));
const run = (...args: string[]) => runCliInProcess(args, { cwd: root, env });

test('T0-CLI-JSON-ERRORS acceptance 1: with --json an error is one line with a JSON object that has a code, and without it the text of before [R1] [R2] [R3]', async () => {
  for (const [args, code, text] of [
    [['init', '--ship-path', 'nowhere'], 'REFUSED', /ship-path/],
    [['-C', path.join(root, 'none'), 'status'], 'REFUSED', /^--cwd /],
    [['next', '--goal', 'g1'], 'MALFORMED_JSON', /^MALFORMED_JSON: /],
    [['init', '--profile', 'nope'], 'ERROR', /^unknown profile/],
    [['doctor'], 'ERROR', /^no claude$/],
    [['next', '--gaol', 'g1'], 'USAGE', /^unknown option '--gaol'/],
    [['card', 'close'], 'USAGE', /^missing required argument/],
  ] as const) {
    const plain = await run(...args);
    assert.match(plain.stderr, /^(aidlc|error): /, args.join(' '));
    for (const flags of [['--json', ...args], [...args, '--json'], ['--no-json', ...args, '--json']]) {
      const r = await run(...flags);
      assert.match(r.stderr, /^\{[^\n]*\}\n$/, flags.join(' '));
      const { error } = JSON.parse(r.stderr) as { error: { code: string; message: string; file?: string } };
      assert.deepEqual([r.status, r.stdout, error.code, error.file], [plain.status, '', code, code === 'MALFORMED_JSON' ? path.join(goals, 'g1.json') : undefined], flags.join(' '));
      assert.match(error.message, text);
      assert.equal(plain.stderr.replace(/^(aidlc|error): /, '').trim(), error.message);
    }
    assert.equal((await run('--json', ...args, '--no-json')).stderr, plain.stderr);
  }
  const web = await run('web', 'nope');
  assert.match(web.stderr, /^web: refused: /);
  assert.deepEqual(await run('--json', 'web', 'nope'), web);
});

test('T0-CLI-JSON-ERRORS acceptance 1: an error beside a result on stdout is the same line [R1] [R2] [R3] [R4]', async () => {
  const { goal } = JSON.parse((await run('goal', 'new', 'write release notes', '--size', 'T1')).stdout) as { goal: string };
  for (const [args, prefix, error] of [
    [['-C', root, 'monitor', 'check', '--bands', 'bands.yaml', '--data', 'data.json', '--file-intent'], 'aidlc: ', { code: 'MALFORMED_JSON', file: incidents }],
    [['run', '--goal', goal], 'aidlc run: ', { code: 'ERROR' }],
  ] as const) {
    const [plain, json] = [await run(...args), await run(...args, '--json')];
    const message = plain.stderr.slice(prefix.length).trimEnd();
    assert.deepEqual([plain.status, plain.stdout === '', plain.stderr.startsWith(prefix)], [1, false, true]);
    assert.deepEqual([json.status, json.stdout, JSON.parse(json.stderr)], [1, plain.stdout, { error: { message, ...error } }]);
  }
});

test('T0-CLI-JSON-ERRORS acceptance 2: the entry prints the same line, and exits with the same code [R1] [R2]', () => {
  const cli = path.resolve(import.meta.dirname, '../../bin/aidlc.js');
  const r = spawnSync(process.execPath, [cli, '--json', 'next', '--goal', 'g1'], { cwd: root, env, encoding: 'utf8' });
  assert.deepEqual([r.status, r.stdout, (JSON.parse(r.stderr) as { error: { code: string } }).error.code], [1, '', 'MALFORMED_JSON']);
});

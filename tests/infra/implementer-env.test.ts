// The implementer that `aidlc run` starts gets no login for an ordinary push or merge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { runProviderFor } from '../../src/cli/main.ts';
import { implementerEnv } from '../../src/core/env-name.ts';
import type { ExecReceipt } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

const HOST = { PATH: '/bin', GH_TOKEN: 'admin', GITHUB_TOKEN: 'admin', ANTHROPIC_API_KEY: 'model', GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'user.name', GIT_CONFIG_VALUE_0: 'n' };

test('the tokens go, the model login and the git settings of the host stay, and gh finds no login', () => {
  const env = implementerEnv('/empty', HOST, 'linux');
  assert.deepEqual([env.GH_TOKEN, env.GITHUB_TOKEN, env.ANTHROPIC_API_KEY, env.GH_CONFIG_DIR], [undefined, undefined, 'model', '/empty']);
  assert.deepEqual([env.GIT_CONFIG_COUNT, env.GIT_CONFIG_KEY_0, env.GIT_CONFIG_VALUE_0, env.GIT_CONFIG_KEY_1, env.GIT_CONFIG_VALUE_1], ['3', 'user.name', 'n', 'credential.helper', '']);
  assert.deepEqual([env.GIT_SSH_COMMAND, env.GIT_TERMINAL_PROMPT], ['false', '0']);
});

test('AIDLC_READ_TOKEN is the one GitHub token the implementer gets', () => {
  const env = implementerEnv('/empty', { ...HOST, AIDLC_READ_TOKEN: 'read-only' }, 'linux');
  assert.deepEqual([env.GH_TOKEN, env.AIDLC_READ_TOKEN, env.GIT_CONFIG_COUNT, env.GIT_CONFIG_KEY_2, env.GIT_CONFIG_VALUE_2], ['read-only', undefined, '4', 'credential.https://github.com.helper', '!gh auth git-credential']);
});

test('aidlc run starts the implementer in this environment, also when a request brings variables of its own', async (t) => {
  const dir = tmpDir('aidlc-implementer-run-');
  const saved = process.env;
  t.after(() => { process.env = saved; });
  process.env = { ...HOST, AIDLC_SESSION: 's' }; // no variable of this computer
  let env: NodeJS.ProcessEnv = {};
  const provider = runProviderFor(dir, async (_command, _args, options) => {
    env = options?.env ?? {};
    return { exitCode: 0, stdout: '{"result":"done"}', stderr: '' } as ExecReceipt;
  });
  await provider.complete({ role: 'planner', prompt: 'p', system: '', effort: 'medium', cwd: dir, env: { GH_TOKEN: 'admin', KEPT: 'yes', AIDLC_READ_TOKEN: '' } });
  assert.deepEqual([env.GH_TOKEN, env.GITHUB_TOKEN, env.ANTHROPIC_API_KEY, env.KEPT, env.GH_CONFIG_DIR, env.AIDLC_STATE_DIR, env.AIDLC_RUN_NO_SHIP, env.AIDLC_SESSION], [undefined, undefined, 'model', 'yes', path.join(dir, 'no-gh-login'), dir, '1', 's']);
});

test('git finds the login of the host for the host, and none for the implementer: helper, helper of one address, askpass program', () => {
  const dir = tmpDir('aidlc-implementer-env-');
  const program = path.join(dir, 'askpass.sh');
  writeFileSync(program, '#!/bin/sh\necho p\n', { mode: 0o755 });
  const helper = '\thelper = "!f() { echo username=u; echo password=p; }; f"\n';
  // From this computer only what starts git: no token, no setting, no home folder and no repository above the folder.
  const own = { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, HOME: dir };
  for (const [name, config] of Object.entries({ helper: `[credential]\n${helper}`, address: `[credential "https://github.com"]\n${helper}`, askpass: '', parameters: '' })) {
    writeFileSync(path.join(dir, name), config);
    const parameters = name === 'parameters' ? { GIT_CONFIG_PARAMETERS: "'credential.helper=!f() { echo username=u; echo password=p; }; f'" } : {};
    const host = { ...own, ...parameters, LC_ALL: 'C', GIT_CEILING_DIRECTORIES: path.dirname(dir), GIT_CONFIG_GLOBAL: path.join(dir, name), GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: name === 'askpass' ? program.replaceAll('\\', '/') : 'false' };
    const fill = (env: NodeJS.ProcessEnv) => spawnSync('git', ['credential', 'fill'], { cwd: dir, env, input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' });
    assert.ok(fill(host).stdout.includes('password=p'), name);
    const none = fill(implementerEnv(dir, host));
    assert.deepEqual([none.status, none.stdout.includes('password'), none.stderr.includes('terminal prompts disabled')], [128, false, true], name);
  }
});

test('GH_HOST goes in any letter case, because gh then finds the login in the key ring of the system', () => {
  const env = implementerEnv('/empty', { ...HOST, GH_HOST: 'github.com', Gh_Host: 'github.com', GH_HOSTS: 'kept', OLD_GH_HOST: 'kept' }, 'win32');
  assert.deepEqual([env.GH_HOST, env.Gh_Host, env.GH_HOSTS, env.OLD_GH_HOST], [undefined, undefined, 'kept', 'kept']);
});

test('git reads the authorization header of the host for the host, and an empty one for the implementer: for every address, for github.com, of the repository', () => {
  const dir = tmpDir('aidlc-implementer-header-');
  const own = { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, HOME: dir };
  const git = (args: string[], env: NodeJS.ProcessEnv) => spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' });
  const header = '\textraHeader = "Authorization: Basic SAMPLE"\n';
  const places = { every: `[http]\n${header}`, address: `[http "https://github.com/"]\n${header}`, repository: '' };
  for (const [name, config] of Object.entries(places)) {
    writeFileSync(path.join(dir, name), config);
    const host = { ...own, GIT_CEILING_DIRECTORIES: path.dirname(dir), GIT_CONFIG_GLOBAL: path.join(dir, name), GIT_CONFIG_NOSYSTEM: '1' };
    // The way in which a checkout step of a CI job keeps its login.
    if (name === 'repository') for (const args of [['init', '-q'], ['config', 'http.https://github.com/.extraheader', 'Authorization: Basic SAMPLE']]) assert.equal(git(args, host).status, 0);
    const read = (env: NodeJS.ProcessEnv) => { const r = git(['config', '--get-urlmatch', 'http.extraHeader', 'https://github.com/o/r.git'], env); return [r.status, r.stdout.trim()]; };
    const below = implementerEnv(dir, { ...host, GIT_CONFIG_COUNT: '-2' }); // a count that git refuses
    assert.deepEqual([read(host), read(implementerEnv(dir, host)), read(below), below.GIT_CONFIG_KEY_0], [[0, 'Authorization: Basic SAMPLE'], [0, ''], [0, ''], 'credential.helper'], name);
  }
});

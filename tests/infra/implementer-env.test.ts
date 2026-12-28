// The implementer that `aidlc run` starts holds nothing that can push or merge.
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
  assert.deepEqual([env.GIT_CONFIG_COUNT, env.GIT_CONFIG_VALUE_0, env.GIT_CONFIG_KEY_1, env.GIT_CONFIG_VALUE_1], ['2', 'n', 'credential.helper', '']);
  assert.deepEqual([env.GIT_SSH_COMMAND, env.GIT_TERMINAL_PROMPT], ['false', '0']);
});

test('AIDLC_READ_TOKEN is the one GitHub token the implementer gets', () => {
  const env = implementerEnv('/empty', { ...HOST, AIDLC_READ_TOKEN: 'read-only' }, 'linux');
  assert.deepEqual([env.GH_TOKEN, env.AIDLC_READ_TOKEN, env.GIT_CONFIG_VALUE_2], ['read-only', undefined, '!gh auth git-credential']);
});

test('aidlc run starts the implementer in this environment, also when a request brings variables of its own', async () => {
  const dir = tmpDir('aidlc-implementer-run-');
  let env: NodeJS.ProcessEnv = {};
  const provider = runProviderFor(dir, async (_command, _args, options) => {
    env = options?.env ?? {};
    return { exitCode: 0, stdout: '{"result":"done"}', stderr: '' } as ExecReceipt;
  });
  await provider.complete({ role: 'planner', prompt: 'p', system: '', effort: 'medium', cwd: dir, env: { GH_TOKEN: 'admin', KEPT: 'yes', AIDLC_READ_TOKEN: '', GIT_CONFIG_COUNT: '' } });
  assert.deepEqual([env.GH_TOKEN, env.KEPT, env.GIT_CONFIG_COUNT, env.GH_CONFIG_DIR, env.AIDLC_STATE_DIR, env.AIDLC_RUN_NO_SHIP], [undefined, 'yes', '1', path.join(dir, 'no-gh-login'), dir, '1']);
});

test('git finds the login of the host for the host, and none for the implementer: helper, helper of one address, askpass program', () => {
  const dir = tmpDir('aidlc-implementer-env-');
  const program = path.join(dir, 'askpass.sh');
  writeFileSync(program, '#!/bin/sh\necho p\n', { mode: 0o755 });
  const helper = '\thelper = "!f() { echo username=u; echo password=p; }; f"\n';
  for (const [name, config] of Object.entries({ helper: `[credential]\n${helper}`, address: `[credential "https://github.com"]\n${helper}`, askpass: '', parameters: '' })) {
    writeFileSync(path.join(dir, name), config);
    // No setting or token of this computer: a failed assertion prints what git answers.
    const own = { AIDLC_READ_TOKEN: '', GIT_CONFIG_COUNT: '', GIT_CONFIG_PARAMETERS: name === 'parameters' ? "'credential.helper=!f() { echo username=u; echo password=p; }; f'" : '' };
    const host = { ...process.env, ...own, GIT_CONFIG_GLOBAL: path.join(dir, name), GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: name === 'askpass' ? program.replaceAll('\\', '/') : 'false' };
    const fill = (env: NodeJS.ProcessEnv) => spawnSync('git', ['credential', 'fill'], { cwd: dir, env, input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' });
    assert.match(fill(host).stdout, /password=p/, name);
    assert.doesNotMatch(fill(implementerEnv(dir, host)).stdout, /password/, name);
  }
});

// Card T1-TEXT-PILOT-BOUNDARY: the pilot worker's filesystem boundary (plans/agent-text-audit.md, section Pilot).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boundaryCommand } from '../../eval/text-ablation/scripts/pilot-boundary.ts';

const base = {
  distro: 'Ubuntu', root: 'D:\\Projects\\AIDLC', run: 'D:\\k\\runs\\A-1', tools: '/opt/pilot-tools', egress: 'api.example.test:443',
  env: { HOME: '/work/home', PATH: '/tools/bin:/usr/bin' }, pass: ['ANTHROPIC_API_KEY'],
  argv: ['/tools/bin/claude', '-p', 'task'], host: { ANTHROPIC_API_KEY: 'k', GH_TOKEN: 'g', SystemRoot: 'C:\\Windows', WSLENV: 'GH_TOKEN' },
};

test('acceptance 1: wsl.exe starts the boundary script in new user, mount, pid and IPC namespaces with the run, the tools, the names to pass, the one egress host and port, the fixed values and the worker argv [R1]', () => {
  const c = boundaryCommand(base);
  assert.equal(c.command, 'wsl.exe');
  assert.deepEqual(c.args.slice(0, 12), ['-d', 'Ubuntu', '--exec', '/usr/bin/unshare', '--user', '--map-root-user', '--mount', '--pid', '--ipc', '--fork', '--kill-child', '/bin/sh']);
  assert.match(c.args[12]!, /^(\/mnt\/[a-z])?\/.+\/eval\/text-ablation\/scripts\/pilot-boundary\.sh$/);
  assert.equal(boundaryCommand({ ...base, run: 'E:\\runs\\A-1' }).args[13], '/mnt/e/runs/A-1');
  assert.equal(boundaryCommand({ ...base, run: 'D:\\..\\..\\k\\runs\\A-1' }).args[13], '/mnt/d/k/runs/A-1');
  assert.deepEqual(c.args.slice(13), ['/mnt/d/k/runs/A-1', '/opt/pilot-tools', 'ANTHROPIC_API_KEY', 'api.example.test:443', 'HOME=/work/home', 'PATH=/tools/bin:/usr/bin', '/tools/bin/claude', '-p', 'task']);
});

test('acceptance 2: the wsl.exe environment holds SystemRoot, WSLENV naming only the passed names, and their host values; no other host variable [R5]', () => {
  assert.deepEqual(boundaryCommand(base).env, { SystemRoot: 'C:\\Windows', WSLENV: 'ANTHROPIC_API_KEY', ANTHROPIC_API_KEY: 'k' });
  assert.deepEqual(boundaryCommand({ ...base, pass: ['ANTHROPIC_API_KEY', 'ABSENT'] }).env.WSLENV, 'ANTHROPIC_API_KEY:ABSENT');
});

test('acceptance 3: a run directory that holds or lies in the original checkout, a run path without a drive letter, a relative tools path, an egress value other than one host and port, and a malformed variable name are refused [R7]', () => {
  for (const run of ['D:\\Projects\\AIDLC\\runs\\A-1', 'd:\\projects\\aidlc\\runs', 'D:\\Projects\\AIDLC\\..runs', 'D:\\Projects\\AIDLC', 'D:\\Projects', '\\\\server\\share\\run', 'runs\\A-1']) {
    assert.throws(() => boundaryCommand({ ...base, run }), /run directory/, run);
  }
  assert.throws(() => boundaryCommand({ ...base, tools: 'opt/pilot-tools' }), /tools/);
  for (const egress of ['', 'api.example.test', '*.example.test:443', 'api.example.test:443,github.com:443', 'API.example.test:443', 'api.example.test:0', 'api.example.test:65536', 'api.example.test:0443', '-x.test:443', 'x.test:443\n']) {
    assert.throws(() => boundaryCommand({ ...base, egress }), /egress/, egress);
  }
  assert.equal(boundaryCommand({ ...base, egress: '127.0.0.1:65535' }).args[16], '127.0.0.1:65535');
  for (const name of ['A/p', 'A:B', '1A', 'A B', '', 'WSLENV', 'wslenv', 'HTTPS_PROXY', 'https_proxy']) {
    assert.throws(() => boundaryCommand({ ...base, pass: [name] }), /variable name/, name);
    assert.throws(() => boundaryCommand({ ...base, env: { [name]: 'v' } }), /variable name/, name);
  }
});

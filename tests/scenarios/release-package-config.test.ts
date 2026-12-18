// Card T0-PACKAGE-CONFIG-STOP (issue 1123): a package attempt with a candidate digest stops with release-config when a
// required operation is NOT CONFIGURED or the ops configuration is unreadable, as a staging attempt does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, driveCardToDone, opsNotConfigured, candidateShaFor } from './_harness.ts';
import { ReleaseRunner } from '../../src/loop/release-runner.ts';
import { DeliveryOpsConfig, type OpsLoad } from '../../src/delivery/ops.ts';
import type { SyncRunner } from '../../src/probes/exec.ts';

type Fx = ReturnType<typeof makeFixture>;

const NEXT_ACTION = 'bind the required operations in aidlc.ops.json (see docs/DELIVERY-OPS.md); an inactive optional target does not require them';
const DIGEST_NEED = 'immutable candidate digest (aidlc release candidate)';
const SHA_NEED = 'source sha bound to the verified goal candidate';
const unreadable: OpsLoad = { status: 'unreadable', file: 'memory', error: 'x' };
const bound = (roles: string[]): OpsLoad => ({ status: 'configured', file: 'memory', config: DeliveryOpsConfig.parse({ schemaVersion: 1, environments: {}, operations: roles.map((role) => ({ role, command: [`${role}-cmd`] })) }) });
const noCommand: SyncRunner = (command) => assert.fail(`no command runs in PREPARE: ${command}`);

/** A package goal driven to DELIVER: its id and the id of its PREPARE attempt. */
function toPackage(fx: Fx): { goalId: string; attemptId: string } {
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goal = goalForCards(fx, ['T1-HELLO'], { target: 'package' });
  driveCardToDone(fx, goal.id, 'T1-HELLO');
  assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');
  const rep = fx.controller.report({ goalId: goal.id, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  const attemptId = rep.directive.kind === 'release' ? rep.directive.attemptId : '';
  assert.ok(attemptId, JSON.stringify(rep.directive));
  return { goalId: goal.id, attemptId };
}

const runnerFor = (fx: Fx, opsLoad: OpsLoad) => new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner: noCommand, opsLoad, now: fx.now });

test('T0-PACKAGE-CONFIG-STOP acceptance 1: a package attempt with a candidate digest stops with release-config for each missing binding and for an unreadable configuration', () => {
  const rows: Array<[label: string, ops: OpsLoad, detail: string]> = [
    ['no ops file', opsNotConfigured, 'operation build: NOT CONFIGURED; operation package: NOT CONFIGURED'],
    ['unreadable', unreadable, 'ops config unreadable: x (memory)'],
    ['only package bound', bound(['package']), 'operation build: NOT CONFIGURED'],
    ['only build bound', bound(['build']), 'operation package: NOT CONFIGURED'],
  ];
  for (const [label, ops, detail] of rows) {
    const fx = makeFixture();
    try {
      const { goalId, attemptId } = toPackage(fx);
      const runner = runnerFor(fx, ops);
      const attempt = runner.setCandidate(fx.goal(goalId), fx.store.getRelease(attemptId)!, { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') });
      const r = runner.next(fx.goal(goalId), attempt);
      assert.equal(r.directive.kind, 'stop', `${label}: ${r.directive.narration}`);
      const s = r.attempt.stop;
      assert.deepEqual([r.attempt.state, r.attempt.disposition, s?.reason, s?.detail, s?.nextAction, s?.global], ['STOP', 'failed', 'release-config', detail, NEXT_ACTION, false], label);
      assert.deepEqual(fx.store.getRelease(attemptId), r.attempt, `${label}: the store holds the STOP`);
      const rep = fx.controller.report({ goalId, generation: 0, result: 'release-result', attemptId, data: {} });
      assert.equal(rep.directive.kind, 'stop', label);
      assert.equal(fx.goal(goalId).stop?.reason, 'release-config', label);
    } finally {
      fx.cleanup();
    }
  }
});

test('T0-PACKAGE-CONFIG-STOP acceptance 2: aidlc release next stops a package attempt with a candidate digest in a repository with no aidlc.ops.json', () => {
  const fx = makeFixture();
  try {
    const { goalId, attemptId } = toPackage(fx);
    const cli = (...args: string[]) => spawnSync(process.execPath, [path.resolve('src/cli/main.ts'), ...args], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root }, encoding: 'utf8', timeout: 60_000 });
    const cand = cli('release', 'candidate', attemptId, '--digest', 'c1', '--sha', candidateShaFor('T1-HELLO'));
    assert.equal(cand.status, 0, cand.stderr);
    const res = cli('release', 'next', attemptId, '--json');
    assert.equal(res.status, 0, res.stderr);
    const out = JSON.parse(res.stdout) as { attempt: { state: string }; directive: { kind: string; stop?: { reason: string; detail: string } } };
    assert.deepEqual([out.directive.kind, out.attempt.state, out.directive.stop?.reason, out.directive.stop?.detail], ['stop', 'STOP', 'release-config', 'operation build: NOT CONFIGURED; operation package: NOT CONFIGURED']);
    assert.equal(fx.goal(goalId).stop?.reason, 'release-config');
  } finally {
    fx.cleanup();
  }
});

test('T0-PACKAGE-CONFIG-STOP acceptance 3: a package attempt with no candidate digest, or with both roles bound, is asked to prepare and nothing is written', () => {
  const rows: Array<[label: string, ops: OpsLoad, candidate: { candidateDigest: string; sourceSha: string } | undefined, needs: string[]]> = [
    ['no candidate, no ops file', opsNotConfigured, undefined, [DIGEST_NEED, SHA_NEED, 'operation build: NOT CONFIGURED', 'operation package: NOT CONFIGURED']],
    ['empty digest, unreadable', unreadable, { candidateDigest: '', sourceSha: candidateShaFor('T1-HELLO') }, [DIGEST_NEED, 'ops config unreadable: x (memory)']],
    ['empty source sha, both bound', bound(['build', 'package']), { candidateDigest: 'c1', sourceSha: '' }, [SHA_NEED]],
    ['every need met', bound(['build', 'package']), { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') }, ['install/run proof']],
  ];
  for (const [label, ops, candidate, needs] of rows) {
    const fx = makeFixture();
    try {
      const { goalId, attemptId } = toPackage(fx);
      const runner = runnerFor(fx, ops);
      const attempt = candidate ? runner.setCandidate(fx.goal(goalId), fx.store.getRelease(attemptId)!, candidate) : fx.store.getRelease(attemptId)!;
      const before = JSON.stringify(fx.store.getRelease(attemptId));
      const events = fx.events(goalId).length;
      const r = runner.next(fx.goal(goalId), attempt);
      assert.deepEqual([r.directive.kind, r.directive.kind === 'prepare' ? r.directive.needs : undefined], ['prepare', needs], label);
      assert.equal(JSON.stringify(fx.store.getRelease(attemptId)), before, `${label}: the attempt is not written`);
      assert.equal(fx.events(goalId).length, events, `${label}: no journal event`);
    } finally {
      fx.cleanup();
    }
  }
});

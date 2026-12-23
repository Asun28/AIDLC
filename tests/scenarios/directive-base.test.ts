// Card T0-LOOP-DEAD-PARAMS: the goal controller builds the directive base fields in one place, two unused private
// parameters are gone, and each directive the removed closure built keeps the JSON text of main.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, driveCardToDone, actorA, actorB, T0 } from './_harness.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import { HOUR_MS } from '../../src/core/types.ts';

const src = (file: string) => readFileSync(new URL(`../../src/loop/${file}`, import.meta.url), 'utf8');

test('acceptance 1: controller.ts writes the goalState and skills base fields once [R1]', () => {
  const text = src('controller.ts');
  assert.equal(text.match(/\bgoalState\s*:\s*\w+\s*\.\s*state\b/g)?.length, 1);
  assert.equal(text.match(/\bskills\s*:\s*\w+\s*\.\s*routing\s*\.\s*skills\s*\?\?\s*\[\s*\]/g)?.length, 1);
});

test('acceptance 2: controller.ts holds no void now [R2]', () => {
  assert.equal(src('controller.ts').match(/\bvoid\s+now\b/g)?.length ?? 0, 0);
});

test('acceptance 3: the method defaultEnvironment of release-runner.ts names no fallback [R3]', () => {
  const text = src('release-runner.ts');
  const start = text.search(/\bprivate\s+defaultEnvironment\s*\(/);
  const end = text.indexOf('\n  }\n', start);
  assert.ok(start >= 0 && end > start, 'release-runner.ts declares defaultEnvironment');
  assert.equal(text.slice(start, end).match(/\bfallback\b/g)?.length ?? 0, 0);
});

test('acceptance 4: the JSON of each directive of the closure paths and of verify-arc is the text of main [R4]', () => {
  const fx = makeFixture();
  try {
    for (const id of ['T1-A', 'T1-B', 'T1-C']) writeCard(fx, { id, title: id });
    const [a, b, c] = ['T1-A', 'T1-B', 'T1-C'].map((id) => goalForCards(fx, [id]).id) as [string, string, string];
    const json = (id: string) => JSON.stringify(fx.controller.next(id));
    const base = (id: string, state: string) => `"goalId":"${id}","generation":0,"revision":0,"goalState":"${state}","deadline":"2026-09-11T03:00:00.000Z"`;
    setActorForTests(actorB);
    assert.equal(json(a), `{${base(a, 'RUN')},"narration":"Goal is coordinated by session win-A (generation 0). Attach read-only, or take over after reconciliation with \`aidlc goal takeover\` once the lease expires.","skills":["tdd"],"kind":"wait","on":"owner:win-A","until":"2026-09-11T00:10:00.000Z","pollSeconds":120}`);
    setActorForTests(actorA);
    driveCardToDone(fx, a, 'T1-A');
    const arc = `{${base(a, 'VERIFY_ARC')},"narration":"All required cards closed. Verify the whole goal on the final integrated artifact, then report arc-verified with the check results as its evidence (\`aidlc report --goal ${a} --result arc-verified --data '{\\"evidence\\":\\"\\"}'\`; empty evidence is refused) or arc-failed (with the coherent repair cards).","skills":["tdd"],"kind":"verify-arc","cards":["T1-A"],"integratedChecks":["requested outcome verified on the integrated candidate"],"repairCyclesLeft":1}`;
    assert.equal(json(a), arc);
    assert.equal(json(a), arc);
    fx.controller.report({ goalId: a, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
    assert.equal(json(a), `{${base(a, 'DONE')},"narration":"Goal is DONE. Return the existing result; perform no further task work.","skills":["tdd"],"kind":"done","evidence":{"stages":{"development":"pass","package":"not_requested","staging":"not_requested","production":"not_requested","migration":"not_requested","operations":"not_requested"},"cards":["T1-A"]}}`);
    const op = fx.ops.recordIntent({ kind: 'merge', goalId: b, target: 'main', ownerGeneration: 0, timeoutMs: 60_000 }, T0).id;
    assert.equal(json(b), `{${base(b, 'RUN')},"narration":"No new mutation is admitted while 1 operation(s) of this goal are unresolved. Operation ${op} (merge, intended) has no recorded outcome; check the issuing command and provider before recording its current outcome with \`aidlc ops reconcile ${op} --status <succeeded|failed|running|cancelled|UNKNOWN>\`.","skills":["tdd"],"kind":"wait","on":"reconcile:${op}","until":"2026-09-11T03:05:00.000Z","pollSeconds":60}`);
    fx.advance(4 * HOUR_MS);
    const graceStop = `"stop":{"reason":"time","detail":"reconciliation grace expired with unresolved operations","nextAction":"hand off the exact environment and unresolved operation ids to the named owner","global":true,"at":"2026-09-11T04:00:00.000Z","unresolvedOperations":["${op}"]}}`;
    assert.equal(json(b), `{${base(b, 'STOP')},"narration":"Reconciliation grace expired.","skills":["tdd"],"kind":"stop",${graceStop}`);
    assert.equal(json(c), `{${base(c, 'STOP')},"narration":"Admission deadline reached; no new planned work.","skills":["tdd"],"kind":"stop","stop":{"reason":"time","detail":"goal admission deadline 2026-09-11T03:00:00.000Z reached","nextAction":"hand off with the existing branches/PRs and evidence; an extension must be explicit and recorded (aidlc goal extend)","global":false,"at":"2026-09-11T04:00:00.000Z","unresolvedOperations":[]}}`);
    assert.equal(json(b), `{${base(b, 'STOP')},"narration":"Goal is terminal. Late wakeups do no new work.","skills":["tdd"],"kind":"stop",${graceStop}`);
  } finally {
    setActorForTests(actorA);
    fx.cleanup();
  }
});

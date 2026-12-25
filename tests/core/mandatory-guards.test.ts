import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOAL_TRANSITIONS, GoalTransitionError, assertGoalTransition, type GoalGuards } from '../../src/core/goal-machine.ts';
import { RELEASE_TRANSITIONS, ReleaseTransitionError, assertReleaseTransition, type ReleaseGuards } from '../../src/core/release-machine.ts';
import type { DeliveryTarget, ReleaseState } from '../../src/core/types.ts';
import { T0, auth, goal, release } from './_fixtures.ts';

/** The shortest path from `from` to DONE through the steps that `accepts` allows, or undefined. */
function pathToDone<S extends string>(table: Record<S, S[]>, from: S, refusal: new (...args: never[]) => Error, accepts: (at: S, to: S) => boolean): S[] | undefined {
  const paths = [[from]];
  for (const p of paths) {
    const at = p.at(-1)!;
    if (at === 'DONE') return p;
    for (const to of Object.keys(table) as S[]) {
      if (paths.some((q) => q.at(-1) === to)) continue;
      try {
        if (accepts(at, to)) paths.push([...p, to]);
      } catch (err) {
        if (!(err instanceof refusal)) throw err;
      }
    }
  }
  return undefined;
}

const GOAL: Required<GoalGuards> = { intentAccepted: true, projectionAuthorized: true, requiredCardsClosed: true, integratedAcceptancePassed: true, deliveryVerified: true, closureComplete: true, repairCycleAvailable: true, revisionAccepted: true };
const goalPath = (target: DeliveryTarget, without: GoalGuards = {}) => pathToDone(GOAL_TRANSITIONS, 'PLAN', GoalTransitionError, (state, to) => (assertGoalTransition(goal({ state, terminal: state === 'STOP' }, target), to, { ...GOAL, ...without }), true));

const effects = { candidateDigest: 'cand-1', environment: 'prod', operations: ['deploy'] };
const [STAGING, PRODUCTION] = [auth({ kind: 'staging', ...effects }), auth({ kind: 'production', ...effects })];
const RELEASE: ReleaseGuards = { candidateVerified: true, packageRunProof: true, stagingVerified: true, providersConfigured: true, health: 'PASS', closureComplete: true, effects, authorizations: [STAGING, PRODUCTION], now: T0 };
// RECOVER ends as `recovered`, never as a delivery: with no `recoveryApplicable` guard its transition answers a stop, so no path here takes it.
const releasePath = (target: DeliveryTarget, without: ReleaseGuards = {}) => pathToDone(RELEASE_TRANSITIONS, 'PREPARE', ReleaseTransitionError, (state, to) => assertReleaseTransition(release({ state, target }), to, { ...RELEASE, ...without }) === undefined);

test('T0-UNUSED-WAIT-EDGES acceptance 1: no accepted path takes a goal to DONE without one of its mandatory guards', () => {
  const mandatory = ['intentAccepted', 'projectionAuthorized', 'requiredCardsClosed', 'integratedAcceptancePassed', 'closureComplete'] as const;
  const found = (['development', 'production'] as const).flatMap((target) => [...mandatory, ...(target === 'production' ? ['deliveryVerified' as const] : [])].map((guard) => [target, guard, goalPath(target, { [guard]: false })]));
  assert.deepEqual(found.filter(([, , path]) => path), []);
  assert.deepEqual(goalPath('development'), ['PLAN', 'CARDS', 'RUN', 'VERIFY_ARC', 'CLOSE', 'DONE']);
  assert.deepEqual(goalPath('production'), ['PLAN', 'CARDS', 'RUN', 'VERIFY_ARC', 'DELIVER', 'CLOSE', 'DONE']);
});

test('T0-UNUSED-WAIT-EDGES acceptance 2: no accepted path takes a release to a delivered DONE without one of the mandatory guards of its target', () => {
  const staging: ReleaseGuards[] = [{ candidateVerified: false }, { providersConfigured: false }, { stagingVerified: false }, { authorizations: [PRODUCTION] }];
  const rows: Array<[DeliveryTarget, ReleaseState[], ReleaseGuards[]]> = [
    ['package', ['PREPARE', 'DONE'], [{ packageRunProof: false }]],
    ['staging', ['PREPARE', 'STAGE', 'DONE'], staging],
    ['production', ['PREPARE', 'STAGE', 'CHECKPOINT', 'APPLY', 'OBSERVE', 'CLOSE', 'DONE'], [...staging, { authorizations: [STAGING] }, { health: 'INSUFFICIENT_DATA' }, { closureComplete: false }]],
  ];
  assert.deepEqual(rows.flatMap(([target, , guards]) => guards.map((without) => [target, without, releasePath(target, without)])).filter(([, , path]) => path), []);
  for (const [target, path] of rows) assert.deepEqual(releasePath(target), path);
});

test('T0-UNUSED-WAIT-EDGES acceptance 3: a goal enters WAIT from RUN alone, no release enters it, and a stored release WAIT only stops', () => {
  const into = <S extends string>(table: Record<S, S[]>) => (Object.keys(table) as S[]).filter((from) => table[from].includes('WAIT' as S));
  assert.deepEqual([into(GOAL_TRANSITIONS), GOAL_TRANSITIONS.WAIT, into(RELEASE_TRANSITIONS), RELEASE_TRANSITIONS.WAIT], [['RUN'], ['RUN', 'PLAN', 'STOP'], [], ['STOP']]);
});

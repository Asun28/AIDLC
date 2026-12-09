import { describe, test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as machine from '../../src/core/card-machine.ts';
import { selectCardState, type CardEvidence } from '../../src/core/card-machine.ts';
import { makeStop } from '../../src/core/stop.ts';
import { RECONCILE_GRACE_MS, addMs } from '../../src/core/types.ts';
import { T0, T_CARD_DEADLINE } from './_fixtures.ts';
import { cardFamily } from '../infra/card-family.ts';

function ev(overrides: Partial<CardEvidence> = {}): CardEvidence {
  return {
    now: T0,
    deadline: T_CARD_DEADLINE,
    unknownOperations: [],
    prepared: true,
    mergeVerified: false,
    closureComplete: false,
    reviewBlockPending: false,
    reviewExhausted: false,
    buildIncomplete: false,
    candidateReady: false,
    ownershipCurrent: true,
    ...overrides,
  };
}

describe('card state precedence (Q8 / Q18)', () => {
  test('Q18: an issued operation with unknown outcome is reconciled first; no new mutation is admitted', () => {
    const d = selectCardState(ev({ unknownOperations: ['op-1'], candidateReady: true, mergeVerified: true, closureComplete: true }));
    assert.equal(d.state, 'WAIT');
    assert.equal(d.admitMutations, false);
    assert.match(d.reason, /reconciling unknown operations: op-1/);
  });

  test('Q18: within the five-minute grace reconciliation may continue; after it the branch stops with UNKNOWN retained', () => {
    const grace = selectCardState(ev({ unknownOperations: ['op-1'], now: addMs(T_CARD_DEADLINE, RECONCILE_GRACE_MS - 1) }));
    assert.equal(grace.state, 'WAIT');
    const expired = selectCardState(ev({ unknownOperations: ['op-1'], now: addMs(T_CARD_DEADLINE, RECONCILE_GRACE_MS) }));
    assert.equal(expired.state, 'STOP');
    assert.equal(expired.stop?.reason, 'time');
    assert.deepEqual(expired.stop?.unresolvedOperations, ['op-1']);
    assert.equal(expired.admitMutations, false);
  });

  test('a recorded terminal reason is returned as STOP before any other evidence', () => {
    const stop = makeStop('cancelled', 'user cancelled', 'none', { at: T0 });
    const d = selectCardState(ev({ terminal: stop, mergeVerified: true, closureComplete: true }));
    assert.equal(d.state, 'STOP');
    assert.equal(d.stop, stop);
  });

  test('Q23: a stale ownership generation stops with STOP/ownership', () => {
    const d = selectCardState(ev({ ownershipCurrent: false, candidateReady: true }));
    assert.equal(d.state, 'STOP');
    assert.equal(d.stop?.reason, 'ownership');
  });

  test('a capability blocker stops the branch (not globally)', () => {
    const d = selectCardState(ev({ capabilityBlocker: 'advisory ship can merge a known defect before the skill reads it' }));
    assert.equal(d.state, 'STOP');
    assert.equal(d.stop?.reason, 'capability');
    assert.equal(d.stop?.global, false);
  });

  test('Q8: merge verified plus complete closure is DONE with no new work', () => {
    const d = selectCardState(ev({ mergeVerified: true, closureComplete: true, runningOperation: 'op-2' }));
    assert.equal(d.state, 'DONE');
    assert.equal(d.admitMutations, false);
  });

  test('a known running operation is WAIT (attach), not a duplicate dispatch', () => {
    const d = selectCardState(ev({ runningOperation: 'review-1', candidateReady: true }));
    assert.equal(d.state, 'WAIT');
    assert.match(d.reason, /review-1/);
  });

  test('Q8: merged but closure incomplete selects CLOSE regardless of card status text', () => {
    const d = selectCardState(ev({ mergeVerified: true }));
    assert.equal(d.state, 'CLOSE');
    assert.equal(d.admitMutations, true);
  });

  test('Q8: the admission deadline stops new planned work (grace does not admit)', () => {
    const d = selectCardState(ev({ now: T_CARD_DEADLINE, candidateReady: true }));
    assert.equal(d.state, 'STOP');
    assert.equal(d.stop?.reason, 'time');
    assert.match(d.stop?.nextAction ?? '', /extension must be explicit/);
    const stillOpen = selectCardState(ev({ now: addMs(T_CARD_DEADLINE, -1), candidateReady: true }));
    assert.equal(stillOpen.state, 'SHIP');
  });

  test('Q6: exhausted review allowance is STOP/review; exhausted repair is STOP/card', () => {
    assert.equal(selectCardState(ev({ reviewExhausted: true })).stop?.reason, 'review');
    const repair = selectCardState(ev({ repairExhausted: 'same cause twice' }));
    assert.equal(repair.state, 'STOP');
    assert.equal(repair.stop?.reason, 'card');
  });

  test('ordering: PREPARE before REVIEW-FIX before BUILD before SHIP', () => {
    assert.equal(selectCardState(ev({ prepared: false, reviewBlockPending: true, buildIncomplete: true, candidateReady: true })).state, 'PREPARE');
    assert.equal(selectCardState(ev({ reviewBlockPending: true, buildIncomplete: true, candidateReady: true })).state, 'REVIEW_FIX');
    assert.equal(selectCardState(ev({ buildIncomplete: true, candidateReady: true })).state, 'BUILD');
    assert.equal(selectCardState(ev({ candidateReady: true })).state, 'SHIP');
    assert.equal(selectCardState(ev()).state, 'BUILD');
  });
});

describe('the CI wait checkpoint (T0-SHIP-CI-WAIT)', () => {
  test('acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]', () => {
    const d = selectCardState(ev({ candidateReady: true, ciWait: 42 }));
    assert.equal(d.state, 'WAIT');
    assert.match(d.reason, /CI wait/);
    assert.match(d.reason, /42/);
    assert.equal(d.admitMutations, false, 'a CI wait admits no new mutation, as the WAIT of a running operation');
  });
  // Each row: the outcome, the state its evidence selects without a CI wait, and the evidence (a ready candidate where it applies).
  const ready = { candidateReady: true };
  const others: Array<[string, string, Partial<CardEvidence>]> = [
    ['unknown operation', 'WAIT', { ...ready, unknownOperations: ['op-1'] }], ['expired grace', 'STOP', { ...ready, unknownOperations: ['op-1'], now: addMs(T_CARD_DEADLINE, RECONCILE_GRACE_MS) }],
    ['terminal', 'STOP', { ...ready, terminal: makeStop('cancelled', 'user cancelled', 'none', { at: T0 }) }], ['stale ownership', 'STOP', { ...ready, ownershipCurrent: false }],
    ['capability blocker', 'STOP', { ...ready, capabilityBlocker: 'advisory ship' }], ['DONE', 'DONE', { ...ready, mergeVerified: true, closureComplete: true }],
    ['running operation', 'WAIT', { ...ready, runningOperation: 'review-1' }], ['CLOSE', 'CLOSE', { ...ready, mergeVerified: true }],
    ['review exhausted', 'STOP', { ...ready, reviewExhausted: true }],
    ['repair exhausted', 'STOP', { ...ready, repairExhausted: 'same cause twice' }], ['PREPARE', 'PREPARE', { ...ready, prepared: false }],
    ['REVIEW_FIX', 'REVIEW_FIX', { ...ready, reviewBlockPending: true }], ['BUILD', 'BUILD', { ...ready, buildIncomplete: true }],
    ['final BUILD', 'BUILD', { candidateReady: false, buildIncomplete: false }],
  ];
  for (const [name, state, evidence] of others) {
    test(`acceptance 3: the ${name} decision is the same with a CI wait [R3]`, () => {
      const without = selectCardState(ev(evidence));
      assert.equal(without.state, state, `the evidence selects the ${name} outcome`);
      assert.deepEqual(selectCardState(ev({ ...evidence, ciWait: 42 })), without);
    });
  }
  test('acceptance 3: the deadline reached decision is the same with a CI wait except the next action (T0-SHIP-CI-WAIT-EXTEND R6)', () => {
    const [without, withWait] = [selectCardState(ev({ ...ready, now: T_CARD_DEADLINE })), selectCardState(ev({ ...ready, now: T_CARD_DEADLINE, ciWait: 42 }))];
    const drop = (d: typeof without) => ({ ...d, stop: { ...d.stop!, nextAction: undefined } });
    assert.equal(without.state, 'STOP', 'the evidence selects the deadline reached outcome');
    assert.deepEqual(drop(withWait), drop(without));
    assert.notEqual(withWait.stop?.nextAction, without.stop?.nextAction);
  });
});

describe('the PR of the CI WAIT decision (T0-SHIP-CI-WAIT-GUARDS)', () => {
  test('acceptance 1: the CI WAIT decision carries ciWait 42 [R1]', () => assert.equal(selectCardState(ev({ candidateReady: true, ciWait: 42 })).ciWait, 42));
  const rows: Array<[string, string, Partial<CardEvidence>]> = [
    ['SHIP', 'SHIP', { candidateReady: true }], ['BUILD', 'BUILD', { candidateReady: true, buildIncomplete: true, ciWait: 42 }],
    ['WAIT (running operation)', 'WAIT', { candidateReady: true, runningOperation: 'review-1', ciWait: 42 }], ['STOP (deadline)', 'STOP', { candidateReady: true, now: T_CARD_DEADLINE, ciWait: 42 }],
  ];
  for (const [name, state, evidence] of rows) {
    test(`acceptance 1: the ${name} decision carries no ciWait [R1]`, () => {
      const d = selectCardState(ev(evidence));
      assert.deepEqual([d.state, 'ciWait' in d], [state, false]);
    });
  }
});

test('T0-CARD-REASONS-ONCE acceptance 1: card-machine.ts holds each reason text once as its constant, and card-runner.ts holds none [R1] [R4]', () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
  const src = read('../../src/core/card-machine.ts');
  // Every file of the card runner (src/loop/card-*.ts); a site names its file and line.
  const runner = cardFamily(path.resolve(import.meta.dirname, '..', '..')).map((file) => [file, read(`../../${file}`)] as const);
  const sites = (text: string) => runner.flatMap(([file, code]) => code.split('\n').flatMap((line, i) => (line.includes(text) ? [`${file}:${i + 1}`] : [])));
  const reasons: Array<[string, string]> = [['CLOSE_REASON', 'merge verified; complete only missing closure steps'], ['REVIEW_EXHAUSTED_REASON', 'review allowance exhausted'], ['REVIEW_FIX_REASON', 'resolve candidate defects or document dispute within remaining review allowance'], ['SHIP_REASON', 'dispatch/resume the existing ship path with preserved base and mode']];
  const found = reasons.map(([name, text]) => [name, src.split(text).length - 1, sites(text), (machine as Record<string, unknown>)[name]]);
  assert.deepEqual(found, reasons.map(([name, text]) => [name, 1, [], text]));
});

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARC_LIMIT_MS,
  CARD_LIMIT_MS,
  Card,
  EffortLevel,
  CardId,
  CardRun,
  CiLedger,
  Goal,
  IsoTimestamp,
  RECONCILE_GRACE_MS,
  PreReviewRound,
  ReleaseAttempt,
  ReviewEffortLevel,
  ReviewInvocation,
  ReviewLedger,
  RoundCoverage,
  RoutingResult,
  StopRecord,
  Verdict,
  addMs,
  minIso,
  nowIso,
} from '../../src/core/types.ts';
import { T0, card, cardRun, goal, release, routing } from './_fixtures.ts';

describe('types: primitives', () => {
  test('IsoTimestamp accepts toISOString output and rejects offsets / prose', () => {
    assert.equal(IsoTimestamp.safeParse(T0).success, true);
    assert.equal(IsoTimestamp.safeParse(nowIso()).success, true);
    assert.equal(IsoTimestamp.safeParse('2026-09-11T00:00:00+02:00').success, false);
    assert.equal(IsoTimestamp.safeParse('yesterday').success, false);
  });

  test('CardId enforces the scaffold regex (case-sensitive)', () => {
    for (const ok of ['T0-SCAFFOLD', 'T2-API', 'T3-REVIEW-GATE', 'T311-AIDLC-LOOP']) assert.equal(CardId.safeParse(ok).success, true, ok);
    for (const bad of ['t1-foo', 'T1_FOO', 'my-task', 'T1-', 'T1-foo', 'T?-EXAMPLE']) assert.equal(CardId.safeParse(bad).success, false, bad);
  });

  test('addMs / minIso are pure on ISO strings', () => {
    assert.equal(addMs(T0, 60_000), '2026-09-11T00:01:00.000Z');
    assert.equal(minIso(T0, addMs(T0, 1)), T0);
    assert.equal(minIso(addMs(T0, 1), T0), T0);
  });

  test('limits are the plan v5 values', () => {
    assert.equal(CARD_LIMIT_MS, 3 * 3600 * 1000);
    assert.equal(ARC_LIMIT_MS, 12 * 3600 * 1000);
    assert.equal(RECONCILE_GRACE_MS, 5 * 60 * 1000);
  });
});

describe('types: schema round-trips', () => {
  test('Card applies defaults and round-trips', () => {
    const c = card('T1-A');
    assert.equal(c.dod_exit, 0);
    assert.deepEqual(c.depends_on, []);
    assert.deepEqual(c.acceptance, []);
    assert.equal(c.tdd, true);
    assert.equal(c.freeze, false);
    assert.deepEqual(c.resources, []);
    assert.deepEqual(Card.parse(JSON.parse(JSON.stringify(c))), c);
  });

  test('Card refuses empty allow_paths and bad status', () => {
    assert.equal(Card.safeParse({ ...card('T1-A'), allow_paths: [] }).success, false);
    assert.equal(Card.safeParse({ ...card('T1-A'), status: 'done' }).success, false);
  });

  test('R1/R2: RoutingResult defaults skills and Goal carries an optional intentRef', () => {
    const { skills, ...withoutSkills } = routing();
    assert.deepEqual(skills, ['tdd']);
    assert.deepEqual(RoutingResult.parse(withoutSkills).skills, [], 'a routing result persisted before skills existed parses with an empty list');
    assert.deepEqual(RoutingResult.parse(routing({ skills: ['grilling', 'tdd'] })).skills, ['grilling', 'tdd']);
    assert.equal(goal().intentRef, undefined);
    assert.equal(Goal.parse({ ...goal(), intentRef: 'intent/claims.md' }).intentRef, 'intent/claims.md');
  });

  test('CardRun prefaults review / ci / closure sub-records', () => {
    const r = cardRun();
    assert.equal(r.review.substantiveDecisions, 0);
    assert.equal(r.review.noVerdictRetriesUsed, 0);
    assert.deepEqual(r.review.invocations, []);
    assert.deepEqual(r.ci.reruns, []);
    assert.equal(r.closure.cleanup, false);
    assert.equal(r.closure.lessons, false, 'the lesson disposition is the sixth closure predicate');
    const five = { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true };
    assert.equal(CardRun.parse({ ...r, state: 'DONE', mergeVerified: true, closure: five }).closure.lessons, false, 'the schema default stays false for every record; a DONE record stays DONE through the state evidence, not the parser');
    assert.equal(CardRun.parse({ ...r, state: 'CLOSE', mergeVerified: true, closure: five }).closure.lessons, false, 'any other run has an open lesson step');
    assert.equal(r.pendingRepair, undefined);
    assert.equal(CardRun.parse({ ...r, pendingRepair: { kind: 'merge-conflict', detail: 'CONFLICT in src/a.ts', at: T0 } }).pendingRepair?.kind, 'merge-conflict');
    assert.equal(r.mergeVerified, false);
    assert.equal(r.mode, 'remote');
    assert.deepEqual(CardRun.parse(JSON.parse(JSON.stringify(r))), r);
    // T1-REVIEW-FINDINGS acceptance 6: a run persisted before findings existed parses with an empty list.
    const { findings: _dropped, ...withoutFindings } = r as typeof r & { findings?: unknown };
    assert.deepEqual(CardRun.parse(withoutFindings).findings, []);
    // T1-REVIEW-FINDINGS-3 acceptance 10: a run persisted before the revision existed parses at revision 0.
    const { revision: _rev, ...withoutRevision } = r as typeof r & { revision?: unknown };
    assert.equal(CardRun.parse(withoutRevision).revision, 0);
    const finding = { id: 'F1', stage: 'pre', round: 1, reason: '[spec] 6 tests @ src/a.ts:1: no RED -> add one', raisedAt: T0 };
    const parsed = CardRun.parse({ ...r, findings: [finding] }).findings[0]!;
    assert.deepEqual({ disposition: parsed.disposition, disputes: parsed.disputes, reraised: parsed.reraised }, { disposition: 'open', disputes: [], reraised: [] }, 'finding sub-records default');
  });

  test('T1-REVIEW-COVERAGE acceptance 3: Verdict carries an optional bounded coverage list and parses documents written without one', () => {
    const base = { verdict: 'pass' as const, reasons: [] };
    assert.equal(Verdict.parse(base).coverage, undefined, 'a verdict document without the list parses unchanged');
    const withCoverage = Verdict.parse({ ...base, coverage: [{ item: 1, status: 'supported', impl: 'src/a.ts:10', test: 'tests/a.test.ts:4' }, { item: 2, status: 'unknown' }] });
    assert.deepEqual(withCoverage.coverage, [{ item: 1, status: 'supported', impl: 'src/a.ts:10', test: 'tests/a.test.ts:4' }, { item: 2, status: 'unknown' }], 'the locations are optional, the item and the status are not');
    assert.equal(Verdict.safeParse({ ...base, coverage: [{ item: 0, status: 'supported' }] }).success, false, 'the item is a positive integer');
    assert.equal(Verdict.safeParse({ ...base, coverage: [{ item: 1.5, status: 'supported' }] }).success, false, 'the item is an integer');
    assert.equal(Verdict.safeParse({ ...base, coverage: [{ item: 1, status: 'partial' }] }).success, false, 'the status is one of the three');
    assert.equal(Verdict.safeParse({ ...base, coverage: [{ item: 1, status: 'violated', impl: 3 }] }).success, false, 'a location is a string');
  });

  test('T1-REVIEW-COVERAGE acceptance 5: a pre-review round carries the optional round coverage and rounds written before it parse unchanged', () => {
    const round = { round: 1, cycle: 0, reviewer: 'fake', candidateDigest: 'sha-1', requestedAt: T0, outcome: 'pass' as const };
    assert.equal(PreReviewRound.parse(round).coverage, undefined, 'a round persisted before this change carries no coverage');
    const coverage = { expected: 4, accounted: 3, unaccounted: [4], conflicted: [2], inconsistent: [3], malformed: 1, angles: ['ac-coverage'] };
    assert.deepEqual(PreReviewRound.parse({ ...round, coverage }).coverage, coverage);
    assert.deepEqual(RoundCoverage.parse({ expected: 2 }), { expected: 2, accounted: 0, unaccounted: [], conflicted: [], inconsistent: [], malformed: 0, angles: [] }, 'the lists and the counters default to empty');
    assert.equal(RoundCoverage.safeParse({ expected: 1, accounted: -1 }).success, false, 'the counters are non-negative');
  });

  test('ReviewLedger / CiLedger parse from empty objects', () => {
    const l = ReviewLedger.parse({});
    assert.equal(l.substantiveBlocks, 0);
    assert.equal(l.scriptCounter, 0);
    assert.deepEqual(CiLedger.parse({}).reruns, []);
  });

  test('Goal prefaults counters and defaults the runtime fields', () => {
    const g = goal();
    assert.equal(g.counters.planningInvocations, 0);
    assert.equal(g.counters.integrationRepairCycles, 0);
    assert.equal(g.maxWorkers, 2);
    assert.equal(g.reviewPool, 'default');
    assert.equal(g.terminal, false);
    assert.deepEqual(g.cards, []);
    assert.deepEqual(g.revisions[0]?.supersededCards, {});
    assert.deepEqual(g.revisions[0]?.removedCards, []);
    assert.deepEqual(Goal.parse(JSON.parse(JSON.stringify(g))), g);
  });

  test('T1-SWEEP2-FLAGS acceptance 2: a goal record with the dropped counters parses, and its counters keep only planningInvocations and integrationRepairCycles [R2]', () => {
    const record = { ...JSON.parse(JSON.stringify(goal())), counters: { planningInvocations: 2, integrationRepairCycles: 3, lifecycleRepairCycles: 1, providerWaitMs: 5, planningMs: 7 } };
    assert.deepEqual(Goal.parse(record).counters, { planningInvocations: 2, integrationRepairCycles: 3 });
  });

  test('Goal refuses a maxWorkers above the cap of two and an empty revision list', () => {
    assert.equal(Goal.safeParse({ ...goal(), maxWorkers: 3 }).success, false);
    assert.equal(Goal.safeParse({ ...goal(), revisions: [] }).success, false);
  });

  test('Goal stages must name every delivery target (not_requested is explicit)', () => {
    const g = goal();
    assert.equal(g.stages.production, 'not_requested');
    assert.equal(g.stages.development, 'pending');
    const partial = { ...g, stages: { development: 'pending' } };
    assert.equal(Goal.safeParse(partial).success, false, 'a missing stage key must not parse as silently absent');
  });

  test('ReleaseAttempt defaults disposition pending and empty steps', () => {
    const r = release();
    assert.equal(r.disposition, 'pending');
    assert.deepEqual(r.steps, []);
    assert.deepEqual(ReleaseAttempt.parse(JSON.parse(JSON.stringify(r))), r);
  });

  test('StopRecord defaults unresolvedOperations', () => {
    const s = StopRecord.parse({ reason: 'time', detail: 'x', nextAction: 'y', global: true, at: T0 });
    assert.deepEqual(s.unresolvedOperations, []);
    assert.equal(StopRecord.safeParse({ reason: 'bogus', detail: 'x', nextAction: 'y', global: true, at: T0 }).success, false);
  });
});

describe('types: ReviewInvocation effort (T1-OPUS55-R3 acceptance 4)', () => {
  const record = { invocationId: 'r3:T1-X.r3.1.abcd1234', candidateDigest: 'digest-1', base: 'main', policyVersion: 'REVIEW.md@3', reviewer: 'claude-opus-5-5', requestedAt: T0, outcome: 'pass' };

  test('a record with effort parses and keeps the level [R3]', () => {
    assert.equal(ReviewInvocation.parse({ ...record, effort: 'high' }).effort, 'high');
  });

  test('a record written before the field parses unchanged, with no effort [R3]', () => {
    assert.deepEqual(ReviewInvocation.parse(record), record);
  });
});

describe('types: ReviewFinding class (T1-REVIEW-CLASS-SWEEP acceptance 3)', () => {
  const finding = { id: 'F1', stage: 'formal', round: 1, reason: '[standards] 9 error handling (class: journal-before-save) @ src/a.ts:3: x -> y', raisedAt: T0 };
  const classOf = (findings: unknown[]) => (CardRun.parse({ ...cardRun(), findings }).findings[0] as { class?: string }).class;

  test('a finding written before the class field parses with no class; a well-formed class is kept and a malformed one fails the parse [R10]', () => {
    const parsed = CardRun.parse({ ...cardRun(), findings: [finding] }).findings[0]!;
    assert.equal('class' in parsed, false, 'a record written before this card parses without a class');
    assert.equal(classOf([{ ...finding, class: 'journal-before-save' }]), 'journal-before-save');
    assert.equal(CardRun.safeParse({ ...cardRun(), findings: [{ ...finding, class: 'Two Words' }] }).success, false, 'a malformed class fails the parse');
    for (const slug of ['abc\n', 'abc\r\n', 'ab\nc']) assert.equal(CardRun.safeParse({ ...cardRun(), findings: [{ ...finding, class: slug }] }).success, false, `a line break in ${JSON.stringify(slug)} fails the parse`);
  });
});

describe('types: ReviewEffortLevel (T1-OPUS55-R3-2 acceptance 10)', () => {
  test('the R3 levels are the effort levels without low [R1]', () => {
    assert.deepEqual(ReviewEffortLevel.options, EffortLevel.options.filter((l) => l !== 'low'));
    assert.equal(ReviewEffortLevel.safeParse('low').success, false);
  });
});

describe('types: fields kept for compatibility (T0-AUDIT-DOC-TRUTH)', () => {
  test('a release attempt, a goal role profile and a stop record keep the reserved values through parse, JSON and parse [R4] [R6]', () => {
    const a = release({ previousHealthyRelease: 'rel-g1-1', authorizationRef: 'auth-1', linkedAttempt: 'rel-g1-2' });
    const ra = ReleaseAttempt.parse(JSON.parse(JSON.stringify(a)));
    assert.deepEqual(ra, a);
    assert.equal(ra.previousHealthyRelease, 'rel-g1-1');
    assert.equal(ra.authorizationRef, 'auth-1');
    assert.equal(ra.linkedAttempt, 'rel-g1-2');
    const profile = { role: 'implementer', provider: 'anthropic', model: 'claude-opus-5-5', modelVersion: '2026-09-01', supportedEfforts: ['low', 'medium'], pool: 'anthropic:default', fallback: 'claude-sonnet-5-5' };
    const g = goal({ roleProfiles: [profile] });
    const rg = Goal.parse(JSON.parse(JSON.stringify(g)));
    assert.deepEqual(rg, g);
    assert.equal(rg.roleProfiles[0]!.modelVersion, '2026-09-01');
    assert.equal(rg.roleProfiles[0]!.fallback, 'claude-sonnet-5-5');
    for (const reason of ['scope', 'frozen', 'migration']) {
      const stop = StopRecord.parse({ reason, detail: 'd', nextAction: 'n', global: false, at: T0 });
      assert.deepEqual(StopRecord.parse(JSON.parse(JSON.stringify(stop))), stop, reason);
      assert.equal(stop.reason, reason);
    }
  });

  test('a card run without cardRevision or goalGeneration, or with one that is not a non-negative integer, is refused [R5]', () => {
    const run = cardRun();
    const { cardRevision: _r, ...noRevision } = run;
    const { goalGeneration: _g, ...noGeneration } = run;
    assert.equal(CardRun.safeParse(noRevision).success, false, 'without cardRevision');
    assert.equal(CardRun.safeParse(noGeneration).success, false, 'without goalGeneration');
    for (const field of ['cardRevision', 'goalGeneration']) {
      for (const bad of [-1, 1.5, '0']) assert.equal(CardRun.safeParse({ ...run, [field]: bad }).success, false, `${field} ${JSON.stringify(bad)}`);
      for (const ok of [0, 3]) assert.equal(CardRun.safeParse({ ...run, [field]: ok }).success, true, `${field} ${ok}`);
    }
  });
});

describe('types: the followups closure step (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 4)', () => {
  const { closure: _closure, ...without } = cardRun();
  const five = { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, lessons: true };
  const followups = (closure: unknown) => CardRun.parse({ ...without, closure }).closure.followups;
  const accepted = (fields: Record<string, unknown>) => CardRun.safeParse({ ...without, ...fields }).success;

  test('a run without a closure record has the step open, a stored closure without the key has it done, and a stored value is kept [R1]', () => {
    assert.equal(CardRun.parse(without).closure.followups, false);
    assert.equal(followups(undefined), false);
    assert.equal(followups({}), true, 'an empty stored closure is a closure without the key');
    assert.equal(followups(five), true);
    for (const value of [true, false]) assert.equal(followups({ ...five, followups: value }), value);
    const historical = CardRun.parse({ ...without, closure: five });
    assert.deepEqual(CardRun.parse(JSON.parse(JSON.stringify(historical))), historical);
    for (const bad of [null, [], 'closed', { followups: 'true' }, { followups: null }]) assert.equal(accepted({ closure: bad }), false, JSON.stringify(bad));
  });

  test('followupIssue, followupNote and followupPending are optional, and a value of another form fails the parse [R2]', () => {
    const run = CardRun.parse(without);
    for (const key of ['followupIssue', 'followupNote', 'followupPending']) assert.equal(key in run, false, key);
    const pending = { repository: 'acme/widgets', marker: 'm', by: 'win-A', at: T0 };
    for (const ok of [1, 471, Number.MAX_SAFE_INTEGER, null]) assert.equal(CardRun.parse({ ...without, followupIssue: ok }).followupIssue, ok);
    for (const bad of [0, -1, 1.5, '7', 2 ** 53, Number.NaN, true]) assert.equal(accepted({ followupIssue: bad }), false, String(bad));
    assert.equal(CardRun.parse({ ...without, followupNote: 'why' }).followupNote, 'why');
    for (const bad of ['', null, 5]) assert.equal(accepted({ followupNote: bad }), false, String(bad));
    assert.deepEqual(CardRun.parse({ ...without, followupPending: pending }).followupPending, pending);
    for (const bad of [null, 'x', {}, ...(['repository', 'marker', 'by', 'at'] as const).flatMap((key) => [{ ...pending, [key]: undefined }, { ...pending, [key]: '' }, { ...pending, [key]: null }]), { ...pending, at: 'yesterday' }]) assert.equal(accepted({ followupPending: bad }), false, JSON.stringify(bad));
  });
});

describe('types: the ciWait checkpoint of a card run (T0-SHIP-CI-WAIT acceptance 1)', () => {
  const ciWait = { pr: 42, candidateSha: 'c0ffee42', candidateDigest: 'sha256:d42', base: 'main', ownerGeneration: 3 };

  test('a valid ciWait is kept, also after a JSON round trip [R1]', () => {
    const run = cardRun({ ciWait });
    assert.deepEqual(run.ciWait, ciWait);
    assert.deepEqual(CardRun.parse(JSON.parse(JSON.stringify(run))).ciWait, ciWait);
  });

  const refused: Array<[string, unknown]> = [
    ['without pr', (({ pr: _x, ...rest }) => rest)(ciWait)],
    ['without candidateSha', (({ candidateSha: _x, ...rest }) => rest)(ciWait)],
    ['without candidateDigest', (({ candidateDigest: _x, ...rest }) => rest)(ciWait)],
    ['without base', (({ base: _x, ...rest }) => rest)(ciWait)],
    ['without ownerGeneration', (({ ownerGeneration: _x, ...rest }) => rest)(ciWait)],
    ['pr 0', { ...ciWait, pr: 0 }],
    ['pr 1.5', { ...ciWait, pr: 1.5 }],
    ['pr "42"', { ...ciWait, pr: '42' }],
    ['ownerGeneration -1', { ...ciWait, ownerGeneration: -1 }],
    ['ownerGeneration 1.5', { ...ciWait, ownerGeneration: 1.5 }],
    ['an empty candidateSha', { ...ciWait, candidateSha: '' }],
    ['an empty candidateDigest', { ...ciWait, candidateDigest: '' }],
    ['an empty base', { ...ciWait, base: '' }],
    ['null', null],
  ];
  for (const [name, value] of refused) {
    test(`a ciWait ${name} is refused [R1]`, () => {
      assert.throws(() => cardRun({ ciWait: value }), /ciWait/);
    });
  }
});

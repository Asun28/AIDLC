import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_MODELS, assessTaskEffort, baselineEffort, resolveRoleProfile } from '../../src/core/roles.ts';
import * as roles from '../../src/core/roles.ts';
import { EFFORT_LADDERS } from '../../src/core/effort.ts';
import type { EffortLevel } from '../../src/core/types.ts';
import { changelogSince010 } from '../infra/changelog.ts';
import { card } from './_fixtures.ts';

describe('role profiles (MA1 / MA3)', () => {
  test('defaults: Claude roles resolve to Opus 5.6 (investigator Sonnet 5.6); GPT roles to the configured seat [T1-OPUS56-MODELS R1]', () => {
    const impl = resolveRoleProfile({ role: 'implementer', family: 'claude' });
    assert.equal(impl.model, 'claude-opus-5-6');
    assert.equal(impl.provider, 'anthropic');
    assert.deepEqual(impl.supportedEfforts, EFFORT_LADDERS['claude']);
    assert.equal(impl.readOnly, false);
    assert.equal(impl.roleCheck, 'not-run');
    assert.equal(resolveRoleProfile({ role: 'investigator', family: 'claude' }).model, 'claude-sonnet-5-6');
    assert.equal(resolveRoleProfile({ role: 'planner', family: 'gpt' }).model, DEFAULT_MODELS.gpt.planner.model);
    assert.deepEqual(resolveRoleProfile({ role: 'planner', family: 'gpt' }).supportedEfforts, EFFORT_LADDERS['gpt']);
  });

  test('reviewer and investigator are read-only; implementer gets write tools', () => {
    assert.equal(resolveRoleProfile({ role: 'reviewer', family: 'claude' }).readOnly, true);
    assert.equal(resolveRoleProfile({ role: 'investigator', family: 'gpt' }).readOnly, true);
    assert.ok(resolveRoleProfile({ role: 'implementer', family: 'claude' }).tools.includes('Edit'));
    assert.ok(!resolveRoleProfile({ role: 'reviewer', family: 'claude' }).tools.includes('Edit'));
  });

  test('configured seats override defaults and carry pool/tools', () => {
    const p = resolveRoleProfile({ role: 'reviewer', family: 'gpt', configured: { reviewer: { provider: 'openai', model: 'gpt-5.6-sol', pool: 'acct-a', tools: ['Read'] } } });
    assert.equal(p.pool, 'acct-a');
    assert.deepEqual(p.tools, ['Read']);
    assert.equal(resolveRoleProfile({ role: 'planner', family: 'claude' }).pool, 'anthropic:default');
  });

  test('MA3: a cross-family reviewer requirement flips the reviewer family only', () => {
    const r = resolveRoleProfile({ role: 'reviewer', family: 'claude', crossFamilyReviewer: true });
    assert.equal(r.provider, 'openai');
    const i = resolveRoleProfile({ role: 'implementer', family: 'claude', crossFamilyReviewer: true });
    assert.equal(i.provider, 'anthropic');
  });

  test('MA3: the default GPT reviewer is read-only and differs from the default Claude implementer in provider and in model or pool', () => {
    const author = resolveRoleProfile({ role: 'implementer', family: 'claude' });
    const reviewer = resolveRoleProfile({ role: 'reviewer', family: 'gpt' });
    assert.equal(reviewer.readOnly, true, 'the reviewer is read-only');
    assert.notEqual(reviewer.provider, author.provider, 'the reviewer has another provider');
    assert.ok(reviewer.model !== author.model || reviewer.pool !== author.pool, 'the reviewer has another model or pool');
  });

  test('MA2: task effort is assessed from the task itself and never starts at the ladder top', () => {
    const ladder = EFFORT_LADDERS['gpt']!;
    const levels: Array<'low' | 'medium' | 'high'> = ['low', 'medium', 'high'];
    const scopes: Array<'narrow' | 'moderate' | 'wide'> = ['narrow', 'moderate', 'wide'];
    const burdens: Array<'light' | 'moderate' | 'heavy'> = ['light', 'moderate', 'heavy'];
    const seen = new Set<EffortLevel>();
    for (const u of levels) for (const s of scopes) for (const r of levels) for (const b of burdens) {
      const e = assessTaskEffort({ uncertainty: u, scope: s, risk: r, verificationBurden: b }, ladder);
      assert.notEqual(e, ladder[ladder.length - 1], 'escalation headroom must remain');
      seen.add(e);
    }
    assert.ok(seen.has('low') && seen.has('high'), 'the assessment spans the usable range');
    assert.equal(assessTaskEffort({ uncertainty: 'low', scope: 'narrow', risk: 'low', verificationBurden: 'light' }, ladder), 'low');
    assert.equal(assessTaskEffort({ uncertainty: 'high', scope: 'wide', risk: 'high', verificationBurden: 'heavy' }, ['medium']), 'medium', 'a one-rung ladder returns its only level');
  });
});

describe('Claude defaults on Opus 5.6 (T1-OPUS55-MODELS acceptance 1 and 2, T1-OPUS56-MODELS R1)', () => {
  test('DEFAULT_MODELS.claude names claude-opus-5-6 for four roles and claude-sonnet-5-6 for the investigator [T1-OPUS56-MODELS R1]', () => {
    const models = Object.fromEntries(Object.entries(DEFAULT_MODELS.claude).map(([role, seat]) => [role, seat.model]));
    assert.deepEqual(models, { planner: 'claude-opus-5-6', implementer: 'claude-opus-5-6', investigator: 'claude-sonnet-5-6', reviewer: 'claude-opus-5-6', 'release-specialist': 'claude-opus-5-6' });
  });

  test('the comment above DEFAULT_MODELS.claude names Opus 5.6 [T1-OPUS56-MODELS R1]', () => {
    const source = readFileSync(path.join(import.meta.dirname, '..', '..', 'src', 'core', 'roles.ts'), 'utf8');
    const block = source.slice(source.indexOf('  claude: {'), source.indexOf('    planner:', source.indexOf('  claude: {')));
    assert.match(block, /Opus 5\.6/);
  });

  test('task effort over the Claude ladder reaches xhigh and never max [R5]', () => {
    const ladder = EFFORT_LADDERS['claude']!;
    const levels: Array<'low' | 'medium' | 'high'> = ['low', 'medium', 'high'];
    const scopes: Array<'narrow' | 'moderate' | 'wide'> = ['narrow', 'moderate', 'wide'];
    const burdens: Array<'light' | 'moderate' | 'heavy'> = ['light', 'moderate', 'heavy'];
    const seen = new Set<EffortLevel>();
    for (const u of levels) for (const s of scopes) for (const r of levels) for (const b of burdens) seen.add(assessTaskEffort({ uncertainty: u, scope: s, risk: r, verificationBurden: b }, ladder));
    assert.equal(seen.has('max'), false, 'max stays escalation headroom');
    assert.equal(seen.has('xhigh'), true, 'the hardest task assesses at xhigh');
  });
});

describe('Claude defaults documentation (T1-OPUS55-MODELS acceptance 5)', () => {
  const read = (...parts: string[]) => readFileSync(path.join(import.meta.dirname, '..', '..', ...parts), 'utf8');

  test('docs/OPERATIONS.md names claude-opus-5-6 as the Claude role default [T1-OPUS56-MODELS R4]', () => {
    for (const s of ['the Claude role defaults are `claude-opus-5-6` for planner, implementer, reviewer and release-specialist, with `claude-sonnet-5-6` for the investigator', '`claude-api` defaults to `claude-opus-5-6`']) assert.ok(read('docs', 'OPERATIONS.md').includes(s), s);
  });

  test('docs/ARCHITECTURE.md names claude-opus-5-6 for the roles and the API provider [T1-OPUS56-MODELS R4]', () => {
    const architecture = read('docs', 'ARCHITECTURE.md');
    assert.ok(architecture.includes('Claude defaults: `claude-opus-5-6` for planner, implementer, reviewer and release-specialist, `claude-sonnet-5-6` for the investigator'), 'roles.ts line');
    assert.ok(architecture.includes('default model `claude-opus-5-6`'), 'claude-api.ts line');
  });

  test('CHANGELOG.md carries the entry under Unreleased [R5]', () => {
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    assert.match(unreleased, /T1-OPUS55-MODELS/);
  });
});

describe('baselineEffort: the controller baseline rule (T1-ORCH-EFFORT-RULE acceptance 1 and 2)', () => {
  const CLAUDE: EffortLevel[] = ['low', 'medium', 'high', 'xhigh', 'max'];
  const GPT: EffortLevel[] = ['low', 'medium', 'high', 'xhigh'];
  // Each literal is worked out by hand from the score (index sum, 0 to 8): band low for 0 or 1, medium for 2 to 5, high for 6 to 8.
  const rows: Array<[string, { diag: boolean; paths: number; tier?: 'S' | '1' | '0'; tdd: boolean }, EffortLevel[], EffortLevel]> = [
    ['(a) no diag, 1 path, no tier, no tdd, Claude', { diag: false, paths: 1, tdd: false }, CLAUDE, 'low'],
    ['(b) as (a) with tdd', { diag: false, paths: 1, tdd: true }, CLAUDE, 'medium'],
    ['(c) no diag, 3 paths, tier S, tdd, Claude', { diag: false, paths: 3, tier: 'S', tdd: true }, CLAUDE, 'medium'],
    ['(c) diag, 3 paths, tier S, tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: true }, CLAUDE, 'medium'],
    ['(d) diag, 3 paths, tier S, no tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: false }, CLAUDE, 'medium'],
    ['(d) diag, 4 paths, tier S, no tdd, Claude', { diag: true, paths: 4, tier: 'S', tdd: false }, CLAUDE, 'medium'],
    ['(e) diag, 4 paths, tier 1, no tdd, Claude', { diag: true, paths: 4, tier: '1', tdd: false }, CLAUDE, 'medium'],
    ['(e) diag, 4 paths, tier S, no tdd, Claude', { diag: true, paths: 4, tier: 'S', tdd: false }, CLAUDE, 'medium'],
    ['(e) diag, 4 paths, tier 0, no tdd, Claude', { diag: true, paths: 4, tier: '0', tdd: false }, CLAUDE, 'medium'],
    ['(e) diag, 4 paths, no tier, no tdd, Claude', { diag: true, paths: 4, tdd: false }, CLAUDE, 'medium'],
    ['(f) diag, 3 paths, tier S, no tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: false }, CLAUDE, 'medium'],
    ['(f) diag, 3 paths, tier S, tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: true }, CLAUDE, 'medium'],
    ['(g) diag, 4 paths, tier S, tdd, Claude', { diag: true, paths: 4, tier: 'S', tdd: true }, CLAUDE, 'medium'],
    ['(g) diag, 4 paths, tier S, tdd, GPT', { diag: true, paths: 4, tier: 'S', tdd: true }, GPT, 'medium'],
    ['(g) diag, 4 paths, tier S, tdd, the ladder medium alone', { diag: true, paths: 4, tier: 'S', tdd: true }, ['medium'], 'medium'],
    ['(h) as (b), GPT', { diag: false, paths: 1, tdd: true }, GPT, 'medium'],
    ['(i) diag, 3 paths, tier S, tdd, the ladder low, medium, high', { diag: true, paths: 3, tier: 'S', tdd: true }, ['low', 'medium', 'high'], 'medium'],
  ];
  for (const [name, c, ladder, expected] of rows) {
    test(`row ${name}: ${expected} [R1] [R2]`, () => {
      const subject = card('T1-EFFORT-ROW', { allow_paths: Array.from({ length: c.paths }, (_, i) => `src/p${i}.ts`), tdd: c.tdd, ...(c.diag ? { diagnosis: { root_cause: 'a known cause' } } : {}), ...(c.tier ? { tier: c.tier } : {}) });
      assert.equal(baselineEffort(subject, ladder), expected);
    });
  }
});

describe('GPT defaults on gpt-6.2-sol (T0-ROLES-GPT-62-SOL acceptance 1 and 2)', () => {
  test('DEFAULT_MODELS.gpt names openai and gpt-6.2-sol for the five roles [R1]', () => {
    const seats = Object.fromEntries(Object.entries(DEFAULT_MODELS.gpt).map(([role, seat]) => [role, `${seat.provider}/${seat.model}`]));
    assert.deepEqual(seats, { planner: 'openai/gpt-6.2-sol', implementer: 'openai/gpt-6.2-sol', investigator: 'openai/gpt-6.2-sol', reviewer: 'openai/gpt-6.2-sol', 'release-specialist': 'openai/gpt-6.2-sol' });
  });

  test('resolveRoleProfile gives gpt-6.2-sol for each role of the gpt family, and a configured reviewer model replaces it [R1]', () => {
    const models = (['planner', 'implementer', 'investigator', 'reviewer', 'release-specialist'] as const).map((role) => resolveRoleProfile({ role, family: 'gpt' }).model);
    assert.deepEqual(models, ['gpt-6.2-sol', 'gpt-6.2-sol', 'gpt-6.2-sol', 'gpt-6.2-sol', 'gpt-6.2-sol']);
    assert.equal(resolveRoleProfile({ role: 'reviewer', family: 'gpt', configured: { reviewer: { provider: 'openai', model: 'gpt-6-astra' } } }).model, 'gpt-6-astra');
  });
});

// Card T0-EFFORT-ASSESS-KIND (issue 567 part 2): the axes read the type of work and its size; the score picks the band
// low (0 or 1), medium (2 to 5) or high (6 to 8), and the ladder gives its highest level at or below the band.
describe('T0-EFFORT-ASSESS-KIND acceptance 1', () => {
  const CLAUDE: EffortLevel[] = ['low', 'medium', 'high', 'xhigh', 'max'];
  const FAULT_DOD = 'npm run typecheck && node --test tests/scenarios/fault-points.test.ts';
  const A1 = { allow_paths: ['docs/a.md'], tdd: false, budget: 20 };
  const A2 = { allow_paths: ['src/core/a.ts'], budget: 100 };
  const A7 = { ...A2, budget: 201, diagnosis: { root_cause: 'a known cause' } };
  const A8 = { ...A2, dod_command: FAULT_DOD };
  const A9 = { ...A8, diagnosis: { root_cause: 'a known cause' }, budget: 150, tier: 'S' };
  type Row = [string, Record<string, unknown>, EffortLevel[], string, number, EffortLevel, string[]?];
  const rows: Row[] = [
    ['A1', A1, CLAUDE, 'low/narrow/low/light', 0, 'low', ['uncertainty low: no diagnosis', 'scope narrow: budget 20, src layers 0', 'risk low: no src path', 'verification light: tdd false']],
    ['A2', A2, CLAUDE, 'low/narrow/medium/moderate', 2, 'medium'],
    ['A3', { ...A2, budget: 101 }, CLAUDE, 'low/moderate/medium/moderate', 3, 'medium'],
    ['A4', { allow_paths: ['src/core/a.ts', 'src/loop/b.ts'], budget: 60 }, CLAUDE, 'low/moderate/medium/moderate', 3, 'medium'],
    ['A5', { allow_paths: ['src/core/a.ts', 'src/loop/b.ts', 'src/cli/c.ts'], budget: 60 }, CLAUDE, 'low/wide/medium/moderate', 4, 'medium', ['uncertainty low: no diagnosis', 'scope wide: budget 60, src layers 3', 'risk medium: src path', 'verification moderate: tdd']],
    ['A6', { allow_paths: ['src/a.ts', 'src/b.ts', 'src/c.ts'], budget: 60 }, CLAUDE, 'low/narrow/medium/moderate', 2, 'medium'],
    ['A7', A7, CLAUDE, 'medium/wide/medium/moderate', 5, 'medium'],
    ['A8', A8, CLAUDE, 'low/narrow/medium/heavy', 3, 'medium'],
    ['A9', A9, CLAUDE, 'medium/moderate/high/heavy', 6, 'high', ['uncertainty medium: diagnosis', 'scope moderate: budget 150, src layers 1', 'risk high: tier S', 'verification heavy: fault-points in dod_command']],
    ['A10', { allow_paths: ['src/core/a.ts', 'src/core/b.ts', 'src/core/c.ts', 'src/core/d.ts'] }, CLAUDE, 'low/moderate/medium/moderate', 3, 'medium', ['uncertainty low: no diagnosis', 'scope moderate: no budget, allow_paths 4', 'risk medium: src path', 'verification moderate: tdd']],
    ['A11', { allow_paths: ['src/core/a.ts', 'src/core/b.ts'], budget: 200 }, CLAUDE, 'low/moderate/medium/moderate', 3, 'medium'],
    ['A12', { allow_paths: ['docs/a.md'], budget: 20, tier: 'S' }, CLAUDE, 'low/narrow/high/moderate', 3, 'medium'],
    ['A13', { ...A8, tdd: false }, CLAUDE, 'low/narrow/medium/light', 1, 'low'],
    ['A14', A9, ['low', 'medium'], 'medium/moderate/high/heavy', 6, 'medium'],
    ['A15', A7, ['low', 'high', 'xhigh'], 'medium/wide/medium/moderate', 5, 'low'],
    ['A16', A1, ['medium', 'high'], 'low/narrow/low/light', 0, 'medium'],
    ['A17', A9, ['xhigh', 'max'], 'medium/moderate/high/heavy', 6, 'xhigh'],
  ];
  const axes = [['low', 'medium', 'high'], ['narrow', 'moderate', 'wide'], ['low', 'medium', 'high'], ['light', 'moderate', 'heavy']];
  for (const [name, fields, ladder, expectedAxes, expectedScore, expected, expectedReasons] of rows) {
    test(`row ${name}: ${expectedAxes}, score ${expectedScore}, ${expected} [R1] [R2] [R3] [R4]`, () => {
      const subject = card('T0-ASSESS-ROW', fields);
      const assessment = roles.cardAssessment(subject);
      const values = [assessment.task.uncertainty, assessment.task.scope, assessment.task.risk, assessment.task.verificationBurden];
      const score = values.reduce((sum, v, i) => sum + axes[i]!.indexOf(v), 0);
      assert.deepEqual({ axes: values.join('/'), score, effort: baselineEffort(subject, ladder) }, { axes: expectedAxes, score: expectedScore, effort: expected });
      if (expectedReasons) assert.deepEqual(assessment.reasons, expectedReasons);
    });
  }
});

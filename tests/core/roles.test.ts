import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_MODELS, assessTaskEffort, baselineEffort, resolveRoleProfile, reviewerIndependent } from '../../src/core/roles.ts';
import { EFFORT_LADDERS } from '../../src/core/effort.ts';
import type { EffortLevel } from '../../src/core/types.ts';
import { changelogSince010 } from '../infra/changelog.ts';
import { card } from './_fixtures.ts';

describe('role profiles (MA1 / MA3)', () => {
  test('defaults: Claude roles resolve to Opus 5.5 (investigator Sonnet 5.5); GPT roles to the configured seat [T1-OPUS55-MODELS R5] [T1-EFF-REVIEW-CONFIG R3]', () => {
    const impl = resolveRoleProfile({ role: 'implementer', family: 'claude' });
    assert.equal(impl.model, 'claude-opus-5-5');
    assert.equal(impl.provider, 'anthropic');
    assert.deepEqual(impl.supportedEfforts, EFFORT_LADDERS['claude']);
    assert.equal(impl.readOnly, false);
    assert.equal(impl.roleCheck, 'not-run');
    assert.equal(resolveRoleProfile({ role: 'investigator', family: 'claude' }).model, 'claude-sonnet-5-5');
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

  test('MA3: reviewer independence: read-only, not the author seat, cross-family when required', () => {
    const author = resolveRoleProfile({ role: 'implementer', family: 'claude' });
    const same = { ...resolveRoleProfile({ role: 'reviewer', family: 'claude' }), model: author.model, pool: author.pool };
    assert.equal(reviewerIndependent(author, same, false).ok, false);
    assert.equal(reviewerIndependent(author, { ...same, readOnly: false }, false).ok, false);
    const other = { ...resolveRoleProfile({ role: 'reviewer', family: 'claude' }), pool: 'anthropic:reviewers' };
    assert.equal(reviewerIndependent(author, other, false).ok, true);
    assert.equal(reviewerIndependent(author, other, true).ok, false, 'cross-family required');
    assert.equal(reviewerIndependent(author, resolveRoleProfile({ role: 'reviewer', family: 'gpt' }), true).ok, true);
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

describe('Claude defaults on Opus 5.5 (T1-OPUS55-MODELS acceptance 1 and 2)', () => {
  test('DEFAULT_MODELS.claude names claude-opus-5-5 for four roles and claude-sonnet-5-5 for the investigator [R5] [T1-EFF-REVIEW-CONFIG R3]', () => {
    const models = Object.fromEntries(Object.entries(DEFAULT_MODELS.claude).map(([role, seat]) => [role, seat.model]));
    assert.deepEqual(models, { planner: 'claude-opus-5-5', implementer: 'claude-opus-5-5', investigator: 'claude-sonnet-5-5', reviewer: 'claude-opus-5-5', 'release-specialist': 'claude-opus-5-5' });
  });

  test('the comment above DEFAULT_MODELS.claude names Opus 5.5 [R5]', () => {
    const source = readFileSync(path.join(import.meta.dirname, '..', '..', 'src', 'core', 'roles.ts'), 'utf8');
    const block = source.slice(source.indexOf('  claude: {'), source.indexOf('    planner:', source.indexOf('  claude: {')));
    assert.match(block, /Opus 5\.5/);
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

  test('docs/OPERATIONS.md names claude-opus-5-5 as the Claude role default [R5]', () => {
    assert.ok(read('docs', 'OPERATIONS.md').includes('the Claude role defaults are `claude-opus-5-5`'));
  });

  test('docs/ARCHITECTURE.md names claude-opus-5-5 for the roles and the API provider [R5]', () => {
    const architecture = read('docs', 'ARCHITECTURE.md');
    assert.ok(architecture.includes('Claude defaults: `claude-opus-5-5` for planner'), 'roles.ts line');
    assert.ok(architecture.includes('default model `claude-opus-5-5`'), 'claude-api.ts line');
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
  // Each literal is worked out by hand from the score of assessTaskEffort (index sum over 8, times the usable rungs).
  const rows: Array<[string, { diag: boolean; paths: number; tier?: 'S' | '1' | '0'; tdd: boolean }, EffortLevel[], EffortLevel]> = [
    ['(a) no diag, 1 path, no tier, no tdd, Claude', { diag: false, paths: 1, tdd: false }, CLAUDE, 'low'],
    ['(b) as (a) with tdd', { diag: false, paths: 1, tdd: true }, CLAUDE, 'medium'],
    ['(c) no diag, 3 paths, tier S, tdd, Claude', { diag: false, paths: 3, tier: 'S', tdd: true }, CLAUDE, 'medium'],
    ['(c) diag, 3 paths, tier S, tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: true }, CLAUDE, 'high'],
    ['(d) diag, 3 paths, tier S, no tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: false }, CLAUDE, 'medium'],
    ['(d) diag, 4 paths, tier S, no tdd, Claude', { diag: true, paths: 4, tier: 'S', tdd: false }, CLAUDE, 'high'],
    ['(e) diag, 4 paths, tier 1, no tdd, Claude', { diag: true, paths: 4, tier: '1', tdd: false }, CLAUDE, 'medium'],
    ['(e) diag, 4 paths, tier S, no tdd, Claude', { diag: true, paths: 4, tier: 'S', tdd: false }, CLAUDE, 'high'],
    ['(e) diag, 4 paths, tier 0, no tdd, Claude', { diag: true, paths: 4, tier: '0', tdd: false }, CLAUDE, 'medium'],
    ['(e) diag, 4 paths, no tier, no tdd, Claude', { diag: true, paths: 4, tdd: false }, CLAUDE, 'medium'],
    ['(f) diag, 3 paths, tier S, no tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: false }, CLAUDE, 'medium'],
    ['(f) diag, 3 paths, tier S, tdd, Claude', { diag: true, paths: 3, tier: 'S', tdd: true }, CLAUDE, 'high'],
    ['(g) diag, 4 paths, tier S, tdd, Claude', { diag: true, paths: 4, tier: 'S', tdd: true }, CLAUDE, 'high'],
    ['(g) diag, 4 paths, tier S, tdd, GPT', { diag: true, paths: 4, tier: 'S', tdd: true }, GPT, 'medium'],
    ['(g) diag, 4 paths, tier S, tdd, the ladder medium alone', { diag: true, paths: 4, tier: 'S', tdd: true }, ['medium'], 'medium'],
    ['(h) as (b), GPT', { diag: false, paths: 1, tdd: true }, GPT, 'low'],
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

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProjectConfig } from '../../src/config.ts';
import * as config from '../../src/config.ts';
import { DEFAULT_HOOK_CONFIG } from '../../src/hooks/index.ts';
import { tmpDir } from '../infra/helpers.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const REQUIRED = ['check (ubuntu-latest, 22)', 'check (windows-latest, 22)', 'build-test', 'Gitleaks (committed history)'];

describe('project config: github ship block (T1-LOOP-GATES R8)', () => {
  test('defaults: no required checks, a verdict is required, polling limits unset', () => {
    const c = ProjectConfig.parse({});
    assert.deepEqual(c.github.requiredChecks, []);
    assert.equal(c.github.requireVerdict, true);
    assert.equal(c.github.ciTimeoutMs, undefined);
    assert.equal(c.github.ciPollMs, undefined);
  });

  test('the block parses with every key and rejects non-positive limits', () => {
    const c = ProjectConfig.parse({ github: { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 1000, ciPollMs: 10 } });
    assert.deepEqual(c.github.requiredChecks, ['ci']);
    assert.equal(c.github.requireVerdict, false);
    assert.equal(c.github.ciTimeoutMs, 1000);
    assert.equal(c.github.ciPollMs, 10);
    assert.throws(() => ProjectConfig.parse({ github: { ciPollMs: 0 } }));
    assert.throws(() => ProjectConfig.parse({ github: { requiredChecks: 'ci' } }));
  });

  test('a waived verdict requirement conflicts with a required review gate', () => {
    assert.throws(() => ProjectConfig.parse({ gateRequired: true, github: { requireVerdict: false } }), /requireVerdict/);
    assert.equal(ProjectConfig.parse({ gateRequired: false, github: { requireVerdict: false } }).github.requireVerdict, false);
    assert.equal(ProjectConfig.parse({ gateRequired: true }).github.requireVerdict, true);
  });

  test('this repository requires its four unconditional check runs; the template requires none', () => {
    const repo = ProjectConfig.parse(JSON.parse(readFileSync(path.join(root, 'aidlc.config.json'), 'utf8')));
    assert.deepEqual(repo.github.requiredChecks, REQUIRED);
    assert.equal(repo.github.requireVerdict, true);
    const tpl = ProjectConfig.parse(JSON.parse(readFileSync(path.join(root, 'templates', 'aidlc.config.json'), 'utf8')));
    assert.deepEqual(tpl.github.requiredChecks, []);
    assert.equal(tpl.github.requireVerdict, true);
  });
});

describe('project config: pre-review coverage (T1-REVIEW-COVERAGE R9, R10)', () => {
  test('coverage defaults to off, parses shadow, and rejects any other value', () => {
    assert.equal(ProjectConfig.parse({}).preReview.coverage, 'off');
    assert.equal(ProjectConfig.parse({ preReview: { coverage: 'shadow' } }).preReview.coverage, 'shadow');
    assert.throws(() => ProjectConfig.parse({ preReview: { coverage: 'required' } }));
  });

  test('shadow conflicts with a {schema} pre-review command: the reviewer never sees a field the schema forbids', () => {
    const schemaCommand = ['codex', 'exec', '--output-schema', '{schema}', '-'];
    assert.throws(() => ProjectConfig.parse({ preReview: { coverage: 'shadow', command: schemaCommand } }), /schema/);
    assert.equal(ProjectConfig.parse({ preReview: { coverage: 'off', command: schemaCommand } }).preReview.coverage, 'off', 'off with a schema command is unchanged');
    assert.equal(ProjectConfig.parse({ preReview: { coverage: 'shadow', command: ['deepseek', '--model', 'deepseek-v4-pro'] } }).preReview.coverage, 'shadow', 'shadow without the placeholder parses');
  });

  test('this repository and the installed template leave pre-review coverage off (T1-EFF-REVIEW-CONFIG R1)', () => {
    const repo = ProjectConfig.parse(JSON.parse(readFileSync(path.join(root, 'aidlc.config.json'), 'utf8')));
    assert.equal(repo.preReview.coverage, 'off');
    const tpl = ProjectConfig.parse(JSON.parse(readFileSync(path.join(root, 'templates', 'aidlc.config.json'), 'utf8')));
    assert.equal(tpl.preReview.coverage, 'off');
  });
});

describe('parseProjectConfig reads the text of aidlc.config.json, and the loaders call it (T0-CONFIG-PARSE-ONE)', () => {
  const notJson = '{ not json';
  const jsonMessage = (() => {
    try {
      JSON.parse(notJson);
    } catch (err) {
      return (err as Error).message;
    }
    return assert.fail('the text parsed');
  })();

  test('T0-CONFIG-PARSE-ONE acceptance 1: a text that passes the schema gives its config [R1]', () => {
    assert.deepEqual(config.parseProjectConfig('{}'), { ok: true, config: ProjectConfig.parse({}) });
    const dev = config.parseProjectConfig('{"base":"dev"}');
    assert.equal(dev.ok && dev.config.base, 'dev');
  });

  test('T0-CONFIG-PARSE-ONE acceptance 2: a text that is not JSON gives the error JSON.parse threw [R2]', () => {
    const r = config.parseProjectConfig(notJson);
    assert.ok(!r.ok && 'jsonError' in r && r.jsonError instanceof SyntaxError, `a SyntaxError: ${JSON.stringify(r)}`);
    assert.equal(r.jsonError.message, jsonMessage);
  });

  test('T0-CONFIG-PARSE-ONE acceptance 3: a text that fails the schema gives each issue as path: message, joined with a semicolon [R3]', () => {
    assert.deepEqual(config.parseProjectConfig(JSON.stringify({ mode: 'x', base: ' ' })), { ok: false, issues: 'base: must not be blank; mode: Invalid option: expected one of "local"|"remote"' });
    assert.deepEqual(config.parseProjectConfig('[]'), { ok: false, issues: ': Invalid input: expected object, received array' });
  });

  test('T0-CONFIG-PARSE-ONE acceptance 4: loadProjectConfig keeps its ConfigError message and cause [R4]', () => {
    const checkout = (text: string) => {
      const dir = tmpDir('aidlc-config-parse-');
      writeFileSync(path.join(dir, 'aidlc.config.json'), text, 'utf8');
      return dir;
    };
    assert.throws(() => config.loadProjectConfig(checkout(notJson)), (err) => err instanceof config.ConfigError && err.message === `aidlc.config.json: ${jsonMessage}` && err.cause instanceof SyntaxError);
    assert.throws(() => config.loadProjectConfig(checkout(JSON.stringify({ base: ' ' }))), (err) => err instanceof config.ConfigError && err.message === 'aidlc.config.json: base: must not be blank' && err.cause === undefined);
  });

  test('T0-CONFIG-PARSE-ONE acceptance 5: only src/config.ts holds the schema check and the issue formatter [R6]', () => {
    const count = (file: string, needle: string) => readFileSync(path.join(root, file), 'utf8').split(needle).length - 1;
    const counts = ['src/hooks/index.ts', 'src/config.ts'].map((file) => [count(file, 'ProjectConfig.safeParse'), count(file, '.issues.map(')]);
    assert.deepEqual(counts, [[0, 0], [1, 1]]);
  });
});

describe('src/config.ts exports the defaults its read sites apply (T0-CONFIG-DEFAULTS-ONE)', () => {
  test('T0-CONFIG-DEFAULTS-ONE acceptance 1: each default constant holds the value of the card [R1] [R8]', () => {
    assert.deepEqual([config.DEFAULT_CARDS_DIR, config.DEFAULT_CI_TIMEOUT_MS, config.DEFAULT_CI_POLL_MS], ['specs/tasks', 1_800_000, 20_000]);
    assert.deepEqual(config.DEFAULT_TEST_PATH_PATTERNS, DEFAULT_HOOK_CONFIG.testPathPatterns);
    assert.deepEqual(config.DEFAULT_PRODUCTION_PATTERNS, DEFAULT_HOOK_CONFIG.productionPatterns);
  });

  test('T0-CONFIG-DEFAULTS-ONE acceptance 2: the hook lists of the installed template equal the default lists [R3]', () => {
    const tpl = JSON.parse(readFileSync(path.join(root, 'templates', 'aidlc.config.json'), 'utf8')) as { hooks: Record<string, unknown> };
    assert.deepEqual([tpl.hooks['testPathPatterns'], tpl.hooks['productionPatterns']], [config.DEFAULT_TEST_PATH_PATTERNS, config.DEFAULT_PRODUCTION_PATTERNS]);
  });
});

test('T0-LOOP-DOD-TIMEOUT-KEY acceptance 3: loopDod.timeoutMs is absent by default and else an integer from 1 to 2147483647 [R2] [R3]', () => {
  assert.equal(ProjectConfig.parse({}).loopDod?.timeoutMs, undefined);
  for (const ok of [1, 2147483647]) assert.equal(ProjectConfig.parse({ loopDod: { timeoutMs: ok } }).loopDod?.timeoutMs, ok, String(ok));
  for (const bad of [0, -1, 1.5, 2147483648, '600000']) {
    const r = ProjectConfig.safeParse({ loopDod: { timeoutMs: bad } });
    assert.equal(r.success, false, JSON.stringify(bad));
    assert.deepEqual(r.error?.issues.map((i) => i.path), [['loopDod', 'timeoutMs']], JSON.stringify(bad));
  }
});

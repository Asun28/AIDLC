import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import * as config from '../../src/config.ts';

const { ProjectConfig } = config;
const root = path.resolve(import.meta.dirname, '..', '..');
const readJson = (...parts: string[]) => JSON.parse(readFileSync(path.join(root, ...parts), 'utf8'));
const WINDOW = { from: '2026-12-10T00:00:00.000Z', until: '2027-01-24T00:00:00.000Z' };

describe('ambitionExperiment window (T0-AMBITION-EXPERIMENT-CONFIG)', () => {
  test('ProjectConfig keeps a valid window unchanged [R1]', () => {
    assert.deepEqual(ProjectConfig.parse({ ambitionExperiment: WINDOW }).ambitionExperiment, WINDOW);
  });

  test('ProjectConfig accepts a from that is earlier in time and later in text order than until [R2]', () => {
    assert.equal(ProjectConfig.safeParse({ ambitionExperiment: { from: '2026-12-10T00:00:00Z', until: '2026-12-10T00:00:00.001Z' } }).success, true);
  });

  const refused: Array<[string, unknown]> = [
    ['from equal to until', { from: WINDOW.from, until: WINDOW.from }],
    ['from one millisecond after until', { from: '2027-01-24T00:00:00.001Z', until: WINDOW.until }],
    ['until absent', { from: WINDOW.from }],
    ['from absent', { until: WINDOW.until }],
    ['from a date without a time', { from: '2026-12-10', until: WINDOW.until }],
    ['from with an offset', { from: '2026-12-10T00:00:00+13:00', until: WINDOW.until }],
    ['from a number', { from: 1765324800000, until: WINDOW.until }],
    ['the key null', null],
    ['from and until equal times in different fraction digits', { from: '2026-12-10T00:00:00.5Z', until: '2026-12-10T00:00:00.500Z' }],
  ];
  for (const [name, value] of refused) {
    test(`ProjectConfig refuses ${name} with an issue at ambitionExperiment [R1] [R2]`, () => {
      const parsed = ProjectConfig.safeParse({ ambitionExperiment: value });
      assert.equal(parsed.success, false);
      assert.ok(parsed.error!.issues.some((issue) => issue.path[0] === 'ambitionExperiment'), JSON.stringify(parsed.error!.issues));
    });
  }

  const enrolled = ProjectConfig.parse({ ambitionExperiment: WINDOW });
  const off = ProjectConfig.parse({});
  const times: Array<[string, string, boolean]> = [
    ['at from', '2026-12-10T00:00:00.000Z', true],
    ['at from written without fraction digits', '2026-12-10T00:00:00Z', true],
    ['one millisecond before until', '2027-01-23T23:59:59.999Z', true],
    ['at until', '2027-01-24T00:00:00.000Z', false],
    ['one millisecond before from', '2026-12-09T23:59:59.999Z', false],
  ];
  for (const [name, createdAt, expected] of times) {
    test(`ambitionEnrolled is ${expected} ${name}, and false without the key [R3] [R4]`, () => {
      assert.equal(config.ambitionEnrolled(enrolled, createdAt), expected);
      assert.equal(config.ambitionEnrolled(off, createdAt), false);
    });
  }

  test('ambitionEnrolled compares times, not text: a createdAt equal in time to from but earlier in text order is enrolled [R3]', () => {
    const window = ProjectConfig.parse({ ambitionExperiment: { from: '2026-12-10T00:00:00.5Z', until: '2026-12-10T00:00:01Z' } });
    assert.equal(config.ambitionEnrolled(window, '2026-12-10T00:00:00.500Z'), true);
  });

  test('no default, no key in the template, and the checkout config parses [R1] [R4] [R5]', () => {
    assert.equal(Object.hasOwn(ProjectConfig.parse({}), 'ambitionExperiment'), false);
    assert.equal(Object.hasOwn(readJson('templates', 'aidlc.config.json'), 'ambitionExperiment'), false);
    assert.doesNotThrow(() => ProjectConfig.parse(readJson('aidlc.config.json')));
  });
});

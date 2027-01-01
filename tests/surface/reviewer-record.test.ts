// Card T0-R3-REVIEWER-RECORD: the primary R3 reviewer changes only together with bench/reviewer.json (docs/OPERATIONS.md, Reviewer bench).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { inspect } from 'node:util';
import { z } from 'zod';
import { ProjectConfig, loadProjectConfig } from '../../src/config.ts';
import { buildReviewPrompt, type ReviewPromptInput } from '../../src/review/pre-review.ts';
import { makeCard } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string): string => readFileSync(path.join(root, file), 'utf8');
const RECORD = existsSync(path.join(root, 'bench/reviewer.json')) ? readFileSync(path.join(root, 'bench/reviewer.json')) : undefined;
const POLICY = read('REVIEW.md');

/** One formal review with each optional input of the primary R3 prompt: `Required` fails the typecheck on a new one that is absent here. The omitted ones belong to R2, the bench or a base-sync review. */
const REVIEW: Required<Omit<ReviewPromptInput, 'reviewPolicy' | 'perspective' | 'coverage' | 'foundInDecision' | 'order' | 'baseSync'>> = {
  stage: 'formal', includeDiff: true, base: 'main', head: 'h2', changedPaths: ['src/a.ts', 'REVIEW.md'], diff: '+x\n', round: 2, maxRounds: 4,
  card: makeCard('T0-FIXED', { title: 't', allow_paths: ['src/a.ts'], dod_command: 'npm test', requirements: ['R1. r.'], acceptance: ['1. a.'], non_goals: ['n'], forbid: ['f'], diagnosis: { root_cause: 'c' } }),
  priorFindings: [
    { id: 'F1', reason: '[spec] [P0] 1 scope @ src/a.ts:1: w -> f', disposition: 'open', class: 'c', reraisedReasons: ['again'], origin: 'decision 1', repro: { argv: ['node', 'a.ts'], reviewed: { sha: 'h1', exitCode: 1, timedOut: false }, current: { sha: 'h2', exitCode: 0, timedOut: false }, reproduced: false } },
    { id: 'F2', reason: '[standards] [P1] 9 errors @ src/a.ts:2: w -> f', disposition: 'disputed', note: 'n', origin: 'decision 1' },
  ],
  delta: { sinceSha: 'h1', changedPaths: ['src/a.ts'], diff: '+x\n' }, advisoryNotes: ['[question] q'], attemptProof: 'p', lessons: { lines: ['ALWAYS a'], omitted: 2 },
  mutantEvidence: { state: 'current', generated: 2, mutants: [{ file: 'src/a.ts', line: 1, column: 1, operator: 'boundary', original: '<', mutated: '<=', outcome: 'survived' }] },
  redTests: { red: 'r1', files: [{ path: 'tests/a.test.ts', added: '1', removed: '3', gone: false }] },
};

/** SHA-256 over what the primary R3 reviewer runs with: its command, its effort policy and the prompt of the fixed review, which holds the policy. */
const fingerprint = ({ formalReview }: ProjectConfig, policy = POLICY, review: Omit<ReviewPromptInput, 'reviewPolicy'> = REVIEW): string =>
  createHash('sha256').update(JSON.stringify([formalReview.command, formalReview.effort, buildReviewPrompt({ ...review, reviewPolicy: policy.replaceAll('\r\n', '\n') })])).digest('hex');

const sha256 = z.string().regex(/^[0-9a-f]{64}$/), filled = z.string().regex(/\S/);
const ReviewerRecord = z.discriminatedUnion('verdict', [
  z.object({ fingerprint: z.string(), verdict: z.enum(['better', 'no-measurable-difference']), reason: filled, beforeSha256: sha256, afterSha256: sha256 }).refine((r) => r.beforeSha256 !== r.afterSha256, 'beforeSha256 and afterSha256 name one report'),
  z.strictObject({ fingerprint: z.string(), verdict: z.literal('not measured'), reason: filled, owner: filled, decisionRef: filled }),
]);

/** The record `bytes` holds; throws unless it is well formed and names the primary R3 reviewer of this checkout. */
function checkRecord(bytes: Uint8Array | undefined): z.infer<typeof ReviewerRecord> {
  assert.ok(bytes !== undefined, 'bench/reviewer.json is missing');
  const record = ReviewerRecord.parse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))), current = fingerprint(loadProjectConfig(root).config);
  assert.equal(record.fingerprint, current, `the primary R3 reviewer changed: record the change in bench/reviewer.json with the fingerprint ${current} (docs/OPERATIONS.md, Reviewer bench)`);
  return record;
}
const rejects = (base: object, change: object): void => assert.throws(() => checkRecord(Buffer.from(JSON.stringify({ ...base, ...change }))), `accepted with ${inspect(change)}`);
/** The bytes of a record whose `key` is one byte that is not UTF-8. */
const notUtf8 = (base: object, key: string): Buffer => Buffer.from(JSON.stringify({ ...base, [key]: '\xff' }), 'latin1');
const BEFORE = 'a1'.repeat(32), AFTER = 'b2'.repeat(32);

test('model, effort, policy and prompt affect the fingerprint, CRLF and maxWorkers do not', () => {
  checkRecord(RECORD);
  const config = (formal: object = {}, maxWorkers = 2) => ProjectConfig.parse({ maxWorkers, formalReview: { command: ['codex', '-m', 'model-a'], effort: { default: 'medium' }, ...formal } });
  const base = fingerprint(config()), inputs = ['priorFindings', 'delta', 'advisoryNotes', 'attemptProof', 'mutantEvidence', 'redTests', 'lessons'] as const;
  const moved = [base, fingerprint(config({ command: ['codex', '-m', 'model-b'] })), fingerprint(config({ effort: { default: 'high' } })), fingerprint(config(), `${POLICY}x`),
    ...inputs.map((key) => fingerprint(config(), POLICY, { ...REVIEW, [key]: key === 'priorFindings' ? [] : undefined }))];
  assert.equal(new Set(moved).size, moved.length, inspect(moved));
  assert.equal(fingerprint(config(), POLICY.replaceAll(/\r?\n/g, '\r\n')), base);
  assert.equal(fingerprint(config({}, 1)), base);
  assert.equal(fingerprint(config({ fallback: { command: ['claude'], reviewer: 'other' } })), base, 'the record covers the primary reviewer only');
});

test('record rejects stale or absent evidence and accepts both measured verdicts with distinct report digests', () => {
  const measured = { ...checkRecord(RECORD), verdict: 'better', owner: undefined, decisionRef: undefined, beforeSha256: BEFORE, afterSha256: AFTER };
  for (const verdict of ['better', 'no-measurable-difference']) for (const approval of [{}, { owner: 'o', decisionRef: 'd' }]) assert.equal(checkRecord(Buffer.from(JSON.stringify({ ...measured, ...approval, verdict }))).verdict, verdict);
  assert.throws(() => checkRecord(undefined), /bench\/reviewer\.json is missing/);
  for (const text of ['', '{', 'null', '[]', '"better"']) assert.throws(() => checkRecord(Buffer.from(text)), `accepted ${text}`);
  assert.throws(() => checkRecord(notUtf8(measured, 'reason')), { code: 'ERR_ENCODING_INVALID_ENCODED_DATA' });
  for (const change of [
    { fingerprint: undefined }, { fingerprint: '0'.repeat(64) }, { reason: undefined }, { reason: '' }, { reason: ' \t' }, { reason: 1 }, { verdict: undefined }, { verdict: 1 }, { verdict: 'same' }, { verdict: 'not measured' }, { verdict: 'worse' }, { verdict: 'inconclusive' },
    { beforeSha256: AFTER }, ...['beforeSha256', 'afterSha256'].flatMap((key) => [undefined, 1, '', BEFORE.toUpperCase(), BEFORE.slice(1), `${BEFORE}0`, BEFORE.replace('a', 'g')].map((digest) => ({ [key]: digest }))),
  ]) rejects(measured, change);
});

test('an unmeasured change needs an owner decision and no report digests', () => {
  const unmeasured = { ...checkRecord(RECORD), verdict: 'not measured', owner: 'o', decisionRef: 'd', beforeSha256: undefined, afterSha256: undefined };
  assert.equal(checkRecord(Buffer.from(JSON.stringify(unmeasured))).verdict, 'not measured');
  for (const key of ['reason', 'owner', 'decisionRef']) assert.throws(() => checkRecord(notUtf8(unmeasured, key)), { code: 'ERR_ENCODING_INVALID_ENCODED_DATA' }, key);
  for (const change of [
    { fingerprint: undefined }, { fingerprint: '0'.repeat(64) }, { verdict: 'better' }, { verdict: 'worse' }, { verdict: 'inconclusive' }, ...['reason', 'owner', 'decisionRef'].flatMap((key) => [undefined, 1, '', ' \t'].map((text) => ({ [key]: text }))), { note: 'n' }, { beforeSha256: BEFORE }, { afterSha256: AFTER }, { beforeSha256: BEFORE, afterSha256: AFTER },
  ]) rejects(unmeasured, change);
});

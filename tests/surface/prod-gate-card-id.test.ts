// Card T0-PROD-GATE-CARD-ID (issue 959): a production word that is a part of a card id does not trip the production gate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DEFAULT_PRODUCTION_PATTERNS } from '../../src/config.ts';
import { DEFAULT_HOOK_CONFIG, productionGate } from '../../src/hooks/index.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const gate = (command: string): number => {
  const cwd = tmpDir('aidlc-prod-card-id-');
  return productionGate({ tool_name: 'Bash', tool_input: { command } }, { PATH: process.env['PATH'], AIDLC_STATE_DIR: path.join(cwd, 'state') }, DEFAULT_HOOK_CONFIG, cwd).exitCode;
};

test('T0-PROD-GATE-CARD-ID acceptance 1: a prod, production or live word inside a card id is not a production target [R1] [R2]', () => {
  const allowed = ['node bin/aidlc.js orch release T1-AMBITION-LIVE-MEASURES --generation 1', 'aidlc orch release T0-PROD-GATE-GENERATION --generation 2', 'aidlc orch claim T0-PROD-DEPLOY-X', 'aidlc card next T1-RELEASE-LIVE', 'git push origin T2-PRODUCTION-X && aidlc orch release t2-production-x'];
  assert.deepEqual(allowed.map(gate), allowed.map(() => 0));
});

test('T0-PROD-GATE-CARD-ID acceptance 2: a production word outside a card id is still refused [R2] [R3]', () => {
  const refused = ['deploy to live', 'make deploy ENV=production', 'fly deploy --app myapp-prod', 'gh workflow run deploy-live.yml', 'deploy myapp-t1-live', 'deploy --stage=t1x-live', 'deploy T1-AMBITION-LIVE-MEASURES to live', 'release T1-X-PROD-Y production', 'aidlc card next T1-RELEASE-X --env prod', 'prod release'];
  assert.deepEqual(refused.map(gate), refused.map(() => 2));
});

test('T0-PROD-GATE-CARD-ID R2: the card-id prefix is T, digits, a hyphen and up to 125 hyphen-ended letter or digit groups [R2]', () => {
  const rows = ['aidlc orch release T12-A-B-LIVE', 'deploy x1-live', 'deploy T1-A_B-live', 'deploy T1--live', 'aidlc orch claim T12-A-B-PROD-DEPLOY'];
  const before = ['myapp-t1-prod deploy', 'x1-prod deploy', 'T1-A_B-prod deploy', 'T1--prod deploy'];
  assert.deepEqual([...rows, ...before].map(gate), [0, 2, 2, 2, 0, 2, 2, 2, 2]);
});

test('T0-PROD-GATE-CARD-ID acceptance 3: this repository and the installed template set the default patterns [R4]', () => {
  const read = (file: string): unknown => (JSON.parse(readFileSync(path.join(root, file), 'utf8')) as { hooks: Record<string, unknown> }).hooks['productionPatterns'];
  assert.deepEqual([read('aidlc.config.json'), read('templates/aidlc.config.json')], [DEFAULT_PRODUCTION_PATTERNS, DEFAULT_PRODUCTION_PATTERNS]);
});

test('T0-PROD-GATE-LONG-LINE acceptance 1: the gate decides four long lines, each also as a nested command, in under 30 seconds together [R1]', () => {
  const ids = `T0-${'RELEASE-PROD-'.repeat(60)}X `.repeat(100);
  const lines = [`x ${ids}`, `x prod ${ids.replaceAll('RELEASE', 'A')}`, 'release '.repeat(40_000), 'prod '.repeat(80_000)].flatMap((line) => [line, `echo $(${line})`]);
  // `vm` stops a search that is still running, so this test ends in a bounded time.
  assert.deepEqual(vm.runInNewContext('decide()', { decide: () => lines.map(gate) }, { timeout: 30_000 }), lines.map(() => 0));
});

test('T0-PROD-GATE-LONG-LINE acceptance 2: a production word after more than 125 parts of a card id counts [R2]', () => {
  const id = (parts: number) => `T0-${'A-'.repeat(parts)}PROD`;
  assert.deepEqual([`x release ${id(125)}`, `x release ${id(126)}`, `x ${id(125)} release`, `x ${id(126)} release`, `x prod ${id(125)} release`].map(gate), [0, 2, 0, 2, 2]);
});

test('T0-PROD-GATE-LONG-LINE acceptance 3: each pair of words counts, on one line only and with any words between them [R1] [R3]', () => {
  const hits = (row: string) => DEFAULT_PRODUCTION_PATTERNS.some((p) => new RegExp(p, 'i').test(row));
  for (const verb of ['deploy', 'release', 'rollout', 'promote', 'apply']) for (const word of ['prod', 'production', 'live']) assert.deepEqual([hits(`${verb} x ${word}`), hits(`${word} x ${verb}`)], [true, word !== 'live'], `${verb} ${word}`);
  const rows = ['release a deploy b prod', 'release T0-PROD-X prod', 'prod T0-PROD-X release', 'prod a production b release', 'prod live release', 'release\nprod', 'prod\nrelease'];
  assert.deepEqual(rows.map(hits), [true, true, true, true, true, false, false]);
  const parts = ['undeploy prod', 'deployed prod', 'release xprod', 'release products', 'xprod release', 'products release', 'prod undeploy', 'prod deployed'];
  assert.deepEqual(parts.filter(hits), [], 'a part of a longer word is not the word');
  const stops = DEFAULT_PRODUCTION_PATTERNS.map((p) => { const start = p.slice(0, p.indexOf('(?:[^')); return p.startsWith(`${start}(?:[^\\n](?!${start}))*?`); });
  assert.deepEqual(stops, [true, true], 'a search stops at the words at which it starts');
});

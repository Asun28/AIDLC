// T0-MODEL-TRIAL-PROTOCOL (issue 1142): the implementer model trial protocol keeps its form, and the draft links it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const DOC = 'docs/reliability/implementer-model-trial.md', DRAFT = 'intent/run-attribution.md';
const read = (rel: string): string => (existsSync(path.join(root, rel)) ? readFileSync(path.join(root, rel), 'utf8') : '');

test('T0-MODEL-TRIAL-PROTOCOL acceptance 1: five sections in order, and the status follows the evidence rows [R1] [R2]', () => {
  const text = read(DOC);
  assert.deepStrictEqual(text.match(/^## .*$/gm), ['## Execution path', '## Eligibility', '## Assignment', '## Measures and decision', '## Dry walkthrough']);
  const status = /\| missing \|\s*$/m.test(text) ? 'pending' : 'proposed';
  assert.deepStrictEqual(text.match(/^Status: \w+\.$/gm), [`Status: ${status}.`]);
});

test('T0-MODEL-TRIAL-PROTOCOL acceptance 2: Part B links the protocol, and each relative link resolves [R13]', () => {
  const draft = read(DRAFT);
  const partB = draft.slice(draft.indexOf('Part B,'), draft.indexOf('## Affected users'));
  assert.ok(partB.includes('](../docs/reliability/implementer-model-trial.md)'), 'Part B links the protocol');
  for (const rel of [DRAFT, DOC]) {
    for (const [, target] of read(rel).matchAll(/\]\((?!https?:|#)([^)#\s]+)[^)]*\)/g)) {
      assert.ok(existsSync(path.resolve(root, path.dirname(rel), target!)), `${rel} links ${target}`);
    }
  }
});

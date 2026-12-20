// Card T0-REPO-SPEC-CITATION-FIXES: three repository specs pass the id and citation rules of `aidlc spec validate`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseSpec } from '../../src/artifacts/spec.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const specOf = (name: string) => parseSpec(readFileSync(path.join(root, 'specs', `${name}.md`), 'utf8'));

for (const name of ['orchestrator', 'review-coverage', 'pstack-study']) {
  test(`T0-REPO-SPEC-CITATION-FIXES acceptance 1: specs/${name}.md`, () => {
    const problems = specOf(name).problems.filter((p) => /declared more than once|cites no requirement|which is not declared/.test(p));
    assert.deepEqual(problems, []);
  });
}

test('T0-REPO-SPEC-CITATION-FIXES acceptance 2', () => {
  const ids = (re: RegExp) => specOf('orchestrator').requirements.filter((r) => re.test(r.line)).map((r) => r.id);
  assert.deepEqual(ids(/THEN the command `aidlc orch bind`/), ['R41']);
  assert.deepEqual(ids(/`--metrics`/), ['R42']);
});

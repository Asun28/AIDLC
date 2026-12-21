// Cards T0-REPO-SPEC-CITATION-FIXES and T0-REPO-SPEC-VALIDATION: the repository specs and `parseSpec`, the reader of `aidlc spec validate`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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

/** `<path>: <problem>` for each problem of each entry, in code-unit order; an empty entry gives `<path>: ` so that it fails as stale. */
const lines = (byPath: Record<string, string[]>) => Object.entries(byPath).flatMap(([p, ps]) => (ps.length ? ps : ['']).map((x) => `${p}: ${x}`)).sort();

// A change that adds or removes a problem of a spec changes the baseline in the same commit, so the review sees both.
test('T0-REPO-SPEC-VALIDATION acceptance 1: every top-level spec has exactly the problems of its entry in the reviewed baseline', () => {
  const names = readdirSync(path.join(root, 'specs'), { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md') && !['README.md', '_SPEC-TEMPLATE.md'].includes(e.name))
    .map((e) => e.name)
    .sort();
  assert.ok(names.length > 0, 'specs/ holds no top-level spec');
  const baseline = JSON.parse(readFileSync(path.join(import.meta.dirname, 'repository-specs-baseline.json'), 'utf8')) as Record<string, string[]>;
  const found = Object.fromEntries(names.map((n) => [`specs/${n}`, specOf(n.slice(0, -3)).problems] as const).filter(([, ps]) => ps.length > 0));
  assert.deepEqual(lines(found), lines(baseline));
});

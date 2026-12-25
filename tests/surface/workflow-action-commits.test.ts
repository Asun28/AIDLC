// Card T0-CI-ACTION-COMMITS (issue 1560): a workflow names each action by a full commit, with the release as a comment.
// The commit of a release: `gh api repos/<owner>/<action>/commits/<tag> --jq .sha`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(import.meta.dirname, '..', '..');

test('T0-CI-ACTION-COMMITS acceptance 1: each `uses:` of a workflow here and in templates/ names a commit and its release, the same for one action in every file', () => {
  const wrong: string[] = [], pins = new Map<string, Set<string>>();
  for (const dir of ['.github/workflows', 'templates/github/workflows']) for (const name of readdirSync(path.join(root, dir))) {
    YAML.visit(YAML.parseDocument(readFileSync(path.join(root, dir, name), 'utf8')), { Pair(_, { key, value }) {
      if (String(key) !== 'uses' || String(value).startsWith('./')) return;
      const ref = `${value} #${(value as YAML.Scalar).comment}`;
      const [, action, pin] = /^([\w.-]+\/[\w./-]+)@([0-9a-f]{40} # v\d+\.\d+\.\d+)$/.exec(ref) ?? [];
      if (action && pin) pins.set(action, (pins.get(action) ?? new Set()).add(pin));
      else wrong.push(`${dir}/${name}: ${ref}`);
    } });
  }
  assert.deepEqual(wrong, []);
  assert.ok(pins.size > 0, 'the workflows use actions');
  assert.deepEqual([...pins].filter(([, found]) => found.size > 1).map(([action]) => action), [], 'one action, one commit');
});

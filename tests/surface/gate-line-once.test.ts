// Card T0-GATE-LINE-CORE: the gate-line name encoding is written once, in src/core/ci-policy.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');

test('T0-GATE-LINE-CORE acceptance 4: under src/, only src/core/ci-policy.ts holds the text %5B [R6]', () => {
  const files = readdirSync(path.join(root, 'src'), { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts'))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .filter((f) => readFileSync(path.join(root, f), 'utf8').includes('%5B'))
    .sort();
  assert.deepEqual(files, ['src/core/ci-policy.ts']);
});

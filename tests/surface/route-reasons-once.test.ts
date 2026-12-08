// Card T0-INTAKE-ROUTE-FACTS: the router writes the ref= and named cards: reasons, and no file under src/ reads the routing reasons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');

test('T0-INTAKE-ROUTE-FACTS acceptance 3: only src/core/router.ts holds ref= and named cards:, and no src file holds routing.reasons [R6] [R7]', () => {
  const files = readdirSync(path.join(root, 'src'), { recursive: true })
    .map((f) => `src/${String(f).split(path.sep).join('/')}`)
    .filter((f) => f.endsWith('.ts'))
    .sort();
  const holding = (text: string) => files.filter((f) => readFileSync(path.join(root, f), 'utf8').includes(text));
  assert.deepEqual(holding('ref='), ['src/core/router.ts'], 'ref=');
  assert.deepEqual(holding('named cards: '), ['src/core/router.ts'], 'named cards: ');
  assert.deepEqual(holding('routing.reasons'), [], 'routing.reasons');
});

// Card T0-REVIEW-EVIDENCE-IDS-2: each review id text is held once under src/, by src/core/review-policy.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { cardFamily } from '../infra/card-family.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
/** The text of every file of the card runner (src/loop/card-*.ts). */
const cardRunner = (): string => cardFamily(root).map((file) => readFileSync(path.join(root, file), 'utf8')).join('\n');
/** The id texts of the card's section Id texts. */
const ID_TEXTS = ['`pre-review-${', '.pre.${', '`r3-${', "'r3:'"];

for (const text of ID_TEXTS) {
  test(`T0-REVIEW-EVIDENCE-IDS-2 acceptance 4: only src/core/review-policy.ts holds ${text}, once [R7]`, () => {
    const files = readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' }).map((f) => `src/${f.split(path.sep).join('/')}`);
    const counts = files.filter((f) => f.endsWith('.ts')).sort().map((f) => [f, readFileSync(path.join(root, f), 'utf8').split(text).length - 1] as const).filter(([, n]) => n > 0);
    assert.deepEqual(counts, [['src/core/review-policy.ts', 1]]);
  });
}

// Card T0-R3-FILES-NAMES: the R3 stem rule and file names are held by src/review/formal-artifacts.ts alone.
for (const text of ['.result.json', '.reservation.json', '.r3.${']) {
  test(`T0-R3-FILES-NAMES acceptance 3: of the .ts files under src/, only src/review/formal-artifacts.ts holds ${text} [R6]`, () => {
    const files = readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' }).map((f) => `src/${f.split(path.sep).join('/')}`);
    const holders = files.filter((f) => f.endsWith('.ts')).sort().filter((f) => readFileSync(path.join(root, f), 'utf8').includes(text));
    assert.deepEqual(holders, ['src/review/formal-artifacts.ts']);
  });
}

// Card T0-R3-FILES-PUBLISH: the canonical and envelope writers and the R3 JSON reader live in src/review/formal-artifacts.ts.
test('T0-R3-FILES-PUBLISH acceptance 1: src/loop/card-runner.ts holds no publishCanonical or publishEnvelope method and no readDoc closure [R6]', () => {
  const text = cardRunner();
  assert.deepEqual([...text.matchAll(/(?:private|function) (?:publishCanonical|publishEnvelope)\(/g)].map((m) => m[0]), []);
  assert.deepEqual([...text.matchAll(/const readDoc = /g)].map((m) => m[0]), []);
});

// Card T0-R3-FILES-READ: the check of a result envelope against its review invocation lives in src/review/formal-artifacts.ts.
test('T0-R3-FILES-READ acceptance 1: src/loop/card-runner.ts holds no completeEnvelope [R5]', () => {
  const text = cardRunner();
  assert.deepEqual([...text.matchAll(/completeEnvelope/g)].map((m) => m[0]), []);
});

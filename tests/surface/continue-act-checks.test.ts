// Card T0-CONTINUE-ACT-CHECKS (issue 580): the blank-field and decision-range checks of a continuation act live in one place.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');

/** The occurrences of `message` in each `.ts` file under src/ that holds it, keyed by the posix path from the repository root. */
function occurrences(message: string): Record<string, number> {
  const found: Record<string, number> = {};
  for (const entry of readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })) {
    if (!entry.endsWith('.ts')) continue;
    const count = readFileSync(path.join(root, 'src', entry), 'utf8').split(message).length - 1;
    if (count) found[`src/${entry.split(path.sep).join('/')}`] = count;
  }
  return found;
}

describe('the messages of a continuation act (card T0-CONTINUE-ACT-CHECKS)', () => {
  for (const message of ['by is blank: name who continues the run', 'reason is blank: say why the run goes on', 'is not a whole number from 1 to']) {
    test(`acceptance 1: "${message}" occurs once under src/, in src/core/continuation.ts [R1] [R2] [R3]`, () => {
      assert.deepEqual(occurrences(message), { 'src/core/continuation.ts': 1 });
    });
  }
});

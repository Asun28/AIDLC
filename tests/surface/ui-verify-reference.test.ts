import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const CAPS: Record<string, number> = { 'references/rows-and-runs.md': 4800 };

for (const tree of ['templates/claude', '.claude']) {
  test(`T0-UI-VERIFY-RUN-ORDER acceptance 1: each reference that ${tree}/skills/ui-verify/SKILL.md names exists, is ASCII and stays within its cap [R1]`, () => {
    const skill = path.join(root, tree, 'skills', 'ui-verify');
    const named = new Set(readFileSync(path.join(skill, 'SKILL.md'), 'utf8').match(/references\/[\w./-]*\w/g));
    assert.deepEqual([...named].sort(), Object.keys(CAPS).sort(), 'SKILL.md names exactly the references that have a cap');
    for (const rel of named) {
      const file = path.join(skill, rel);
      assert.ok(existsSync(file), `${rel} missing`);
      const bytes = readFileSync(file);
      assert.ok(bytes.length <= CAPS[rel]!, `${rel} is ${bytes.length} bytes > cap ${CAPS[rel]}`);
      assert.ok(bytes.every((b) => b < 0x80), `${rel} must be ASCII`);
    }
  });
}

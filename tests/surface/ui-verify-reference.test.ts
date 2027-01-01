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

  test(`T0-UI-VERIFY-STATE-ROWS acceptance 1: the section State events of ${tree} has the seven events, each with an action and an assertion [R1]`, () => {
    const text = readFileSync(path.join(root, tree, 'skills', 'ui-verify', 'references', 'rows-and-runs.md'), 'utf8');
    const sections = text.split(/^## /m).filter((s) => s.startsWith('State events\n'));
    assert.equal(sections.length, 1, 'one section State events');
    const rows = sections[0]!.split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    assert.deepEqual(rows.slice(0, 2), [['Event', 'What to do', 'What to assert'], ['---', '---', '---']]);
    assert.deepEqual(rows.slice(2).map((r) => r[0]), [
      'Created again', 'Process ended', 'Closed and opened again', 'Overview or lost focus',
      'Left with open input', 'Large text', 'Refused or absent',
    ]);
    for (const row of rows.slice(2)) assert.ok(row.length === 3 && row.every((c) => c !== ''), `incomplete row: ${row.join(' | ')}`);
  });
}

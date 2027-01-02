import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const CAPS: Record<string, number> = { 'references/rows-and-runs.md': 4800 };
/** SHA-256 of the whole reference: a change in any form fails until the card that makes it puts the new digest here. The failed assertion prints it. */
const ROWS_SHA256 = 'b18bef56d5656d4670acbcba360b8bc5c8e80a90b52e4371ead22fe299347456';
/** The section "Reads, actions and data", compared whole. */
const READS = `- Wait: read until the expected state shows or a limit ends, not for a fixed time or until the page is still. A time in the requirement is the limit. Take all facts of a row from one read. Log each read's time.
- Action: find the target in a new read just before the action: a keyboard that opens or closes moves it. Then wait for a difference from that read. Without one the row fails: do not act again.
- Absence: assert something present in the same read. If the text can still come, read until the limit ends. Show once that the check finds the text.
- Data put back: before you delete the saved copy, flush to storage, restart and compare. Read a changed setting back.
- Fresh result: a report counts only if it started after the run did and ran at least one check.
- End of run: ask the system or browser if the app crashed, hung or threw an uncaught error in it. If so, the run fails. No way to ask: say so.
- New shared flow: show two green runs from its start state, and one red run on a planted fault that breaks a requirement. A model gives no verdict that a fixed check can give.
- Repair: change how a flow gets there. Change what it expects only to match a requirement, and name it.
- Failed run: keep the page, the picture, the log and the host load. Release the device, then diagnose.
`;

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

  test(`T0-UI-VERIFY-STEADY-RUNS acceptance 1: the reference of ${tree} holds the section Reads, actions and data, whole and once, between State events and Order [R1]`, () => {
    const bytes = readFileSync(path.join(root, tree, 'skills', 'ui-verify', 'references', 'rows-and-runs.md'));
    const sections = bytes.toString('latin1').split(/^## /m).map((s) => s.split('\n')[0]);
    assert.deepEqual(sections.slice(1, 4), ['State events', 'Reads, actions and data', 'Order']);
    assert.ok(bytes.toString('latin1').includes(`\n## Reads, actions and data\n${READS}## Order\n`));
    assert.equal(hash('sha256', bytes), ROWS_SHA256);
  });
}

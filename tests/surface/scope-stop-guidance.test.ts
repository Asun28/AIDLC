// Card T0-SCOPE-STOP-RESUME-GUIDANCE (issue 1338): the `scope` row of the STOP reasons table names an action that works on a stopped goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('T0-SCOPE-STOP-RESUME-GUIDANCE acceptance 1: the one scope row keeps its meaning and says the goal stays stopped unless the user authorizes a continuation, names the resume and a successor card, and not goal amend [R1] [R2] [R3] [R4]', () => {
  const ops = read('docs/OPERATIONS.md');
  const at = ops.indexOf('\n## STOP reasons\n') + 1;
  assert.ok(at > 0, 'docs/OPERATIONS.md has a STOP reasons section');
  const rows = ops.slice(at, ops.indexOf('\n## ', at) + 1).split('\n').filter((line) => line.startsWith('| `scope` |'));
  assert.equal(rows.length, 1, 'the STOP reasons table has one scope row');
  const cells = rows[0]!.split('|').slice(1, -1).map((cell) => cell.trim());
  assert.deepEqual(cells.slice(0, 2), ['`scope`', 'requested work leaves the accepted scope'], 'the reason and meaning cells are unchanged');
  const action = cells[2] ?? '';
  assert.ok(action.startsWith('the goal stays stopped unless the user authorizes a continuation;'), action);
  assert.ok(action.includes('`aidlc goal resume <goalId> --text "<revised request>"`'), action);
  assert.ok(action.includes('split a successor card'), action);
  // `aidlc goal amend` reports a revision, which the terminal guard of src/loop/controller.ts refuses on a STOP goal.
  assert.ok(!action.includes('goal amend'), action);
});

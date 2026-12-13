// Card T0-AGENT-TEXT-AUDIT: both reviewer agent copies say when the agent runs the formal R3 review, and the Coverage section of
// the verify-card-run-writes skill states where the CARD_STATE append of a ship to CLOSE is a fault point, without its history.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fragmentEntry } from '../infra/changelog.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

const REVIEWERS = ['.claude/agents/reviewer.md', 'templates/claude/agents/reviewer.md'] as const;
const DESCRIPTION =
  'Independent read-only code reviewer applying REVIEW.md to one candidate diff. Use for the formal R3 review of a card or PR only where formalReview.command is empty; where it is set, aidlc review r3 runs R3 and this agent reviews nothing. Never for the agent that wrote the code.';

const SKILL = '.claude/skills/verify-card-run-writes/SKILL.md';
const COMMANDS = '.claude/skills/verify-card-run-writes/references/commands-driven.md';
const CLOSE_FAULT_POINT =
  "(ship to CLOSE; its `CARD_STATE` BUILD to CLOSE is owed in the CLOSE write and appended after it, through the runner's write wrappers `updateRun` and `saveRun`, so that append is a fault point after the write)";

const ENTRY =
  'the reviewer agent description, in both copies, now says the agent runs the formal R3 review only where formalReview.command is empty and that aidlc review r3 runs R3 where it is set.';

/** The Coverage section of the verify skill, from its heading up to the next `## ` heading, followed by its reference file
 * `references/commands-driven.md` (card T0-VERIFY-SKILL-COVERAGE-REF), with each run of white space made one space. */
function coverage(): string {
  const text = read(SKILL);
  const at = text.indexOf('\n## Coverage\n');
  assert.ok(at >= 0, `${SKILL} has a Coverage section`);
  const end = text.indexOf('\n## ', at + 1);
  assert.ok(end > at, `${SKILL} has a section after Coverage`);
  return `${text.slice(at, end)}\n${read(COMMANDS)}`.replace(/\s+/g, ' ');
}

for (const file of REVIEWERS) {
  test(`T0-AGENT-TEXT-AUDIT acceptance 1 - ${file} says the agent runs the formal R3 review only where formalReview.command is empty`, () => {
    const lines = read(file).split('\n');
    assert.equal(lines[2], `description: ${DESCRIPTION}`, `${file}: line 3 holds the description`);
    assert.equal(lines.filter((l) => l.startsWith('description:')).length, 1, `${file}: one description line`);
  });
}

test('T0-AGENT-TEXT-AUDIT acceptance 2 - the Coverage section with its reference file states where the CARD_STATE append of a ship to CLOSE is a fault point', () => {
  assert.ok(coverage().includes(CLOSE_FAULT_POINT), coverage());
});

test('T0-AGENT-TEXT-AUDIT acceptance 3 - the Coverage section with its reference file does not name the card that moved the append', () => {
  assert.equal(coverage().includes('since card'), false, coverage());
});

test('T0-AGENT-TEXT-AUDIT acceptance 3 - the Coverage section with its reference file does not compare the fault point with an earlier place', () => {
  assert.equal(coverage().includes('instead of before'), false, coverage());
});

test('T0-AGENT-TEXT-AUDIT acceptance 4 - the changelog fragment holds the entry for the reviewer description', () => {
  assert.equal(fragmentEntry(ROOT, 'T0-AGENT-TEXT-AUDIT'), `- T0-AGENT-TEXT-AUDIT: ${ENTRY}`);
});

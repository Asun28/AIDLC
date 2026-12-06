import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Card } from '../../src/core/types.ts';
import { PERSPECTIVES, buildReviewPrompt, type PriorFinding } from '../../src/review/pre-review.ts';

/** The line card T0-R3-SANDBOX-NOTE adds to every review prompt (R1), written out from the card. */
const SANDBOX_LINE =
  "If your sandbox cannot run the card's `dod_command`, a test or any other process, that inability alone is not a finding: do not report it in the verdict, as a [question] or [suggestion] either, and state it in your prose before the verdict line if you need to. The author runs the `dod_command` and records the DoD receipt the ship requires; that receipt is not in this prompt. A failure you can show from the code, or a test that is missing or fake (dimension 6), stays a finding.";
/** The verdict-balance line every review prompt carries (T0-R2-PASS-NOTES); the pre-existing and class lines follow it. */
const BALANCE =
  'Before you send the verdict line, check that it is one complete JSON document: every `{` and `[` is closed by its `}` or `]`, and the line ends with the `}` that closes the document. A line one closing brace short does not parse and returns no verdict.';
/** The opening of the class line (T1-REVIEW-CLASS-SWEEP), which the sandbox line follows. */
const CLASS_OPENING = 'Give each block reason a defect class:';

const card = { id: 'T1-X', title: 't', allow_paths: ['src/x.ts'], tdd: true, dod_command: 'npm test', acceptance: ['1. x. [dod arm 1]'] } as unknown as Card;
const input = { reviewPolicy: 'policy', card, base: 'main', head: 'h', changedPaths: ['src/x.ts'], diff: '+x\n', priorFindings: [] as PriorFinding[], round: 1, maxRounds: 2 };

/** The prompt's lines, with L once and right after the class line. */
function assertSandboxLine(prompt: string, key: string): string[] {
  const lines = prompt.split('\n');
  assert.equal(lines.filter((l) => l === SANDBOX_LINE).length, 1, `${key}: the sandbox line once`);
  const at = lines.indexOf(SANDBOX_LINE);
  assert.ok(lines[at - 1]!.startsWith(CLASS_OPENING), `${key}: the sandbox line follows the class line`);
  return lines;
}

describe('a sandbox that cannot run the DoD or a test is not a finding (T0-R3-SANDBOX-NOTE)', () => {
  test('every pre and formal prompt, a single pass and each angle, coverage off and on, carries L once at the balance line plus 3 [R1]', () => {
    let prompts = 0;
    for (const stage of ['pre', 'formal'] as const) {
      for (const perspective of [undefined, ...Object.keys(PERSPECTIVES)]) {
        for (const coverage of [false, true]) {
          const key = `${stage}/${perspective ?? 'single'}/coverage ${coverage}`;
          const lines = assertSandboxLine(buildReviewPrompt({ ...input, includeDiff: true, stage, perspective, coverage }), key);
          const balance = lines.indexOf(BALANCE);
          assert.ok(balance > 0, `${key}: the balance line`);
          assert.equal(lines[balance + 3], SANDBOX_LINE, `${key}: the sandbox line at the balance line plus 3`);
          prompts += 1;
        }
      }
    }
    assert.equal(prompts, 2 * (1 + Object.keys(PERSPECTIVES).length) * 2);
  });

  test('the formal prompt the card runner builds (no diff, a base sync, a prior finding, an advisory note) and the pre prompt with no diff carry L once after the class line [R1]', () => {
    const prior: PriorFinding = { id: 'F1', reason: '[spec] 1 contract @ src/x.ts:1: wrong -> fix', disposition: 'open', origin: 'decision 1' };
    assertSandboxLine(buildReviewPrompt({ ...input, stage: 'formal', includeDiff: false, baseSync: true, priorFindings: [prior], advisoryNotes: ['[suggestion] a note'] }), 'formal/base sync');
    assertSandboxLine(buildReviewPrompt({ ...input, stage: 'pre', includeDiff: false }), 'pre/no diff');
  });
});

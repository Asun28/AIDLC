// Card T1-EVIDENCE-DOCS: CHANGELOG.md, docs/OPERATIONS.md and docs/ARCHITECTURE.md describe the loop-run DoD record of
// T1-DOD-RECORD-2, and both implementer agent copies tell the worker to run a successful attempt with the 10-minute shell timeout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { changelogSince010 } from '../infra/changelog.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

const E1 =
  "- T1-DOD-RECORD-2: `aidlc card attempt <card> --outcome success`, once every refusal of a success has passed, runs the card's `dod_command` in the card worktree through the platform shell, as the mutant sweep runs it, and stores on the attempt the record `loopDod`: the commit and whether the worktree was clean (when the call's candidate probe read them), the exit code, or a timeout after 9 minutes (`LOOP_DOD_TIMEOUT_MS`), at which the runner's existing tree kill ends the DoD (when the root has already exited at the timeout, or `taskkill`, `ps` or the tree helper fails, a process of the DoD can remain), the expected exit (`dod_exit`), the duration, the sha256 of the output and its last 4096 bytes; a run with no worktree directory records the DoD as not run. The record changes no card state, outcome or allowance, and the worker's `--dod-receipt` is still required. `aidlc card status` prints a `loopDod=` line that says `DIFFERS` when the exit is not `dod_exit`, and `loopDod=-` when no attempt has a record, as for a run written before this card. Both implementer agent copies tell the worker to run that command with the shell tool's timeout at its 10-minute maximum (card T1-EVIDENCE-DOCS).";
const O1 =
  "Loop-run DoD record (card T1-DOD-RECORD-2). When `aidlc card attempt <card> --outcome success` has passed every refusal of a success (a dirty worktree, a missing receipt, a mutant marker), the loop runs the card's `dod_command` once in the card worktree, through the platform shell as the mutant sweep runs it, and stores the record `loopDod` on that attempt: the commit and whether the worktree was clean (from the same call's candidate probe, when it read them), the exit code, the expected exit (`dod_exit`), the duration, the sha256 of stdout, one 0x00 byte and stderr, and the last 4096 bytes of stdout followed directly by stderr, decoded as UTF-8. A DoD that has not ended after `loopDod.timeoutMs` of `aidlc.config.json`, 9 minutes when unset (`LOOP_DOD_TIMEOUT_MS`), is ended by the tree kill the runner already applies to a timed-out command (`killProcessTree`, src/probes/exec.ts), and the record holds `timedOut: true` with no exit code; when the root has already exited at the timeout, or `taskkill`, `ps` or the tree helper fails, a process of the DoD can remain, and no card of this goal adds cleanup for those cases. A run that names no worktree directory records `ran: false` with the reason and starts nothing. A DoD that ran and did not end with `dod_exit` refutes the success (card T1-DOD-GATE, issue 124): on another exit code, a timeout or no exit code, the attempt is stored as a counted failure whose cause names what the DoD gave (`loop DoD exit 1, expected 0`, `loop DoD timed out after 540000 ms` or `loop DoD ended without an exit code, expected 0`), the record stays on that attempt, the stored candidate and a pending repair stay as they were and no DoD receipt is stored, so `aidlc card next` gives the next build attempt; two such failures in a row with the same cause and no `--progress` end the episode with `same-cause-stop` and stop the card, as two recorded failures with one cause do. A DoD that did not run (`ran: false`), or that ended with `dod_exit`, leaves the success as recorded, and the DoD receipt above is still required. `aidlc card status <card>` prints the record of the last attempt that has one on a `loopDod=` line after the `lease=` line, with `DIFFERS` when the exit is not `dod_exit` or the DoD timed out, and `loopDod=-` when no attempt has one, as for a run written before this card. With a bound of 540000 ms or less, a worker runs `card attempt --outcome success` with its shell tool's timeout at the 10-minute maximum; with a larger bound, it runs the call in the background and awaits its end. A call stopped earlier ends the command and records nothing (`.claude/agents/implementer.md`, step 3).";
const A1 =
  'the loop-run DoD record `loopDod` of an attempt (cards T1-DOD-RECORD-2 and T1-DOD-GATE: commit, clean worktree, exit code or timeout, expected exit, duration, output sha256 and tail, or not run with its reason; a DoD that ran and did not end with `dod_exit` makes the attempt a counted failure),';
const I1 = [
  '   Record the result with the `aidlc card attempt` command of the build',
  '   directive and every flag it names: `--dod-receipt` on a success,',
  '   `--red-receipt` where the directive asks for it, and `--cause` on a',
  '   failure. On a success the command runs the',
  '   DoD again for up to `loopDod.timeoutMs` of aidlc.config.json, 9 minutes',
  '   when unset, and a call stopped before it ends records nothing. With a',
  "   bound of 540000 ms or less, run it with the shell tool's timeout at its",
  '   10-minute maximum (600000 ms). With a larger bound, run it in the',
  '   background and await its end.',
  '   After a loop DoD that failed, name the test that failed. Give `--progress`',
  '   with your next attempt only once that test passes, and name the test in',
  '   `--evidence`. Two failed loop DoDs in a row with a wrong exit code and no',
  '   `--progress` stop the card, also when different tests failed.',
];

/** E1 stands once, under `## Unreleased` with no heading between, with an empty line directly before and after it. */
function changelogHolds(text: string): boolean {
  const part = changelogSince010(text.replace(/\r\n/g, '\n'));
  if (part === '' || text.split(E1).length !== 2) return false;
  const lines = part.split('\n');
  const u = lines.indexOf('## Unreleased');
  const e = lines.indexOf(E1);
  if (u === -1 || e <= u || lines.slice(u + 1, e).some((l) => l.startsWith('## '))) return false;
  return lines[e - 1] === '' && lines[e + 1] === '';
}

const F = ['# Changelog', '', '## Unreleased', '', E1, '', '## 0.2.0 - 2026-11-14', '', '- an older entry', '', '## 0.1.0 - 2026-09-11', '', '- the first entry'];
const fixture = (lines: string[]) => `${lines.join('\n')}\n`;
const at = (lines: string[], i: number, ...insert: string[]) => [...lines.slice(0, i), ...insert, ...lines.slice(i)];
const without = (lines: string[], i: number, count = 1) => [...lines.slice(0, i), ...lines.slice(i + count)];

test('CHANGELOG.md carries the entry under Unreleased, above the 0.2.0 section', () => {
  const rows = [
    read('CHANGELOG.md'),
    fixture(F),
    fixture(at(F, 4, '- another entry', '')),
    fixture(without(F, 5)),
    fixture(at(without(F, 4, 2), 6, E1, '')),
    fixture(at(F, 10, E1, '')),
    fixture(without(F, 10)),
    fixture(at(F, 6, '- another entry', '')),
  ];
  assert.deepEqual(rows.map(changelogHolds), [true, true, true, false, false, false, false, true]);
});

test('OPERATIONS.md carries the loop-run DoD paragraph after the DoD receipt paragraph', () => {
  const lines = read('docs/OPERATIONS.md').split('\n');
  assert.equal(lines.filter((l) => l === O1).length, 1, 'O1 stands once');
  const i = lines.indexOf(O1);
  assert.deepEqual([lines[i - 1], lines[i - 2]?.startsWith('A DoD receipt names the command'), lines[i + 1], lines[i + 2]], ['', true, '', '### T1 feature']);
});

test('ARCHITECTURE.md names the DoD run record in the card-run row', () => {
  const row = read('docs/ARCHITECTURE.md').split('\n').find((l) => l.startsWith('| `cards/<goalId>/<cardId>.json` | '));
  assert.ok(row?.includes(`receipts, ${A1} closure flags`), 'the card-run row carries A1 between receipts and closure flags');
});

test('both implementer agents run a successful attempt with the 10-minute shell timeout', () => {
  for (const file of ['.claude/agents/implementer.md', 'templates/claude/agents/implementer.md']) {
    const text = read(file);
    assert.match(text, /^[\x00-\x7f]*$/, `${file} is ASCII`);
    // Step 3 points at the directive's command, so no copy holds a success command at all: stricter than R3 and independent of Markdown parsing.
    assert.doesNotMatch(text.replace(/[`*_>\\"']/g, '').replace(/\s+/g, ' '), /--outcome[ =]success/i, `${file} holds an --outcome success command; step 3 points at the directive command`);
    const lines = text.split('\n');
    const step3 = lines.findIndex((l) => l.startsWith('3. Run'));
    assert.deepEqual(lines.slice(step3 + 1, step3 + 1 + I1.length), I1, `${file}: I1 follows step 3`);
    assert.ok(lines[step3 + 1 + I1.length]?.startsWith('4. Never edit test files'), `${file}: step 4 follows I1`);
  }
});

test('T0-BLOCK-CAUSE acceptance 1: step 4 of both implementer copies defines the seven causes and the fix task, and both card-loop copies point at step 4 [R1] [R2] [R5]', () => {
  for (const dir of ['.claude', 'templates/claude']) {
    const text = read(`${dir}/agents/implementer.md`);
    const step4 = text.slice(text.indexOf('\n4. '), text.indexOf('\n5. '));
    assert.deepEqual([...step4.matchAll(/`([a-z-]+)`:/g)].map((m) => m[1]), ['not-run', 'no-test', 'blind-input', 'blind-test', 'environment', 'contract', 'reader-only'], dir);
    assert.match(step4, /fix task is one whose marker is set \(`AIDLC_FIX_TASK`/, dir);
    assert.ok(read(`${dir}/skills/aidlc-loop/card-loop.md`).includes('implementer.md step 4'), dir);
  }
});

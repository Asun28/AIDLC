---
id: T0-PROTECT-GIT-SPELLINGS
title: "`protect-git` reads the six spellings of issue 510 as Bash and PowerShell read them"
status: merged
branch: T0-PROTECT-GIT-SPELLINGS
worktree: D:\wt\AIDLC\T0-PROTECT-GIT-SPELLINGS
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PROTECT-GIT-SPELLINGS.md
  - specs/tasks/T0-PROTECT-GIT-SPELLINGS.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hooks.test.ts tests/surface/hook-name.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/settings-deny.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a PowerShell command holds a `` `u{<hex>} `` escape of one to six hex digits up to 10FFFF, in double quotes, a bare word or an `@"` here-string body, `protect-git` shall read it as that code point.
  - R2. When a double-quoted part of a Bash heredoc delimiter holds a backslash before `$`, a backtick, `"`, `\` or a line feed, `protect-git` shall drop that backslash, and the line feed after it too.
  - R3. When an option cluster of `bash` holds `o` or `O`, `protect-git` shall take one next word as the value of each such letter before it looks for the command string.
  - R4. When a body line of a Bash heredoc with an unquoted delimiter ends in an odd number of backslashes, `protect-git` shall drop the last one and join the next line before comparing with the delimiter.
  - R5. `protect-git` shall return, for every row of `tests/surface/protect-git.test.ts` on main, the result it returns on main.
  - R6. The `protect-git` paragraph of `docs/OPERATIONS.md` shall state that (a) PowerShell `` `u{...} `` escapes are decoded (R1), (b) delimiter escapes follow double-quote rules (R2), (c) `bash` clustered `o` and `O` take values (R3), and (d) unquoted heredocs join backslash-newlines (R4).
  - R7. `changelog.d/T0-PROTECT-GIT-SPELLINGS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/protect-git.test.ts`, a new test with one subtest per row, each a whole `runHook` result. Refused naming `git push --force`, PowerShell: `` git push "--for`u{63}e" ``, `` git push --for`u{63}e ``, and `git push @"` with the body line `` --for`u{63}e `` and the closing `"@`. RED on main. [R1] [dod arm 2]
  - 2. Same test, refused naming `git push --force`, Bash: `cat <<"E\"OF"`, a body line, `E"OF`, then `git push --force`; the same with the delimiter `"E\` + line feed + `OF"` closed by `EOF`. RED on main. [R2] [dod arm 2]
  - 3. Same test, refused naming `git push --force`: `bash -Oc extglob 'git push --force'` and `bash -oc emacs 'git push --force'`. RED on main. [R3] [dod arm 2]
  - 4. Same test, passed: the sixth spelling, `echo $(cat <<EOF`, `text\`, `EOF`, `git push --force`, `EOF`, `)`. RED on main. Two control rows, refused naming `git push --force` on main too: the delimiter `'EOF'`, and `text\\` in place of `text\`. [R4] [dod arm 2]
  - 5. Each row string that holds a backslash is written with `String.raw`, and the test asserts the backslash and line feed it holds (lesson T1-OUTCOME-HISTORY). [R2] [R4] [dod arm 2]
  - 6. Every other test and row of the DoD files passes, with no line of it changed (reviewer-verified against the diff). [R5] [dod arm 2]
  - 7. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statements (a) to (d) of R6. [R6]
  - 8. The fragment of R7 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R7] [dod arm 2]
depends_on: []
budget: 90
tdd: true
diagnosis:
  root_cause: "The scanner of src/hooks/protect-git.ts reads four constructs otherwise than the shell. `PS_ESCAPES` (:30) has no `u`, so a double-quoted (:84) or bare-word (:137) `` `u{63} `` keeps `u`, and a bare word's `{` opens a group (:210). The here-string branch (:145-151) keeps its body undecoded. The delimiter reader (:195-199) ends a double-quoted part at an escaped `\"`. `innerCommand` (:291-292) takes a value only after a lone `-o` or `-O`. `readHeredocs` (:61-71) compares each physical line, with no backslash-newline join."
  same_class: "The `$'...'` decoding (:164-168, :189-193) and single quotes are unchanged. Of the lone value options (:291), only `-O` has a row (protect-git.test.ts:54). The backslash-newline join outside heredocs (:135) already holds."
non_goals:
  - "spellings outside the rows: each is a follow-up issue, not a defect of this card (lesson T0-SMALL-ISSUES-463-428-ZOD)"
  - "a malformed `u escape (no braces, no hex digit, seven or more digits, or above 10FFFF): in double quotes and bare words read as on main, the backtick dropped and `u` kept; in an `@\"` body read the same way, where main kept the body verbatim"
  - "Windows PowerShell 5.1, which has no `u escape: the guard decodes it in every PowerShell text, so it can refuse more, never less"
  - "`$(...)` and variables in an `@\"` body: not read, as in double quotes"
  - "`<<-` on a joined line: leading tabs are removed from the joined line only; option clusters of `sh`, `zsh`, `dash` and `ksh`: read as on main, no value taken"
hygiene: "From issue 510 (R3 decision 3 of T0-PROTECT-GIT; owner ruling of 2026-11-27). Checked on 2026-12-07 with bash 5.3.15, `printf` or `echo` in place of git, and the PowerShell 7.6.10 parser (`Parser.ParseInput`): each RED row runs or reads as `git push --force`, the sixth spelling as body text. On main 5873c75e (unchanged at 8258d662) every RED row fails and both controls pass. Check any new row against the real shell before the first review (lesson T0-SMALL-ISSUES-463-428-ZOD). Ten newest lessons of docs/LESSONS.md checked on 2026-12-07: `String.raw` with a value assertion (T1-OUTCOME-HISTORY); one subtest per row (T0-GRACE-STORED-GE); TEMP, TMP and saved output in this lane's scratch directory outside the profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); the rest do not apply. verify-card-run-writes: no file of its coverage record is touched. Overlap: open cards that change other paragraphs of docs/OPERATIONS.md; no dependency. Estimate (added plus deleted): protect-git.ts 36, protect-git.test.ts 30, OPERATIONS.md 2, changelog 1; 69."
doc_sync: docs/OPERATIONS.md
---

# T0-PROTECT-GIT-SPELLINGS

From issue 510.

## Deliverable
`protect-git` refuses the five spellings of issue 510 that run a refused git command and passes the sixth, safe one, as Bash and PowerShell read them.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hooks.test.ts tests/surface/hook-name.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/settings-deny.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the ten new rows pass; every other row and test passes with no line changed.

## PR summary

### What
`protect-git` now refuses five spellings of issue 510 that run `git push --force`. It passes the sixth spelling, where the command is heredoc text.
Example: the PowerShell command ``git push "--for`u{63}e"`` passed before this change and is refused after it.

### Why / Intent
Issue 510 lists six spellings where the guard read a command otherwise than Bash 5.3 or PowerShell 7.6. Each row was checked with the real shell or parser. We did not widen the guard to other shells or other spellings.

### How / Behaviour
Read `src/hooks/protect-git.ts` first. A new `psEscape` reads a PowerShell backtick escape, and a `u{<hex>}` escape of one to six digits up to 10FFFF becomes its code point. It applies in double quotes, bare words and `@"` here-string bodies. The heredoc delimiter reader drops a backslash before `$`, a backtick, `"`, `\` or a line feed in double quotes. The body reader joins a line that ends in an odd number of backslashes when the delimiter has no quote or backslash. `innerCommand` skips one word for each `o` or `O` in a `bash` option cluster.

### System impact
Only the result of the `protect-git` guard changes, for the listed spellings.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: The scanner still reads the command text once from left to right. It starts no process and writes no file.
Concurrency and locking: Not applicable: the guard is a pure function of the event.

### Security
Permissions and trust boundaries: The guard is a reminder of a written rule, not a security boundary. This change makes it refuse more commands, never fewer.
Untrusted input: The input is the command text of a Bash or PowerShell tool call. A malformed escape is read as before.
Secrets and personal data: Not applicable: the refusal message names only the git command.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/protect-git.test.ts` adds one subtest for each row: the ten rows of the card and twelve guard-sweep rows. Each subtest compares the whole `runHook` result.
Failure cases: Malformed `u` escapes, an `@'` body, a CRLF body, a kept delimiter backslash, `sh -Oc` and two quoted delimiters each have a row.
Evidence and verification limits: The DoD passed on Windows with Node 22. CI runs the full suite and the build. The new rows were checked against bash 5.3.15 and the PowerShell 7.6.10 parser.

### Risk
Low. The change touches four reader paths of one guard, and every earlier row returns its earlier result.
Failure and detection: A misread refuses a safe command with exit 2 and a message that names the git command.
Rollback and state recovery: Revert the merge commit. The change leaves no state behind.

### Ownership
Card T0-PROTECT-GIT-SPELLINGS, issue 510.

### Docs
`docs/OPERATIONS.md`, the `protect-git` paragraph under Hooks, and `changelog.d/T0-PROTECT-GIT-SPELLINGS.md`.

## Attempt evidence

Attempt 1, base `ebb0dc2f` (origin/main). RED commit `8695ebc7` (test only); fix commit `2e7e6c47`.

| Item | Proof | Result |
|---|---|---|
| 1 [R1] | `protect-git.test.ts` subtests 1-3 (PowerShell `u{63}` in double quotes, a bare word, an `@"` body) | RED on main (not ok 1-3), pass after the fix |
| 2 [R2] | subtests 4-5 (`"E\"OF"`, `"E\` + line feed + `OF"`) | RED on main (not ok 4-5), pass |
| 3 [R3] | subtests 6-7 (`bash -Oc extglob`, `bash -oc emacs`) | RED on main (not ok 6-7), pass |
| 4 [R4] | subtest 8 (sixth spelling, passed); controls 9 (`'EOF'`) and 10 (`text\`), refused | 8 RED on main; 9-10 pass on main and after |
| 5 [R2] [R4] | every row string with a backslash is a `String.raw` template; each subtest first asserts the backslash and line feed it holds (`holds` column), and a row with no `holds` holds no backslash | pass |
| 6 [R5] | T0-PROTECT-GIT acceptance 1-3 and every other DoD file pass; `git diff origin/main -- tests/surface/protect-git.test.ts` adds lines only (`61 0` in numstat) | pass |
| 7 [R6] | `docs/OPERATIONS.md` line 448, the `protect-git` paragraph: (c) in the `bash` reread clause, (a), (b) and (d) after the `$'...'` sentence | reviewer-verified |
| 8 [R7] | `changelog.d/T0-PROTECT-GIT-SPELLINGS.md`, one line; `changelog-fragments.test.ts` in the DoD | pass |

Site check on main `ebb0dc2f`: every line the diagnosis names (`protect-git.ts` :30, :61-71, :84, :135, :137, :145-151, :164-168, :189-193, :195-199, :210, :291-292; `protect-git.test.ts` :54) is where the card says; none moved. PR 829 changed another `docs/OPERATIONS.md` paragraph; the `protect-git` paragraph is at :448 on this base.

Real shells (bash 5.3.15 of Git for Windows, `printf RAN` in place of git; PowerShell 7.6.10 `Parser.ParseInput`): rows 1-3, 15 and 16 parse to `git push --force`; rows 11-14 are parse errors (`TooManyDigitsInUnicodeEscapeSequence`, `InvalidUnicodeEscapeSequenceValue`, `InvalidUnicodeEscapeSequence` twice), so nothing runs; row 17 reads `--for`u{63}e` literally. Rows 4-7, 9, 10, 20, 21 and 22 print `RAN`; rows 8 and 18 print the command as text. Row 19 (`sh -Oc`) pins the non-goal "read as on main" and was not run.

Guard sweep (`D:\tmp\aidlc-pgit\sweep.mjs`: each mutant a pattern edit whose anchor count is checked, one run of the test file each, file restored after):

| Mutant | Loosened form | Failing subtest |
|---|---|---|
| M1 | `u` escape digits `{1,6}` -> `{1,7}` | 11 `u{0000063}` |
| M2 | bound `0x10ffff` -> `0xffffff` | 12 `u{110000}` |
| M3 | hex class -> `[0-9A-Za-z]` | 13 `u{63g}` |
| M4 | closing `}` optional | 14 `u{65` |
| M5 | anchor `^` removed | 15 ``--f`or`u{63}e`` |
| M6 | `@'` bodies decoded too | 17 `@'` body |
| M7 | delimiter escape class -> any character | 18 `"E\OF"` |
| M8 | escaped line feed kept in the delimiter | 5 |
| M9 | delimiter backslash kept | 4, 5 |
| M10 | cluster values for every shell | 19 `sh -Oc` |
| M11 | `[^oO]` -> `[^o]` | 6 |
| M12 | `[^oO]` -> `[^O]` | 7 |
| M13 | join with a quoted delimiter | 9, 20, 21 |
| M14 | quoted class without `"` | 20 `<<"EOF"` |
| M15 | quoted class without `\` | 21 `<<\EOF` |
| M16 | quoted class without `'` | 9 |
| M17 | odd count -> any count | 10 |
| M18 | joined line keeps the backslash | 22 `E\` + `OF` |
| M20 | double quotes do not read `u` | 1 |
| M21 | `@"` body end keeps a CR (`end - 1` -> `end`) | 16 CRLF body |
| M19 | join loop bound `i < text.length` removed | equivalent: at the end of the text the loop appends an empty slice; the line then ends in an even number of backslashes, so the loop stops with the same line |

Budget: the card estimate was 69 and the budget 90. The diff outside the card file is 117 lines (source 53, test 61, docs 2, changelog 1). The ten card rows and four reader changes take 98; the twelve guard-sweep rows take 19 more.

RED receipt: `node --test tests/surface/protect-git.test.ts` at `8695ebc7` (the test commit on main's code), exit 1; complete TAP:

```text
TAP version 13
# Subtest: T0-PROTECT-GIT acceptance 1: each listed spelling of an irreversible git command is refused and named [R1] [R2] [R3]
ok 1 - T0-PROTECT-GIT acceptance 1: each listed spelling of an irreversible git command is refused and named [R1] [R2] [R3]
  ---
  duration_ms: 75.125
  type: 'test'
  ...
# Subtest: T0-PROTECT-GIT acceptance 2: the listed safe commands, quoted text, heredoc bodies and other events pass [R1] [R2] [R3]
ok 2 - T0-PROTECT-GIT acceptance 2: the listed safe commands, quoted text, heredoc bodies and other events pass [R1] [R2] [R3]
  ---
  duration_ms: 12.1712
  type: 'test'
  ...
# Subtest: T0-PROTECT-GIT acceptance 3: the dispatcher runs protect-git last, in the second pass, and keeps another guard's block [R4]
ok 3 - T0-PROTECT-GIT acceptance 3: the dispatcher runs protect-git last, in the second pass, and keeps another guard's block [R4]
  ---
  duration_ms: 40.3301
  type: 'test'
  ...
# Subtest: T0-PROTECT-GIT-SPELLINGS acceptance 1-5: each row is refused or passed as the shell reads it [R1] [R2] [R3] [R4]
    # Subtest: PowerShell "git push \\"--for`u{63}e\\""
    not ok 1 - PowerShell "git push \\"--for`u{63}e\\""
      ---
      duration_ms: 1.723
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
      ...
    # Subtest: PowerShell "git push --for`u{63}e"
    not ok 2 - PowerShell "git push --for`u{63}e"
      ---
      duration_ms: 0.8387
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: PowerShell "git push @\\"\\n--for`u{63}e\\n\\"@"
    not ok 3 - PowerShell "git push @\\"\\n--for`u{63}e\\n\\"@"
      ---
      duration_ms: 0.5896
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: Bash "cat <<\\"E\\\\\\"OF\\"\\ntext\\nE\\"OF\\ngit push --force"
    not ok 4 - Bash "cat <<\\"E\\\\\\"OF\\"\\ntext\\nE\\"OF\\ngit push --force"
      ---
      duration_ms: 0.7255
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: Bash "cat <<\\"E\\\\\\nOF\\"\\ntext\\nEOF\\ngit push --force"
    not ok 5 - Bash "cat <<\\"E\\\\\\nOF\\"\\ntext\\nEOF\\ngit push --force"
      ---
      duration_ms: 0.7164
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: Bash "bash -Oc extglob 'git push --force'"
    not ok 6 - Bash "bash -Oc extglob 'git push --force'"
      ---
      duration_ms: 0.6427
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: Bash "bash -oc emacs 'git push --force'"
    not ok 7 - Bash "bash -oc emacs 'git push --force'"
      ---
      duration_ms: 0.6195
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: Bash "echo $(cat <<EOF\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
    not ok 8 - Bash "echo $(cat <<EOF\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
      ---
      duration_ms: 0.5416
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 2,
        +   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
        -   exitCode: 0
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 0
      actual:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: Bash "echo $(cat <<'EOF'\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
    ok 9 - Bash "echo $(cat <<'EOF'\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
      ---
      duration_ms: 0.4883
      type: 'test'
      ...
    # Subtest: Bash "echo $(cat <<EOF\\ntext\\\\\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
    ok 10 - Bash "echo $(cat <<EOF\\ntext\\\\\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
      ---
      duration_ms: 0.397
      type: 'test'
      ...
    # Subtest: PowerShell "git push \\"--for`u{0000063}e\\""
    ok 11 - PowerShell "git push \\"--for`u{0000063}e\\""
      ---
      duration_ms: 0.3773
      type: 'test'
      ...
    # Subtest: PowerShell "git push \\"--for`u{110000}e\\""
    ok 12 - PowerShell "git push \\"--for`u{110000}e\\""
      ---
      duration_ms: 0.4062
      type: 'test'
      ...
    # Subtest: PowerShell "git push \\"--for`u{63g}e\\""
    ok 13 - PowerShell "git push \\"--for`u{63g}e\\""
      ---
      duration_ms: 0.3744
      type: 'test'
      ...
    # Subtest: PowerShell "git push \\"--forc`u{65\\""
    ok 14 - PowerShell "git push \\"--forc`u{65\\""
      ---
      duration_ms: 0.3683
      type: 'test'
      ...
    # Subtest: PowerShell "git push \\"--f`or`u{63}e\\""
    not ok 15 - PowerShell "git push \\"--f`or`u{63}e\\""
      ---
      duration_ms: 0.7209
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: PowerShell "git push @\\"\\r\\n--for`u{63}e\\r\\n\\"@"
    not ok 16 - PowerShell "git push @\\"\\r\\n--for`u{63}e\\r\\n\\"@"
      ---
      duration_ms: 0.7297
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: PowerShell "git push @'\\n--for`u{63}e\\n'@"
    ok 17 - PowerShell "git push @'\\n--for`u{63}e\\n'@"
      ---
      duration_ms: 1.3304
      type: 'test'
      ...
    # Subtest: Bash "cat <<\\"E\\\\OF\\"\\nEOF\\ngit push --force\\nE\\\\OF"
    ok 18 - Bash "cat <<\\"E\\\\OF\\"\\nEOF\\ngit push --force\\nE\\\\OF"
      ---
      duration_ms: 0.4507
      type: 'test'
      ...
    # Subtest: Bash "sh -Oc 'git push --force'"
    ok 19 - Bash "sh -Oc 'git push --force'"
      ---
      duration_ms: 0.3858
      type: 'test'
      ...
    # Subtest: Bash "echo $(cat <<\\"EOF\\"\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
    ok 20 - Bash "echo $(cat <<\\"EOF\\"\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
      ---
      duration_ms: 0.4214
      type: 'test'
      ...
    # Subtest: Bash "echo $(cat <<\\\\EOF\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
    ok 21 - Bash "echo $(cat <<\\\\EOF\\ntext\\\\\\nEOF\\ngit push --force\\nEOF\\n)"
      ---
      duration_ms: 0.3968
      type: 'test'
      ...
    # Subtest: Bash "cat <<EOF\\nE\\\\\\nOF\\ngit push --force"
    not ok 22 - Bash "cat <<EOF\\nE\\\\\\nOF\\ngit push --force"
      ---
      duration_ms: 0.4348
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:178:13'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   exitCode: 0
        -   exitCode: 2,
        -   stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        exitCode: 2
        stderr: 'Blocked: the git command "git push --force" discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.'
      actual:
        exitCode: 0
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:180:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROTECT-GIT-SPELLINGS/tests/surface/protect-git.test.ts:178:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..22
not ok 4 - T0-PROTECT-GIT-SPELLINGS acceptance 1-5: each row is refused or passed as the shell reads it [R1] [R2] [R3] [R4]
  ---
  duration_ms: 15.6759
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PROTECT-GIT-SPELLINGS\\tests\\surface\\protect-git.test.ts:176:1'
  failureType: 'subtestsFailed'
  error: '11 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..4
# tests 26
# suites 0
# pass 14
# fail 12
# cancelled 0
# skipped 0
# todo 0
# duration_ms 480.2609
```

DoD: run at `2e7e6c47` on Windows, Node 22.23.1, exit 0. The `npm run typecheck` arm runs `check:tree` (209 tests, all pass); the card files: tests 115, pass 111, fail 0, skipped 4 (platform skips of `hooks.test.ts`, T0-HOOK-CONFIG-CLOSED-3: platform conditions of a file this card does not change). TAP summary lines and skip lines:

```text
$ npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hooks.test.ts tests/surface/hook-name.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/settings-deny.test.ts tests/surface/changelog-fragments.test.ts
# tests 209
# suites 34
# pass 209
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 32170.1788
ok 48 - T0-HOOK-CONFIG-CLOSED-3 acceptance 5: a real link to nothing at the config path is a read failure with its denials # SKIP this platform does not let the test make a symbolic link
ok 49 - T0-HOOK-CONFIG-CLOSED-3 acceptance 5: a real loop of links at the config path is a read failure with its denials # SKIP this platform does not let the test make a symbolic link
ok 50 - T0-HOOK-CONFIG-CLOSED-3 acceptance 5: a real directory without search permission is a read failure with its denials # SKIP chmod cannot deny a lookup on Windows or to root
ok 51 - T0-HOOK-CONFIG-CLOSED-3 acceptance 4: a real directory whose name holds a line break gives one quoted value in every text # SKIP Windows does not allow a line break in a file name
# tests 115
# suites 3
# pass 111
# fail 0
# cancelled 0
# skipped 4
# todo 0
# duration_ms 35361.1642
DOD_EXIT 0
```

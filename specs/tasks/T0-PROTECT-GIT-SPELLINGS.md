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

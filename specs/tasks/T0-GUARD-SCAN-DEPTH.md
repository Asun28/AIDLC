---
id: T0-GUARD-SCAN-DEPTH
title: "`protect-git` decides a command with brackets of any depth (issue 1659)"
status: todo
branch: T0-GUARD-SCAN-DEPTH
worktree: D:\wt\AIDLC\T0-GUARD-SCAN-DEPTH
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - changelog.d/T0-GUARD-SCAN-DEPTH.md
  - specs/tasks/T0-GUARD-SCAN-DEPTH.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hook-nested-commands.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `protect-git` shall give a command in 20,000 levels of brackets, substitutions or quoted substitutions, of Bash and of PowerShell, the decision and the text that it gives that command alone. The brackets stand where main reads a command. The same holds behind 130,000 commands in one backtick span, and behind 130,000 shells with a command text. The guard shall decide the 22 commands of acceptance 1 in under 20 seconds together.
  - R2. Every command that `protect-git` decides on main shall get the same decision and the same text.
  - R3. `changelog.d/T0-GUARD-SCAN-DEPTH.md` shall state the change.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-SCAN-DEPTH acceptance 1`: eleven forms, each around `git reset --hard`, which is refused and named, and around `git status`, which passes. They end in under 20 seconds together. Of two refused commands in one backtick span, the first one is named. [R1] [dod arm 2]"
  - "2. The other tests of the DoD pass with no line changed. [R2] [dod arm 2]"
  - "3. Attempt evidence: each of the twelve mutants of `mut-depth.mjs` of the draft folder alone fails a test of the file. [R1] [R2]"
  - "4. Attempt evidence: `corpus.mjs` of the draft folder finds no recorded shell command of the local sessions that gets another decision or another text than on main. [R2]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R3. [R3] [dod arm 2]"
depends_on: []
budget: 70
tdd: true
sweep: "`scan` calls itself in four places of src/hooks/protect-git.ts. Three read a bracketed list: a substitution, a substitution in double quotes, and a group. These become steps of one loop. The fourth reads a backtick span. Each level of nested backticks needs twice as many backslashes as the one before, so its depth stays below 20 in a command of 100 KB, and it stays a call. Its spread into `push` becomes a loop. `refusedGit` takes each inner text from the front of its list, which costs the square of their number; it now walks the list. The hook `stdin-script` has the same fault in readers of another form; issue 1659 stays open for it."
forbid:
  - "a limit of depth, or another decision for a deep command than for the same command alone"
non_goals:
  - "`stdin-script`, whose six readers call each other"
  - "the time for a chain of nested command texts, such as `bash -c` in `bash -c`"
  - "a PowerShell here-string, which stays text as on main"
doc_sync: "none: no file under docs/ states a limit of depth."
---

# T0-GUARD-SCAN-DEPTH

## Deliverable
A command with about 5,000 nested brackets overflowed the call stack of `scan`. The hook then blocked the command without a decision, also when it held nothing that is refused.

## Decisions
- `list` and `doubleQuoted` become generators. A reader yields the reader of each command list in it, and one loop in `scan` keeps the open readers in an array. The text of both readers stays as it is.
- This repair stands alone on main. Card T0-GUARD-GIT-FIND-EVAL gives `scan` more texts, and its review found the fault there (finding F5). Codex advised this order on 2026-12-28.

## RED
On the base, the 20 subtests of the brackets and of the backtick span fail, because the hook ends with `could not decide` and `Maximum call stack size exceeded`. The subtest of the 20 seconds fails too, because one row with 130,000 shells takes about a minute there.

## PR text
`Refs #1659`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GUARD-SCAN-DEPTH acceptance 1` in tests/surface/protect-git.test.ts | On the source of the base (commit c202eb3c), 21 of 24 subtests fail: the 20 of the brackets and the backtick span with `Maximum call stack size exceeded`, and the one of the 20 seconds with 65.6 s. On the candidate all 24 pass in 8.3 s. |
| 2 | The other tests of the DoD, with no line changed | All pass. |
| 3 | `mut-depth.mjs` of the draft folder | The control passes. Each of the 12 mutants alone fails a test of the file. |
| 4 | `corpus.mjs` of the draft folder on 146,449 recorded commands, 223 of them refused | No command gets another decision or another text than on main. |
| 5 | tests/surface/changelog-fragments.test.ts; the text read against R3 | Passes. The text states the change. |

Also compared with main: 200,000 generated short texts of brackets, quotes, heredocs and git commands, of which main refuses 61,605. No answer differs.

Guard sweep: the change adds two conditions, both in the loop of `scan`.

| Guard | Loosened form | Failing test |
|---|---|---|
| `if (done)` | the outer reader does not go on (mutant 5 of item 3) | 14 fail, such as `T0-PROTECT-GIT acceptance 1` |
| `while (open.length)` | `while (true)` | 465 of the 466 fail, such as `T0-PROTECT-GIT acceptance 1` |

The old `while (i < text.length)` around the first list is gone: a list with an empty `close` always reads to the end of the text, so it never ran twice.

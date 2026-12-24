---
id: T0-PROTECT-GIT-FORMS
title: "`protect-git` also refuses `push --mirror`, `checkout --force`, `switch --force` and `switch --discard-changes`, and reads the commands of a substitution inside double quotes"
status: todo
branch: T0-PROTECT-GIT-FORMS
worktree: D:\wt\AIDLC\T0-PROTECT-GIT-FORMS
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PROTECT-GIT-FORMS.md
  - specs/tasks/T0-PROTECT-GIT-FORMS.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a git command is `push` with `--mirror`, `switch` with `--discard-changes`, or `checkout` or `switch` with `--force` or a short option cluster that holds `f`, `protect-git` shall refuse it and name it.
  - R2. `protect-git` shall end the read of such a cluster at the first `b` or `B` of `checkout`, and at the first `c` or `C` of `switch`, since the rest of the cluster is the name of a branch.
  - R3. WHEN a `$(...)`, or in Bash a backtick span, stands inside double quotes, `protect-git` shall read its commands as it reads those of one outside quotes.
  - R4. `changelog.d/T0-PROTECT-GIT-FORMS.md` shall hold one line that states the deliverable.
  - R5. `docs/OPERATIONS.md` shall state R1, R2 and R3 in the paragraph on `protect-git`, and R1 in its row of the guards table.
acceptance:
  - 1. tests/surface/protect-git.test.ts :: `T0-PROTECT-GIT-FORMS acceptance 1`, one subtest for each refused command and for each neighbour that passes, such as a branch name that holds `f`, `git status` in a quoted substitution, an escaped `$` or backtick, and a substitution in single quotes. Two rows hold a file name of the Decision. [R1] [R2] [R3] [dod arm 2]
  - 2. The other tests of the DoD pass with no line changed. [R1] [R3] [dod arm 2]
  - "3. Attempt evidence: each mutant alone fails acceptance 1: each new option of `push`, `checkout` and `switch` left out; the cluster of either left out; each of the four letters left out; `switch` with the path rule of `checkout`; the commands of a quoted substitution or of a quoted backtick span dropped; an escape of the span kept; the span ended one character early. [R1] [R2] [R3]"
  - 4. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R4. [R4] [dod arm 2]
  - 5. Reviewer-verified against the diff: the text of R5. [R5]
depends_on: []
budget: 95
tdd: true
sweep: "`git grep -n muted -- src/hooks` on 56539ec7: only src/hooks/protect-git.ts, where this card removes it. The same file reads a Bash backtick span in two places, `doubleQuoted` and `list`; one function replaces both."
forbid:
  - network
non_goals:
  - "every other git command, option and spelling, and the body of a heredoc: decided as before"
  - "the deny rules of `.claude/settings.json`"
  - "the summary row of README.md, which tests/surface/readme.test.ts quotes"
doc_sync: "docs/OPERATIONS.md (R5)"
---

# T0-PROTECT-GIT-FORMS

## Deliverable
`protect-git` refuses four more forms that overwrite remote history or discard local changes, and reads a command inside a quoted substitution like any other command.

## Decision
- The reader lists the commands of a substitution in one way, quoted or not, so the counter `muted` goes. It reads ordinary quoted text as before, so a commit message such as `-m "say git push --force"` passes.
- Options are read in any position, also after `--`, as for `push`, `reset` and `clean`.
- The scanner does not know where a `${...}` ends, as before. So a command in it, in a `$(...)` or after an inner quote, counts also where the shell takes it as text. The guide says so.
- The scanner reads the file name after `<` or `>` as an argument, as before. So a file name that reads like a force option is refused too, such as in `git switch main < '--force'`. The guide says so.
- One function reads a Bash backtick span in both places. Inside double quotes a backslash also escapes `"`.
- `git checkout -bfix` makes a branch named `fix`, so a cluster is read only up to the letter that takes a value.

## Effect on a user
A tool call with one of these forms now exits 2, as `git reset --hard` does. The owner runs the command by hand when it is needed.

## RED
On the base, the refused rows of acceptance 1 fail, except the row in which a refused command follows a quoted backtick span. That row and the rows that pass guard what stays.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `protect-git.test.ts`, `T0-PROTECT-GIT-FORMS acceptance 1` | 15 of the 16 refused rows red on e44f48b7, now green; the row of the RED section and the passing rows green before and after |
| 1 | five rows added with the implementation: `switch -fc`, and the escapes of a span | green; each fails under a mutant below |
| 2 | the other tests of the DoD, no line changed | green |
| 3 | the mutants below, each alone on a copy, with a green control of 59 tests | each fails a row of acceptance 1 |
| 4 | `changelog-fragments.test.ts` and the line of `changelog.d/T0-PROTECT-GIT-FORMS.md` | green |
| 5 | the guards table and the `protect-git` paragraph of `docs/OPERATIONS.md` | state R1, R2 and R3 |

Exact limit of the Decision on a file name after `<` or `>`: it counts as an argument when it follows the subcommand. With the redirection before the subcommand, as in `git > '--force' switch main`, the command passes, as before. The guide says so.

| Mutant | Failing row |
|---|---|
| `push --mirror` left out | `git push --mirror origin` |
| `--force` of `checkout` left out; of `switch` | `git checkout main --force`; `git switch main --force` |
| `--discard-changes` left out | `git switch --discard-changes main` |
| the cluster of `checkout` left out; of `switch` | `git checkout -f main`; `git switch -qf main` |
| `b`, `B`, `c`, `C` left out (each) | `-bfix`, `-Bfix main`, `-cfix`, `-Cfix main` |
| only the letter cut, not the rest (`checkout`; `switch`) | `-bfix`; `-cfix` |
| a cluster that holds the letter not read at all (`checkout`; `switch`) | `git checkout -fb topic`; `git switch -fc topic` |
| `switch` with the path rule of `checkout` | `git switch -- main` |
| the commands of a quoted substitution dropped | `echo "$(git reset --hard)"` |
| the commands of a quoted span dropped; of every span | the quoted span with `git reset --hard` (each) |
| every escape of a span kept; only the first one read | the quoted span with `\"--force\"` (each) |
| in quotes, the escape of `"`, a backtick, `\` or `$` kept (each) | the quoted row that holds that escape |
| outside quotes, no escape read; that of a backtick, `\` or `$` kept (each) | the unquoted span that holds all three |
| outside quotes, the escape of `"` read too | the unquoted span with `\"--force\"`, which passes |
| the span ended one character early; the reader left one character early after it | the quoted span with `git reset --hard`; the row that follows a quoted span |
| the span ended at an escaped backtick | the span inside a span |

`equivalent:` the `!powershell` test before a quoted span. In PowerShell the branch before it takes each backtick.

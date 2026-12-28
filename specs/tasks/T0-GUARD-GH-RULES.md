---
id: T0-GUARD-GH-RULES
title: "`protect-git` refuses a `gh` command that changes the rules, secrets, workflows or settings of the repository (issue 1549, second part)"
status: todo
branch: T0-GUARD-GH-RULES
worktree: D:\wt\AIDLC\T0-GUARD-GH-RULES
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-GUARD-GH-RULES.md
  - specs/tasks/T0-GUARD-GH-RULES.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a command of the forms A to D of "The forms" below stands where `protect-git` reads a git command, `protect-git` shall refuse it.
  - R2. The refusal shall exit 2, name one such command by its form alone, without an operand or a value of it, and say that the owner runs it by hand. A refusal that main gives for a git command in the same text comes in its place.
  - R3. Every command that has none of the forms A to D shall get the decision and the text that main gives it.
  - R4. `docs/OPERATIONS.md` (the paragraphs of `protect-git`) and `changelog.d/T0-GUARD-GH-RULES.md` shall state the forms.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-GH-RULES acceptance 1`, one subtest for each command: at least 70 commands are refused, with the whole text of the refusal, and at least 80 pass. [R1] [R2] [R3] [dod arm 2]"
  - "2. The other tests of the DoD pass with no line changed. [R3] [dod arm 2]"
  - "3. Attempt evidence: each mutant of `mut-gh.mjs` of the draft folder alone fails acceptance 1. [R1] [R2] [R3]"
  - "4. Attempt evidence: `corpus-gh.mjs` of the draft folder gives the decision of main and of the candidate on each recorded shell command of the local sessions. Only commands of the forms A to D differ. [R3]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R4. [R4] [dod arm 2]"
depends_on: [T0-GUARD-GIT-SETTINGS]
budget: 100
tdd: true
sweep: "`refusedGit` has one caller, `protectGit`, which calls it twice. The `gh` commands are read in the second call, and their refusal waits for the end of that call, so each refusal of a git command in the same text comes first and keeps its text."
forbid:
  - "a second shell reader: `scan` is used (issue 135)"
  - "a change of an existing test, or of the deny rules of the settings files"
non_goals:
  - "every other `gh` command, such as `gh release delete`, `gh repo deploy-key`, `gh workflow run` and `gh run rerun`"
  - "a request to the API of GitHub with another program, such as `curl`"
  - "a query or a body in a file, an endpoint that is only a variable, and the endpoints of an organization"
  - "`git/refs` with the ref mutations of GraphQL, and `gh alias`: the owner's yes does not name them (Decisions)"
  - "the commands that aidlc starts itself: a hook reads the commands of a session only"
  - "the summary row of README.md, which tests/surface/readme.test.ts quotes"
doc_sync: "docs/OPERATIONS.md (R4)."
---

# T0-GUARD-GH-RULES

## Deliverable
A session cannot change the branch rules, secrets, workflow states or settings of the repository with one of the listed `gh` commands. The owner runs such a command by hand.

## The forms
This list is complete. A word is one that `scan` lists without the words of a redirection. An operand is a word that is no option and no value of an option, as `gh` reads its command line: an option cluster such as `-iX` counts, and each word after `--` is an operand. The first two operands name the subcommand (the first, for `api`). A `--` that is not the value of an option ends that search, and an empty word or a lone `-` counts for nothing there.

| Form | Command |
|---|---|
| A | `gh pr merge` with the option `--admin`, alone or with `=1`, `=t` or `=true` in any letter case. One such `--admin` is enough, also with a `--admin=false` behind it. The value of another option is no `--admin`. |
| B | `gh` with the first two operands `repo archive`, `delete`, `edit`, `rename` or `unarchive`; `secret` or `variable` with `set`, `delete` or `remove`; `workflow` with `enable` or `disable` |
| C | `gh api` with a writing method and an endpoint of the list below |
| D | `gh api graphql` with a field `query=` whose text does not start with `@` and holds the word `mutation` and one of these words, also where the word is only an alias in the query: `create`, `update` or `delete` with `BranchProtectionRule`, `RepositoryRuleset` or `Environment`; `updateRepository`; `archiveRepository`; `unarchiveRepository` |

To find the subcommand, each option `--<name>` or `-<letter>` without `=` in front of it takes the next word as its value. After that, all words except the subcommand are read again with the real options of the command: `gh pr --squash --admin merge 1` has `--admin`. `gh` 2.87.0 reads it so (checked with `gh alias list` and `gh api rate_limit`).
A method writes when the last `-X` or `--method` gives one other than GET, attached or not, in any letter case. With no method given, a field (`-f`, `-F`, `--raw-field`, `--field`) or `--input` makes the request a POST.
The endpoints of C, with or without `https://api.github.com`, a first `/`, and a query or a fragment (`?` or `#` and the rest, which do not count): `repos/<owner>/<repo>` itself, and below it `rulesets`, `branches/<branch>/protection` (a branch name can hold `/`, and no part of it is empty), `environments`, `actions/permissions`, `actions/secrets`, `actions/variables`, and `actions/workflows/<id>/enable` or `disable`, each also with more parts behind it. A part that starts with `$`, also `$` alone, is a variable. In the place of the owner it stands for the owner when the next part is a variable too, or when one of the listed parts follows the next part. Else it stands for owner and name together: `repos/$R/issues` is the endpoint `issues`.

## Decisions
- The owner approved this refusal on 2026-12-26, also for a command that the owner asks for in a session: the owner types it.
- The list is closed, so that a review can decide each command. Another form is a new card.
- The owner's yes names the branch rules, the secrets, the workflows and the repository itself. Issue 1549 also names refs. They are not in the list, and neither is `gh alias`: each needs the owner's own yes.
- The refusal prints no operand and no value, because `gh secret set` can hold a secret.
- Of 146,449 recorded commands of the local sessions, two get another decision. Both create a ruleset.

## RED
On the base, the commands that acceptance 1 refuses pass, so acceptance 1 fails.

## PR text
`Refs #1549`: refs stay open there until the owner decides.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GUARD-GH-RULES acceptance 1` in tests/surface/protect-git.test.ts | On the source of the base, 172 of 284 subtests fail: each command that must be refused passes there. On the candidate all pass: 88 commands refused in Bash, 84 of them also in PowerShell, each with the whole text; 110 commands pass; 2 texts keep the refusal of git. |
| 2 | The other tests of the DoD, with no line changed | All pass. |
| 3 | `mut-gh.mjs` of the draft folder | The control passes. Each of the 123 mutants alone fails acceptance 1. |
| 4 | `corpus-gh.mjs` of the draft folder on 146,449 recorded commands | Two decisions differ from main. Both commands create a ruleset (form C). |
| 5 | tests/surface/changelog-fragments.test.ts; the texts read against "The forms" | Passes. Both texts state the forms A to D. |

Guard sweep: the 123 mutants of item 3 loosen the lists, the endpoint, the option reader, the subcommand search and the order of the refusals. The table holds the guards that they leave out. Each loosened form alone was run against acceptance 1.

| Guard | Loosened form | Failing subtest |
|---|---|---|
| `\bmutation\b` | no first, no last `\b` | `query{xmutation updateRepository}`, `query{mutations updateRepository}` |
| `GH_MUTATION`, first `\b` | none | `mutation{xupdateRepository}` |
| `^query=` | no `^` | `xquery=mutation{updateRepository}` |
| `GH_ENDPOINT`, `^` | none | `https://api.github.comrepos/o/r` |
| value of `--admin` | no `^`, no `$` | `--admin=xtrue`, `--admin=truex` |
| names of a field | no `^`, no `$` | `--no--input`, `--fields` |
| `/^-./` | `/^-/` | `gh api - -X PATCH repos/o/r` |
| option before the subcommand | no `^` | `gh -R=a-b secret set A` |
| `??` of the method | `\|\|` | `gh api -X "" repos/o/r` |
| return of `pr merge`, return of a name other than `api` | none | `gh pr merge 1 -R --admin`, `gh issue list repos/o/r -X PATCH` |
| text over lines, five places | `.` stops at a line feed | the rows with a line feed in a query, `--field=`, `-i=` and the endpoint |
| `/^=(?=.)/s` | without `s` | equivalent: only a value that starts with a line feed differs, and such a value is neither GET nor a `query=`, with or without the `=` |

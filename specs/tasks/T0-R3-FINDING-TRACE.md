---
id: T0-R3-FINDING-TRACE
title: "Tell a severity that the reviewer wrote apart from the default P1 (issue 1822)"
status: todo
branch: T0-R3-FINDING-TRACE
worktree: D:\wt\AIDLC\T0-R3-FINDING-TRACE
allow_paths:
  - bench/outcome/r3-finding-trace.ts
  - tests/surface/r3-finding-trace.test.ts
  - changelog.d/T0-R3-FINDING-TRACE.md
  - specs/tasks/T0-R3-FINDING-TRACE.md
dod_command: npm run typecheck && node --test tests/surface/r3-finding-trace.test.ts tests/core/review-policy.test.ts tests/surface/changelog-fragments.test.ts tests/surface/ops-archive-inventory.test.ts tests/surface/text-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `r3FindingTrace` in bench/outcome/r3-finding-trace.ts shall read the findings of one parsed CardRun and give each time that R3 raised a finding, or raised it again, the severity that `findingSeverity` reads from that reason and one origin of table 1.
  - R2. A repeat shall count only where the record of the finding links it. A finding that R3 raised again is still one finding. A finding of the pre-review shall appear only when R3 raised it again, and then without a first R3 mention.
  - R3. A mention shall name a review invocation only when exactly one block has its decision number and its commit, and null otherwise.
  - R4. The result shall mark a stored severity that the reason does not give, keep a missing one as null, mark a finding whose repeat is more severe than its first reason, and list the other R3 findings with the same identity as a hint.
  - R5. The result shall hold the number of first mentions and of repeats for each origin and severity. The function shall change no input, read no file, call no process, and return no reason text and no path.
acceptance:
  - 1. tests/surface/r3-finding-trace.test.ts :: the nine `origin:` rows give the severity, the origin and the count that each row names, among them `[spec][P0]`, a tag at the end, `[P3]` and lower case. [R1] [R5] [dod arm 2]
  - 2. tests/surface/r3-finding-trace.test.ts :: a finding raised as P2 and again as P1 is one finding with one repeat and one upgrade, and a repeat of the pre-review does not count. [R2] [R4] [R5] [dod arm 2]
  - 3. tests/surface/r3-finding-trace.test.ts :: a pre-review finding counts only when R3 raised it again. [R2] [dod arm 2]
  - 4. tests/surface/r3-finding-trace.test.ts :: a mention names its review only for exactly one block, and not for two blocks, another commit, a missing number, a missing commit or a pass. [R3] [dod arm 2]
  - 5. tests/surface/r3-finding-trace.test.ts :: a differing stored severity is marked, a missing one stays null, and an equal identity is listed and merges nothing. [R4] [dod arm 2]
  - 6. tests/surface/r3-finding-trace.test.ts :: on a record written by `recordFindings`, `re:F1` gives a repeat and the unknown `re:F99` a new finding. The input is unchanged, and the result holds none of the marked texts. [R2] [R5] [dod arm 2]
  - 7. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 110
tdd: true
sweep: "git grep -n 'findingSeverity\\|bySeverity' -- src bench. The stats of `aidlc` and bench/outcome/history.ts count the stored severity, where a default P1 and a written P1 are equal. They are unchanged."
forbid: ["Paid calls", "A write to .aidlc", "Weaker existing assertions", "A change of src/", "Exceeding 110 changed lines"]
non_goals:
  - "A command, a report or a sum over several runs. They are later parts of issue 1819."
  - "An input with the decisions of a person about each finding, as issue 1822 lists it. Nobody writes such a file yet."
  - "A cause such as a miss of the first round or a fault of the repair. The record does not prove one."
  - "A change of the severity rule, of a gate, of an allowance or of a stored record."
diagnosis:
  root_cause: "A reason without a tag in the right place is stored as P1. No function tells it from a P1 that the reviewer wrote, so the share of written P1 blocks cannot be counted."
doc_sync: "None. Nothing calls the function yet, so no command, no report and no step of the loop changes. changelog.d/T0-R3-FINDING-TRACE.md names it."
---

# T0-R3-FINDING-TRACE

## Deliverable

`r3FindingTrace` says for each R3 finding of one card run whether the reviewer wrote its severity. Related to #1822 (part of #1819).

## Table 1: the origin of a severity

| Origin | Condition |
|---|---|
| `written` | a tag `[P0]`, `[P1]` or `[P2]` stands where `findingSeverity` reads it |
| `misplaced` | no tag stands there, but one stands elsewhere in the reason; the severity is the default P1 |
| `absent` | the reason holds no such tag; the severity is the default P1 |

## Decisions

Decision D72 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z. Option A of issue 1822, for one run.

- The position of a tag is read by `findingSeverity` alone. A second pattern here could drift from it.
- The function takes the invocation id from the ledger, so a later report can join it with `r3Phases` of #1821. The two cards share no file and have no order.
- `misplaced` also holds a reason that only mentions a tag in its text. A person decides what such a reason meant.

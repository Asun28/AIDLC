---
id: T0-FAMILY-CHECK-FORMS
title: "The card-runner family check handles five forms as rules S1, S6, A4, A5 and A6 state (issue 991)"
status: merged
branch: T0-FAMILY-CHECK-FORMS
worktree: D:\wt\AIDLC\T0-FAMILY-CHECK-FORMS
allow_paths:
  - tests/infra/card-family.ts
  - tests/surface/card-runner-family.test.ts
  - changelog.d/T0-FAMILY-CHECK-FORMS.md
  - specs/tasks/T0-FAMILY-CHECK-FORMS.md
dod_command: npm run typecheck && node --test tests/surface/card-runner-family.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a family file holds a namespace, module or global declaration below the top level, `familyProblems` (`tests/infra/card-family.ts`) shall report one A0 problem with the S1 text for each such declaration, at its own line.
  - R2. When the class `CardRunner` holds a `this` type or a parameter named `this`, `familyProblems` shall report an A0 problem `a use of this other than this.<k>` at that node.
  - R3. When a member of the interface `CardHost` has a numeric literal name, `familyProblems` shall report no A4 problem for its name, as for an identifier or string name.
  - R4. When a file outside the family imports `src/loop/card-host.ts` by an `import()` call or an `import('...')` type, `familyProblems` shall report an A5 problem that names the file, the line and the text.
  - R5. `familyProblems` shall report no A6 problem for an interface named `CardRunnerDeps` in any file, since a Deps type is a type named `<Name>Deps` other than `CardRunnerDeps` in rules A6 and S8 alike.
  - R6. `tests/surface/card-runner-family.test.ts` shall hold one counterexample row for each form of R1 to R5, with the two forms of R2 and of R4 each in its own row.
  - R7. The checker shall report no problem for `src/loop/` on main, so `npm run check:tree` stays green.
  - R8. `changelog.d/T0-FAMILY-CHECK-FORMS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Six new rows in the `CASES` table of `tests/surface/card-runner-family.test.ts`, each named with "(issue 991)". "S1 a namespace nested in a namespace" expects two A0 lines, at the line of `Outer` and of `Inner`. "S6 a this type in CardRunner" and "S6 a this parameter in CardRunner" each expect one A0 line. "A4 a numeric member of CardHost is supported" expects no problem. "X5 an import() of the host file outside the family" and "X5 a type import() of the host file outside the family" each expect one A5 line in `src/loop/controller.ts`. RED on main fb7e3336: each of the six rows fails (`red-991.txt`). [R1] [R2] [R3] [R4] [R6] [dod arm 2]
  - 2. For R5, the row "X6 an interface CardRunnerDeps outside card-runner.ts" is renamed "A6 an interface CardRunnerDeps outside card-runner.ts is supported (issue 991)" and expects no problem. RED on main fb7e3336: the checker reports `A6 src/loop/card-common.ts: CardRunnerDeps is an interface, not Pick<CardHost, K>`. This changes the expectation that T1-RUNNER-SPLIT-FAMILY line 214 states, to match its definition at line 86. [R5] [R6] [dod arm 2]
  - 3. Every other row of `tests/surface/card-runner-family.test.ts` passes with no line changed. [R7] [dod arm 2]
  - 4. The typecheck and `npm run check:tree` pass; `check:tree` runs the checker on the real `src/loop/` files and reports no problem. [R7] [dod arm 1]
  - 5. Reviewer-verified against the diff. Only `nameOf`, the S1 walk, the `CardRunner` walk of S6, the A5 section and the A6 interface check of `tests/infra/card-family.ts` change. The fragment is one line, and `tests/surface/changelog-fragments.test.ts` passes. [R1] [R2] [R3] [R4] [R5] [R8]
depends_on: []
budget: 35
tdd: true
diagnosis:
  root_cause: "Five gaps of `tests/infra/card-family.ts`. (1) S1 refuses a namespace only in the statement loop of the source file, so a nested one gets no problem of its own. (2) The S6 walk of `CardRunner` (`:213`) reads only `ThisKeyword` nodes; a `this` type is a `ThisTypeNode` and a `this` parameter has an identifier name. (3) `nameOf` (`:52`) reads identifier and string names only, so A4 calls a numeric member nameless. (4) A5 (`:389`) reads only the static import edges; A0 visits family files only, so an `import()` of the host in another file is not seen. (5) The A6 interface check (`:446`) exempts `CardRunnerDeps` only in `card-runner.ts`, where `isDepsName` (`:137`) exempts it everywhere."
  same_class: "Each of the five has one place in the checker. The other S1 forms (`import()`, `import.meta`, `require`) are refused in the walk, which visits every node; the other `this` forms reach the `ThisKeyword` check. `isDepsName` is used by every other A6 and S8 check."
sweep: "Main fb7e3336. The issue cites lines at f8513b89; the checker has not changed since but for line shifts. `src/` holds no namespace, no `this` type or parameter in `CardRunner`, no numeric `CardHost` member and no `import()` of `card-host.ts`, so the real tree stays at 0 problems. Two of the five (R3, R5) made the checker refuse valid code; three (R1, R2, R4) let refused forms pass."
forbid: [network, credentials]
non_goals:
  - "a rule beyond the five forms of issue 991"
  - "`docs/ARCHITECTURE.md` and `docs/OPERATIONS.md`: they describe the family check in general and name none of these forms"
  - "a change to `specs/tasks/T1-RUNNER-SPLIT-FAMILY.md`: its definition (line 86) already states R5; line 214 is the evidence of a closed card"
  - "a change under `src/`: the real tree holds none of the five forms"
hygiene: "Issue 991, R3 decision 4 of T1-RUNNER-SPLIT-FAMILY (candidate f8513b89), findings the owner deferred on 2026-12-09. Prototype on a scratch worktree detached at fb7e3336, `git diff --numstat` with `git add -N`: card-family.ts 15 added 4 deleted, card-runner-family.test.ts 7 and 1, fragment 1: 28 lines; budget 35 adds 25%. No other drafted card edits these files."
---

# T0-FAMILY-CHECK-FORMS

Issue: 991

## Deliverable
The card-runner family check refuses a nested namespace, a `this` type or parameter in `CardRunner`, and an `import()` of the host file outside the family. It accepts a numeric `CardHost` member and an interface `CardRunnerDeps` in any file.

## Context
`tests/infra/card-family.ts` checks the card-runner family in `npm run check:tree`. Its rules are those of card T1-RUNNER-SPLIT-FAMILY. R3 decision 4 of that card found five forms the checker handles against those rules; the owner deferred them so the card shipped. Two make the checker refuse valid code, three let refused code pass. The split is done, so a later edit of a family file meets these forms first.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card-runner-family.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the seven rows of items 1 and 2 pass; every other row passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype rows at fb7e3336, `node --test tests/surface/card-runner-family.test.ts`, main checker | exit 1; tests 196, pass 188, fail 8 (the 7 rows and their table test) (`red-991.txt`) |
| Same, with the prototype change | exit 0; tests 196, pass 196 |
| Prototype, `npm run typecheck` | exit 0; check:tree 466 pass, 0 fail |
| Prototype, card-runner-family, templates, card-machine tests | exit 0; 133 pass |
| The card's dod_command on the prototype, with this card in the scratch worktree's specs/tasks | exit 0; typecheck 466 pass; tests 200, pass 200 (`dod-991.txt`). `aidlc cards validate --worktree --card T0-FAMILY-CHECK-FORMS`: ok, one [CARD-TIER] warn |
| Mutants, each with the family test | M1 numeric names, M2 nested modules, M3a this type, M3b this parameter, M4 CardRunnerDeps, M5a dynamic import, M5b type import, M5c family files walked too: each fails its own row (`mutants-991.txt`) |
| Files | `_local/issue-cards-2026-12-11e/proto-991.diff` |

## Attempt evidence
| Check | Result |
|---|---|
| RED at 044c06e7 (test rows only, on main 0fd9acc8) | exit 1; tests 196, pass 188, fail 8: the 7 rows of items 1 and 2 and the table test. Each fails at its assertion. |
| GREEN, `node --test tests/surface/card-runner-family.test.ts` | exit 0; tests 196, pass 196 |
| Guard G1, `nameOf` without the numeric arm | fails "A4 a numeric member of CardHost is supported (issue 991)" |
| Guard G2, nested module check removed | fails "S1 a namespace nested in a namespace (issue 991)" |
| Guard G2, `!ts.isSourceFile(n.parent)` removed | fails "S1 a module declaration that augments CardHost" and the nested row (a duplicate line) |
| Guard G3, `ThisTypeNode` arm removed | fails "S6 a this type in CardRunner (issue 991)" |
| Guard G3, `this` parameter arm removed | fails "S6 a this parameter in CardRunner (issue 991)" |
| Guard G3, any parameter name, not only `this` | fails 193 rows |
| Guard G4, A5 walk without `familyFile` skip | fails both X5 rows (a second line beside the A0 line) |
| Guard G4, `import()` arm removed | fails "X5 an import() of the host file outside the family (issue 991)" |
| Guard G4, import type arm removed | fails "X5 a type import() of the host file outside the family (issue 991)" |
| Guard G4, any target, not only `HOST` | first passed every row. The X5 `import()` row now also holds `import('./store.ts')`, and this mutant fails it. |
| Guard G4, `isStringLiteralLike` and `isLiteralTypeNode` narrowing removed | caught by `npm run typecheck`: `spec.text` does not exist on the wider type |
| Guard G5, old `CardRunnerDeps` exemption in `card-runner.ts` only | fails "A6 an interface CardRunnerDeps outside card-runner.ts is supported (issue 991)" |
| R3 decision 1 repair, RED at 0c4bb89b | The X5 `import()` row wraps the host specifier in parentheses, `as`, `satisfies`, `!` and `<string>`. Both X5 rows add a bare `card-host.ts` specifier. Exit 1; fail 3: both X5 rows and the table test. |
| Repair guard, `unwrap` call removed | fails the X5 `import()` row |
| Repair guard, each `unwrap` arm removed in turn (parentheses, `as`, `satisfies`, `!`, `<T>`) | each fails the X5 `import()` row |
| Repair guard, `startsWith('.')` removed | fails both X5 rows |
| Repair input forms | `import()` with a plain literal (X5 `import()` row, `./store.ts`), wrapped in parentheses, `as`, `satisfies`, `!` and `<T>` (same row), a bare specifier in `import()` and in an import type (both X5 rows), a relative non-host specifier (`./store.ts`). Not read: a specifier that is no string literal after unwrapping, such as a variable or a concatenation; no static read resolves it, and a rule for it is beyond the five forms. |

| Acceptance item | Proof | Result |
|---|---|---|
| 1 | the six "(issue 991)" rows in `tests/surface/card-runner-family.test.ts`; RED at 044c06e7 | each passes on the candidate |
| 2 | row "A6 an interface CardRunnerDeps outside card-runner.ts is supported (issue 991)" | passes; RED at 044c06e7 |
| 3 | every other row, no line changed (`git diff origin/main` shows one changed line, the row of item 2) | 196 of 196 pass |
| 4 | `npm run typecheck` with `check:tree` | exit 0; 466 pass |
| 5 | diff limited to `nameOf`, the S1 walk, the S6 `CardRunner` walk, the A5 section and the A6 interface check; one-line fragment; `tests/surface/changelog-fragments.test.ts` | passes in the DoD |

## PR summary

### What
The family check handles the five forms of issue 991 as the family rules state.

### Why / Intent
Two forms made the check refuse valid code, and three let refused code pass. Closes #991.

### How / Behaviour
The S1 walk refuses nested module declarations, the S6 walk refuses `this` types and parameters, and A5 walks non-family files for `import()` of the host. A5 removes parentheses and type wrappers from the specifier and reads a relative specifier only. `nameOf` reads numeric names, and the A6 interface check uses `isDepsName`.

### System impact
Only the test helper changes; no shipped code changes.
CLI/API/state compatibility: Not applicable: test code only.
Performance and resource lifetime: one more walk of each non-family source in the family test.
Concurrency and locking: Not applicable: no shared state.

### Security
The change adds no new path or input.
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: test code only.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
Six new rows and one changed row show each form.
Failure cases: each refused form gives its located problem; each accepted form gives none.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build.

### Risk
Low: test helper only, and the real tree still gives no problem.
Failure and detection: a wrong refusal fails `npm run check:tree`.
Rollback and state recovery: revert the commit; no state remains.

### Ownership
Card T0-FAMILY-CHECK-FORMS, issue 991.

### Docs
No document names these forms. The changelog fragment records the change.

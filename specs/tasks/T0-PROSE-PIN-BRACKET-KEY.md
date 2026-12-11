---
id: T0-PROSE-PIN-BRACKET-KEY
title: "The prose-pin finder reads a string key in brackets on a namespace import as path text (issue 1031)"
status: merged
branch: T0-PROSE-PIN-BRACKET-KEY
worktree: D:\wt\AIDLC\T0-PROSE-PIN-BRACKET-KEY
allow_paths:
  - scripts/prose-pins.ts
  - tests/surface/prose-pins.test.ts
  - changelog.d/T0-PROSE-PIN-BRACKET-KEY.md
  - specs/tasks/T0-PROSE-PIN-BRACKET-KEY.md
dod_command: npm run typecheck && node --test tests/surface/prose-pins.test.ts tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `walk` in `scripts/prose-pins.ts` visits an element access whose key is a string literal or a template without substitution, it shall read that key as path text under R4 of T0-PROSE-PIN-FINDER before the namespace member lookup returns.
  - R2. R1 shall hold in each of the three branches of that lookup: the export exists, the export is missing, and the namespace import leaves `tests/`.
  - R3. The lookup shall otherwise stay as on main: the reach of an existing export, the star exports of a missing member, and the code reached through a namespace outside `tests/`.
  - R4. Every candidate that `proseCandidates` lists for the fixture of T0-PROSE-PIN-FINDER shall stay as on main.
  - R5. `changelog.d/T0-PROSE-PIN-BRACKET-KEY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test "T0-PROSE-PIN-BRACKET-KEY acceptance 1" in `tests/surface/prose-pins.test.ts`, with its own fixture. A helper `_keys.ts` exports a function as `'docs/one.md'`. A test file imports it and `src/x.ts` as namespaces and holds three tests: `keys['docs/one.md']()` (the export exists), `keys['docs/two.md']` (the export is missing) and `xs['docs/one.md']` (the namespace leaves `tests/`). `proseCandidates` must list exactly `export key` pin `docs/one.md`, `missing key` pin `docs/two.md`, and `external key` mixed `docs/one.md` with code `docs/one.md (src/x.ts)`. RED on main a84c5a08: the list is empty (`+ []`). [R1] [R2] [R3] [dod arm 2]
  - 2. T0-PROSE-PIN-FINDER acceptance 1 and 2 pass with no line changed. Their fixture holds `nh['inner']['good']()`, whose keys name no tracked path, so its candidate and the counts stay. [R3] [R4] [dod arm 2]
  - 3. Reviewer-verified: `node scripts/prose-pins.ts` on the candidate prints the same lines as on its base commit. The new test names only prose paths that the repository does not track, so the finder does not list it. A difference names a test that needs a row or a reason under issue 516 and blocks the card. [R1] [R4]
  - 4. Reviewer-verified against the diff. One line is added in the member branch of `walk`, before `moduleOf`, and the comment above it changes. No other line of `scripts/prose-pins.ts` changes. The fragment is one line, and `tests/surface/changelog-fragments.test.ts` passes. [R1] [R3] [R5]
  - 5. The typecheck passes. [dod arm 1]
depends_on: [T0-PROSE-PIN-ROWS-5]
budget: 26
tdd: true
diagnosis:
  root_cause: "`walk` (`scripts/prose-pins.ts:205-243` at a84c5a08) reads path text from a node, then sends a member access with a literal name to the module lookup (`:229-237`). For a namespace import, the lookup returns at `reach(one, r)` when the export exists (`:235`), at `stars(m, member, r)` when it is missing (`:236`), and at `m === null` when the namespace comes from outside `tests/` (`:233`). Each return comes before `ts.forEachChild(n, visit)` (`:242`). The bracketed string literal is a child of the element access, so `classify` never reads it. When the object is no namespace import, `moduleOf` gives undefined, the walk falls through, and the key is read; this is why `obj['README.md']` already counts."
  same_class: "The returns of `visit` in `walk` before `ts.forEachChild` are `skipped(n)` (`:207`), which skips type nodes by R2 of T0-PROSE-PIN-FINDER, and the three returns of the member lookup. A dotted member (`ns.guide`) has an identifier, not path text, so the three returns lose a path only for the bracket form. The run of a `join` or `resolve` call drops its parts by R5 of T0-PROSE-PIN-FINDER and stays out of scope."
sweep: "Main a84c5a08. The issue cites `scripts/prose-pins.ts:235` at candidate ddefac7d; PR 1032 merged that code unchanged, and it is the same line on main. `node scripts/prose-pins.ts` on main prints 550 lines; on the prototype it prints the same 550 lines. No tracked test uses the bracket form on a namespace import today, so the change adds no candidate to the rows of issue 516. A first draft of the test used `README.md` and `package.json` as keys. The finder then listed the new test itself as a `mixed` candidate of range 4 with no row, so the fixture now uses prose paths that the repository does not track. The card runs after T0-PROSE-PIN-ROWS-5, so no row card searches its range against a finder that changed during the rows (issue 1031, Meanwhile)."
forbid: [network, credentials]
non_goals:
  - "`docs/reliability/test-audit.md` and `test-audit.json`: Candidate search already states that a path is a string, and the rows belong to the row cards"
  - "a dotted member name as path text: an identifier is no path text under R4 of T0-PROSE-PIN-FINDER"
  - "the forms that R11 (e) of T0-PROSE-PIN-FINDER lists as misses"
hygiene: "Issue 1031, finding F24 of R3 decision 4 of T0-PROSE-PIN-FINDER. Prototype on a scratch worktree detached at a84c5a08, `git diff --numstat` with `git add -N`: prose-pins.ts 2 added 1 deleted, prose-pins.test.ts 17 added, fragment 1: 21 lines; budget 26 adds 24%. T0-PROSE-PIN-ROWS-4 and T0-PROSE-PIN-ROWS-5 edit only `docs/reliability/test-audit.*` and their own fragments; no open card edits the finder or its test."
---

# T0-PROSE-PIN-BRACKET-KEY

Issue: 1031

## Deliverable
`node scripts/prose-pins.ts` reads a string key in brackets on a namespace import, such as `ns['README.md']`, as path text.

## Context
The finder reads a member of a namespace import through a module lookup. For a key in brackets, that lookup returns before the walk visits the key. A test that reads a prose file through `ns['<path>']` is then not listed. The fix reads the key before the lookup, in each of its three branches.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prose-pins.test.ts tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test at a84c5a08, `node --test --test-name-pattern T0-PROSE-PIN-BRACKET-KEY tests/surface/prose-pins.test.ts`, main source | exit 1; tests 1, fail 1; actual `[]` (`red-1031.txt`) |
| Same, with the prototype change | exit 0; tests 1, pass 1 |
| Mutants, each run with the acceptance 1 test | M1 key read only where the namespace leaves `tests/`: `export key` and `missing key` lacking. M2 key read after the external return: `external key` lacking. M3 key read after the export return: `export key` and `external key` lacking. M4 key read only where the export exists: `missing key` and `external key` lacking. Each row reaches its own branch (`mutants-1031.txt`) |
| `node scripts/prose-pins.ts` on main and on the prototype | 550 lines each, identical |
| The card's dod_command on the prototype, with this card in the scratch worktree's specs/tasks | exit 0; typecheck with check:tree 466 pass; DoD tests 11, pass 11 (`dod-1031.txt`) |
| `aidlc cards validate --worktree --card T0-PROSE-PIN-BRACKET-KEY` | exit 0; ok, one [CARD-TIER] warn (`validate-1031.txt`) |
| Fault-point check | not run: the card changes no file the coverage record of `verify-card-run-writes` names |
| Files | `_local/issue-cards-2026-12-11g/proto-1031.diff`, `red-1031.txt`, `mutants-1031.txt`, `dod-1031.txt`, `validate-1031.txt` |

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| RED | `node --test --test-name-pattern T0-PROSE-PIN-BRACKET-KEY tests/surface/prose-pins.test.ts` with the test alone on base d029caf6 | exit 1; tests 1, fail 1; actual `+ []` |
| 1 | Test "T0-PROSE-PIN-BRACKET-KEY acceptance 1" | pass |
| 2 | Tests "T0-PROSE-PIN-FINDER acceptance 1" and "acceptance 2", no line changed | pass |
| 3 | `node scripts/prose-pins.ts` on base d029caf6 and on the candidate | 550 lines each, identical (`cmp`) |
| 4 | `git diff --numstat`: `scripts/prose-pins.ts` 2 added 1 deleted, the added line before `moduleOf`; fragment 1 line; `changelog-fragments.test.ts` in the DoD | pass |
| 5 | `npm run typecheck` in the DoD | pass |

Guard sweep. The change adds one guard, `ts.isElementAccessExpression(n)`, before the read of the key.
| Guard | Loosened form | Test that failed |
|---|---|---|
| `if (ts.isElementAccessExpression(n))` | `if (true)`: a dotted member name is read as path text | "T0-PROSE-PIN-BRACKET-KEY guard: a dotted member on a namespace import is no path text": actual pin `docs` for `keys.docs`. The acceptance tests alone did not catch it, so this test was added. On the repository the loosened form adds `scripts` to tests/infra/build-atomic.test.ts:345 |
| The added line | removed (base code) | "T0-PROSE-PIN-BRACKET-KEY acceptance 1": actual `+ []` |

Size: `scripts/prose-pins.ts` 2+1, `tests/surface/prose-pins.test.ts` 22, fragment 1: 26 lines, budget 26.

## PR summary

### What
The prose-pin finder reads a string key in brackets on a namespace import as path text.

### Why / Intent
A test that read a prose file through `ns['<path>']` was not listed as a candidate prose pin. Closes #1031.

### How / Behaviour
`walk` reads the bracketed key before the namespace member lookup, which returns in each of its three branches.

### System impact
Only the candidate list of `scripts/prose-pins.ts` changes, and on main it prints the same lines.
CLI/API/state compatibility: Not applicable: no option, exit code or output format changes.
Performance and resource lifetime: one path check per bracketed member of a namespace.
Concurrency and locking: Not applicable: the script only reads.

### Security
The change adds no new path or input.
Permissions and trust boundaries: Not applicable: no new authority.
Untrusted input: Not applicable: the script reads tracked test files as before.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
One new test covers the three branches of the lookup with its own fixture.
A second test shows that a dotted member name stays no path text.
Failure cases: an existing export, a missing export, a namespace outside `tests/`.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build.

### Risk
Low: one added read before an early return.
Failure and detection: a wrong read shows as a changed candidate in T0-PROSE-PIN-FINDER acceptance 1 or in the finder output.
Rollback and state recovery: revert the commit; no state remains.

### Ownership
Card T0-PROSE-PIN-BRACKET-KEY, issue 1031.

### Docs
The changelog fragment records the change. `docs/reliability/test-audit.md` already states that a path is a string.

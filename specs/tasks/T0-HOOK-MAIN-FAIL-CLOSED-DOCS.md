---
id: T0-HOOK-MAIN-FAIL-CLOSED-DOCS
title: "The Hooks load-failure sentences of docs/OPERATIONS.md and the gap (b) row of docs/archive/operations-inventory.md state that an entry module with no callable `main` blocks a PreToolUse event (issue 1358, card 2 of 2)"
status: todo
branch: T0-HOOK-MAIN-FAIL-CLOSED-DOCS
worktree: D:\wt\AIDLC\T0-HOOK-MAIN-FAIL-CLOSED-DOCS
superseded_by: T0-REVIEW-FIXES-DOCS
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-inventory.md
  - specs/tasks/T0-HOOK-MAIN-FAIL-CLOSED-DOCS.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/build-atomic.test.ts tests/surface/hook-load-fail-closed.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The Hooks load-failure guidance shall state (a) `bin/aidlc-hook.js` blocks PreToolUse when its entry lacks callable `main`, (b) the diagnostic `mod.main is not a function`, and (c) attribution to T0-HOOK-MAIN-FAIL-CLOSED.
  - R2. The gap (b) Evidence cell shall state (a) an emptied hook entry now produces PreToolUse exit 2, (b) its former exit 1 predates T0-HOOK-MAIN-FAIL-CLOSED, and (c) the probe's entry-point and event scope.
acceptance:
  - 1. Reviewer-verified against the diff: the Hooks load-failure sentences state R1 (a) to (c). The handler sentence says the handler is imported only after the import or the `main` check failed, so an install whose modules load and whose entry exports callable `main` runs as before. [R1]
  - 2. Reviewer-verified against the diff: in the gap (b) row the Evidence cell replaces its sentence on `bin/aidlc-hook.js` with text that states R2 (a) to (c). The quoted passage, the disposition `keep`, the other Evidence sentences and the pin cell stay. Attempt evidence holds the output of `probe-all.mjs` on the lane's base: it probes every discovered module, has no timeout or spawn failure, and shows only PreToolUse exits 0 or 2. [R2]
  - 3. `tests/surface/ops-archive-inventory.test.ts`, `tests/infra/build-atomic.test.ts` and `tests/surface/hook-load-fail-closed.test.ts` pass with no line changed. The build paragraph that `build-atomic.test.ts` pins stays whole. [R1] [R2] [dod arm 2]
  - 4. Reviewer-verified against the diff: no other line of either file changes, and no file outside `allow_paths` changes. [R1] [R2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-VERIFY, T0-HOOK-MAIN-FAIL-CLOSED]
budget: 8
tdd: false
sweep: "On the stack of 4d1aa8fc, the prototype of T0-HOOK-MAIN-FAIL-CLOSED and the 12 archive prototypes of issue 1342 (card8/all12-cumulative.diff, card8/proto.diff): the load-failure sentences are in the paragraph that opens `A guard that throws (card T0-HOOK-FAIL-CLOSED)`. No test reads them. The archive cards leave that sentence as on main. The gap (b) row is the VERIFY row; only `ops-archive-inventory.test.ts` reads the inventory, and it reads the quoted passage and the disposition. The new guide text adds no hit of the inventory search regex."
forbid:
  - network
  - "a change to the build paragraph of the Hooks section, which `tests/infra/build-atomic.test.ts` pins whole"
  - "a change to bin/, src/ or tests/"
non_goals:
  - "moving the gap (b) passage to the archive: the build paragraph is pinned whole, and A15 keeps its disposition"
  - "`bin/aidlc.js` with a CLI module that has no callable `main` (a follow-up of card T0-HOOK-MAIN-FAIL-CLOSED)"
  - "a changelog fragment: card T0-HOOK-MAIN-FAIL-CLOSED records the behaviour change"
hygiene: "Prototype on the stack named in sweep: 4 changed lines outside the card file (docs/OPERATIONS.md 2, inventory 2). Budget 8 is 200% of 4, one more rewrite of each line. Draft evidence: _local/orch-2026-12-19/issue-1358/ (docs-proto.diff, docs-green.txt)."
doc_sync: "This card is the doc sync of card T0-HOOK-MAIN-FAIL-CLOSED for docs/OPERATIONS.md and the inventory. docs/ARCHITECTURE.md changed in that card."
---

# T0-HOOK-MAIN-FAIL-CLOSED-DOCS

Issue: 1358 (card 2 of 2; T0-HOOK-MAIN-FAIL-CLOSED is card 1)

## Deliverable
The guide's Hooks section states that an entry module with no callable `main` blocks a `PreToolUse` event. The inventory's gap (b) row states the outcome after card T0-HOOK-MAIN-FAIL-CLOSED.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A15.txt`) is the decision under the owner's delegation. It updates the Hooks load-failure guidance and the inventory keep-row rationale after T0-OPS-ARCHIVE-VERIFY merges. It keeps the quoted passage, the disposition and the build paragraph. In card round 1 Codex chose form 2: this card holds those two doc changes, so the code card need not wait for the 12 archive cards. The disposition stays `keep`: a bare `tsc` still writes dist/ in place, and a prompt event still exits 1 with no routing line.

## Text
In the Hooks paragraph that opens `A guard that throws (card T0-HOOK-FAIL-CLOSED)`, after the sentence on card T0-HOOK-LOAD-FAIL-CLOSED that ends with `joined by ` | ``, the prototype adds:

```text
`bin/aidlc-hook.js` handles an entry module that loads with no callable `main` in the same way, with the message `mod.main is not a function` (card T0-HOOK-MAIN-FAIL-CLOSED).
```

The handler sentence becomes:

```text
The handler is `bin/hook-load-failure.js`, imported only after the import or the `main` check failed, so an install whose modules load and whose entry exports callable `main` runs as before.
```

In the gap (b) row, the Evidence sentence "`bin/aidlc-hook.js` calls `main` of an emptied entry module outside its load catch, so a PreToolUse event exits 1 with no deny." becomes:

```text
Since card T0-HOOK-MAIN-FAIL-CLOSED, an emptied hook entry blocks a PreToolUse event, exit 2. The quoted exit 1 describes that entry before the fix. For one PreToolUse Bash event through `bin/aidlc-hook.js`, emptying each source module separately produced only exits 0 or 2.
```

The probe is `probe-all.mjs`. It empties each module of `src/` alone and sends one `PreToolUse` Bash event and one `UserPromptSubmit` event to `bin/aidlc-hook.js`. Its summary line counts the discovered and probed modules and each PreToolUse exit. It exits 1 on a missed module, a timeout, a spawn failure or a PreToolUse exit other than 0 or 2. With the code card all 109 modules give exit 0 or 2 (`probe-all-fix.txt`). On 4d1aa8fc only `hooks/entry.ts` gives exit 1 (`probe-all-base.txt`). The probe covers neither `bin/aidlc.js`, other events, compiled modules nor a partial rewrite. The lane reruns it on its base: `node _local/orch-2026-12-19/issue-1358/probe-all.mjs <worktree> <work dir>`.

## Mutants
`tdd: false`: the DoD tests guard the kept parts. Each mutant is applied alone to the prototype (docs-mutants.txt, by docs-mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| D1 | the gap (b) passage shortened | `T0-OPS-ARCHIVE-VERIFY acceptance 1` |
| D2 | the gap (b) row says `moved: hook` | inventory `acceptance 2`, `T0-OPS-ARCHIVE-VERIFY acceptance 1` |
| D3 | the pinned build sentence states exit 2 | `T0-BUILD-ATOMIC acceptance 5` |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 4 lines outside this file. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/build-atomic.test.ts tests/surface/hook-load-fail-closed.test.ts
```
- Expected exit code: 0
- Assertion: items 3 and 5 pass; items 1, 2 and 4 are reviewer-verified.

## Draft evidence
In `_local/orch-2026-12-19/issue-1358/`, on the stack named in sweep: `docs-proto.diff` (by `docs-edit.mjs`), `docs-green.txt`, `docs-mutants.txt` (by `docs-mutants.mjs`), `probe-all-fix.txt`, `probe-all-base.txt` (by `probe-all.mjs`), `docs-validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

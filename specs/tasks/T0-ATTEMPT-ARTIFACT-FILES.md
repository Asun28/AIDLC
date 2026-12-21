---
id: T0-ATTEMPT-ARTIFACT-FILES
title: "`writeAttemptArtifact` writes the review proof and the PR summary of each card attempt once, each to its own file under the evidence directory and outside the goal manifest (issue 1392, card 1 of 2)"
status: todo
branch: T0-ATTEMPT-ARTIFACT-FILES
worktree: D:\wt\AIDLC\T0-ATTEMPT-ARTIFACT-FILES
allow_paths:
  - src/state/attempt-artifacts.ts
  - tests/infra/attempt-artifacts.test.ts
  - tests/surface/export-importers.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ATTEMPT-ARTIFACT-FILES.md
  - specs/tasks/T0-ATTEMPT-ARTIFACT-FILES.md
dod_command: npm run typecheck && node --test tests/infra/attempt-artifacts.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `writeAttemptArtifact(evidenceDir, id, text, candidateDigest, now)` shall write `text` through `atomicWriteText` to `<evidenceDir>/<goalId>/attempts/<cardId>/<attempt>/<role>.md`, where the role is `review-proof` or `pr-summary`.
  - R2. `writeAttemptArtifact` shall return an `EvidenceRef` with `id` `attempt-<attempt>-<role>`, `kind` `artifact`, the path relative to `evidenceDir`, the SHA-256 of the UTF-8 bytes written, the candidate digest and `now`.
  - R3. IF a file is already at the path, THEN `writeAttemptArtifact` shall refuse the write and leave that file unchanged.
  - R4. IF the text is blank, holds more UTF-16 code units than its role limit (`review-proof` 4096, `pr-summary` 6000), or does not survive a UTF-8 round trip unchanged, THEN `writeAttemptArtifact` shall refuse it and write nothing.
  - R5. IF the goal id or attempt key does not match `^[A-Za-z0-9][A-Za-z0-9-]{0,79}$`, the card id does not match `CARD_ID_REGEX`, the role is neither role, or the candidate digest is blank, THEN `writeAttemptArtifact` shall refuse the write.
  - R6. `writeAttemptArtifact` shall create and change no goal manifest, so no written file can satisfy the closure evidence check.
  - R7. The `src/state/` paragraph of the `docs/ARCHITECTURE.md` module map shall state (a) the path of R1, (b) one write each through `atomicWriteText`, (c) the reference of R2, and (d) that the goal manifest never lists these files.
  - R8. `changelog.d/T0-ATTEMPT-ARTIFACT-FILES.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-ATTEMPT-ARTIFACT-FILES acceptance 1` of `tests/infra/attempt-artifacts.test.ts` passes: three files and the exact reference, a refused second write that keeps CRLF and non-ASCII bytes, and no manifest. RED with the stand-in at its `deepEqual`. [R1] [R2] [R3] [R6] [dod arm 2]
  - 2. `T0-ATTEMPT-ARTIFACT-FILES acceptance 2` passes: a text at each role limit is written, 9 rows are refused, and `T0-X` then holds only `a1`. RED with the stand-in at its first `assert.throws`. [R4] [R5] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3] [R4] [R5]
  - 4. Reviewer-verified against the diff: the module map sentence meets R7 and the fragment meets R8. `tests/surface/changelog-fragments.test.ts` passes. The module replaces no code. [R7] [R8] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included: `module-map.test.ts` finds the module, and `export-importers.test.ts` passes with a `TEST_ONLY` entry for `writeAttemptArtifact`. [dod arm 1]
depends_on: [T0-PR-SUMMARY-FENCES, T0-CLI-HOOK-MAIN-FAIL-CLOSED]
budget: 58
tdd: true
sweep: "On 5f66e481 the lines issue 1392 cites hold: src/state/paths.ts:247, src/core/types.ts:814-840, src/state/store.ts:104 and src/loop/card-closure.ts:448-455. Main at 0bde0716 adds only a card file. `EvidenceStore.retain` writes only `<goalId>/<sanitized id>` files, never below `attempts/`. No file the verify-card-run-writes coverage record names changes. Impact: impact.txt."
forbid:
  - network
  - "a caller of the module, or a change to `CardRun`, `Attempt`, the journal, src/audit/manifest.ts, src/loop/ or docs/OPERATIONS.md: cards for issues 1393, 1376, 1378 and 1379 own them"
non_goals:
  - "a read of an artifact: card T0-ATTEMPT-ARTIFACT-READ (card 2 of 2)"
  - "a goal id or attempt key that is a Windows device name such as `nul`: aidlc generates goal ids `g-<time>-<hex>`, and issue 1393 derives the attempt key from an event key"
  - "a retained manifest file named `attempts`: the retain fails with EISDIR, or this write with ENOTDIR, and neither file changes (collide-probe.txt)"
  - "two processes that write one identity at the same time: the existence check and the rename are two steps; each attempt has its own key"
hygiene: "Prototype on 5f66e481 with the prototypes of issues 1374 and 1360 applied: 55 changed lines outside this file (attempt-artifacts.ts 21, its test 30, export-importers.test.ts 1, docs/ARCHITECTURE.md 2, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/ARCHITECTURE.md, the `src/state/` paragraph of the module map; the changelog fragment. docs/OPERATIONS.md does not change: no command or loop step calls the module yet."
---

# T0-ATTEMPT-ARTIFACT-FILES

Issue: 1392 (card 1 of 2; card 2 is T0-ATTEMPT-ARTIFACT-READ)

## Deliverable
`writeAttemptArtifact` writes the review proof and the PR summary of each card attempt once, each to its own file under the evidence directory. Card T0-ATTEMPT-ARTIFACT-JOURNAL (issue 1393) adds the first caller.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A20.txt`, `#1392`). It forecast one card. The whole module measured 81 lines outside the card, about 121 with run records. In card round 1 Codex chose the split: this card writes, T0-ATTEMPT-ARTIFACT-READ reads and closes issue 1392, then T0-ATTEMPT-ARTIFACT-JOURNAL.

## Design
Only validated identity parts and a fixed role name form the path. The attempt key is the caller's unique key, not the effort number, which can recur. A write refuses a file already there, so a repair cannot replace an earlier attempt. `atomicWriteText` keeps CRLF and non-ASCII bytes, and the SHA-256 covers the same bytes. The limits are those of issue 1376 and the PR summary check. A lone surrogate is refused, so a read returns the text written. Closure reads only the manifest, and `retain` never writes below `attempts/`. `export-importers.test.ts` lists `writeAttemptArtifact` as test-only until a caller lands.

## RED
Stand-in: the module exports the type and a `writeAttemptArtifact` that writes nothing and returns `{ id: '', kind: 'artifact', candidateDigest, createdAt }`. The RED commit holds the test and the stand-in. Draft RED (red.txt):

```text
not ok 1 - T0-ATTEMPT-ARTIFACT-FILES acceptance 1: each attempt and role gets its own file, written once with its bytes and outside the goal manifest [R1] [R2] [R3]
Expected values to be strictly deep-equal:
not ok 2 - T0-ATTEMPT-ARTIFACT-FILES acceptance 2: a write refuses blank, oversized or ill-formed text, a blank candidate and an identity that is not plain, and writes nothing [R4]
error: 'Missing expected exception: [{"goalId":"g-1","cardId":"T0-X","attempt":"a2","role":"review-proof"}," \\r\\n\\t","d1"]'
```

## Mutants
Each is applied alone (mutants.txt, by mutants.mjs). All 15 fail a test.

| Id | Change | Fails |
|---|---|---|
| M1, M2 | the path omits the attempt, or the role | acceptance 1 and 2 |
| M3 | an existing file is overwritten | acceptance 1 |
| M4, M5 | the proof limit is 6000; the limit itself is refused | acceptance 2 |
| M6 to M8 | blank text, ill-formed text or a blank candidate is accepted | acceptance 2 |
| M9 to M13 | any goal id, card id, attempt key or role is accepted; a segment may hold dots and slashes | acceptance 2 |
| M14, M15 | CRLF is written as LF; the digest is over UTF-16 | acceptance 1 |

## Order with other cards
`depends_on` holds T0-PR-SUMMARY-FENCES and T0-CLI-HOOK-MAIN-FAIL-CLOSED, which edits `docs/ARCHITECTURE.md` first. T1-R3-PANEL (todo) edits another paragraph of that file. This card does not change `docs/OPERATIONS.md`, where the issue 1342 archive cards move text.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 55 lines outside this file, which leaves 44 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/attempt-artifacts.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 5 pass; with the stand-in, acceptance 1 and 2 fail at an assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1392/`: `red.txt` (excerpt) and `red-full.txt`, `red-stand-in.ts`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `collide-probe.txt` (by `collide-probe.mjs`), `proto.diff`, `numstat.txt`, the whole-module measure `proto-full.diff` and `numstat-full.txt`, `impact.txt`, `validate.txt`, `issue.md`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
## PR summary
### What
New `writeAttemptArtifact` writes the review proof or the PR summary of one card attempt once, to its own file under the evidence directory. No caller uses it yet.
### Why / Intent
Issue 1392, card 1 of 2. Attempt texts need a file each, outside the goal manifest, so closure cannot count them as evidence.
### How / Behaviour
The path is `<goalId>/attempts/<cardId>/<attempt>/<role>.md`, built only from checked ids and a fixed role. The text goes through `atomicWriteText`, and the reference holds the SHA-256 of the written bytes. A failed lookup of the path throws. The text is staged in a sibling file and renamed into place only after a full write, so a short write leaves no final file; only a failed write or rename removes the staged file.
### System impact
CLI/API/state compatibility: one new export; no command, record or manifest changes.
Performance and resource lifetime: one file write for each call; no process.
Concurrency and locking: Not applicable: each attempt has its own key; two writers of one key are a card non-goal.
### Security
Permissions and trust boundaries: writes only below the evidence directory given by the caller.
Untrusted input: ids must match fixed patterns, so no `..` or slash reaches the path; blank, oversized or ill-formed text is refused.
Secrets and personal data: Not applicable: the caller supplies the text; nothing is logged.
Dependency changes: Not applicable: none.
### Tests and review
`tests/infra/attempt-artifacts.test.ts`: acceptance 1 checks the bytes of each file, the reference, a refused rewrite, a failed lookup, a short write with and without a failed cleanup, a published write with no cleanup, and no manifest; acceptance 2 checks the limits and 9 refused inputs.
Failure cases: each refusal of R3 to R5 has a row; 20 mutants each fail a test.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: a new module with no caller.
Failure and detection: a refused write throws an error that names the reason.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-ATTEMPT-ARTIFACT-FILES, goal g-20261221075222-e2a203, issue 1392.
### Docs
`docs/ARCHITECTURE.md` (module map, `src/state/`), `changelog.d/T0-ATTEMPT-ARTIFACT-FILES.md`.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | RED 41e8e98c, same two lines again with the stand-in against the test of R3 decision 2: `not ok 1 - T0-ATTEMPT-ARTIFACT-FILES acceptance 1: each attempt and role gets its own file, written once with its bytes and outside the goal manifest [R1] [R2] [R3]`, `Expected values to be strictly deep-equal:`; `not ok 2 - T0-ATTEMPT-ARTIFACT-FILES acceptance 2: a write refuses blank, oversized or ill-formed text, a blank candidate and an identity that is not plain, and writes nothing [R4]`, `Missing expected exception: [{"goalId":"g-1","cardId":"T0-X","attempt":"a2","role":"review-proof"}," \\r\\n\\t","d1"]`; GREEN: DoD | pass |
| 3 | `mutants.mjs`: M1, M2 fail acceptance 1 and 2; M3, M14 to M18 and M20 fail acceptance 1; M4 to M13 fail acceptance 2; M19 fails both. R3 repairs: M16 a failed lookup reads as absence, M17 a short write is accepted, M18 a short write leaves its staged file, M19 the text is written to the final path directly, M20 a published write still runs the cleanup. Guard sweep: each guard of the module is one of M3 to M13 or M16 to M20; not caught: the `{0,79}` length cap and the leading-character class of the plain pattern, which no acceptance row exercises | pass |
| 4, 5 | reviewer: `git diff origin/main` of `docs/`, `changelog.d/`; DoD: changelog-fragments, `npm run typecheck` with `check:tree`; module-map and export-importers pass | pass |

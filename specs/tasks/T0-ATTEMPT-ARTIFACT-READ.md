---
id: T0-ATTEMPT-ARTIFACT-READ
title: "`readAttemptArtifact` returns the text of an attempt artifact only for the same identity, role, candidate, reference and bytes (issue 1392, card 2 of 2)"
status: todo
branch: T0-ATTEMPT-ARTIFACT-READ
worktree: D:\wt\AIDLC\T0-ATTEMPT-ARTIFACT-READ
allow_paths:
  - src/state/attempt-artifacts.ts
  - tests/infra/attempt-artifacts.test.ts
  - tests/surface/export-importers.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ATTEMPT-ARTIFACT-READ.md
  - specs/tasks/T0-ATTEMPT-ARTIFACT-READ.md
dod_command: npm run typecheck && node --test tests/infra/attempt-artifacts.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the reference has the `id`, `kind`, `path` and `candidateDigest` that `writeAttemptArtifact` gives for the identity and candidate asked for, and the file bytes have its SHA-256, `readAttemptArtifact(evidenceDir, id, candidateDigest, ref)` shall return those bytes decoded as UTF-8.
  - R2. IF the `id`, `kind`, `path` or `candidateDigest` of the reference differs from those values, THEN `readAttemptArtifact` shall throw before it reads a file.
  - R3. IF the file is missing, or its bytes do not have the SHA-256 of the reference, THEN `readAttemptArtifact` shall throw, with the code `ENOENT` for a missing file.
  - R4. `writeAttemptArtifact` shall keep the behaviour of card T0-ATTEMPT-ARTIFACT-FILES.
  - R5. The `src/state/` paragraph of the `docs/ARCHITECTURE.md` module map shall state that a read returns the text only for the same identity, role, candidate, reference and bytes.
  - R6. `changelog.d/T0-ATTEMPT-ARTIFACT-READ.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-ATTEMPT-ARTIFACT-READ acceptance 1` of `tests/infra/attempt-artifacts.test.ts` passes. Attempts `a1` and `a2` read back their texts, CRLF and non-ASCII included. Three identity rows and four altered references are refused. An LF rewrite of the file and its removal are refused. RED with the stand-in at its first `deepEqual`. [R1] [R2] [R3] [dod arm 2]
  - 2. The two tests of T0-ATTEMPT-ARTIFACT-FILES pass unchanged. Replaced code, reviewer-verified against the diff: the identity check, path and reference fields of `writeAttemptArtifact` move into the private `expected`, which both functions call. [R4] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3]
  - 4. Reviewer-verified against the diff: the module map meets R5 and the fragment meets R6. `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included: `export-importers.test.ts` passes with `readAttemptArtifact` added to the `TEST_ONLY` entry. [dod arm 1]
depends_on: [T0-ATTEMPT-ARTIFACT-FILES]
budget: 49
tdd: true
sweep: "Prototype on the T0-ATTEMPT-ARTIFACT-FILES prototype. `fileSha256` of src/audit/manifest.ts hashes a file the same way; src/state/ does not import src/audit/, so the module keeps its own one-line `sha256`. The card touches no file the verify-card-run-writes coverage record names. Impact: impact-read.txt."
forbid:
  - network
  - "a caller of the module, or a change to `CardRun`, `Attempt`, the journal, src/audit/manifest.ts, src/loop/ or docs/OPERATIONS.md: cards for issues 1393, 1376, 1378 and 1379 own them"
non_goals:
  - "a reference whose `sha256` is missing: the digest check refuses it"
  - "a file replaced between the read and the digest check: the check runs on the bytes read"
hygiene: "Prototype: 46 changed lines outside this file (attempt-artifacts.ts 25, its test 16, export-importers.test.ts 2, docs/ARCHITECTURE.md 2, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/ARCHITECTURE.md, the attempt-artifacts sentence of the module map; the changelog fragment. docs/OPERATIONS.md does not change: no command or loop step calls the module yet."
---

# T0-ATTEMPT-ARTIFACT-READ

Issue: 1392 (card 2 of 2; card 1 is T0-ATTEMPT-ARTIFACT-FILES)

## Deliverable
`readAttemptArtifact` returns the text of an attempt artifact only for the same identity, role, candidate, reference and bytes.

## Decision
Codex's solution for issue 1392 (`_local/orch-2026-12-19/solutions/answer-A20.txt`) forecast one card. The whole module measured about 121 lines with run records. In card round 1 Codex chose the split: T0-ATTEMPT-ARTIFACT-FILES writes, and this card owns the verified read and closes issue 1392.

## Design
`expected(id, candidateDigest)` refuses an identity that is not plain and a blank digest, then gives the reference fields without digest and time. `writeAttemptArtifact` calls it in place of its own check and path. `readAttemptArtifact` compares `id`, `kind`, `path` and `candidateDigest` of the reference with `expected`, then reads the derived path. It never reads a path the reference holds. It returns the bytes as UTF-8 only when their SHA-256 equals the reference's. A missing file throws the `ENOENT` error of `readFileSync`.

## RED
Stand-in: the module of T0-ATTEMPT-ARTIFACT-FILES plus a `readAttemptArtifact` that returns `''`. Draft RED (red-read.txt):

```text
not ok 3 - T0-ATTEMPT-ARTIFACT-READ acceptance 1: a read returns the text of each attempt for its own identity, role, candidate, reference and bytes, and refuses any other [R1] [R2] [R3]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone (mutants-read.txt, by mutants.mjs). All 7 fail `T0-ATTEMPT-ARTIFACT-READ acceptance 1`.

| Id | Change |
|---|---|
| N1 to N4 | the read ignores the reference `id`, `kind`, `path` or `candidateDigest` |
| N5 | the read ignores the bytes |
| N6 | the read compares the reference with itself, not with the identity asked for |
| N7 | a missing file reads as empty text |

## Order with other cards
This card follows T0-ATTEMPT-ARTIFACT-FILES, on the same files. T0-ATTEMPT-ARTIFACT-JOURNAL (issue 1393) depends on this card. A card that adds a caller outside `tests/` removes that name from the `TEST_ONLY` entry; `export-importers.test.ts` fails until it does.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The prototype has 46 lines outside this file, which leaves 53 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/attempt-artifacts.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 5 pass; with the stand-in, acceptance 1 fails at its first `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1392/`: `red-read.txt` (excerpt) and `red-read-full.txt`, `red-read-stand-in.ts`, `green-read.txt`, `dod-read.txt`, `mutants-read.txt` (by `mutants.mjs`), `proto-read.diff`, `numstat-read.txt`, `impact-read.txt`, `validate-read.txt`.

## PR summary
### What
New `readAttemptArtifact` returns the text of an attempt artifact only for the same identity, role, candidate, reference and bytes. No caller uses it yet.
### Why / Intent
Issue 1392, card 2 of 2. A reader must not get text from a reference of another attempt, role or candidate, or from a changed file.
### How / Behaviour
A private `expected` gives the reference fields of an identity and candidate; `writeAttemptArtifact` and the read both use it. The read compares `id`, `kind`, `path` and `candidateDigest` first, reads the derived path, and checks the SHA-256 of the bytes.
### System impact
CLI/API/state compatibility: one new export; no command, record or manifest changes.
Performance and resource lifetime: one file read for each call; no process.
Concurrency and locking: Not applicable: a file changed during the read fails the digest check.
### Security
Permissions and trust boundaries: reads only the path built from checked ids, never a path the reference holds.
Untrusted input: a reference that differs from the expected fields is refused before any file read.
Secrets and personal data: Not applicable: nothing is logged.
Dependency changes: Not applicable: none.
### Tests and review
`tests/infra/attempt-artifacts.test.ts` acceptance 1 reads two attempts back and refuses 3 identities, 4 altered references, an LF rewrite and a removed file.
Failure cases: 7 mutants each fail that test.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: a new read with no caller; the write keeps its tests.
Failure and detection: a refused read throws an error that names the reason; a missing file throws `ENOENT`.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-ATTEMPT-ARTIFACT-READ, goal g-20261221090133-74ff84, issue 1392.
### Docs
`docs/ARCHITECTURE.md` (module map, `src/state/`), `changelog.d/T0-ATTEMPT-ARTIFACT-READ.md`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED ed6d5deb: `not ok 3 - T0-ATTEMPT-ARTIFACT-READ acceptance 1: a read returns the text of each attempt for its own identity, role, candidate, reference and bytes, and refuses any other [R1] [R2] [R3]`, `Expected values to be strictly deep-equal:`; GREEN: DoD | pass |
| 2 | DoD: FILES acceptance 1 and 2, test lines unchanged; `expected` in the diff | pass |
| 3 | Mutants N1 to N7 each fail READ acceptance 1. Guard sweep: the four field comparisons, the digest check and the `expected` call are N1 to N6; the read of the derived path is N7 | pass |
| 4 | `git diff origin/main` of `docs/`, `changelog.d/`; DoD: changelog-fragments | reviewer |
| 5 | DoD: `npm run typecheck`, `check:tree` included; export-importers passes | pass |

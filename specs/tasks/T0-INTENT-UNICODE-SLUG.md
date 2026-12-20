---
id: T0-INTENT-UNICODE-SLUG
title: "`aidlc intent new` gives a title with a letter or a number but no ASCII slug a digest slug of its own (issue 1304)"
status: todo
branch: T0-INTENT-UNICODE-SLUG
worktree: D:\wt\AIDLC\T0-INTENT-UNICODE-SLUG
allow_paths:
  - src/artifacts/intent.ts
  - tests/surface/intent.test.ts
  - changelog.d/T0-INTENT-UNICODE-SLUG.md
  - specs/tasks/T0-INTENT-UNICODE-SLUG.md
dod_command: npm run typecheck && node --test tests/surface/intent.test.ts tests/surface/incident.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a title has no ASCII slug and its trimmed NFC form holds a Unicode letter or number, `slugify` shall return `intent-` and the first 12 hex digits of the SHA-256 of that form.
  - R2. WHEN a title has an ASCII slug, or holds no Unicode letter or number, `slugify` shall return what it returned on 449b5e81.
  - R3. WHEN `aidlc intent new` gets a title, it shall write the intent to `intent/<slug>.md` with that slug as its front matter `slug`.
  - R4. IF the file of a title's slug exists, THEN `aidlc intent new` shall exit 1 and leave that file unchanged.
  - R5. `changelog.d/T0-INTENT-UNICODE-SLUG.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/intent.test.ts`, test `T0-INTENT-UNICODE-SLUG acceptance 1`: each title of the Test cases list gives its slug. RED on 449b5e81: the eight digest rows give `intent`. [R1] [R2] [dod arm 2]
  - 2. Same file, acceptance 2: in a new repository, `intent new` writes `登录超时`, `同步失败` and `Login timeout` to three files whose front matter slug is the file stem. A repeated `登录超时` exits 1 and leaves its file unchanged. RED on 449b5e81: the second title exits 1. [R3] [R4] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R2] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the item it names. [R1] [R2] [R4]
  - 5. Reviewer-verified against the diff: the ASCII slug expression keeps its 449b5e81 form, and R5 holds. [R2] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "`slugify` keeps only ASCII letters and digits and returns the constant `intent` when none remain (src/artifacts/intent.ts:27-33 on 449b5e81). `intent new` uses that slug as the file stem and the front matter slug (src/cli/main.ts:1198-1200), so every CJK title maps to `intent/intent.md`."
  same_class: "`git grep -n \"a-z0-9]+/g\" 449b5e81 -- src` finds one sibling, `findingMarker` (src/core/review-policy.ts:288), whose reason slug drops non-ASCII text too; it is left to a follow-up. `slugify` has two callers: `intent new` and `intentFromBreach` (src/maintain/incident.ts:92), whose input starts with `incident-`."
sweep: "The cited lines intent.ts:27-33 and main.ts:1198-1204 hold on 449b5e81; neither file changed since c5a2d262. The issue's reproduction holds on 449b5e81 (`repro.txt`)."
forbid: [network]
non_goals:
  - "a rename of an existing intent file: an `intent/intent.md` written before this card stays"
  - "normalization or case folding before the ASCII slug: a title with an ASCII slug keeps its 449b5e81 slug, and `Σύνδεση` and `σύνδεση` get two digests"
  - "a title of symbols, punctuation or emoji only: it keeps `intent`, and a second such title is refused as before"
hygiene: "Prototype on 449b5e81: 41 changed lines (intent.ts 9, intent.test.ts 31, fragment 1). Budget 50 is about 120% of 41. Evidence: _local/orch-2026-12-19/issue-1304/."
doc_sync: "No documentation change beyond the changelog fragment. docs/OPERATIONS.md:226-227 and templates/intent/README.md:4 show an ASCII title and `intent/<slug>.md`, which stay true."
---

# T0-INTENT-UNICODE-SLUG

Issue: 1304

## Deliverable
`aidlc intent new` gives a title with a letter or a number but no ASCII slug its own stable slug. The slug is `intent-` and 12 hex digits of the SHA-256 of the trimmed NFC title.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1304 was filed at 09:28Z under the owner's account by another session, so it is a new issue under that delegation. The orchestrator asked Codex for a solution, and Codex's solution is the decision: class READY, this card, 65-90 lines, dispatch 6. The ASCII slug stays as it is. Only an empty ASCII slug with a Unicode letter or number gets the digest. Punctuation-only input keeps `intent`. Nothing is renamed. Codex found no owner question.

## Design
The ASCII slug is the lower-case text with each run of other characters made one hyphen, trimmed of hyphens and cut to 60 characters, as on 449b5e81. `slugify` returns it when it is not empty. Otherwise it trims the title and normalizes it to NFC. A title that then matches `/[\p{L}\p{N}]/u` gets `intent-` and the first 12 hex digits of its SHA-256 (`createHash` of `node:crypto`). Any other title gets `intent`. `src/cli/main.ts` does not change.

## Test cases
Acceptance 1 holds these rows (title: slug):
- `登录超时`: `intent-31022ecf6c69`; `同步失败`: `intent-336e8460fd28`.
- `  登录超时  ` (two spaces on each side): `intent-31022ecf6c69`.
- `ログインが遅い` and its NFD form: `intent-35b2837e09a3` each. The test asserts that the two forms differ.
- `２０２６` (full-width digits): `intent-2382dba4eda8`.
- `Σύνδεση`: `intent-71f0f92570b3`; `σύνδεση`: `intent-8d15679c22e5`. The digest input is not case-folded.
- `Login timeout`: `login-timeout`; `Login 登录超时`: `login`.
- `Café` in NFD form: `cafe`, as on 449b5e81. The ASCII slug reads the title before any normalization.
- `!!!`, `。！？` and the empty title: `intent`.

Acceptance 2 runs `src/cli/main.ts` in a `tmpDir` repository with `AIDLC_SESSION` and `AIDLC_STATE_DIR` set. It reads the sorted names of `intent/`.

## RED
Both tests call `slugify` and `src/cli/main.ts`, which exist on 449b5e81, and import no new export. They need no stand-in and cannot fail at module load. On 449b5e81 acceptance 1 fails at its `deepEqual`: the eight digest rows give `intent`. Acceptance 2 fails at the status of `同步失败`, which exits 1 with `intent/intent.md exists`.

## Mutants

| Id | Change | Fails |
|---|---|---|
| U1 | the digest of the untrimmed title | item 1 |
| U2 | no NFC normalization | item 1 |
| U3 | letters only (`\p{L}`) | item 1 |
| U4 | every nonblank title gets a digest | item 1 and `slugify normalises text` |
| U5 | 8 hex digits | items 1 and 2 |
| U6 | a title with a non-ASCII character always gets a digest | item 1 |
| U7 | the constant `intent` (449b5e81) | items 1 and 2 |
| U8 | `intent new` without its exists check (src/cli/main.ts) | item 2 |
| U9 | the digest of the lower-case title | item 1 (`Σύνδεση`) |
| U10 | NFC normalization before the ASCII slug | item 1 (`Café` in NFD form) |

## Order with other cards
T0-INTENT-EXACT-PLACEHOLDERS (issue 1305) depends on this card: both change `src/artifacts/intent.ts` and `tests/surface/intent.test.ts`. T0-PLAN-SHIPPED-DEFAULTS and T0-PLAN-TABLE-ESCAPED-PIPES change `src/artifacts/plan.ts`. The cards for issues 1309-1314 change `src/artifacts/spec.ts`. Both files import `sectionMap` from `intent.ts`, which this card does not change. The issue 1290 and 1308 cards change skill text, `templates/plans/README.md` and `tests/surface/templates.test.ts`. This card changes none of those files.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 41 lines, which leaves 58 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/intent.test.ts tests/surface/incident.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass; on 449b5e81 items 1 and 2 fail at their first assertion of the new behaviour.

## Draft evidence
In `_local/orch-2026-12-19/issue-1304/` on 449b5e81: `repro.txt` (the issue's reproduction), `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (U1 to U10, by `mutants.mjs` over `mutants-list.mjs`), `digest.mjs` and `digest2.mjs` (the expected digests), `validate.txt`, `impact.txt` and `proto.diff`.

## PR summary
### What
`aidlc intent new` gave every title with no ASCII letter or digit the slug `intent`. Now `登录超时` writes `intent/intent-31022ecf6c69.md`, and `同步失败` gets a file of its own.
### Why / Intent
Issue 1304: the second CJK title exited 1 with `intent/intent.md exists`. A transliteration was not taken: it needs a new dependency.
### How / Behaviour
`slugify` in `src/artifacts/intent.ts` keeps its ASCII slug. When that slug is empty and the trimmed NFC title holds a Unicode letter or number, it returns `intent-` and 12 hex digits of its SHA-256.
### System impact
CLI/API/state compatibility: no command, option or exit code changes. An existing `intent/intent.md` stays; ASCII titles keep their slug.
Performance and resource lifetime: one SHA-256 of the title. No new file, process or lock.
Concurrency and locking: Not applicable: `slugify` is a pure function.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: the title reaches the file name only as hex digits or the ASCII slug.
Secrets and personal data: none.
Dependency changes: none; `node:crypto` is built in.
### Tests and review
`tests/surface/intent.test.ts` acceptance 1 checks 14 titles against digests computed outside the code. Acceptance 2 runs the CLI in a new repository.
Failure cases: a repeated CJK title exits 1 and leaves its file unchanged; punctuation-only titles keep `intent`.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: one fallback branch of one pure function.
Failure and detection: a wrong slug shows as a wrong `intent/` file name.
Rollback and state recovery: revert the commit; written intent files stay valid.
### Ownership
Card T0-INTENT-UNICODE-SLUG, goal g-20261220114344-499b06, issue 1304.
### Docs
`changelog.d/T0-INTENT-UNICODE-SLUG.md`. No other document names the fallback slug.

## Attempt evidence
RED on d41aba52 (tests only, base 4098683f): acceptance 1 fails at `deepStrictEqual` with the digest rows `intent`; acceptance 2 fails at the status of `同步失败` (1, expected 0).

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-INTENT-UNICODE-SLUG acceptance 1` | pass |
| 2 | `T0-INTENT-UNICODE-SLUG acceptance 2` | pass |
| 3 | DoD; `git diff origin/main...HEAD -U0 -- tests/` adds lines only | pass |
| 4 | U1-U10 applied alone: each fails the items the Mutants table names | pass |
| 5 | the ASCII slug chain is the 449b5e81 expression; one changelog line | reviewer |
| 6 | `npm run typecheck` in the DoD | pass |

Guard sweep: trim (U1), NFC (U2), `\p{N}` (U3), the letter-or-number test (U4), `.slice(0, 12)` (U5), `if (slug)` (U6, U7), case kept (U9), ASCII slug before NFC (U10); each loosened form fails acceptance 1 or 2.

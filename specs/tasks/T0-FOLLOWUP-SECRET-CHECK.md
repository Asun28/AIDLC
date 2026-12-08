---
id: T0-FOLLOWUP-SECRET-CHECK
title: "T0-FOLLOWUP-SECRET-CHECK: A follow-up item that matches a credential pattern is withheld from the public issue"
status: merged
branch: T0-FOLLOWUP-SECRET-CHECK
worktree: D:\wt\AIDLC\T0-FOLLOWUP-SECRET-CHECK
allow_paths:
  - src/core/types.ts
  - src/hooks/index.ts
  - src/core/review-policy.ts
  - tests/scenarios/followup-issue.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-FOLLOWUP-SECRET-CHECK.md
  - specs/tasks/T0-FOLLOWUP-SECRET-CHECK.md
dod_command: npm run typecheck && node --test tests/scenarios/followup-issue.test.ts tests/core/followup-findings.test.ts tests/surface/hooks.test.ts tests/surface/secret-token-patterns.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-load-fail-closed.test.ts tests/core/config.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T0-CLOSE-EVIDENCE-CHECK acceptance 11|T0-CLOSE-CLEANUP-2 acceptance 8" tests/surface/review-bench.test.ts tests/scenarios/card-close-cleanup.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall hold the credential patterns of `secrets-guard`, their names and the placeholder rule, and export `credentialKind`, which returns the name of the first pattern with a match that is no placeholder.
  - R2. `secretsGuard` shall decide every event as on main, through `credentialKind`.
  - R3. `src/hooks/index.ts` shall hold no credential pattern and no placeholder rule of its own.
  - R4. When the text of a follow-up finding has a match under `credentialKind`, `followupIssueBody` shall write that finding as the line of section Withheld line.
  - R5. When the text of a follow-up finding has no match under `credentialKind`, `followupIssueBody` shall write its line as on main.
  - R6. `card close --followups` shall keep the marker, the lookup by marker, `followupPending`, the label and the stored finding texts as on main.
  - R7. `npm run bench -- --check` shall pass with `bench/baseline.json` as on main.
  - R8. The public surface of `src/index.ts` shall gain `credentialKind` and no other name.
  - R9. `docs/OPERATIONS.md`, the Follow-up issue paragraph (:919), shall state (a) to (c) of section Docs.
  - R10. `docs/ARCHITECTURE.md`, Module map, shall state (d) to (f) of section Docs in a new paragraph after the `src/core/env-name.ts` paragraph (:38).
  - R11. `changelog.d/T0-FOLLOWUP-SECRET-CHECK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/followup-issue.test.ts`, new test `T0-FOLLOWUP-SECRET-CHECK acceptance 1`. A card at CLOSE holds the five findings of section Test fixture. `card close --followups` submits exactly the body of that section. RED on main. [R1] [R4] [R5] [dod arm 2]
  - 2. Same test. No argument and no input of any gh call holds one of the three tokens, and the stored card run still holds each token. RED on main. [R4] [R6] [dod arm 2]
  - 3. Every other test of `followup-issue.test.ts` and `tests/core/followup-findings.test.ts` passes with no line changed, among them `T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 1`, which compares the whole submitted body (`bodyFor`, :56). [R5] [R6] [dod arm 2]
  - 4. `hooks.test.ts`, `secret-token-patterns.test.ts`, `notebook-edit-guards.test.ts`, `ps-guard-wire.test.ts`, `stdin-script.test.ts` and `hook-load-fail-closed.test.ts` pass with no line changed. [R2] [dod arm 2]
  - 5. Reviewer-verified against the diff. `src/hooks/index.ts` holds no `SECRET_PATTERNS`, `PLACEHOLDER` or `lastPlaceholderStart`, and both readers import `credentialKind` from `src/core/types.ts`. `hook-lazy.test.ts` acceptance 2 (the hook modules reach no package but zod) and `layers.test.ts` (in the typecheck) pass. [R1] [R3] [dod arm 1] [dod arm 2]
  - 6. `npm run bench -- --check` passes after `npm run build`, with `bench/baseline.json` unchanged. Attempt evidence records the `modules` and `startFsCalls` counts of `hook.pre-bash`, `hook.pre-edit`, `hook.prompt` and `hook.stop` from `npm run bench -- --json`, on main and on the candidate. [R7] [dod arm 4] [dod arm 5]
  - 7. `public-surface.test.ts` (in the typecheck) passes, and `tests/surface/public-surface.txt` gains the one line `credentialKind`. [R8] [dod arm 1]
  - 8. Doc text (reviewer-verified against the diff). The two paragraphs make statements (a) to (f) of section Docs. `module-map.test.ts` (in the typecheck), `bench.test.ts` acceptance 6 and the two doc tests of `card-close-cleanup.test.ts` in the DoD pass. [R9] [R10] [dod arm 1] [dod arm 2] [dod arm 3]
  - 9. The fragment of R11 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R11] [dod arm 2]
depends_on: []
budget: 140
tdd: true
sweep: "Main 572bd022 (no cited file changed since 24693eb5). Body: `followupIssueBody` src/core/review-policy.ts:296-300; `followupFindings` :277-290 gives the advisory reasons of decided invocations (no id), the advisory formal findings and the deferred findings with no issue, in that order; the marker `findingMarker(card, pr, sha, 'review followups')` (src/loop/card-runner.ts:4162) holds no reviewer text; `submitIssue` gets the body at :4186. Patterns: src/hooks/index.ts:532-563 (`SECRET_PATTERNS`, `PLACEHOLDER`, `PLACEHOLDER_AT`, `lastPlaceholderStart`), the matcher loop of `secretsGuard` :584-597. Home: `src/core` imports no other unit (layers.test.ts); hooks/index.ts (:38) and review-policy.ts (:19) both import `src/core/types.ts`, and src/index.ts:7 re-exports it. Bench on main: `startFsCalls` is 142 for every journey, the limit of ceiling 117 plus allowance 25; it counts the freshness check over the files under src/, so a new file there makes 143 and fails the check. Probe (a scratch copy of main with the block moved to the end of types.ts, both readers changed and the test of acceptance 1 and 2): 288 tests passed, 0 failed, in the node --test files of the DoD; RED on main; `npm run bench -- --check` passed with `modules` 114, 114, 115 and 118 and `startFsCalls` 142, as on main; diff 123 lines without the docs and the changelog. Readers: of types.ts, enum-once, base-sync-jsdoc, grace-once and the check:tree tests; of review-policy.ts, enum-once and check:tree; of hooks/index.ts, tests/core/config.test.ts:112 and hook-lazy; of src/ as a whole, bench.test.ts acceptance 5 and review-bench.test.ts acceptance 7; of tests/, bench.test.ts T0-CHILDENV-BENCHENV (:158). Docs: no test pins OPERATIONS.md:919 or ARCHITECTURE.md:38 (string literals of 25 or more characters in tests/ matched against those lines); the neighbours are pinned by card-close-cleanup.test.ts (:917, its two doc tests) and bench.test.ts acceptance 6 (ARCHITECTURE.md:40). DoD on main, Windows, TEMP in a scratch directory: 141 s, build and bench included. Estimate (added plus deleted): types.ts 46, hooks/index.ts 48, review-policy.ts 8, followup-issue.test.ts 22, public-surface.txt 1, OPERATIONS.md 2, ARCHITECTURE.md 2, changelog 1; 130."
non_goals:
  - "a credential in a form no pattern matches: it is still published (residual risk, stated in the docs)"
  - "refusing the submission (issue 629, alternative A) or a body without reviewer prose (alternative B)"
  - "scrubbing the issues already published"
  - "new patterns or a change of a pattern, its name or the placeholder rule"
  - "a module of its own for the patterns: a new file under src/ fails the bench check (sweep), and the brief forbids a higher ceiling"
  - "the secret-file rule of `secretsGuard` (`.env`, `.pem` and the like): it stays in `src/hooks/index.ts`"
  - "the local evidence and the card run record: they keep the reviewer text, as on main"
forbid: [network, credentials]
hygiene: "Decided under the owner's delegation of 2026-12-08 (fresh Codex proposal in _local/owner-decisions-2026-12-08/codex-answer.md, Fable 5.2 max ruling). From issue 629, the issue's recommended option. Departure from the brief: its core home is the existing src/core/types.ts, since no file can be added under src/ without a higher `startFsCalls` ceiling; `credentialKind` therefore joins the public surface (R8). Split rule of the brief: if the change exceeds 150 lines, stop and split (card 1 moves the patterns with no behaviour change, card 2 withholds). Build each token of the test from pieces, as secret-token-patterns.test.ts does: a literal token is denied by the PreToolUse secrets guard and found by the Gitleaks check, whose allowlist names only hooks.test.ts (.gitleaks.toml). Move the pattern block as bytes with a script; T0-CONFIG-DEFAULTS-ONE: pass a function, not a string, as the replacement of String.replace. Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); keep each clause of an item its own assertion (T1-SHIP-SCAN). verify-card-run-writes: card-runner.ts is unchanged. Overlap: no todo card names these paths at main 572bd022."
doc_sync: docs/OPERATIONS.md, docs/ARCHITECTURE.md
---

# T0-FOLLOWUP-SECRET-CHECK

From issue 629.

## Deliverable
`card close --followups` publishes a follow-up finding whose text matches a credential pattern of `secrets-guard` as one line without that text, and the guard and the issue body read one definition of the patterns.

## Withheld line
For a finding with an id: `- <id>: text withheld (credential pattern: <name>); the card run record holds it.`

For a finding without an id: `- text withheld (credential pattern: <name>); the card run record holds it.`

`<name>` is the name `credentialKind` returns, the name `secretsGuard` gives in its reason for the same text.

## Test fixture
The run of the `atClose` fixture is patched to hold these. The test builds each token from pieces; no filler holds a placeholder word or a match of an earlier pattern:
- an advisory reason of a passed R3 invocation, no id: `Rotate <GitHub token> now.`, the token `ghp_` and `A1b2C3d4E5` repeated to 36 characters;
- the advisory reason `Name the unit.`;
- F1, advisory formal: `The log holds <AWS access key id>.`, the key `AKIA` and `QWERTYUIOPASDFGH`;
- F4, advisory formal: `Write <placeholder> in the docs.`, the placeholder `sk-ant-`, 24 `x` and `example`;
- F2, deferred with no issue: `Revoke <Slack token>.`, the token `xoxb-` and `1234567890-abcdef`.

The submitted body is the header and marker of `bodyFor` with these five lines between them, in this order: the withheld line with no id and `GitHub token`; `- Name the unit.`; the withheld line of F1 with `AWS access key id`; `- F4: ` and F4's text; the withheld line of F2 with `Slack token`.

## Docs
The Follow-up issue paragraph of `docs/OPERATIONS.md` states:
- (a) a finding whose text matches a credential pattern of `secrets-guard`, placeholders excepted, is published as one line with its id when it has one, the pattern name and that the text is withheld;
- (b) the card run record keeps the text, and the other findings are published as before;
- (c) a credential in a form no pattern matches is still published.

The new Module map paragraph of `docs/ARCHITECTURE.md` states:
- (d) `src/core/types.ts` holds the credential patterns of `secrets-guard`, their names and the placeholder rule;
- (e) `credentialKind` returns the name of the first pattern with a match that is no placeholder;
- (f) `secretsGuard` and `followupIssueBody` read it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/followup-issue.test.ts tests/core/followup-findings.test.ts tests/surface/hooks.test.ts tests/surface/secret-token-patterns.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-load-fail-closed.test.ts tests/core/config.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T0-CLOSE-EVIDENCE-CHECK acceptance 11|T0-CLOSE-CLEANUP-2 acceptance 8" tests/surface/review-bench.test.ts tests/scenarios/card-close-cleanup.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on main and pass after; every other DoD test passes with no line changed; the bench check passes.

## PR summary

### What
`card close --followups` no longer publishes a follow-up finding whose text matches a credential pattern of `secrets-guard`. The issue shows one line with the finding id, the pattern name and `text withheld`.

### Why / Intent
Issue 629: a reviewer can quote a token in a finding, and the follow-up issue made it public. Refusing the submission and dropping all reviewer prose were not taken, because both lose the other findings.

### How / Behaviour
Read `src/core/types.ts`, then `src/hooks/index.ts`, then `src/core/review-policy.ts`. The pattern block moved from the hook into `types.ts` byte for byte. `credentialKind` returns the first pattern name with a match that is no placeholder. `secretsGuard` and `followupIssueBody` call it.
CLI/API/state compatibility: the public surface gains `credentialKind`. No command, option, exit code, configuration key or stored record changes.

### System impact
The issue body changes only for a finding that matches a pattern. The guard decides every event as before.
Performance and resource lifetime: no new file under `src/`; the bench counts of the hook journeys are the same as on main.
Concurrency and locking: Not applicable: the change adds no lock, write or process.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: reviewer finding text is matched against the existing patterns before publication.
Secrets and personal data: a matched credential no longer reaches the public issue. A credential in a form no pattern matches is still published. The local card run record keeps the text.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new test in `tests/scenarios/followup-issue.test.ts` checks the whole submitted body and that no gh call holds a token. It is RED on main.
Failure cases: three token forms and one placeholder that stays published are in the fixture.
Evidence and verification limits: the DoD runs the guard tests unchanged, the build and the bench check; results are in Attempt evidence.

### Risk
Low: the patterns and the guard logic moved without change, and existing guard tests pass with no line changed.
Failure and detection: a wrong move fails the guard tests or the body tests in CI.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-FOLLOWUP-SECRET-CHECK, issue 629.

### Docs
`docs/OPERATIONS.md` (Follow-up issue paragraph), `docs/ARCHITECTURE.md` (Module map) and `changelog.d/T0-FOLLOWUP-SECRET-CHECK.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-FOLLOWUP-SECRET-CHECK acceptance 1 and 2` in `tests/scenarios/followup-issue.test.ts` (assertion `acceptance 1: the submitted body`) | RED on base 756e277e (base src over the candidate), pass on the candidate |
| 2 | Same test, assertions `acceptance 2: ...` (no gh argument or input holds a token; the stored run holds each token) | pass on the candidate; on base the test stops at item 1 |
| 3 | All other tests of `followup-issue.test.ts` and `tests/core/followup-findings.test.ts`, no line changed | pass (DoD) |
| 4 | `hooks`, `secret-token-patterns`, `notebook-edit-guards`, `ps-guard-wire`, `stdin-script`, `hook-load-fail-closed` tests, no line changed | pass (DoD) |
| 5 | `src/hooks/index.ts` holds no `SECRET_PATTERNS`, `PLACEHOLDER` or `lastPlaceholderStart`; both readers import `credentialKind` from `src/core/types.ts`; `hook-lazy.test.ts`, `layers.test.ts` (typecheck) | pass (DoD) |
| 6 | `npm run bench -- --json`: `modules` 114, 114, 115, 118 and `startFsCalls` 143 for `hook.pre-bash`, `hook.pre-edit`, `hook.prompt`, `hook.stop`, on main and on the candidate; `npm run bench -- --check` with `bench/baseline.json` unchanged | pass |
| 7 | `public-surface.test.ts` (typecheck); `public-surface.txt` gains `credentialKind` | pass (DoD) |
| 8 | OPERATIONS.md Follow-up issue paragraph states (a) to (c); ARCHITECTURE.md new paragraph after `src/core/env-name.ts` states (d) to (f); `module-map`, `bench` acceptance 6, `card-close-cleanup` doc tests | pass (DoD) |
| 9 | `changelog.d/T0-FOLLOWUP-SECRET-CHECK.md`; `changelog-fragments.test.ts` | pass (DoD) |

Diff size without this card file: 141 lines added plus deleted, under the 150-line split rule.

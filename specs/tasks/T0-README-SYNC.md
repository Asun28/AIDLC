---
id: T0-README-SYNC
title: "README.md names the features merged since 2026-12-07: `aidlc init --profile`, docs/QUICKSTART.md, four commands, the deny list init writes and the CI WAIT of a `github` ship (issue 1055)"
status: merged
branch: T0-README-SYNC
worktree: D:\wt\AIDLC\T0-README-SYNC
allow_paths:
  - README.md
  - changelog.d/T0-README-SYNC.md
  - specs/tasks/T0-README-SYNC.md
dod_command: npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/removed-surface.test.ts tests/surface/release-version.test.ts tests/surface/unattended.test.ts tests/surface/verifier.test.ts tests/surface/notebook-edit-guards.test.ts tests/infra/build-atomic.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. README.md Install shall state (a) the provider, ship path, `gateRequired` and R3 reviewer that `aidlc init --profile claude-github --reviewer-model <id>` writes; (b) that `--ship-path` wins and an existing configuration is kept without `--force`; (c) the docs/QUICKSTART.md link.
  - R2. The README.md Documentation list shall link docs/QUICKSTART.md first, with one line on what it holds.
  - R3. README.md First goal shall state (a) that `aidlc status` prints one row per card of every open goal; (b) that `aidlc goal extend` is the only way to move a deadline; (c) that it re-admits the goal and its cards stopped for time.
  - R4. README.md First goal shall state (a) that `aidlc goal takeover` takes an expired goal lease after the old owner's operations are reconciled; (b) that `aidlc orch` prints lanes, items to start and holds; (c) that the session starts each lane.
  - R5. README.md `What aidlc init writes` shall state (a) that `.claude/settings.json` holds a `permissions.deny` list, also with `--no-hooks`; (b) that its rules match command text and paths; (c) that they deny a session's own `aidlc authorize <kind>` and `aidlc report --result approved`; (d) the `!` prefix.
  - R6. README.md First goal shall state (a) that on `github` a `ci-timeout` of class `unknown` stores a CI WAIT, given a candidate and owner generation; (b) that the next `aidlc card next` resumes its checks with no new push.
  - R7. README.md First goal shall state that `aidlc card next` stops the CI WAIT (a) on another owner generation; (b) on another base, with one leading `origin/` removed from each; (c) on a ship path that cannot resume CI.
  - R8. README.md First goal shall state (a) that a CI WAIT stopped at the card deadline keeps its pull request; (b) that after `aidlc goal extend` the next `aidlc card next` resumes it unless an R7 stop applies.
  - R9. Each README.md sentence that this card adds shall hold against the code and docs/OPERATIONS.md at the base, with no condition left out that would make it false.
  - R10. The card shall change README.md by added lines only, with each line of the base kept unchanged and in order.
  - R11. Each statement group of R1 and R3 to R8 shall hold a link to the docs/OPERATIONS.md section, or to docs/QUICKSTART.md, that gives its detail.
  - R12. `changelog.d/T0-README-SYNC.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Doc text (reviewer-verified against the diff). README.md makes each statement of R1 to R8. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [R8]
  - 2. Doc truth (reviewer-verified against the base). Each added sentence holds against the source the Sources section names for it, and keeps the conditions that source states. [R9]
  - 3. Links (reviewer-verified against the diff and the headings of docs/OPERATIONS.md at the base). R1 links docs/QUICKSTART.md; R3 and R4 link Watching a goal, Deadline extensions, Sessions and Orchestrator (aidlc orch); R5 links Hooks; R6 to R8 link Ship gates (GitHub ship path). [R11]
  - 4. README.md changes by added lines only (reviewer-verified against the diff). [R10]
  - 5. `tests/surface/readme.test.ts` and `tests/surface/prose.test.ts`, through `npm run typecheck`, and every other test file of the DoD pass with no test line changed. [dod arm 1] [dod arm 2]
  - 6. The fragment of R12 states the deliverable in one line (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R12] [dod arm 2]
depends_on: []
budget: 30
tdd: false
non_goals:
  - "docs/OPERATIONS.md, docs/QUICKSTART.md and the CLI help: each already states the five items, and README.md links them"
  - "the README.md opening, How it works and Status: `tests/surface/readme.test.ts` pins them whole, and `dry-run` is still the default after a plain `aidlc init`"
  - "the Install sentence `aidlc runs from its own checkout against a separate target repository`: it introduces the install block that follows, and the R1 link gives the package install"
  - "naming the other commands of `aidlc --help`: issue 1055 lists four"
  - "a new test that pins the added sentences: no program reads that text, so the reviewer checks it against the diff"
doc_sync: README.md
hygiene: "From issue 1055. Prototype on f9c06f22 in a scratch worktree (_local/issue-cards-2026-12-13/1055/proto.diff): 15 added lines and 0 deleted outside the card file, 14 in README.md and 1 in the fragment; the DoD passed (dod.txt there). Budget 30 leaves room for one review repair. The added text avoids each excerpt of the T0-README-PLAIN Removed list (`and writes nothing` among them), the text `so no guard runs` and any line that starts with a guard table cell, since readme.test.ts reads them. README.md prose pins from `node scripts/prose-pins.ts` at f9c06f22: readme.test.ts, prose.test.ts, removed-surface.test.ts, release-version.test.ts, unattended.test.ts, verifier.test.ts, notebook-edit-guards.test.ts, build-atomic.test.ts and github-ship.test.ts; the other rows name README.md as a path fixture only. Lessons checked (docs/LESSONS.md, newest on 2026-12-12): T0-CLEANUP-LONG-PATHS, so each requirement lists its statements; T1-TEXT-CLASSIFY-01, so each sentence keeps the conditions its source names."
---

# T0-README-SYNC

## Deliverable
README.md states the five features of issue 1055, each in a few sentences with a link to the guide that gives the detail.

## Why
README.md last changed on 2026-12-07 (1b382426, PR 874). Later cards added `aidlc init --profile` and docs/QUICKSTART.md (T1-INIT-PROFILE). They also added the owner-only deny rules (T0-AUTHORIZE-OWNER-ONLY) and the ship CI WAIT (T0-SHIP-CI-WAIT-ON, T0-SHIP-CI-WAIT-EXTEND). `aidlc status`, `aidlc orch`, `aidlc goal extend` and `aidlc goal takeover` are in `aidlc --help` and not in README.md.

## Sources (base f9c06f22)
- R1: `src/cli/main.ts:443-444` (the two options); `templates/profiles/claude-github.json`; `src/scaffold/init.ts:168-170` (an existing file is skipped without `--force`) and :232 (`--ship-path` wins); docs/OPERATIONS.md:17 (Setup); docs/QUICKSTART.md:5-12 (the install is `npm i -D`).
- R3, R4: `aidlc --help`; docs/OPERATIONS.md:429 (`aidlc status`, Watching a goal), :433 (`goal extend`: the only way to move a deadline; the current projection), :346 and :350 (`goal takeover`: an expired lease, operations reconciled, no card lease), :1043 (`aidlc orch`: lanes, items, holds; the session starts each lane).
- R5: `src/scaffold/init.ts:452-478` (`mergeSettings` drops only the hooks under `--no-hooks` and merges the deny list); `templates/claude/settings.json:4-69` (the secret-file reads, the git rules, `* --no-verify*`, the owner-only rules); docs/OPERATIONS.md:15, :526 and :528 (the forms the rules miss).
- R6 to R8: `src/loop/card-ship-result.ts:388-392` (`ci-timeout`, class `unknown`, `resumeCi`, a PR, a candidate and an owner generation: WAIT with `ciWait`); `src/loop/card-ship.ts:207` (the resume, no push); `src/loop/card-runner.ts:770-778` (the three stops, the base read without one leading `origin/`); `src/core/card-machine.ts:107-112` (the deadline stop keeps `ciWait` and names `aidlc goal extend`); docs/OPERATIONS.md:917; T0-SHIP-CI-WAIT-EXTEND R1 to R3.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/removed-surface.test.ts tests/surface/release-version.test.ts tests/surface/unattended.test.ts tests/surface/verifier.test.ts tests/surface/notebook-edit-guards.test.ts tests/infra/build-atomic.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: arm 1 is the typecheck with `check:tree`, which runs readme.test.ts and prose.test.ts. Arm 2 is the README.md pins and the fragment test, all passing.

## PR summary

### What
README.md now names five features from issue 1055. Each one has a few sentences and a link to its guide.

### Why / Intent
README.md last changed on 2026-12-07, and later cards added features it did not name. Issue 1055 reports the gap. Edits to docs/OPERATIONS.md were not needed, because it already states each item.

### How / Behaviour
The change adds lines to README.md and deletes none. It adds text on `aidlc init --profile`, four commands, the init deny list and the CI WAIT of a `github` ship.

### System impact
No code changes, so callers and stored state do not change.
CLI/API/state compatibility: Not applicable: documentation only.
Performance and resource lifetime: Not applicable: documentation only.
Concurrency and locking: Not applicable: documentation only.

### Security
The text describes the existing deny list and does not change it.
Permissions and trust boundaries: Not applicable: no permission changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no secrets in the text.
Dependency changes: Not applicable: no package changes.

### Tests and review
No test changes. The README.md prose pins and the fragment test pass.
Failure cases: Not applicable: no code path changes.
Evidence and verification limits: The DoD passed with exit 0, 286 tests, on Windows 11 and Node 22. CI runs the full suite.

### Risk
Low, because only documentation changes.
Failure and detection: A wrong sentence misleads a reader. R3 checks each sentence against the code.
Rollback and state recovery: Revert the commit. No state remains.

### Ownership
Card T0-README-SYNC, goal g-20261213040748-bdb34b, issue 1055.

### Docs
README.md and changelog.d/T0-README-SYNC.md.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | README.md diff: Install, First goal (CI WAIT paragraph and More commands list), What aidlc init writes, Documentation | reviewer-verified (R3) |
| 2 | Each sentence checked against main d3d6ee45: init.ts, profiles, card-ship-result.ts, card-assess.ts ciWaitStop, card-machine.ts, OPERATIONS.md; the deny sentence names the git `--ext-diff`, `--textconv` and `--output` rules added since f9c06f22 | reviewer-verified (R3) |
| 3 | Links to QUICKSTART.md, Watching a goal, Deadline extensions, Sessions, Orchestrator (aidlc orch), Hooks, Ship gates (GitHub ship path) | reviewer-verified (R3) |
| 4 | `git diff --numstat origin/main -- README.md`: 14 added, 0 deleted | pass |
| 5 | DoD command | exit 0, 286 pass, 0 fail |
| 6 | changelog.d/T0-README-SYNC.md one line; changelog-fragments.test.ts | pass |

Guard sweep: not applicable, the card adds no guard (docs only, tdd false).

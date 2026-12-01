---
id: T0-CONTEXT-PACK-DOC
title: "docs/OPERATIONS.md states that on Windows one helper process reads every source of a context pack, under limits the sources share"
status: merged
branch: T0-CONTEXT-PACK-DOC
worktree: D:\wt\AIDLC\T0-CONTEXT-PACK-DOC
allow_paths:
  - docs/OPERATIONS.md
  - specs/tasks/T0-CONTEXT-PACK-DOC.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/core/ci-policy.test.ts tests/core/effort.test.ts tests/core/roles.test.ts tests/infra/base-sync.test.ts tests/infra/build-atomic.test.ts tests/infra/dod-shell.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/exec.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship.test.ts tests/infra/init.test.ts tests/infra/ops.test.ts tests/infra/ship.test.ts tests/infra/stray-processes.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/candidate-pins.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/lesson-dup.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/review-no-run.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/t1-plan.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/approver.test.ts tests/surface/bench.test.ts tests/surface/budget-doc.test.ts tests/surface/card-phase-doc.test.ts tests/surface/card.test.ts tests/surface/command-lines.test.ts tests/surface/config.test.ts tests/surface/coordinator-effort.test.ts tests/surface/doc-claims.test.ts tests/surface/edge-scope.test.ts tests/surface/frontmatter.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-no-package.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/mutant-gen.test.ts tests/surface/mutants.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/pre-review-limit-reset.test.ts tests/surface/pre-review.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/readme.test.ts tests/surface/review-bench-export.test.ts tests/surface/review-bench.test.ts tests/surface/reviewer-env.test.ts tests/surface/templates.test.ts tests/surface/unattended.test.ts tests/surface/verifier-binding.test.ts tests/surface/verifier.test.ts tests/scenarios/context-pack-one-process.test.ts tests/scenarios/context-pack.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In `docs/OPERATIONS.md`, in the paragraph that starts `Before reading, the opened file's path must still equal the validated path.` (line 121 at 38d647f9), the sentence that starts `Windows uses the native handle-path API` shall be replaced by four sentences, in this order. "On Windows, one system Windows PowerShell helper process reads every existing source of one pack." "For each source, that process checks the opened path through the native handle-path API and reads that same handle." "No helper process starts when no source exists." "Linux checks `/proc/self/fd` and reads that descriptor." The code they state: `src/loop/context-pack.ts:47-51` (one call given all paths, none for an empty list), `:39` with `:22-30` (each path through the handle check, in input order), `:137` (only the paths that resolved).
  - R2. In the same paragraph, the sentence "Windows source reads have a 60-second helper timeout for cold startup and a 16 MiB encoded-output limit." shall be replaced by "The Windows helper process has a 60-second timeout for cold startup and a 16 MiB encoded-output limit." and "All sources of one pack share both limits." The code: `src/loop/context-pack.ts:51` (`timeout: 60000` and `maxBuffer: 16 * 1024 * 1024` on the one call), `:58` (the `timeout` and `output limit` details).
  - R3. Every other sentence of the paragraph and every other line of the file shall stay as on main. They still hold: the opened-path check (`:22-30`, `:65-82`), no unchecked fallback (`:55-60`), the missing-source rule (`:124-128`, `:160`) and the failure details (`:56-59`).
acceptance:
  - 1. The paragraph holds the four R1 sentences in order and no longer holds `Windows uses the native handle-path API through system Windows PowerShell`, which on main does not say that one process reads all sources (reviewer-verified against the diff and `src/loop/context-pack.ts:39`, `:47-51`, `:137`). [R1] [dod arm 3]
  - 2. The paragraph holds the two R2 sentences and no longer holds `Windows source reads have a 60-second helper timeout`, which on main reads as a limit for each source (reviewer-verified against the diff and `src/loop/context-pack.ts:51`). [R2] [dod arm 3]
  - 3. The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md`, one hunk that replaces one line (121 at 38d647f9), and of `git diff origin/main...HEAD --stat`, which lists that file and this card file only. The hunk holds exactly the R1 and R2 replacements, and the rest of the line is as on main (reviewer-verified against the diff). [R1] [R2] [R3] [dod arm 3]
  - 4. These pass unchanged. The 80 test files that read `docs/OPERATIONS.md` (78 in the `node --test` list, `parse-guard` and `prose` in `check:tree`); none pins a sentence of the paragraph (sweep). `tests/scenarios/context-pack-one-process.test.ts`, which shows the R1 and R2 facts: one call with all existing paths and none with no source (`:55`, `:71`), argv and limits (`:73`). `tests/scenarios/context-pack.test.ts:176-193`, which shows the failure details. [R1] [R2] [R3] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes; its prose test reads this paragraph and this card. [dod arm 1] [dod arm 2]
depends_on: []
budget: 4
tdd: false
sweep: "Main 38d647f9. `git grep -l OPERATIONS -- tests` gives 85 files: 80 read `docs/OPERATIONS.md`, 5 only name it (`review-effort`, `claims`, `card-amend-continue`, `journal-lock-refusal`, and `card-impact` in a fixture string). `git grep -n -F` of each sentence of the paragraph in `tests/` finds no pin; `T1-CONTEXT-PACK-POSIX` and `without subprocess output` appear only in test titles of `context-pack.test.ts`. In `docs/` and `README.md`, line 121 is the only text on the Windows source read; `docs/OPERATIONS.md:906` (`loadContextPack` reads `docs/LESSONS-RETIRED.md` through its checked source read) stays true. `aidlc cards impact`: 12 todo cards list `docs/OPERATIONS.md`, none names the context pack or line 121."
forbid:
  - network
  - "any change under `src/`, `tests/`, `templates/` or `.claude/`"
non_goals:
  - "the order of the path checks (every check before any read, on every platform since PR 731): the paragraph states no order, so nothing in it is false"
  - "`docs/ARCHITECTURE.md:46`, which names the plan file and `docs/LESSONS.md` as the pack's sources and leaves out `docs/LESSONS-RETIRED.md` (T0-LESSON-ACTIVE-VIEW, not PR 731)"
  - "a changelog fragment: no behaviour changes (`changelog.d/README.md`: a card records its behaviour change)"
hygiene: "Docs only, no RED. Before the first R3, read each new sentence against `src/loop/context-pack.ts:22-63`, clause by clause. The DoD took 311 s on main 38d647f9 (Windows; `check:tree` 102 pass; the 80 files 2,196 pass, 0 fail, 17 skipped)."
doc_sync: docs/OPERATIONS.md
---

# T0-CONTEXT-PACK-DOC

## Deliverable
Issue 609, the deferred doc sync of T0-CONTEXT-PACK-ONE-PROCESS (PR 731, its `doc_sync` field). One line of `docs/OPERATIONS.md` changes. On Windows one helper process reads every source of a pack, and the sources share its timeout and output limit. No code and no test changes.

## PR summary

### What
One line of `docs/OPERATIONS.md` changes. It states that one Windows helper process reads every source of a context pack.

### Why / Intent
Issue 609 is the deferred doc sync of PR 731. The old text read as one helper and one limit for each source.

### How / Behaviour
The card replaces two sentences of the paragraph on checked source reads. No other text changes.

### System impact
None. No code, test or configuration changes.

### Security
No change. The text still states the opened-path check and the refusal of an unchecked read.

### Tests and review
The card DoD passes: typecheck, `check:tree`, and the 80 test files that read the file. R3 reviews the diff.

### Risk
Low. Documentation only.

### Ownership
The aidlc maintainers own `docs/OPERATIONS.md`.

### Docs
This change is the doc sync. No other document states the Windows source read.

## Attempt evidence

Attempt 1. Docs only (`tdd: false`), no RED. Guard sweep: the change adds no guard (no code).
Each new sentence was read against `src/loop/context-pack.ts:22-63` and `:137`: `readOpenedSources` makes one `execFileSync` call with all resolved paths, only when `resolved.length` is non-zero, with `timeout: 60000` and `maxBuffer: 16 * 1024 * 1024`; the helper runs `ContextFile.Read` (handle-path check, then read of the same handle) for each path in order.

| Item | Proof | Result |
|---|---|---|
| 1 | `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` below: the four R1 sentences in order; the old Windows sentence removed | pass |
| 2 | same hunk: the two R2 sentences; the old limit sentence removed | pass |
| 3 | hunk and `--stat` below: one hunk replaces line 121; stat lists this file and the card only | pass |
| 4 | DoD `node --test` of the 80 files (78 listed + `check:tree`): 2196 pass, 0 fail, 17 skipped | pass |
| 5 | DoD `npm run typecheck` clean; `npm run check:tree` 102 pass, 0 fail | pass |

DoD (exit 0), raw TAP summary lines, `check:tree` run then the `node --test` run:

```
# tests 102
# pass 102
# fail 0
# cancelled 0
# skipped 0
# duration_ms 3035.7322
# tests 2213
# pass 2196
# fail 0
# cancelled 0
# skipped 17
# duration_ms 278623.5036
exit 0
```

`git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md`:

```
diff --git a/docs/OPERATIONS.md b/docs/OPERATIONS.md
index 6b964e7f..5d0b3eac 100644
--- a/docs/OPERATIONS.md
+++ b/docs/OPERATIONS.md
@@ -121 +121 @@ Plan sources must be `.md` files under configured `plansDir` (default `plans/`)
-Before reading, the opened file's path must still equal the validated path. Native canonicalization expands Windows short names before comparison. Windows uses the native handle-path API through system Windows PowerShell and reads that same handle; Linux checks `/proc/self/fd` and reads that descriptor. On any other platform, macOS included, the reader opens the file without following a final link, requires that the validated path still resolves to itself, requires the device and inode of the opened descriptor to equal those of the path, and reads that descriptor (card T1-CONTEXT-PACK-POSIX). This prevents a concurrent directory-link swap from redirecting the read. Missing handle-path support, or a Windows helper failure refuse loading rather than falling back to an unchecked path read. Only a missing requested source is classified as missing; failures after resolution propagate. Windows source reads have a 60-second helper timeout for cold startup and a 16 MiB encoded-output limit. A path mismatch has a distinct error; helper failures report timeout, output limit, exit status or unavailability without subprocess output or source content.
+Before reading, the opened file's path must still equal the validated path. Native canonicalization expands Windows short names before comparison. On Windows, one system Windows PowerShell helper process reads every existing source of one pack. For each source, that process checks the opened path through the native handle-path API and reads that same handle. No helper process starts when no source exists. Linux checks `/proc/self/fd` and reads that descriptor. On any other platform, macOS included, the reader opens the file without following a final link, requires that the validated path still resolves to itself, requires the device and inode of the opened descriptor to equal those of the path, and reads that descriptor (card T1-CONTEXT-PACK-POSIX). This prevents a concurrent directory-link swap from redirecting the read. Missing handle-path support, or a Windows helper failure refuse loading rather than falling back to an unchecked path read. Only a missing requested source is classified as missing; failures after resolution propagate. The Windows helper process has a 60-second timeout for cold startup and a 16 MiB encoded-output limit. All sources of one pack share both limits. A path mismatch has a distinct error; helper failures report timeout, output limit, exit status or unavailability without subprocess output or source content.
```

`git diff origin/main...HEAD --stat` (after the card evidence commit):

```
 docs/OPERATIONS.md                 |  2 +-
 specs/tasks/T0-CONTEXT-PACK-DOC.md | 72 ++++++++++++++++++++++++++++++++++++++
 2 files changed, 73 insertions(+), 1 deletion(-)
```

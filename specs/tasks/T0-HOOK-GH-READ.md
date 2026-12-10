---
id: T0-HOOK-GH-READ
title: "The hook reads a bare `gh issue|pr|run list|view` and `gh pr checks|diff` as read-only in both dispatch passes, so `gh issue list --search \"<words>\"` passes the production gate whatever the words (issue 981)"
status: todo
branch: T0-HOOK-GH-READ
worktree: D:\wt\AIDLC\T0-HOOK-GH-READ
allow_paths:
  - src/hooks/index.ts
  - tests/surface/hook-gh-read.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-GH-READ.md
  - specs/tasks/T0-HOOK-GH-READ.md
dod_command: npm run typecheck && node --test tests/surface/hook-gh-read.test.ts tests/surface/hooks.test.ts tests/surface/command-lines.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/prod-gate-card-id.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE a command segment's first word is `gh` with no path and its next two words are `issue list`, `issue view`, `pr list`, `pr view`, `pr checks`, `pr diff`, `run list` or `run view`, both `isMutating` and `mainMutating` (`src/hooks/index.ts`) shall read the segment as read-only.
  - R2. R1 shall hold in the classic pass and in the second pass of `dispatchHook`, in `productionGate`, and for the Bash and PowerShell tools.
  - R3. Every other `gh` segment shall stay mutating in both classifications: another subcommand (`gh api` included), a word before the subcommand such as `-R`, a quoted subcommand word, and a `gh` named by a path.
  - R4. WHEN a segment of R1 is joined to another command by a line break or a lone `&`, the classic pass shall read the joined text as that read-only segment, and the second pass shall test the other command as on main.
  - R5. The comments of `mainMutating` and `productionGate` shall state that the gh reads of this card are the one exception to deciding as main did.
  - R6. A new paragraph of `docs/OPERATIONS.md`, after the paragraph that starts `Which Bash segments the guards read as read-only`, shall state (a) the subcommands of R1, (b) that both passes read them, as the one exception to deciding as before card T0-HOOK-CLASSIFIER-3, (c) that a deploy joined by a line break or a lone `&` is refused by the second pass and that a later first-pass guard can decide first, with the frozen-path example, and (d) that every other `gh` segment, `gh api` included, is tested as before.
  - R7. `changelog.d/T0-HOOK-GH-READ.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/hook-gh-read.test.ts`. For each of 8 command lines, one per subcommand of R1, each with a production phrase (`gh issue list --search "release to production"`, `gh pr checks deploy-prod-fix --watch`, `gh run list --workflow deploy-production.yml` and five more), `productionGate` with `DEFAULT_HOOK_CONFIG` and no approval, `runHook('production-gate', ..., { classic: true })` and `dispatchHook` each return exit 0, for the Bash and the PowerShell tool; `mutatingSegments` returns no segment. RED on main: exit 2 from all three. [R1] [R2] [dod arm 2]
  - 2. Same file. For each of 17 command lines the gate, its classic pass and `dispatchHook` each return exit 2, for both tools: `gh release create`, `gh workflow run`, `gh issue create`, `gh issue comment`, `gh pr merge`, `gh pr create`, `gh run rerun`, `gh api` (a GET, a quoted `"-X" DELETE`, an option cluster `-iX DELETE`, `-f`), `/usr/bin/gh issue list ...`, `C:\tools\gh.exe pr view ...`, `gh -R o/r issue list ...`, `gh "issue" list ...`, `gh issue list --search x && make deploy production` and `gh pr view 5; gh pr merge 5 ...`, each with a production phrase. Passes on main too. [R3] [dod arm 2]
  - 3. Same file. For `gh issue list --search x` joined to `make deploy production` by a line break and by a lone `&`, for both tools, the classic pass returns exit 0 and `dispatchHook` returns exit 2 with the gate's text. RED on main: the classic pass returns exit 2. [R4] [dod arm 2]
  - 4. Same file. With `frozenPaths` `['contracts/']`, `dispatchHook` on `gh issue list --search "release to production" > contracts/issues.txt` returns the `protect-paths` denial (`FROZEN: `). RED on main: the gate's exit 2 comes first. [R4] [dod arm 2]
  - 5. Every other test of the DoD files passes with no line changed, among them the pinned read-only paragraph and the invariants of T0-HOOK-CLASSIFIER-3 acceptance 5 to 7 (`tests/surface/hooks.test.ts`), the `production-gate` row pin (`tests/surface/command-lines.test.ts`) and T0-PROD-GATE-CARD-ID acceptance 2 (`gh workflow run deploy-live.yml` refused). [R3] [dod arm 2]
  - 6. Reviewer-verified against the diff. The comments make the statement of R5, the new paragraph makes statements (a) to (d) of R6, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6] [R7]
  - 7. The typecheck and `npm run check:tree` pass. [R1] [dod arm 1]
depends_on: []
budget: 135
tdd: true
diagnosis:
  root_cause: "`isMutating` (`src/hooks/index.ts:406-411`) and `mainMutating` (`:432-437`) read a segment as read-only only when its first word is on `READ_ONLY_TOOLS` or is `git` with a subcommand of `READ_ONLY_GIT`. `gh` is on neither list, so every `gh` segment is tested with the production patterns. `gh issue list --search \"release to production\"` matches the first default pattern (`release` ... `production`) and is refused with \"Production deploys need a named release authorization\". The classic pass of `dispatchHook` (`src/hooks/entry.ts:94`) uses `mainMutating`, so both functions need the rule."
  same_class: "Other read-only CLIs are not on the lists either (`npm view`, `curl` with GET); they are out of scope. A command substitution inside a read-only segment (`echo $(...)`) is not read for any read-only command on main; this card adds no new case of it beyond the listed gh reads. Issue 959's first complaint, a production word inside a card id, was fixed by T0-PROD-GATE-CARD-ID (PR 980). Under a config that cannot be used, a command that is not a doctor command is denied by the config check after the legacy decision, so a `gh` read stays refused there."
sweep: "Main 45d0704b. `git grep -n -E 'READ_ONLY_TOOLS|READ_ONLY_GIT|mainMutating|isMutating'` gives src/hooks/index.ts:343, :344, :406-411 (`isMutating`), :432-437 (`mainMutating`) and :454 (the first-pass segments of `productionGate`); the test oracle tests/surface/hooks.test.ts:1128-1144 copies main's lists and holds no `gh` row. Guard order for a shell tool (`src/hooks/entry.ts:46`): production-gate, protect-paths, secrets-guard in the classic pass; then stdin-script, protect-git and the second pass of production-gate and protect-paths. `git grep -n -E \"'gh (issue|pr|run|api)\"` in tests/surface and tests/scenarios: no hook row; tests/surface/prod-gate-card-id.test.ts:22 refuses `gh workflow run deploy-live.yml`, which stays refused. docs/OPERATIONS.md:510 states the read-only lists and is pinned whole by tests/surface/hooks.test.ts:1117, so the new text is a new paragraph. The hook of the drafting session refused shell commands whose heredocs held a production phrase. Main c6717f9c (T1-RUNNER-SPLIT-COMMON-PURE) changes none of these files."
forbid: [network, credentials]
non_goals:
  - "`gh api`, also with a GET: a quoted option, an option cluster or an expansion the hook does not read can make it send, so it stays mutating; issue 981 keeps this part open"
  - "other read-only gh subcommands (`gh search`, `gh issue status`, `gh pr status`, `gh repo view`, `gh release view|list`): tested as on main"
  - "gh global options before the subcommand (`gh -R o/r issue list`): tested as on main; no option is read"
  - "quote-aware splitting and command substitutions inside a read-only segment: as on main for every read-only command"
  - "other CLIs that only read (`npm view`, `curl`): unchanged"
  - "`protect-paths`, `protect-git`, `stdin-script`, `secrets-guard` and the production patterns: unchanged"
hygiene: "Issue 981, follow-up of issue 959. Codex round 1 asked to drop or harden the `gh api` rule; it is dropped (non_goals). Prototype on a scratch worktree at 45d0704b, `git diff --numstat`: src/hooks/index.ts 20 added, 4 deleted; new test 84 lines; docs/OPERATIONS.md 2 added; fragment 1: 111 lines; budget 135 adds 22% and stays within 150. Mutants the prototype tests catch, each applied alone and restored: no `gh` rule in `isMutating` (acceptance 1), no `gh` rule in `mainMutating` (acceptance 1, 3, 4), the classic rule without the path check (acceptance 2), `workflow run` listed (acceptance 2), a `gh api` call listed (acceptance 2), quotes stripped from the subcommand word (acceptance 2)."
---

# T0-HOOK-GH-READ

Issue: 981

## Deliverable
The production gate reads a bare `gh issue list|view`, `gh pr list|view|checks|diff` and `gh run list|view` as read-only, in both dispatch passes; every other `gh` segment, `gh api` included, is tested as on main.

## Context
A session searches issues with `gh issue list --search "<words>"`. When the words hold a deploy verb and a production word, the PreToolUse hook refuses the command as a production deploy. The hook reads a segment as read-only only by its first word, plus the subcommand for `git`. This card adds a fixed list of `gh` subcommands that have no option that writes. The dispatch decides in two passes, and the classic pass uses the classification before card T0-HOOK-CLASSIFIER-3, so both classifications get the rule. That makes the listed reads the one exception to "the first pass decides as main did": a deploy joined to such a read by a line break or a lone `&` is refused in the second pass, and a later first-pass guard can now decide first.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/hook-gh-read.test.ts tests/surface/hooks.test.ts tests/surface/command-lines.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/prod-gate-card-id.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 45d0704b | exit 1; tests 4, pass 1, fail 3 (acceptance 1, 3, 4) |
| Prototype test with the prototype change | exit 0; tests 4, pass 4 |
| Prototype, `npm run typecheck` | exit 0; check:tree 459 pass, 0 fail |
| Prototype, the DoD test files | exit 0; tests 305, pass 300, fail 0, skipped 5 |
| Prototype diff | `_local/issue-cards-2026-12-10/proto-981.diff` |

## Attempt evidence
| Check | Result |
|---|---|
| RED, commit 1bace2eb on base c82468bf, `node --test tests/surface/hook-gh-read.test.ts` | exit 1; tests 5, pass 2, fail 3 (acceptance 1, 3, 4: exit 2 where 0 was expected) |
| DoD on the candidate | exit 0; typecheck and check:tree 459 pass, 0 fail; DoD test files 306 tests, 301 pass, 0 fail, 5 skipped |
| Deviation from the prototype | `ghReads` compares the two words as written, with no lower-casing: gh subcommands are case-sensitive, so `gh PR list` stays tested as on main (R3 row) |
| Added rows beyond acceptance 2 (R3 test) | `gh issue edit`, `gh pr close`, `gh run cancel`, `gh release view`, `gh workflow view`, `gh search issues`, `gh PR list`, `gh issue LIST`, `ghx issue list`, `hub issue list`, `make deploy production`: all refused in the three decisions for both tools; `mutatingSegments` keeps every row of acceptance 2 and of this list |
| Guard sweep: no `gh` rule in `isMutating` | fail: acceptance 1 |
| Guard sweep: no `gh` rule in `mainMutating` | fail: acceptance 1, 3, 4 |
| Guard sweep: `mainMutating` without `!qualified` | fail: acceptance 2 |
| Guard sweep: the `isMutating` `gh` rule moved before the path check | fail: R3 test (`mutatingSegments` of `/usr/bin/gh issue list ...`) |
| Guard sweep: each of the 8 subcommands removed from `READ_ONLY_GH`, one at a time | each fails acceptance 1 (`issue list` also 3 and 4) |
| Guard sweep: `workflow run`, a `gh api` call, `issue edit`, `release view` or `search issues` added to `READ_ONLY_GH`, one at a time | each fails acceptance 2 or the R3 test |
| Guard sweep: `ghReads` reads the noun only, or the verb only | each fails acceptance 2 and the R3 test |
| Guard sweep: `ghReads` lower-cases the words | fail: R3 test (`gh PR list`, `gh issue LIST`) |
| Guard sweep: `ghReads` strips quotes | fail: acceptance 2 (`gh "issue" list`) |
| Guard sweep: `ghReads` skips `-R o/r` before the subcommand | fail: acceptance 2 and the R3 test |
| Guard sweep: `name.startsWith('gh')` (or `hub`) in `isMutating`, or `startsWith('gh')` in `mainMutating` | each fails the R3 test (`ghx issue list`, `hub issue list`) |

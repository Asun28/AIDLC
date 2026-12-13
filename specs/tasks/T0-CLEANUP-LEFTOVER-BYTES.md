---
id: T0-CLEANUP-LEFTOVER-BYTES
title: "GitProbe.leftoverFindings keeps the bytes of git output, and refuses a filter driver or named hook it cannot disable (issue 1070)"
status: todo
branch: T0-CLEANUP-LEFTOVER-BYTES
allow_paths:
  - src/probes/git.ts
  - src/probes/exec.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - tests/infra/exec.test.ts
  - changelog.d/T0-CLEANUP-LEFTOVER-BYTES.md
  - specs/tasks/T0-CLEANUP-LEFTOVER-BYTES.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/infra/exec.test.ts tests/infra/git.test.ts tests/scenarios/card-runner-host.test.ts tests/surface/review-bench-export.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitProbe.leftoverFindings` shall write each committed `.gitignore` rule into `<index>.exclude` with the bytes of the blob and of its directory name, rewritten as before.
  - R2. The method shall return `S <path>` for each gitlink of the tip whose path, read by its bytes, exists in `dir`, a path that is not UTF-8 included.
  - R3. When a tracked file is missing from `dir`, the method shall mark it skip-worktree by the bytes of its path and return no finding for it, a path that is not UTF-8 included.
  - R4. If the git configuration has a `filter.<driver>.clean`, `.smudge` or `.process` key whose driver name decodes from UTF-8 with U+FFFD, then the method shall throw an `Error` that names the driver before it runs `read-tree`.
  - R5. While its runner passes the `env` option on, if the git configuration has a `hook.<name>.event` key that decodes from UTF-8 with U+FFFD, then `noHookOptions` shall throw an `Error` that names the key.
  - R6. The method shall return each finding as its bytes decoded as UTF-8.
  - R7. When `encoding` is `latin1`, `runSync` without `killTree` shall decode stdout and encode `input` one character per byte, and decode stderr as UTF-8.
  - R8. `changelog.d/T0-CLEANUP-LEFTOVER-BYTES.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/card-close-cleanup.test.ts`, one new test per row, on the fixture `stopped` of T0-CLEANUP-LEFTOVER-FINDINGS. Each row also asserts that the entries of `dir`, read by name bytes, and the top of `.git` are unchanged. (a) A root rule with byte FF before `/build/`, a tracked `<U+FFFD>/keep` and an untracked `<U+FFFD>/build/out` give `?? <U+FFFD>/build/out`. (b) A gitlink `s<FF>` whose directory exists gives `S s<U+FFFD>`. (c) A tracked `f<FF>` missing from `dir` gives no finding. (d) A clean filter of the driver `<FF>`, which `.git/info/attributes` and `.git/config` name, throws the error of R4, and neither `.git/filtered` nor the index file exists. (e) A named hook `<FF>` of `post-index-change` throws the error of R5, and neither `.git/hooked` nor the index file exists. (guards f) A committed directory `<U+00E9><LF>` whose `.gitignore` holds `build/`, with `<U+00E9><LF>/x` and `<U+00E9><LF>/build/y`, gives `?? <U+00E9><LF>/x`. Rows (b) and (guards f) are skipped on Windows, where NTFS refuses the names. RED on 9f663fc3: (a) and (b) give `[]`; (c) throws the `GitProbeError` of `update-index`; (d) and (e) throw nothing. (guards f) passes on main and guards the dropped pathspec. [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. `tests/infra/exec.test.ts`, new test. `runSync` with `encoding: 'latin1'` passes the input bytes FE E9 to a node child, returns them and FF as stdout bytes, and returns `<U+00E9>` as stderr. RED on 9f663fc3: stdout bytes `fee9fd`. [R7] [dod arm 2]
  - 3. Existing tests. No existing line of a test file changes. Every existing test of the DoD files passes. Among them are rows (a) to (o) and the guard rows of T0-CLEANUP-LEFTOVER-FINDINGS, the test of T0-CLEANUP-LEFTOVER-PATHS, and the pins of the `noHookOptions` argv in `card-runner-host.test.ts` and `review-bench-export.test.ts`. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant of the hygiene field is applied alone, the named tests run on WSL Ubuntu and fail, and the file is restored before the full DoD. [R1] [R2] [R3] [R4] [R5] [R6] [R7]
  - 5. The changelog fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CLEANUP-LEFTOVER-PATHS]
budget: 134
tdd: true
diagnosis:
  root_cause: "`runSync` decodes all output as UTF-8 (`src/probes/exec.ts:195`), so `leftoverFindings` reads a byte that is not UTF-8 as U+FFFD. A rule, a gitlink path or an `update-index` input then names other bytes than git holds. R3 decision 5 of T0-CLEANUP-LEFTOVER-FINDINGS, F10 (`src/probes/git.ts:203`) and F11 (`:214`)."
  same_class: "Each git output the method reads. `cat-file blob` (R1). `ls-files --stage`: `.gitignore` directory names (R1) and gitlink paths (R2). `ls-files --deleted`, the `update-index --stdin` input (R3). `ls-files --others`: compared with the directory names by bytes. `ls-files --modified`: finding text only (R6). The `:(literal)<dir>` pathspec: an argument cannot carry a byte that is not UTF-8, so it goes; the `owner` filter already limits each listing (mutant N5 of T0-CLEANUP-LEFTOVER-FINDINGS). The filter driver names (R4) and the named hooks (R5): no argument can disable them, and in a UTF-8 locale `.*` of `--get-regexp` skips them, so both reads run with `LC_ALL=C`. `rev-parse` and `for-each-ref`: hex or emptiness. Stderr: text. The gitlink lookup leaves `lstatSync`: a gitlink that `ls-files --deleted` does not list exists, as git sees it from the work tree. `ls-files --deleted` skips a skip-worktree entry, but `read-tree` rebuilds the index on each call and sets no skip-worktree bit, sparse checkout on or off, a reused index file too (git 2.43.0 and 2.56.1, `sparse-check.txt`)."
sweep: "Base: main 9f663fc3 plus T0-CLEANUP-LEFTOVER-PATHS; main f7a1db77 changes none of the allow_paths. `ExecOptions` gains `encoding`; no other caller passes it, and `scriptedRunner` and the async runner ignore it. Every runner wrapper in `src/` passes `encoding` on; the bench export's runner replaces `env`, as below. `noHookOptions` is public (`tests/surface/public-surface.txt`); its read keeps its argv, so the pins in `tests/scenarios/card-runner-host.test.ts:112` and `tests/surface/review-bench-export.test.ts:490` hold. `pinCandidate` passes `env` on, so it refuses such a hook name too. The bench export's runner replaces `env` (`src/review/bench.ts:731`), so there R5 does not hold on Linux: a non-goal. `aidlc cards impact`, cards: T0-CLOSE-RUN-RECORDS and T1-REVIEW-POLICY-PIN (`src/probes/git.ts`, other functions); T0-CLOSE-RUN-RECORDS, T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE (this test file, each appending). None is ordered with this card; the second card to merge syncs its base by a merge. Test files that read the two src files as text (`layers`, `temp-checkout-once`, `removed-surface`, `convention-checks`, `loop-evidence-docs`, `run-driver`) pass on the prototype."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/ or a new project import on the CLI start path"
  - "a run of a hook or a clean, smudge or process filter that the method cannot disable"
non_goals:
  - "finding text that keeps bytes that are not UTF-8: each finding is decoded as UTF-8 (R6); the callers count findings and print the first three"
  - "a filter driver or hook name that holds a real U+FFFD: it is refused as a lossy name (R4, R5)"
  - "`encoding` for the async runner and the tree helper: no caller needs it there; the tree helper decodes as UTF-8"
  - "the bench export's runner replaces `env` (`src/review/bench.ts:731`), so on Linux in a UTF-8 locale git lists no `hook.<name>.event` key that is not UTF-8 there, and that hook stays on, as on main: follow-up issue \"review bench export: its git runner drops the caller's env, so noHookOptions misses a hook name that is not UTF-8 on Linux\" (issue 1074)"
  - "a runner that drops `encoding`: the method's doc names the need"
  - "a path git cannot lstat or read (a permission error): git's own listing decides, as it decides for untracked files"
hygiene: "Issue 1070, R3 decision 5 of T0-CLEANUP-LEFTOVER-FINDINGS (F10, F11), which the owner deferred on 2026-12-13. Split from issue 1071 (card T0-CLEANUP-LEFTOVER-PATHS) so each card keeps margin under 150. Prototype on main 9f663fc3 plus the T0-CLEANUP-LEFTOVER-PATHS prototype: 107 changed lines outside the card file (`src/probes/git.ts` 32, `src/probes/exec.ts` 10, the two test files 59 and 5, the fragment 1); budget 134, 125% of 107 rounded up. RED on 9f663fc3, Windows (git 2.56.1, Node 22) and WSL Ubuntu (git 2.43.0, Node 22.23.1): rows (a), (c), (d), (e) and item 2 fail on both; row (b) fails on Linux. The PATHS change touches no row: each passes absolute paths. Mutants, each alone on WSL Ubuntu, and the tests that fail (F = a test of T0-CLEANUP-LEFTOVER-FINDINGS): M1 the git steps decode as UTF-8: (c), (guards f), F (guards), F (guards n). M2 the exclude file is written as UTF-8: (guards f), F (guards n). M3 the BOM pattern is U+FEFF: F (guards). M4 gitlinks by `existsSync` from `dir`: (b). M4b gitlinks by `lstatSync` from `dir`, as merged: (b). M5 findings not decoded: (a), (b), (guards f), F (guards n). M6 the literal pathspec kept: (guards f). M7 the `update-index` input encoded as UTF-8: (c), (guards f). M8 no filter driver check: (d). M8b the filter refusal after a `read-tree`: (d). M9 the filter read without `LC_ALL=C`: (d). M10 no hook check: (e). M11 the hook read without `LC_ALL=C`: (e). M12 stderr left one byte per character: item 2. M13 `runSync` ignores `encoding`: item 2, (c), (guards f), F (guards), F (guards n). Lessons checked (docs/LESSONS.md): T0-DIRTY-SUCCESS-2 (run the test file on Linux before the first R3); T0-CLEANUP-LEFTOVER-FINDINGS (a method that re-implements git ignore handling meets new edge cases each R3 decision): `diagnosis.same_class` settles each git output the method reads. No CLI-start module is added."
doc_sync: changelog.d/T0-CLEANUP-LEFTOVER-BYTES.md (no loop behaviour changes, so neither docs/OPERATIONS.md nor docs/ARCHITECTURE.md)
---

# T0-CLEANUP-LEFTOVER-BYTES

Issue: 1070

## Deliverable
`GitProbe.leftoverFindings` gives the findings git gives when a committed rule or a path is not UTF-8.

## Context
Card T0-CLEANUP-LEFTOVER-FINDINGS merged with three deferred R3 findings. F10: a rule byte FF became U+FFFD and hid an untracked file. F11: a gitlink path byte FF was looked up as U+FFFD. Card T0-CLEANUP-LEFTOVER-PATHS repairs F12. Card T0-CLEANUP-LEFTOVER-REMOVE removes a folder with no finding, so a hidden finding can delete a file.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/infra/exec.test.ts tests/infra/git.test.ts tests/scenarios/card-runner-host.test.ts tests/surface/review-bench-export.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass and fail on main 9f663fc3; item 3 holds every existing test of the DoD files.

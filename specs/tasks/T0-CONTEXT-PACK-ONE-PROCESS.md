---
id: T0-CONTEXT-PACK-ONE-PROCESS
title: "On Windows one helper process reads every source of a context pack"
status: merged
branch: T0-CONTEXT-PACK-ONE-PROCESS
worktree: D:\wt\AIDLC\T0-CONTEXT-PACK-ONE-PROCESS
allow_paths:
  - src/loop/context-pack.ts
  - tests/scenarios/context-pack-one-process.test.ts
  - changelog.d/T0-CONTEXT-PACK-ONE-PROCESS.md
  - specs/tasks/T0-CONTEXT-PACK-ONE-PROCESS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/context-pack-one-process.test.ts tests/scenarios/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/core/context-pack.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/card-writer-lessons.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `loadContextPack` (`src/loop/context-pack.ts:106`) shall make every path check of `read` (`:112-124`) for the plan file, `docs/LESSONS.md` and `docs/LESSONS-RETIRED.md`, in that order, before it reads any source, then read the sources that exist through one call given all their resolved paths in that order. On win32 that call starts one `powershell.exe` (main starts one per source, `:47-58`), and none when no source exists. Its script reads the paths in input order, each under the opened-handle check of `:22-30` unchanged, prints one base64 line per source (an empty source gives an empty line), and exits 42 when any opened path changed, else 43 on any failure (`:39-43`).
  - R2. Each source shall keep main's text, handling and refusal. `planSection`, `lessons` (retired lines left out) and `missingSources` are as on main, in main's order: plan file or `plan_ref`, plan anchor, then `docs/LESSONS.md` (`tests/scenarios/context-pack.test.ts:52-57`, `:79`, `:82`). A missing source is not passed to the helper, and a missing `docs/LESSONS-RETIRED.md` is not listed. A source that resolves outside or elsewhere throws main's text (`src/loop/context-pack.ts:114`, `:115`, `:123`, `:124`); a swap after resolution throws `Opened context source path changed`. Other platforms keep `readOpenedSource` (`:59-74`) per source, unchanged.
  - R3. The one call shall keep main's argv and options (`:49-50`: `-NoProfile -NonInteractive -Command`, `windowsHide: true`, `timeout: 60000`, `maxBuffer: 16 * 1024 * 1024`, piped stdio) and the error mapping of `:53-56`; that buffer then bounds the encoded text of all sources together. A reply without exactly one line per source throws `Opened context source helper failed (unavailable)`.
  - R4. `changelog.d/T0-CONTEXT-PACK-ONE-PROCESS.md` shall state R1 and the shared buffer of R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/scenarios/context-pack-one-process.test.ts`, new. A spy on `childProcess.execFileSync` that calls the real one, restored in a `finally`. Sources `plans/plan.md` (whole file, CRLF, `é 日本語 😀`), `docs/LESSONS.md`, and a `docs/LESSONS-RETIRED.md` that retires one line and names `src/loop/x.ts`. Main's pack for all three, for an empty plan, for `docs/LESSONS.md` removed (`lessons` empty, `missingSources` `['docs/LESSONS.md']`) and for no source. On win32 the spy records 3 calls with the paths [all three], [all three], [plan, retired]; elsewhere 0. RED on main on win32 (8 calls). [R1] [R2] [dod arm 3]
  - 2. Same file, `process.platform` set to win32 and `execFileSync` replaced by a recorder answering one base64 line per path, both restored in a `finally`; runs on every OS. The input is the JSON array of the present resolved paths in R1 order (with `docs/LESSONS.md` removed, the plan and retired paths); argv and options as R3; a reply one line short and one a line long each throw exactly `Opened context source helper failed (unavailable)`. RED on main (one call per source). [R1] [R3] [dod arm 3]
  - 3. Same file. Plan and `docs/LESSONS.md` valid, `docs/LESSONS-RETIRED.md` a link to a folder in the repository: throws exactly `Error: Context lesson source resolves outside its allowed location`, with 0 helper calls and 0 `fs.openSync` calls on the three paths (a call-through spy). RED on main (the plan and `docs/LESSONS.md` read first). [R1] [R2] [dod arm 3]
  - 4. Same file. The plan intact, `docs/` replaced after the last path check by a link to an outside folder that holds both lesson files: throws exactly `Error: Opened context source path changed`. Passes on main and after. [R2] [dod arm 3]
  - 5. The other DoD test files pass unchanged (`git diff origin/main` of them empty), among them helper failures (`context-pack.test.ts:176-193`), parent swaps (`:195-226`), links (`:46-66`, `:140-157`, `lesson-retired.test.ts:70-85`) and run-card directives with `docs/LESSONS.md` present (`t0-flow.test.ts:2089`, `second-pass.test.ts:49`, `card-writer-lessons.test.ts:76`). [R2] [R3] [dod arm 3]
  - 6. Guard sweep in the attempt evidence, each mutant alone failing a DoD test: a helper start per source; the script's handle check for the first path only; `docs/LESSONS.md` listed missing at its path check; texts taken in order without the gaps of missing sources; the output trimmed before the split; a count check for a short reply only; no count check. [R1] [R2] [R3] [dod arm 3]
  - 7. The fragment states R4 (reviewer-verified) and `changelog-fragments.test.ts` passes. [R4] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main 8a25ff0d; the cited files are as at 816dce07. `git grep -n -E 'readOpenedSource|loadContextPack' -- src tests`: `context-pack.ts:46`, `:106`, `:125`; `controller.ts:468` (the run-card directive); `context-pack.test.ts`, `lesson-retired.test.ts`. Test files that project cards (`cards-projected` or `goalForCards`) and write a plan or lesson file first: `t0-flow.test.ts:2095`, `second-pass.test.ts:49`, `card-writer-lessons.test.ts:76`; `run-driver.test.ts:440` parses the pack. Other run-card tests write no source (`makeFixture` writes none) and start no helper."
forbid: [network, credentials, "a change of the C# handle check or of the non-Windows readers"]
non_goals:
  - "the inode check in place of the Windows handle check, and batching only the lesson files (issue 609 alternatives B and A)"
  - "the Windows directory rule of `:49` (issue 557 and its owner decision)"
  - "a record of the delivered lesson lines (issue 585)"
  - "fewer pack reads per `aidlc next` (`controller.ts:468`, audit item F23 in T0-REGISTRY-PER-CALL)"
  - "docs/OPERATIONS.md, owned by a running lane"
hygiene: "Issue 609, its Recommended fix; its figures (three starts 1,806 ms, one 584 ms) are not measured again here. Stated trades: with two faulty sources the first error can differ from main, since every path check now runs before the read; the 16 MiB buffer covers all sources together (about 12 MiB of text), where main allowed that per source. Budget: added plus deleted lines outside the card file. Prototype in the drafter's scratch folder (`git archive 816dce07`, Windows, Node 22.23.1): context-pack.ts +21 -9, the new test 113 lines, the fragment 1 line, 144 in all; acceptance 1 to 3 RED on main as stated, 4 passing on main; each acceptance 6 mutant failed a test; DoD exit 0 in 69 s. DoD on main 8a25ff0d without the new file: exit 0 in 67 s, check:tree 102 pass, 204 tests, 203 pass, 1 skipped (POSIX only)."
doc_sync: "deferred: docs/OPERATIONS.md:117, the Windows reader sentence (one helper process per pack, the limits shared), synced after its running lane merges"
---

# T0-CONTEXT-PACK-ONE-PROCESS

## Deliverable
Issue 609, its Recommended fix: one Windows helper process reads every source of a context pack, the script looping over the paths with main's handle check, per-source handling and bounds.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/context-pack-one-process.test.ts tests/scenarios/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/core/context-pack.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/card-writer-lessons.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
On Windows, `loadContextPack` starts one `powershell.exe` for all sources of a context pack. Main starts one helper for each source.

### Why / Intent
Issue 609 measured three helper starts at 1,806 ms and one start at 584 ms. Each run-card directive reads a pack, so the loop waits less.

### How / Behaviour
The loader makes every path check of the plan file and both lesson files first, in that order. Then one call reads the sources that exist. The helper script reads each path under the same opened-handle check and prints one base64 line for each source.

### System impact
Pack text, missing-source entries and their order do not change. The 16 MiB helper buffer now bounds all sources together, not each source. Other platforms keep their reader for each source.

### Security
A path check that fails now stops the load before the loader reads any source. A path swap after the check still throws `Opened context source path changed`. A reply without one line for each source fails closed.

### Tests and review
The new file `tests/scenarios/context-pack-one-process.test.ts` checks the call count, the paths and the bounds, and the line count check. A reply with an unterminated extra line also fails. It also checks a refusal before any read and a parent swap. The existing context pack tests pass with no change. R3 reviews the candidate.

### Risk
With two faulty sources, the first error can differ from main. All encoded sources must fit in 16 MiB together.

### Ownership
The aidlc loop owns `src/loop/context-pack.ts`. The owner decides on changes to the Windows handle check.

### Docs
The fragment `changelog.d/T0-CONTEXT-PACK-ONE-PROCESS.md` records the change. The `docs/OPERATIONS.md:117` sentence is synced later, as `doc_sync` states.

## Attempt evidence
Attempt 1, base f41f5adb, then origin/main 495a6087 merged at 624365bd (merge-based; T0-REVIEW-AREAS, no change to a DoD file or an allowed path).

RED commit 50c8a584 (the new test only, `src/` as on main): `node --test tests/scenarios/context-pack-one-process.test.ts` on Windows, exit 1:
```
# tests 4
# pass 1
# fail 3
# skipped 0
# duration_ms 6770.2875
```
Acceptance 1 fails on the helper paths (8 calls, one path each, where 3 calls are expected); acceptance 2 fails on the recorded paths (one call for each source); acceptance 3 fails on `[2, 0]` for `[helper calls, opens]` (the plan and `docs/LESSONS.md` read before the refusal); acceptance 4 passes, as the card states.

GREEN commit bc225daf. `git diff --numstat origin/main` at 624365bd (card file excluded, 144 lines in a budget of 150):
```
1	0	changelog.d/T0-CONTEXT-PACK-ONE-PROCESS.md
21	9	src/loop/context-pack.ts
113	0	tests/scenarios/context-pack-one-process.test.ts
```
`git diff --stat origin/main -- <the eight other DoD test files>`: empty.

DoD at bc225daf (the full `dod_command`), exit 0. typecheck clean; check:tree:
```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2787.423
```
The nine DoD test files together:
```
# tests 208
# suites 0
# pass 207
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 65464.5216
```
The skipped test is `T1-CONTEXT-PACK-POSIX acceptance 5 ... # SKIP needs a POSIX host`, as on main.

After the merge, at 624365bd: typecheck clean, exit 0; check:tree:
```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 2661.0783
```
Per file, each run alone, all exit 0:
```
== tests/scenarios/context-pack-one-process.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 2670.9643
== tests/scenarios/context-pack.test.ts
# tests 17
# pass 16
# fail 0
# skipped 1
# duration_ms 9000.3266
== tests/surface/lesson-retired.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 1707.4797
== tests/core/context-pack.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 264.0661
== tests/scenarios/run-driver.test.ts
# tests 38
# pass 38
# fail 0
# skipped 0
# duration_ms 10048.674
== tests/scenarios/t0-flow.test.ts
# tests 111
# pass 111
# fail 0
# skipped 0
# duration_ms 43408.7242
== tests/scenarios/second-pass.test.ts
# tests 18
# pass 18
# fail 0
# skipped 0
# duration_ms 59948.7637
== tests/scenarios/card-writer-lessons.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 2879.7726
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1109.3959
```

Guard sweep (acceptance 6 and the one guard more the change adds). Each mutant applied alone to `src/loop/context-pack.ts` at bc225daf, then `node --test tests/scenarios/context-pack-one-process.test.ts tests/scenarios/context-pack.test.ts tests/surface/lesson-retired.test.ts`, then the file restored (`git diff --stat` empty after). Raw output:
```
MUTANT a helper start per source: exit 1 | # tests 27 | # pass 24 | # fail 2
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
MUTANT the script handle check for the first path only: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 4 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 4: a parent swap of the later sources while the pl
MUTANT docs/LESSONS.md listed missing at its path check: exit 1 | # tests 27 | # pass 24 | # fail 2
  not ok 7 - missing plan files, anchors and lesson files are explicit and outside references are refu
  not ok 8 - plan section extraction ignores headings in fenced code and reports an empty missing anch
MUTANT texts taken in order without the gaps of missing sources: exit 1 | # tests 27 | # pass 22 | # fail 4
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
  not ok 16 - a case-insensitive filesystem accepts the same LESSONS file under its canonical casing
  not ok 25 - T0-LESSON-ACTIVE-VIEW acceptance 2: loadContextPack leaves out the retired lines and a m
MUTANT the output trimmed before the split: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
MUTANT a count check for a short reply only: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
MUTANT no count check: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
MUTANT a helper start when no source exists: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
```
The mutants: one `readOpenedSources([p])` call for each present path; the script reads paths after the first with `[IO.File]::ReadAllBytes` and no handle check; `docs/LESSONS.md` resolved as required (listed at its check) with the later entry removed; texts unpacked as `[...texts, '', '', '']`; `encoded.trim().split(...)`; `lines.length < resolved.length`; the count check removed; `&& resolved.length` removed from the win32 branch.

### Attempt 2 (repair of R3 decision 1, finding 1)
Finding: `[spec] [P2] 14 scope fidelity (class: helper-trailing-line-discard) @ src/loop/context-pack.ts:53`: `slice(0, -1)` dropped an extra unterminated base64 line, so three terminated lines and a fourth unterminated one returned a pack. Repair: the split output must end with an empty element (`lines.pop() !== ''` throws), then the count check runs.

RED commit 9f8d20ab (acceptance 2 gains the reply of three terminated lines plus an unterminated fourth line; `src/` as at attempt 1): `node --test tests/scenarios/context-pack-one-process.test.ts`, exit 1:
```
# tests 4
# pass 3
# fail 1
# skipped 0
# duration_ms 3661.7833
```
Failure: acceptance 2, `Missing expected exception: an unterminated extra line`.

Fix commit 1495137c. `git diff --numstat origin/main` (card file excluded, 148 lines in a budget of 150):
```
1	0	changelog.d/T0-CONTEXT-PACK-ONE-PROCESS.md
21	9	src/loop/context-pack.ts
117	0	tests/scenarios/context-pack-one-process.test.ts
```
DoD at 1495137c (the full `dod_command`), exit 0. typecheck clean; check:tree:
```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2607.8582
```
The nine DoD test files together:
```
# tests 208
# suites 0
# pass 207
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 61295.3172
```
Per file, each run alone, all exit 0:
```
== tests/scenarios/context-pack-one-process.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 2503.6287
== tests/scenarios/context-pack.test.ts
# tests 17
# pass 16
# fail 0
# skipped 1
# duration_ms 8676.1969
== tests/surface/lesson-retired.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 1645.9166
== tests/core/context-pack.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 262.5046
== tests/scenarios/run-driver.test.ts
# tests 38
# pass 38
# fail 0
# skipped 0
# duration_ms 9987.3699
== tests/scenarios/t0-flow.test.ts
# tests 111
# pass 111
# fail 0
# skipped 0
# duration_ms 41796.2108
== tests/scenarios/second-pass.test.ts
# tests 18
# pass 18
# fail 0
# skipped 0
# duration_ms 56824.1487
== tests/scenarios/card-writer-lessons.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 2946.549
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1099.3331
```
Guard sweep at 1495137c, same three files, each mutant alone, file restored after (`git diff --stat` empty). Raw output:
```
MUTANT a helper start per source: exit 1 | # tests 27 | # pass 24 | # fail 2
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
MUTANT the script handle check for the first path only: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 4 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 4: a parent swap of the later sources while the pl
MUTANT docs/LESSONS.md listed missing at its path check: exit 1 | # tests 27 | # pass 24 | # fail 2
  not ok 7 - missing plan files, anchors and lesson files are explicit and outside references are refu
  not ok 8 - plan section extraction ignores headings in fenced code and reports an empty missing anch
MUTANT texts taken in order without the gaps of missing sources: exit 1 | # tests 27 | # pass 22 | # fail 4
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
  not ok 16 - a case-insensitive filesystem accepts the same LESSONS file under its canonical casing
  not ok 25 - T0-LESSON-ACTIVE-VIEW acceptance 2: loadContextPack leaves out the retired lines and a m
MUTANT the output trimmed before the split: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
MUTANT a count check for a short reply only: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
MUTANT no count check: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
MUTANT a trailing element dropped unchecked: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 2 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources
MUTANT a helper start when no source exists: exit 1 | # tests 27 | # pass 25 | # fail 1
  not ok 1 - T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source a
```
Mutant forms at 1495137c: the trimmed output is `encoded.trim().split(/\r?\n/).concat('')`; no count check keeps only `lines.pop() !== ''`; the new guard loosened is `(lines.pop(), false) || ...` (the trailing element dropped without the check, as at attempt 1). The others are as at attempt 1.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `context-pack-one-process.test.ts` acceptance 1 (real helper on Windows: 3 calls, paths [all three], [all three], [plan, retired]) | pass; RED on main (8 calls) |
| 2 | `context-pack-one-process.test.ts` acceptance 2 (win32 recorder: input, argv, options, short and long reply, an unterminated extra line) | pass; RED on main; the unterminated line RED at 9f8d20ab |
| 3 | `context-pack-one-process.test.ts` acceptance 3 (junction to a repository folder: exact error, 0 helper calls, 0 opens) | pass; RED on main (`[2, 0]`) |
| 4 | `context-pack-one-process.test.ts` acceptance 4 (parent swap of `docs/`: exact error) | pass, as on main |
| 5 | the eight other DoD files, per-file output above; their `git diff origin/main` is empty | pass |
| 6 | guard sweep of attempt 2 above, 9 mutants, each failing at least one DoD test | pass |
| 7 | `changelog.d/T0-CONTEXT-PACK-ONE-PROCESS.md` states R1 and the shared buffer; `changelog-fragments.test.ts` 4/4 | pass (reviewer to verify the text) |
| 8 | typecheck clean; `npm run check:tree` 102/102 | pass |

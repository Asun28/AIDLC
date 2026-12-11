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

---
id: T0-HOOK-CWD-NODE24-WORDING
title: "T0-HOOK-CWD-NODE24-WORDING: the removed-directory hook tests compare stderr with the running Node's uv_cwd message"
status: merged
branch: T0-HOOK-CWD-NODE24-WORDING
allow_paths:
  - tests/surface/hook-cwd-fail-closed.test.ts
  - changelog.d/T0-HOOK-CWD-NODE24-WORDING.md
  - specs/tasks/T0-HOOK-CWD-NODE24-WORDING.md
dod_command: npm run typecheck && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. On POSIX, the test file shall read the message that `process.cwd()` throws in a new temporary directory the test process has entered and removed.
  - R2. The read of R1 shall run synchronously, at most once per process, with no other `process.cwd()` call between the change of directory and the read.
  - R3. After the read of R1, the test process shall return to the directory it started in, in a `finally`.
  - R4. The test file shall assert that the message of R1 starts with `ENOENT: ` and ends with `, uv_cwd`.
  - R5. The four tests in item 1 shall compare the whole `{ status, stdout, stderr }` with the object of main, with R1's message in place of `GONE`.
  - R6. Every other test of the file shall stay unchanged, including the in-process tests that inject `GONE`.
  - R7. The delivered diff shall change no file under `src/` or `bin/`.
  - R8. `changelog.d/T0-HOOK-CWD-NODE24-WORDING.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Linux, Node 24.22.3, the version of CI run 48041203908. The four tests are acceptance 3 `auto`, acceptance 3 `production-gate`, acceptance 5 `aidlc-hook.js` and acceptance 5 `verify-before-done`. They fail on main with the stderr of issue 919. After the change they pass. Every other runnable test passes on both. The two Windows-only tests stay skipped on both. Expected totals: main 21 pass, 4 fail, 2 skipped; after 25 pass, 2 skipped. The attempt evidence holds the host, the Node version, the command and the raw TAP of both runs. [R1] [R2] [R4] [R5]
  - 2. Linux, Node 22.23.5, the Node 22 of CI. After the change the file gives 25 pass and 2 skipped. The attempt evidence holds the host, the Node version, the command and the raw TAP. [R1] [R5] [R6]
  - 3. Windows, the DoD. The file passes, and the tests marked `posix` stay skipped as on main. [R6] [dod arm 2]
  - 4. Guard sweep on Linux Node 24.22.3, each edit alone in a disposable copy. M1: the block line of `src/hooks/entry.ts` writes `ENOENT: x, uv_cwd` in place of the message; acceptance 5 `aidlc-hook.js` fails. M2: the same in the block line of `src/cli/main.ts`; both acceptance 3 tests fail. M3: `bin/aidlc.js` writes `aidlc: ENOENT: x, uv_cwd` for every rejection; acceptance 5 `verify-before-done` fails. Each mutant keeps `ENOENT` and `uv_cwd`. The attempt evidence holds the host, the Node version, the command and the raw TAP per mutant. [R5]
  - 5. Reviewer-verified against the diff. Outside this card file, only the test file and the fragment change. The four tests compare the whole object, with no regular expression on stderr. The return of R3 is in a `finally`. [R2] [R3] [R6] [R7]
  - 6. `tests/surface/changelog-fragments.test.ts` passes. The reviewer verifies the line against the diff. [R8] [dod arm 2]
depends_on: []
budget: 45
tdd: true
sweep: "Reviewed at main 6661af15. The cited files are unchanged at aba5f175. tests/surface/hook-cwd-fail-closed.test.ts: `GONE` :14 is the Node 22 text. `inRemovedDirectory` :70-84 lets sh remove the directory, then exec node; `posix` :85. The four tests: :87-90, :92-95, :123-126, :128-131. The in-process tests inject `GONE` through a mock of `process.cwd` (:30-47, :151-177) and pass on Node 24. The hook passes Node's message through: src/cli/main.ts:2049-2050 and src/hooks/entry.ts:79-82 write the PreToolUse block line. bin/aidlc.js:30-33 writes `aidlc: <message>` for a Stop event. CI run 48041203908, job 147390679900, Node 24.22.3: `ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd`. The Node 22 job (22.23.5) and check-macos (22.23.5) of that run passed. Probe on 2026-12-09, WSL Ubuntu, official Linux builds checked against SHASUMS256.txt, plus nvm builds. The message read in process equals the message in the stderr of all four bin runs on Node 22.17.0, 22.23.5, 24.3.0 and 24.22.3. Node 24.3.0 still gives the Node 22 text. macOS was not probed. With the change the file gave 25 pass and 2 skipped on 24.22.3 and 22.23.5. On main, 24.22.3 failed exactly the four tests. M1, M2 and M3 of item 4 failed the named tests. Node caches the directory that `process.cwd()` returns until the next `process.chdir`, so a read between the change and the removal would hide the error (R2). The check (ubuntu-latest, 24) job runs on pushes only (.github/workflows/ci.yml:142-146), so a pull request runs the four tests on Node 22 only. Estimate (added plus deleted): test file 34, changelog 1; total 35."
forbid: [credentials, "network, except downloads of the official Node.js 24.22.3 and 22.23.5 Linux builds from nodejs.org and their SHASUMS256.txt files", a regular expression or substring match in place of the whole stderr]
non_goals:
  - "a fixed hook message that no Node version changes: the hook passes Node's message through by design (T0-HOOK-CWD-FAIL-CLOSED R1). The probe shows the test can read the same text in process."
  - "issue 920: the web-devtools allow-url row `xn--zz` on Node 24"
  - "running the Node 24 job on pull requests or making it required (issue 781)"
  - "the in-process tests that inject `GONE`: their text does not depend on the Node version"
hygiene: "From issue 919. Decision with evidence: a test-only change, and the four tests keep comparing the whole stderr. The lesson of T0-CI-NODE-24 (2026-12-08) proposes the exit status plus a stable part of the message. This card compares the whole message the running Node gives instead, and asserts its stable parts (R4). Item 4 shows why: each mutant keeps ENOENT and uv_cwd, so a check of the stable parts alone passes it. The posix tests skip on Windows, so items 1, 2 and 4 need a Linux host. For example, use WSL with the official builds in a scratch directory and TMPDIR on the Linux file system. Lessons: record the complete raw TAP of the RED items (T0-INTAKE-ROUTE-FACTS); every added and deleted line counts (T0-FOLLOWUP-SECRET-CHECK). No verify-card-run-writes file changes."
---

# T0-HOOK-CWD-NODE24-WORDING

## Deliverable
The four hook tests started in a removed directory pass on Node 22 and Node 24. They still compare the whole stderr, with the uv_cwd message that the running Node gives.

From issue 919.

## Context
Node 24.22.3 words the `process.cwd()` error of a removed directory differently from Node 22. The hook writes that message into its block line. The four tests compared it with the Node 22 text. The exit status was right on both versions. The test reads the message of the running Node in its own process. The Linux probes found the same message in both processes on the four Node versions of the sweep. macOS was not probed.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the file passes on Windows with the posix tests skipped; items 1 and 2 give the Linux proof.

## Budget
| Part | Lines |
|---|---|
| `tests/surface/hook-cwd-fail-closed.test.ts` | 34 |
| Changelog fragment | 1 |
| Margin | 10 |

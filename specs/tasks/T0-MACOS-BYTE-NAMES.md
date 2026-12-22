---
id: T0-MACOS-BYTE-NAMES
title: "The two byte-name tests of card-close-cleanup.test.ts run on every host, with U+FFFD in the name where byte FF is refused (issue 1461)"
status: todo
branch: T0-MACOS-BYTE-NAMES
worktree: D:\wt\AIDLC\T0-MACOS-BYTE-NAMES
allow_paths:
  - tests/scenarios/card-close-cleanup.test.ts
  - specs/tasks/T0-MACOS-BYTE-NAMES.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE a new temporary directory keeps a file name with byte FF, `T0-CLEANUP-LEFTOVER-BYTES acceptance 1(b)` (T1) and `T0-CLEANUP-LEFTOVER-REMOVE acceptance 2 (guards bytes)` (T2) shall use main's names and assertions.
  - R2. WHERE it changes that name or refuses it with `EILSEQ` or `ENOENT`, T1 shall assert that a gitlink `s<FF>` beside a directory `s<U+FFFD>` gives only `?? s<U+FFFD>/dirty.txt`.
  - R3. WHERE R2's condition holds, T2 shall make main's assertions with the link `l<U+FFFD>` and, beside `a.json`, only the `.review/` name `a<U+FFFD>`.
  - R4. IF the write of that name fails with another error, THEN the test file shall fail with that error.
  - R5. A new test shall assert that the directory keeps the name T1 and T2 use, and that on Linux it holds byte FF.
  - R6. The new test shall report the diagnostic `<process.platform>: the byte tests use a name as <hex>`, where `<hex>` is the bytes of the name read back from the directory.
  - R7. T1 and T2 shall skip on no host.
acceptance:
  - 1. tests/scenarios/card-close-cleanup.test.ts :: T0-MACOS-BYTE-NAMES acceptance 1. Its output holds `win32: the byte tests use a name as 6eefbfbd` on Windows, and `linux: ...6eff` in the Ubuntu job. [R5] [R6] [dod arm 2]
  - 2. Same file :: T1 and T2 pass, unskipped. Windows proves R2 and R3; CI `check (ubuntu-latest, 22)` proves R1. [R1] [R2] [R3] [R7] [dod arm 2]
  - 3. Attempt evidence, on Linux with the preload below: main fails only T1 and T2, with `EILSEQ`; the candidate passes the file and reports `darwin: the byte tests use a name as 6eefbfbd`; with `EIO` it fails. [R2] [R3] [R4] [R6]
  - 4. Attempt evidence, each mutant alone. An always-false probe fails item 1 on Linux; an always-true one fails T1 and T2 on Windows. A gitlink lookup by the decoded path fails T1, and no link scan fails T2, on both. [R1] [R2] [R3] [R5]
  - 5. Reviewer-verified against the diff: where the name is kept, T1 and T2 keep main's names and assertions; no other test changes. [R1]
depends_on: []
budget: 40
tdd: false
diagnosis:
  root_cause: "T1 and T2 create a name with byte FF, which APFS on the macOS runner refuses with EILSEQ. Main skips them by platform, on win32 only; the mount decides."
  same_class: "The job logs show no other failure."
forbid:
  - network
  - "a change under src/ or .github/"
non_goals:
  - "the win32 skips of the two rows with a line feed in a name"
doc_sync: none
---

# T0-MACOS-BYTE-NAMES

Issue: 1461

## Deliverable
The two tests that fail in every `check-macos` run pass there, with no skip.

## Decision
Each host has a true assertion, so nothing is skipped. A lookup by the decoded path finds `s<U+FFFD>` and fails R2. Where every name is valid Unicode, decoding loses no byte, so T2 loses only a case that cannot exist. Only tests change, so `tdd` is false; item 3 is the RED.

## Preload
A file outside the repository, loaded with `node --import`. In `node:fs`, `mkdirSync`, `writeFileSync` and `symlinkSync` throw the code for a new Buffer path that is not UTF-8. `process.platform` is `darwin`.

## After the merge
Only CI proves macOS: `check-macos` runs on pushes to main. In the push run of the merge commit, the job passes and logs the `darwin` line of item 3. The lane checks this and closes issue 1461 only then. It reports a failure on the issue.

## Attempt evidence
Linux: Node 22.23.1, WSL2 Ubuntu, one copy of the tree per run. "Preload" is the file of the Preload section.

| Item | Proof | Result |
|---|---|---|
| 1 | The whole test file on Windows (DoD) and on Linux | Pass. Windows reports `win32: the byte tests use a name as 6eefbfbd`; Linux reports `linux: the byte tests use a name as 6eff` |
| 2 | T1 and T2 in the same runs | Pass, not skipped. Linux: 111 pass, 0 fail, 0 skipped. CI `check (ubuntu-latest, 22)` repeats the Linux proof on the candidate |
| 3 | The whole test file on Linux with the preload | Main: 108 pass, 2 fail, T1 and T2 only, both `EILSEQ`. Candidate: 111 pass, `darwin: the byte tests use a name as 6eefbfbd`. Candidate with `EIO`: exit 1, the file fails with the `EIO` error |
| 4 | The byte-name tests with one mutant at a time | Each mutant fails as the item says; the guard table lists them |
| 5 | `git diff` of the test file | Where the name is kept, `byteName` gives main's names and each expected value is main's. Beyond T1 and T2 the diff adds only the probe, `byteName` and the new test |

Guard sweep:

| Guard | Loosened form | Failing test |
|---|---|---|
| The probe looks for byte FF | Always false | Item 1 on Linux |
| The same | Always true | Item 1, T1 and T2 on Windows and with the preload |
| The probe throws a code other than `EILSEQ` and `ENOENT` | It throws none | No test. The `EIO` run fails without the mutant and passes with it |
| T1 on a refused name | The gitlink lookup uses the decoded path (`existsSync`, then `lstatSync`) | T1 on Windows, Linux and with the preload |
| T2 on a refused name | No link scan | T2 on Windows, Linux and with the preload |

## PR summary

### What
Two byte-name tests of `card-close-cleanup.test.ts` now run on every host. Before, both failed on macOS and skipped on Windows. A new test reports the name form that the host keeps.

### Why / Intent
Every `check-macos` run fails on these two tests (issue 1461). APFS refuses a file name that holds byte FF. A skip on macOS was the option not taken, because each host has a true assertion.

### How / Behaviour
`KEEPS_FF` writes a name with byte FF to a temporary directory and reads the directory. `byteName` gives the FF name where the host keeps it, and U+FFFD elsewhere. An error other than `EILSEQ` or `ENOENT` fails the test file.

### System impact
Only a test file and its card change.
CLI/API/state compatibility: Not applicable: no source file changes.
Performance and resource lifetime: The file makes two more small temporary directories, which the existing `tmpDir` helper owns.
Concurrency and locking: Not applicable: each directory has a unique name and no lock is used.

### Security
The change adds no path that a user can reach.
Permissions and trust boundaries: Not applicable: only tests change.
Untrusted input: Not applicable: the tests write their own names.
Secrets and personal data: Not applicable: the diagnostic holds the platform and the bytes of a fixed name.
Dependency changes: Not applicable: no package changes.

### Tests and review
The gitlink test proves that a decoded path does not match a gitlink with byte FF. The link test proves that cleanup keeps a directory that holds a link. The new test fails if Linux loses byte FF.
Failure cases: A refused name, a changed name and an unexpected write error.
Evidence and verification limits: The DoD passes on Windows, and the test file passes on Linux. A preload simulated the macOS refusal. Not verified: real macOS, because `check-macos` runs only after the merge.

### Risk
Low: no shipped code changes.
Failure and detection: A wrong probe result fails the new test on Linux, or the two tests on other hosts.
Rollback and state recovery: Revert the commit. It leaves no state.

### Ownership
Card T0-MACOS-BYTE-NAMES, goal g-20261222201853-3698a9, issue 1461.

### Docs
Not applicable: no behaviour of the tool changes.

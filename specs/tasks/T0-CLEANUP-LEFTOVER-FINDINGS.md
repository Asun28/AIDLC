---
id: T0-CLEANUP-LEFTOVER-FINDINGS
title: "GitProbe.leftoverFindings reads a folder git already unregistered against the branch tip, with only the ignore rules committed there (issue 1044)"
status: merged
branch: T0-CLEANUP-LEFTOVER-FINDINGS
allow_paths:
  - src/probes/git.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - changelog.d/T0-CLEANUP-LEFTOVER-FINDINGS.md
  - specs/tasks/T0-CLEANUP-LEFTOVER-FINDINGS.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitProbe.leftoverFindings(mainRoot, dir, branch, index)` shall return the findings of R2, R3, R5 and R8 for the directory `dir` against the commit that `refs/heads/<branch>` names, or no finding.
  - R2. If no ref under `refs/remotes/origin/` contains that commit, then it shall return one finding that names the commit and the branch. A ref of another remote shall not count.
  - R3. It shall return `S <path>` for each gitlink of that commit whose path exists in `dir`, and `M <path>` for each changed tracked file.
  - R4. It shall read `dir` through the index file `index`, write only `index` and `<index>.exclude`, and change nothing in `dir`. A tracked file missing from `dir` shall be no finding. It shall run no clean, smudge or process filter that a `.gitattributes`, `info/attributes` or the git configuration names.
  - R5. It shall return `?? <path>` for each untracked file that no rule of a `.gitignore` committed at that commit ignores. Rules in `info/exclude`, in `core.excludesFile` or in an uncommitted `.gitignore` shall not count.
  - R6. If a git call fails, then it shall throw the `GitProbeError` of that call.
  - R7. `changelog.d/T0-CLEANUP-LEFTOVER-FINDINGS.md` shall hold one line in the form of `changelog.d/README.md`.
  - R8. It shall return `!! <path>` for each path those committed rules ignore, unless the path is a whole directory named `build`, `.gradle`, `.kotlin` or `.review`.
acceptance:
  - 1. `tests/scenarios/card-close-cleanup.test.ts`, one new test per row, on the fixture `stopped`. `stopped` makes the leftover of a stopped removal from the fixture `withOutput` of T0-CLEANUP-LONG-PATHS. Its `.git` file, root `.gitignore` and `app/.gitignore` are deleted, `git worktree prune` unregisters it, and `refs/remotes/origin/<card>` holds the tip. Rows. (a) No change gives no finding. (b) A changed tracked file. (c) An untracked file. (d) No ref under `refs/remotes/origin/` holds the tip. (e) A failing `read-tree` throws. (f) A file only `.git/info/exclude` names. (g) A file only `core.excludesFile` names. (h) An untracked `notes/.gitignore` with `*` and `notes/a.txt` give two findings. (i) `build/out.class` at the top, which only `app/.gitignore` names. (j) A repository with an untracked file at a gitlink of the tip gives `S sub`. (k) Only `refs/remotes/fork/<card>` holds the tip. (l) `elsewhere/.env`, which the committed rule `elsewhere/` ignores, gives `!! elsewhere/`. (m) A changed `app/Main.kt` with a clean filter that `.git/info/attributes` and the repository configuration name gives `M app/Main.kt`, and the filter's marker file does not exist. (n) A tip whose committed `app/.gitignore` holds `build/` and then a lone `!` gives no finding for `app/build/`. (o) Where the file system admits a line feed in a name, a tip with a committed directory `a<LF>` whose `.gitignore` holds `build/`, and `build/out` at the top, gives `?? build/out`; the row is skipped on Windows, where NTFS refuses the name. Each row also asserts that the entries, links and bytes of `dir` are unchanged. RED on the base: the method does not exist. Rows (m) to (o) also fail on candidate 064ec0d3. [R1] [R2] [R3] [R4] [R5] [R6] [R8] [dod arm 2]
  - 2. Existing tests. No existing line of a test file changes. Every existing test of both scenario files passes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [dod arm 2]
  - 3. Mutant sweep in the attempt evidence. Each mutant of the hygiene field, M14 to M16 included, is applied alone, the rows run, the named rows fail, and the file is restored before the full DoD. [R2] [R3] [R4] [R5] [R8]
  - 4. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CLEANUP-LONG-PATHS]
budget: 175
size_exception: "Owner, 2026-12-13 in session 462b5ede: the three fixes of R3 decision 2 and one regression row each need about 170 lines; budget 175."
tdd: true
diagnosis:
  root_cause: "After a removal that failed part way, git no longer lists the worktree and the folder stays; every retry refuses it with no reason (`src/loop/card-closure.ts:443`). The owner decided each of 7 MyInspection folders by hand with a throwaway index against `origin/<card>`. That check kept only `build/`, `.gradle/`, `.kotlin/` and `.review/` paths as disposable. This card gives that check to the code as a `GitProbe` method. T0-CLEANUP-LEFTOVER-CHECK reports its findings, and T0-CLEANUP-LEFTOVER-REMOVE removes a folder with none."
  same_class: "`git status` and `--exclude-standard` read `info/exclude` and `core.excludesFile`; `--exclude-per-directory=.gitignore` also reads a `.gitignore` the folder holds untracked. Each can hide a file that the committed rules do not ignore, so the method reads neither. `ls-files --modified` does not look inside a submodule, so a gitlink directory is a finding. A committed ignore rule alone does not make a file disposable: a rule for `.env` would let a secret go. So an ignored path is a finding unless it is a whole directory of the closed list."
sweep: "Base: main 70cbf7c2 (T0-CLEANUP-LONG-PATHS merged as PR 1057). `GitProbe` is public (`src/index.ts:34` exports `src/probes/git.ts`), so the method is a library change with a changelog line. No caller is added. `rootedRules` and `LEFTOVER_OUTPUT` are not exported, so `tests/surface/export-importers.test.ts` needs no importer. `aidlc cards impact T0-CLEANUP-LEFTOVER-FINDINGS --worktree`, cards: T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE come after this card by `depends_on`. T0-CLOSE-RUN-RECORDS (`src/probes/git.ts`, this test file) and T1-REVIEW-POLICY-PIN (`src/probes/git.ts`) are not ordered with this card; each changes other functions, and the second card to merge syncs its base by a merge. Test files: the three that read `src/probes/git.ts` as text or list `GitProbe` members (`tests/surface/layers.test.ts`, `tests/surface/temp-checkout-once.test.ts`, `tests/surface/removed-surface.test.ts`) pass on the sketch. The other files that import it call existing functions, and none of those changes."
forbid:
  - network
  - "`git status`, `--exclude-standard`, `--exclude-per-directory` or any other read of `info/exclude`, `core.excludesFile` or a `.gitignore` file in `dir`"
  - "an ignored path that is no finding outside a whole `build`, `.gradle`, `.kotlin` or `.review` directory"
  - "a write in `dir`, in the main checkout or in the repository's own index"
  - "a run of a clean, smudge or process filter"
  - "a change to an existing line of a test file"
  - "a new file under src/ or a new project import on the CLI start path"
non_goals:
  - "a caller of the method: cards T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE"
  - "a look inside a submodule: a gitlink directory that exists is a finding, an empty one included"
  - "a setting for the list of output directories: the list is a constant; a configuration key is a follow-up issue"
  - "a `node_modules` link: on Linux git lists it as untracked, and on Windows as a directory, ignored or untracked; each is a finding"
hygiene: "Issue 1044, issue 615 end state; owner chose the run on 2026-12-12; split on the orchestrator's instruction so no card needs a size exception. Codex round 2 (DISAGREE) on the draft that held this check: `--exclude-per-directory=.gitignore` read an untracked `.gitignore` (row h), and `ls-files` skipped submodule content (row j). The method writes the committed `.gitignore` rules into `<index>.exclude`, each nested pattern anchored at its directory, root first so deeper rules win, and reads them with `--exclude-from`. Codex round 3 (DISAGREE): a ref of any remote counted (now only `origin`, row k), and any ignored file counted as disposable output (now a closed list, row l). Sketch: main 70cbf7c2 plus 117 added and 1 deleted lines in 3 files outside the card file (src 50, tests 67, changelog 1; diff SHA-256 5b575b7f...d618); budget 148 = 125% of 118, rounded up. The rows fail on main: the method does not exist. Mutants, each alone, and the rows that fail: M1 untracked files dropped (c, f to i); M2 no skip-worktree marks (a to c, f to j, l); M3 no remote check (d, k); M4 `read-tree HEAD` in place of the tip (a to c, e to j, l); M5 `--exclude-per-directory=.gitignore`, the round 2 form (h); M6 `--exclude-standard` added (f, g, h); M7 nested rules not anchored (i); M8 gitlinks dropped (j); M9 changed tracked files dropped (b); M10 any remote counts, the round 3 form (k); M11 ignored paths dropped (l); M12 any ignored directory counts as output (l); M13 ignored files listed one by one (a to c, f to j, l). On Windows the sketch passes the typecheck and the three DoD files. Lessons checked (docs/LESSONS.md): T0-DIRTY-SUCCESS-2 (run the test file on Linux before the first R3). No CLI-start module is added: `src/probes/git.ts` is already loaded by `goal list`. Owner amendment of 2026-12-13 (session 462b5ede): R3 decision 2 on candidate 064ec0d3 blocked on three real findings. Clean and process filters run under `ls-files --modified`. A lone `!` re-includes a directory. A directory name with a line feed injects rules on Linux. The filter clause of R4 and rows (m) to (o) cover them, with budget 175 under a size exception. Mutants for the new rows: M14 filters run (m); M15 a lone `!` kept as a rule (n); M16 the raw directory name in the exclude file (o)."
doc_sync: changelog.d/T0-CLEANUP-LEFTOVER-FINDINGS.md (no loop behaviour changes, so neither docs/OPERATIONS.md nor docs/ARCHITECTURE.md)
---

# T0-CLEANUP-LEFTOVER-FINDINGS

Issue: 1044

## Deliverable
`GitProbe.leftoverFindings` lists why a folder that git no longer lists as a worktree is no copy of the branch tip. Only the ignore rules committed at the tip count, and only whole `build`, `.gradle`, `.kotlin` and `.review` directories are disposable.

## Context
A removal that stops on "Filename too long" leaves an unregistered folder. The owner checked 7 such folders by hand against `origin/<card>`. This card puts that check in `GitProbe`. Card T0-CLEANUP-LEFTOVER-CHECK names its findings in the cleanup refusal. Card T0-CLEANUP-LEFTOVER-REMOVE removes a folder with none.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes and fails on main 70cbf7c2; item 2 holds every existing test of both files.

## PR summary

### What
`GitProbe.leftoverFindings` lists why a folder that git no longer lists as a worktree differs from the branch tip. No command calls it yet.

### Why / Intent
Issue 1044: a removal that stops part way leaves a folder that every retry refuses with no reason. This method gives the reasons.

### How / Behaviour
The method reads the folder through a separate index file at the tip. It writes the committed `.gitignore` rules into one exclude file, each anchored at its directory. A directory name with a line feed gets its own listing, limited to it. It reads the line ends, byte order marks and NUL bytes of each file as git does. It returns `S`, `M`, `??` and `!!` findings. Whole `build`, `.gradle`, `.kotlin` and `.review` directories are disposable.

### System impact
The change adds one public library method and no caller. The CLI start path loads no new module.

### Security
The method runs no hook and no clean, smudge or process filter, and it fetches nothing. It writes only the index file and its exclude file. Rules outside the tip do not hide a file.

### Tests and review
`tests/scenarios/card-close-cleanup.test.ts` adds one test per row, (a) to (o), and three guard tests. Row (o) runs only on Linux. R3 decisions 1 to 4 blocked; this candidate repairs each.

### Risk
Low. The method has no caller yet. A committed directory name with a line feed costs one more `ls-files` listing for each such directory.

### Ownership
Card T0-CLEANUP-LEFTOVER-FINDINGS, issue 1044. Cards T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE add the callers.

### Docs
`changelog.d/T0-CLEANUP-LEFTOVER-FINDINGS.md` holds the line. The loop does not change, so the architecture and operations guides stay as they are.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/card-close-cleanup.test.ts`, `T0-CLEANUP-LEFTOVER-FINDINGS acceptance 1(a)` to `1(o)`, one test per row on `stopped`; each asserts `record(dir)` and the top of `.git` before and after. RED on 02fc9332 (base 8ea5a345 src): 12 fail, `leftoverFindings is not a function`. RED of rows (m) to (o) on 427d6de9 (src of 064ec0d3): (m) `.git/filtered` written, (n) `?? app/build/.../out.class`, (o) `[]` in place of `?? build/out` (Linux). RED of decision 4 on 31c7fca8 (src of e4932b26): (n) `?? bang/build/out` and `?? end/deep/build/x` in place of `?? cr/build/x` and `!! end/deep/`; (guards n) `?? esc/deep/x<U+2028>b/f` and `!! notes.txt` in place of `?? dcr/build/x`, `?? notes.txt`, `!! esc/deep/` and `!! esc/deep/x<U+2028>b/` | pass |
| 2 | `git diff origin/main...HEAD -U0 -- tests/` shows one import line and the appended block only. Both scenario files with the changelog test: 191 tests, 184 pass, 7 skipped (the 6 of main and row (o) on Windows) | pass; reviewer reads the diff |
| 3 | Mutants M14 to M16 on the repair of R3 decision 3, each alone, the file restored (SHA-256 6f0aae48... before and after; N2 rerun there, the others on b89eee4e...): M14 (m, guards); M15 (n); M16 (o, Linux). On the repair of R3 decision 2 (045e3984...): the same rows. Earlier sweep, each alone, the rows run, the file restored (SHA-256 1413e92a... before and after): M1 (c, f to i); M2 (a to c, f to j, l); M3 (d, k); M4 (a to c, e to j, l); M5 (h); M6 (f, g, h); M7 (i); M8 (j); M9 (b); M10 (k); M11 (l); M12 (l); M13 (a to c, f to j, l). Mutants E1 to E4 of the repair of R3 decision 4: see its guard sweep below. Each set equals the hygiene field. The guard row below also fails on M1, M2, M4, M7, M11, M12 and M13 | pass |
| 4 | `changelog.d/T0-CLEANUP-LEFTOVER-FINDINGS.md` holds one line; `changelog-fragments.test.ts` passes | pass |
| 5 | `npm run typecheck`, `check:tree` included: 466 pass, 0 fail (repair of R3 decision 2 included) | pass |

DoD on Windows (git 2.56.1, Node 22): exit 0; typecheck clean; `check:tree` 466 pass; DoD test files 187 tests, 181 pass, 0 fail, 6 skipped (045cc5b0). Repair of R3 decision 2: exit 0; `check:tree` 466 pass; DoD test files 190 tests, 183 pass, 0 fail, 7 skipped (row (o) on Windows and the 6 of main). Repair of R3 decision 3: the same counts. Repair of R3 decision 4 (ad592ef7): exit 0; `check:tree` 466 pass; DoD test files 191 tests, 184 pass, 0 fail, 7 skipped. The surface tests that read `src/probes/git.ts` (`parse-guard`, `layers`, `temp-checkout-once`, `removed-surface`, `task-ps1-argv`): 75 pass. The NUL cut is a `replace`: `tests/core/parse-guard.test.ts` admits no NUL `split` outside `nulList`. The filter variable is `LEFTOVER_NO_FILTER`: `tests/surface/task-ps1-argv.test.ts` admits no `AIDLC_` name outside `src/core/env-name.ts`.
Linux (lesson T0-DIRTY-SUCCESS-2): WSL Ubuntu, git 2.43.0, Node 22.23.1, the 13 `T0-CLEANUP-LEFTOVER-FINDINGS` tests of a5720831: 13 pass; the 14 of 045cc5b0: 14 pass; the 17 of the repair of R3 decision 2: 17 pass; the 17 of 85739f8e: 17 pass; the 18 of the repair of R3 decision 4: 18 pass. Windows: 17 pass, (o) skipped.

Guard sweep. The test `acceptance 1(guards)` commits nested rules at a new tip: `app/.gitignore` with a comment, a blank line, `*.log`, `!keep.log`, `/top.txt`, `rebuild/` and `build`; `app/-x/.gitignore` with `!a.log`; `app/[x]/.gitignore` with `y.txt`; and a gitlink `lib` that `dir` lacks. Each guard below, loosened alone, fails that test, and the rows named:
- G1 `p.endsWith('/')` dropped, so an ignored non-directory `build` counts as output: guard test.
- G2 no depth sort of the `.gitignore` files (`app/-x/` sorts before `app/.gitignore`): guard test.
- G3 comments and blank lines rewritten as rules: guard test.
- G4 `!` not kept in front of the anchored pattern: guard test.
- G5 a trailing slash counts as anchoring: guard test.
- G6 glob characters of the directory not escaped: guard test.
- G7 a leading slash not stripped: guard test.
- G8 a gitlink path missing from `dir` counts: guard test.
- G9 every tracked path counts as a gitlink: rows a to c, f to j, l and the guard test.
- G10 an output name matched as a substring of the path: guard test.
The guard test adds no requirement: it checks R3, R5 and R8 on nested rules, which rows (a) to (l) do not reach.

R3 decision 1 (codex) blocked on five findings; each is repaired on the next candidate.
- index-hooks-enabled: every git call of the method carries `noHookOptions` (`core.hooksPath=/dev/null` and each named hook off). A failed read of the named hooks throws its `GitProbeError`.
- split-index-side-write: every call carries `-c core.splitIndex=false`.
- ignore-trailing-space-anchoring: `rootedRules` drops the trailing spaces no backslash escapes before it decides the anchoring.
- ignore-file-bom-handling: `rootedRules` drops a leading UTF-8 BOM of each committed file.
- exception-converted-to-result: row (e) uses `assert.throws` and checks `GitProbeError`, its message and exit 128. The other rows compare arrays with `deepEqual`.
Class sweep in `allow_paths`. Writes: `GIT_NO_LAZY_FETCH=1` keeps a partial clone from fetching. Ignore parsing: a linked `.gitignore` (mode 120000) gives no rules, as git reads none. Fake tests: no other row catches an exception.
Each repair, loosened alone, fails `acceptance 1(guards)`: H1 hooks on; H2 split index allowed; H3 BOM kept; H4 trailing spaces kept; H5 linked `.gitignore` read; G3 comments and blank lines rewritten. H6, the named-hook read failure as a plain `Error`, fails `acceptance 1(guards e)`. The guard test now also sets a `post-index-change` hook, a named hook and `core.splitIndex`, and asserts the top of `.git` is unchanged apart from the index files.
R3 decision 2 (codex) on 064ec0d3 blocked on three findings; the owner amended the card on 7c0596cd, and this candidate repairs each.
- clean-filter-side-effects: `git config -z --name-only --get-regexp` lists each configured filter driver. Each call sets its `clean`, `smudge`, `process` and `required` empty through `--config-env`, which reads the last = as the end of the key. Git still applies its own end-of-line and encoding rules. Row (m).
- empty-negation-rewrite: `rootedRules` drops a `!` with no pattern; the trailing-space strip before it turns `!` and spaces into `!`. Row (n).
- ignore-base-newline-injection: under a directory with a line feed, `rootedRules` writes each line feed as `?` and keeps only negations. No path is ignored more than git ignores it. Row (o), which also commits `!.review/` and asserts `?? a<LF>/.review/x`.
Guard sweep of this repair, each loosened alone, the rows that fail:
- G11 `required` not cleared: guards. The guard test now sets a required process filter `proc` for `*.txt` in `.git/info/attributes`.
- G12 `process` not cleared: guards.
- G13 `clean` not cleared: equivalent: git takes the clean command only when no `process` is set, and the empty `process` is set for each driver.
- G14 `smudge` not cleared: equivalent: no call of the method writes the work tree, so git runs no smudge command.
- G15 negations under a line-feed directory dropped too: (o), Linux.
- G16 line feed kept raw with positives dropped: (o), Linux.
- G17 the config read misses `process` keys: guards.
R3 decision 3 (codex) on 04001aaa blocked on three findings; 85739f8e repairs each, RED on 3616197f.
- clean-filter-side-effects (re F6): the config read matches `^filter\..*\.`, so the empty driver name of `filter=` is found and set empty too. The guard test adds `*.kt filter=` and `filter..clean`.
- empty-negation-rewrite (re F7): `rootedRules` cuts each line at its first NUL with a `replace`, as git does, before the trailing-space strip and the empty check. Row (n) adds `!<NUL>x`, a `<NUL>` line and `app/docs/a.txt`, which gives `?? app/docs/a.txt`.
- lossy-newline-ignore-scope: positive rules under a line-feed directory stay. Each such directory gets its own `ls-files` listing with the pathspec `:(literal)<dir>`. That listing reads the rules of the directories without a line feed and of the directory and its parents. A path belongs to the listing of its deepest line-feed directory. In that listing `?` for the line feed matches only that directory. Row (o) adds `a<LF>/build/out` (no finding) and `ab/.review/x`. The second gives `!! ab/`: `--directory` lists an untracked directory that holds only ignored paths as one entry, as before this repair. The RED commit expected no finding there; the repair commit corrects that one assertion.
Guard sweep of this repair, each loosened alone, the rows that fail:
- N1 the config read needs a driver name of one character or more: guards.
- N2 no cut at NUL: (n).
- N3 every rule in every listing: (o), Linux.
- N4 no filter to the deepest line-feed directory: (o), Linux.
- N5 no pathspec: equivalent: N4's filter drops each path outside the listing's directory, so the pathspec only limits the walk.
- N6 a directory not within itself, so its own rules leave its listing: (o), Linux.
- N7 the first directory in place of the deepest: (o), Linux.
- G15 and G16 of decision 2 are gone with the code they loosened. G11, G12 and G17 still fail the guard test; G13 and G14 stay equivalent.
R3 decision 4 (codex) on e4932b26 blocked on one finding, a re-raise of F7 (empty-negation-rewrite); the owner admitted decision 5. RED on 31c7fca8.
- F7: git appends a line feed to a file with none at its end, then drops the CR before each line feed. `rootedRules` now splits at a CR at the end of the file too. Row (n) adds `bang/.gitignore` with `build/<LF>!<CR>`, `cr/.gitignore` with only `<CR>` and `end/.gitignore` with `build/<CR>`.
- Expected values: a scratch repository with the same `.gitignore` files in its work tree, listed with git 2.56.1 `ls-files --others [--ignored --directory] --exclude-per-directory=.gitignore`, gives the same untracked and ignored paths. Git lists `end/deep/` and `esc/deep/` as ignored directories too.
Class sweep in `rootedRules` and the exclude file, each a real difference from git, each repaired:
- A rule that ends in a CR (from `<CR><CR><LF>`, or `<CR>` and spaces) lost that CR when git read the exclude file. Each such rule now gets a second CR. Row (guards n): `dcr/.gitignore` with `build/<CR><CR><LF>`.
- Git skips a BOM only at the start of a file. A root file with two BOMs put its second BOM at the start of the exclude file. The exclude file now starts with a blank line. Row (guards n).
- A backslash before a line terminator other than a line feed (CR, U+2028, U+2029) stopped the trailing-space strip, so `x\<U+2028>b/ ` became anchored. The escape now takes any character. Row (guards n).
- No other form differs: a CR before the line feed was already dropped; a NUL cut, comments, blank lines and trailing spaces keep the forms of decisions 1 to 3; a rule never holds a line feed; a CR inside a directory name stays inside the rule.
Guard sweep of this repair, each loosened alone, the file restored (SHA-256 bae3c334... before and after), the rows that fail:
- E1 no split at a CR at the end of the file: (n).
- E1b a split at every CR: (guards n); (guards n) and (o) on Linux. Row (o) adds `m/.gitignore` with `a<CR>b` and the file `m/a<CR>b`, which gives `!! m/a<CR>b`.
- E2 the escape takes no line terminator: (guards n).
- E3 no second CR: (guards n).
- E3b every CR of a rule doubled: (o), Linux. NTFS refuses a CR in a name.
- E4 no blank first line: (guards n).
Not repaired: the method reads each blob as UTF-8 text, so a byte sequence that is not UTF-8 in a committed rule becomes U+FFFD. A file named with U+FFFD could then be ignored where git does not ignore it.
Budget: 168 lines outside the card file (src 78, tests 89, changelog 1), within 175.

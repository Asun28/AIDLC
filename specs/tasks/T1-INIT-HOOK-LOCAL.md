---
id: T1-INIT-HOOK-LOCAL
title: aidlc init writes an absolute dispatcher command to .claude/settings.local.json and adds that file to .gitignore, leaves no dispatcher in .claude/settings.json in that case, and moves an absolute command an earlier init wrote there
status: merged
branch: T1-INIT-HOOK-LOCAL
worktree: D:\wt\AIDLC\T1-INIT-HOOK-LOCAL
plan_ref: plans/install-portability.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - src/scaffold/init.ts
  - tests/surface/init-no-package.test.ts
  - tests/infra/init.test.ts
  - changelog.d/T1-INIT-HOOK-LOCAL.md
  - specs/tasks/T1-INIT-HOOK-LOCAL.md
dod_command: npm run typecheck && node --test tests/surface/init-no-package.test.ts tests/infra/init.test.ts tests/surface/readme.test.ts tests/surface/init-base-ci.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. WHEN `options.hooks` is not `false` and `resolveHookCommand(target, options.hookEntry)` (src/scaffold/init.ts:219) returns a command that matches `ABSOLUTE_DISPATCHER` (:206), `mergeSettings` (:285) shall settle the template's hook entries, carrying that command, in `<target>/.claude/settings.local.json` by the rules `settleDispatcher` applies to `.claude/settings.json` today (:265-283), creating the file as an object with the one key `hooks` when it is absent, keeping every other key of an existing file, and reporting `.claude/settings.local.json` in `created` or `merged`.
  - R2. In the case of R1, `.claude/settings.json` shall hold no command that `isDispatcherCommand` (:209) accepts; the rules are those of acceptance detail 1.
  - R3. WHEN `options.hooks` is not `false` and the resolved command does not match `ABSOLUTE_DISPATCHER`, `.claude/settings.json` shall be written as on main, and an existing `.claude/settings.local.json` that holds a dispatcher loses it by the removal rule of acceptance detail 1 and is reported in `merged`; an absent one is not created, and one with no dispatcher keeps its bytes and is not reported.
  - R4. WHEN a run settles the dispatcher in `.claude/settings.local.json` (R1), the entry `.claude/settings.local.json` shall join the entries of :180 for that run, after `.review/`, so it is appended to the target's `.gitignore` under the same header by the same rule (:181-186, a line that equals the entry once trimmed counts as present); in every other run the `.gitignore` handling is as on main.
  - R5. WHEN `options.hooks` is `false`, init shall neither read nor write `.claude/settings.local.json`, add no ignore entry for it, and treat `.claude/settings.json` as on main.
  - R6. `mergeSettings` shall read and parse both settings files before it writes either, and throw `.claude/settings.local.json is not a JSON object` for a local file whose text parses to anything but an object that is not an array (text that does not parse throws the parser's error, as an unparsable `.claude/settings.json` does at :299), so neither settings file is written by that run.
  - R7. With `options.dryRun`, init shall write neither settings file and no `.gitignore`, and report what a real run would report.
  - R8. A second init with the same options shall change no byte of `.claude/settings.json`, `.claude/settings.local.json` or `.gitignore`.
  - R10. WHEN a run settles the dispatcher in `.claude/settings.local.json` (R1), init shall write the `.gitignore` entry of R4 before it writes `.claude/settings.local.json`.
  - R11. Init shall write each settings file in place with one write of its whole text, as main writes `.claude/settings.json`, and create no other file beside it.
  - R9. The new changelog.d/T1-INIT-HOOK-LOCAL.md shall hold the entry of acceptance detail 4 followed by one line feed.
acceptance:
  - 1. `tests/surface/init-no-package.test.ts`, new test "T1-INIT-HOOK-LOCAL acceptance 1: with no package the dispatcher is written to settings.local.json for the three events, settings.json holds what --no-hooks writes, and the file is ignored". `initProject({ target, hookEntry })` into an empty directory; the local file deep-equals `{ hooks }` with the template's three entries carrying the absolute command; `.claude/settings.json` is byte-identical to the one `initProject({ target: other, hooks: false })` writes; `.gitignore` is the header of :184 and the four entries; `created` holds both settings files; `hookWiringReport(target)` is `ok` with the absolute command. Fails on main by assertion. [R1] [R2] [R4] [dod arm 2]
  - 2. Same file, new test "T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte". The fixture of acceptance detail 2; after the first init the three files are read, and after the second each is byte-identical. Fails on main by assertion. [R1] [R8] [dod arm 2]
  - 3. Same file, new test "T1-INIT-HOOK-LOCAL acceptance 3: a settings.json written by an earlier init with the absolute command loses it, and the local file gains it". The shared file is the template with each hook command replaced by `OTHER_PATH` (:17), which is what init wrote before this card on another machine; after init its `hooks` holds no event and the local file holds the three entries with `ABSOLUTE` (:14). Fails on main by assertion. [R1] [R2] [dod arm 2]
  - 4. Same file, new test "T1-INIT-HOOK-LOCAL acceptance 4: with a command that is not absolute the shared file is written as before and a local dispatcher is removed". Three rows (a local install, :91-95; a `package.json` holding the key `aidlc`, :82; no `hookEntry`, :106), each with an existing local file holding `ABSOLUTE` beside a foreign hook and a `permissions.allow` list: `commands(target)` is the row's command three times, the local file keeps the foreign hook and the list and holds no dispatcher, and `merged` names it. Two more rows: a local file with no dispatcher keeps its bytes and is not in `merged` or `created`, and with no local file none is created. Fails on main by assertion for the first three rows. [R3] [dod arm 2]
  - 5. Same file, new test "T1-INIT-HOOK-LOCAL acceptance 5: --no-hooks and --dry-run". With `hooks: false` and a `hookEntry`: an empty target gets no local file and no ignore line for it, and a target whose two settings files each hold `ABSOLUTE` keeps the `hooks` of both. With `dryRun: true` and a `hookEntry` into an empty directory: nothing is written and `created` holds both settings files and `merged` holds `.gitignore`. The `hooks: false` rows pass on main; the `dryRun` row fails on main by assertion. [R5] [R7] [dod arm 2]
  - 6. Same file, new test "T1-INIT-HOOK-LOCAL acceptance 6: a settings.local.json that is not a JSON object stops init before either settings file is written". Rows `{ not json`, `[]`, `null`, `5` and `"x"`; each throws (the four that parse with the message of R6), and `.claude/settings.json`, which held a foreign hook, is byte-identical afterwards. Fails on main by assertion (no throw). [R6] [dod arm 2]
  - 7. Same file, new test "T1-INIT-HOOK-LOCAL acceptance 7: the ignore entry is appended once and only when the local file is wired". A `.gitignore` that already holds the line (alone, with spaces around it, with CRLF line ends) gains no second one; one that holds `.claude/` only gains the line; a run whose command is not absolute adds none. Fails on main by assertion for the rows that expect the line. [R4] [dod arm 2]
  - 8. Same file, the assertions listed in acceptance detail 3 change as listed there, by the owner's decision of 2026-11-16; every other line of the tests that exist on main is unchanged, and the two "acceptance 2" tests (:130, :137) pass through the changed helper. The changed assertions fail on main. [R1] [R2] [dod arm 2]
  - 9. `tests/infra/init.test.ts`, test "T1-INIT-SURFACE acceptance 1: --no-hooks writes the file set of init, the deny list and no hooks entry" (:238; its name ends with a requirement tag of its own card, left out here): lines :243, :245, :247 and :249 change as acceptance detail 3 lists; no other line of the file changes. The changed assertions fail on main. [R2] [R5] [dod arm 2]
  - 10. tests/surface/readme.test.ts (its :60-69 compare the README path list with `initProject({ target })`, which passes no `hookEntry`), tests/surface/init-base-ci.test.ts, tests/surface/ps-guard-wire.test.ts, tests/surface/cli-cwd-paths.test.ts (its `init --dry-run` runs) and tests/surface/hook-wiring-local.test.ts pass with no line changed. They pass on main and with this card. [R3] [R7] [dod arm 2]
  - 12. Same file as acceptance 1, new test "T1-INIT-HOOK-LOCAL acceptance 12: the ignore entry is written before the local file, and no other file is left beside the settings files". A target whose existing `.claude/settings.local.json` holds a foreign hook and is read-only (mode 0o444, which also sets the read-only attribute on Windows) makes the local write fail: init throws, and `.gitignore` already holds the entry. The test restores the mode in a `finally` block. Code text (reviewer-verified against the diff): each settings file is written by one `writeFileSync` call of its whole text at its own path, and init creates, renames and removes no other file for it. After each run of acceptance 1 and 2, `.claude` lists no file that the run did not name in `created` or `merged`. Fails on main by assertion. [R10] [R11] [dod arm 2]
  - 11. changelog.d/T1-INIT-HOOK-LOCAL.md holds the entry of acceptance detail 4 followed by one line feed (reviewer-verified against the diff), and tests/surface/changelog-fragments.test.ts passes with the new file. [R9] [dod arm 2]
depends_on: [T1-HOOK-WIRING-LOCAL, T1-CHANGELOG-FRAGMENTS]
budget: 200
size_exception: "approved by Claude and Codex on accepting R5 of T0-CARD-SIZE-150; preserves this pre-existing budget during the limit change"
tdd: true
sweep: "On main at 35de54fe. `grep -rlE 'settings\\.json|settings\\.local' tests bench src` and `grep -rnE 'initProject\\(|.init.,' tests bench`. Code: src/scaffold/init.ts:140 (the one call of `mergeSettings`), :178-186 (the `.gitignore` entries), :206 (`ABSOLUTE_DISPATCHER`), :219-228 (`resolveHookCommand`: `node node_modules/aidlc/bin/aidlc-hook.js` with a local install, `node bin/aidlc-hook.js` or the npx form inside the aidlc package, the absolute form only with a `hookEntry` and no `aidlc` key in the target's package, else the npx form), :285-314 (`mergeSettings`); src/cli/main.ts:297-298 (the CLI always passes `hookEntry` when bin/aidlc-hook.js exists). Tests that pin the absolute command inside `.claude/settings.json`, all in tests/surface/init-no-package.test.ts: :65-70, :72-78, the helper `runWritten` :120-128 (used by :130 and :137), :147-155 (six tests), :163-180 (six rows and their test), :182-186. Tests that run the CLI `init` into a target with no package, so with the absolute command: tests/infra/init.test.ts:238-252 (compares the file set and `created` of a plain init with those of `--no-hooks`, and requires a `hooks` key in the plain `.claude/settings.json`; changed by acceptance 9), :254-267 (`notDeepEqual` of the hooks after a plain init: still holds), :269-273 (`--no-hooks` only); tests/surface/init-base-ci.test.ts:308-316 and tests/surface/cli-cwd-paths.test.ts:376, :495, :558 (`--dry-run`: they read `skipped`, one skip line or the exit code, and that nothing is written). Calls of `initProject` without `hookEntry`, which resolve to the npx form and write what they write on main: tests/infra/init.test.ts:28-101 and :148 (the `.gitignore` bytes of T0-INIT-REVIEW-IGNORE), tests/surface/init-base-ci.test.ts, tests/surface/ps-guard-wire.test.ts:100-120, tests/surface/readme.test.ts:63. tests/surface/init-no-package.test.ts:80-109 (the npx and relative forms) and :189-224 (`isDispatcherCommand`, `resolveHookCommand`) hold unchanged. Doc sentences that describe the old placement, each pinned and left to T1-INIT-HOOK-LOCAL-DOCS: README.md:95 (tests/surface/readme.test.ts:52), docs/OPERATIONS.md:15 (readme.test.ts:57) and :325 (init-no-package.test.ts:320). This repository's own `.claude/settings.json` uses `node bin/aidlc-hook.js` (the package is named aidlc), so tests/surface/mirror.test.ts is not affected."
forbid:
  - weakening, skipping or deleting a test to go green, or changing a line of an existing test other than the changes of acceptance 8 and 9
  - an absolute path, or any dispatcher command, written into `.claude/settings.json` in the case of R1
  - a change to `resolveHookCommand`, `isDispatcherCommand`, `ABSOLUTE_DISPATCHER`, `DISPATCHER_COMMANDS`, `stripLegacyHooks` or the template files
  - starting a process from src/scaffold/init.ts (:95-97 says why init starts none), so no `git check-ignore`
  - writing `permissions` or any key other than `hooks` into `.claude/settings.local.json`
  - a change to README.md, docs/OPERATIONS.md, src/probes/hook-wiring.ts or src/cli/main.ts
  - a new file under src, or a new dependency
  - the sequence of two hash signs and a space in the entry
non_goals:
  - "atomic replacement of a settings file (a temporary file and a rename): owner amendment of 2026-12-06 after R3 decisions 2 to 4 blocked on the temporary file; a run killed during a write can leave a partial file, as on main"
  - README.md and docs/OPERATIONS.md, which T1-INIT-HOOK-LOCAL-DOCS rewrites with their pinned sentences; until it merges those sentences describe the old placement
  - an ignore pattern other than the exact line (`.claude/`, a glob, a nested `.gitignore`, `.git/info/exclude`); init does not recognise it and appends the line, which is then redundant
  - a negation line after the entry (`!.claude/settings.local.json`); init does not read it and the file stays tracked
  - a `.claude/settings.local.json` that git already tracks; init rewrites it and does not untrack it
  - a local file whose `hooks` value is not an object of arrays of entries; the merge throws or misreads it as it does for `.claude/settings.json` on main, and nothing validates it
  - a `.claude/settings.json` that parses to something other than an object; as on main
  - per-guard hooks of release 0.1.0 in `.claude/settings.local.json`; `stripLegacyHooks` and `moveOffOldMatcher` are applied to `.claude/settings.json` only, and such a hook stays
  - the files init wrote before `mergeSettings` ran (the skills and agents of :138-139) when the local file is refused; they stay, as they do on main when `.claude/settings.json` does not parse
  - a teammate who never runs `aidlc init`; no dispatcher is wired on that machine and `aidlc doctor` prints `not wired`
  - whether Claude Code runs hook entries of `.claude/settings.local.json`; taken from the owner's reading of the Claude Code documentation on 2026-11-16, and acceptance 8 runs the written command as a process, not through Claude Code
hygiene: "Line numbers are from main at 35de54fe; read them again at PREPARE. This card reverses, by the owner's decision of 2026-11-16 (intent/install-portability.md, Constraints), a placement that plans/init-no-node.md accepted in its Risks (`The absolute path is per machine and .claude/settings.json is committed`) and that card T1-INIT-HOOK-PATH-2 tested; acceptance detail 3 is the complete list of the assertions that change for it, and a change to any other existing assertion needs a card amendment on main first. Tests first, in two commits: the first holds the new tests and the changed assertions and records them failing on main by assertion; the second changes init.ts. The budget is at the limit: write the new rows as tables and reuse `tempDir`, `targetWithSettings`, `targetWithPackage`, `hooksOf` and `commands` (:31-62), giving `hooksOf` and `commands` a file parameter. If the count passes 200 at PREPARE, stop and report before the first test. Revert table, each row a scratch change restored afterwards: the absolute command also written to the shared file (1, 3 and 8 red); the local file created with `permissions` (1 red); other keys of an existing local file dropped (2 red); the removal of R3 dropped (4 red); the ignore entry added on every run (7 red); the ignore entry not added (1 and 7 red); the parse of the local file moved after the write of the shared file (6 red); the local file written under `dryRun` (5 red); an event left as an empty list in the shared file (3 and 8 red). Run the changed test files on Linux as well as Windows before the first review, and `npm test` once."
---

# T1-INIT-HOOK-LOCAL

## Deliverable
`aidlc init` in a repository with no aidlc package writes its hook entries, whose command names the absolute path of the running CLI, to `.claude/settings.local.json`, adds that file to `.gitignore`, and leaves no dispatcher in the committed `.claude/settings.json`. A repository initialised before this card gets the absolute command moved on its next init.

## Why
Outside review of 2026-11-16, confirmed on main at 35de54fe: `resolveHookCommand` returns `node "<absolute path>/bin/aidlc-hook.js"` for a target with no aidlc package (src/scaffold/init.ts:223-226), and `mergeSettings` writes it into `.claude/settings.json`, which is committed. On another machine that path names nothing, the hook exits 1 and every guard is off. plans/init-no-node.md accepted this for personal use. Owner decision of 2026-11-16: the machine-specific command goes to `.claude/settings.local.json` and the committed file keeps no absolute path. Spec specs/install-portability.md R4 and R5.

The shared file gets no dispatcher at all in that case, not the npx form: `npx --no-install aidlc hook auto` exits 1 in a repository with no aidlc package (the reason card T1-INIT-HOOK-PATH-2 introduced the absolute form), and Claude Code would run it beside the local entry on every event.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/init-no-package.test.ts tests/infra/init.test.ts tests/surface/readme.test.ts tests/surface/init-base-ci.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: every acceptance test above passes. Arm 1 is the typecheck, arm 2 the test files.

## Acceptance detail

### 1. The shared file when the command is absolute, and the removal rule
A new `.claude/settings.json` is the template without its `hooks` key, the bytes `--no-hooks` writes on main (:288, :291-297).

An existing one gets the deny merge of :300-301 as on main. Its `hooks`, when it has the key, go through `stripLegacyHooks` and `moveOffOldMatcher` as on main; then the removal rule: every hook whose command `isDispatcherCommand` accepts is removed from every entry of every event, an entry left with no hook is dropped, and an event left with no entry is removed from `hooks`. A foreign hook keeps its entry and its place. A `hooks` object left with no event stays as `{}`; a file with no `hooks` key gets none.

R3 applies the same removal rule to the `hooks` of an existing `.claude/settings.local.json`.

### 2. The fixture of acceptance 2
`.claude/settings.local.json` holds `{ "permissions": { "allow": ["Bash(git *)"] }, "custom": 1, "hooks": { "PreToolUse": [{ "matcher": NEW_MATCHER, "hooks": [FOREIGN_A, { "type": "command", "command": OTHER_PATH }] }] } }` (the constants of :17-21). After init it holds the same `permissions` and `custom`, `PreToolUse` equal to one entry of `NEW_MATCHER` with `FOREIGN_A` and then the `ABSOLUTE` hook, and `Stop` and `UserPromptSubmit` each equal to the template's entry with `ABSOLUTE`.

### 3. The existing assertions that change
In tests/surface/init-no-package.test.ts:

- :68 and :76 (the two "acceptance 1" tests of :65 and :72): the three commands are read from `.claude/settings.local.json`, and each test also requires that `.claude/settings.json` has no `hooks` key.
- :124-125 (`runWritten`): the written command is read from `.claude/settings.local.json`.
- :151-154 (the six tests named `acceptance 4: <event> entry holding <spelling> and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte`): the event of `.claude/settings.json` equals one entry with `FOREIGN_A` and `FOREIGN_B`; the same event of the local file equals one entry of the same matcher with the `ABSOLUTE` hook; the second init changes no byte of either file.
- :164-169 (the `after` of the six `REPEATS` rows) and :175-178 (their test): the `PreToolUse` of `.claude/settings.json` is, in row order, one new-matcher entry with `FOREIGN_A` and `FOREIGN_B`; absent; one new-matcher entry with `FOREIGN_A`; one new-matcher entry with `FOREIGN_A`; one `Bash` entry with `FOREIGN_A`; absent. In every row the `PreToolUse` of the local file is one new-matcher entry with the `ABSOLUTE` hook, and the second init changes no byte of either file.
- :185 (`an absolute dispatcher comes off an old-matcher entry and a foreign hook stays`): the `PreToolUse` of `.claude/settings.json` is the old-matcher entry with `FOREIGN_A` alone, and that of the local file is one new-matcher entry with the `ABSOLUTE` hook.

In tests/infra/init.test.ts, test :238:

- :243 and :245: `created` and the file set of the plain init, each without `.claude/settings.local.json`, equal those of the `--no-hooks` init, and the plain init's `created` holds `.claude/settings.local.json`.
- :247: the `hooks` key with the three events is required of the plain target's `.claude/settings.local.json`, and `.claude/settings.json` of the plain target has no `hooks` key.
- :249: `.claude/settings.json` of the `--no-hooks` target deep-equals that of the plain target.

### 4. The entry
changelog.d/T1-INIT-HOOK-LOCAL.md (new), this one line and one line feed:

"- T1-INIT-HOOK-LOCAL (owner decision of 2026-11-16): on a repository with no aidlc package, `aidlc init` writes its hook entries, whose command names the absolute path of the CLI that ran it, to `.claude/settings.local.json` and adds that file to `.gitignore` when no line names it. `.claude/settings.json` then holds no aidlc dispatcher entry: a new file is the one `--no-hooks` writes, and an absolute command an earlier init wrote there is removed on the next init. When the command is not absolute (a local install, the aidlc repository itself, or the npx form) `.claude/settings.json` is written as before and a dispatcher left in `.claude/settings.local.json` is removed. A `.claude/settings.local.json` that is not a JSON object stops init before either settings file is written. Each person who works in a repository with no aidlc package runs `aidlc init` once; this replaces the placement of T1-INIT-HOOK-PATH, which put the absolute path into the committed file."

## Attempt evidence

Attempt 1 (goal g-20261206042721-0ee688, base c77bfc4f). The line numbers of the card are from 35de54fe. On c77bfc4f `src/scaffold/init.ts` moved: the `.gitignore` entries are at :198, `settleDispatcher` at :343 and `mergeSettings` at :363. In `tests/surface/init-no-package.test.ts` every cited line is one later (`OTHER_PATH` is at :18). `tests/infra/init.test.ts` :238-252 is unchanged.

Commits. RED: ea03c077 holds the new tests and the changed assertions. 402832be routes every settings read of the test through `readText`, which asserts that the file exists, so that a file main does not write fails an assertion and not a read (ea03c077 failed five tests on ENOENT). GREEN: the next commit changes `src/scaffold/init.ts` and adds `changelog.d/T1-INIT-HOOK-LOCAL.md`. After RED, three assertions joined the new tests for guards the revert table found uncaught: acceptance 2 requires `merged` to name the local file, acceptance 3 requires that a shared file with no `hooks` key gets none, and acceptance 5 requires that `--no-hooks` leaves a local file holding `[]` unread.

Helpers. `settingsFile`, `hooksOf` and `commands` take an optional file name; `targetWithSettings` takes an optional file name and creates `.claude` recursively. New helpers: `readText`, `bytes` (the two settings files and `.gitignore`) and `wiredHooks` (the template's three entries with a given command, written as a literal).

| Item | Proof | Result |
|---|---|---|
| 1 | test "T1-INIT-HOOK-LOCAL acceptance 1: ..." in `tests/surface/init-no-package.test.ts`; fails in RED on its assertion | pass |
| 2 | test "T1-INIT-HOOK-LOCAL acceptance 2: ..."; fails in RED on its assertion. Attempt 2 adds "a write that fails ..." (fails in RED 2) and "a link ..." (skipped on this host) | pass |
| 3 | test "T1-INIT-HOOK-LOCAL acceptance 3: ..."; fails in RED on its assertion; its `"hooks": null` row fails in RED 2 | pass |
| 4 | test "T1-INIT-HOOK-LOCAL acceptance 4: ..."; three rows of `NOT_ABSOLUTE` and the two rows with no dispatcher and no local file; fails in RED on its assertion | pass |
| 5 | test "T1-INIT-HOOK-LOCAL acceptance 5: --no-hooks and --dry-run"; fails in RED on the `dryRun` row | pass |
| 6 | test "T1-INIT-HOOK-LOCAL acceptance 6: ..."; five rows; fails in RED (no throw); its eight rows of a falsy shared file fail in RED 2 | pass |
| 7 | test "T1-INIT-HOOK-LOCAL acceptance 7: ..."; five rows; fails in RED on the `.claude/` row | pass |
| 8 | the two "acceptance 1" tests, `runWritten` (the two "acceptance 2" tests), the six "acceptance 4: <event> entry ..." tests, the six `REPEATS` tests and the old-matcher test; all 17 fail in RED on their assertions | pass |
| 9 | `tests/infra/init.test.ts` "T1-INIT-SURFACE acceptance 1: --no-hooks writes the file set ..."; lines :243, :245, :247 and :249 changed as detail 3 lists (:243 and :247 each became two lines); fails in RED on :244 | pass |
| 10 | `tests/surface/readme.test.ts`, `init-base-ci.test.ts`, `ps-guard-wire.test.ts`, `cli-cwd-paths.test.ts` and `hook-wiring-local.test.ts` in the DoD, no line changed | pass |
| 11 | `changelog.d/T1-INIT-HOOK-LOCAL.md` equals the quoted line of detail 4 (compared with `diff`) plus one line feed; `tests/surface/changelog-fragments.test.ts` in the DoD | pass |

Impact check. `aidlc cards impact` lists seven test files outside the DoD: `tests/infra/init-cli-path.test.ts`, `tests/surface/hook-command-root.test.ts`, `mirror.test.ts`, `notebook-edit-guards.test.ts`, `templates.test.ts`, `doc-claims.test.ts` and `layers.test.ts`. They ran with the GREEN code: 196 tests, 196 pass, exit 0.

Revert table and guard sweep. Each row is a scratch change to `src/scaffold/init.ts`, run with both changed test files and then restored. Rows 1 to 9 are the card's hygiene table; rows 10 to 17 loosen each guard the change adds.

| Row | Scratch change | Tests that failed |
|---|---|---|
| 1 | the absolute command also written to the shared file | T1-INIT-HOOK-LOCAL 1 and 3; the 17 tests of item 8 except the two of `runWritten`; T1-INIT-SURFACE acceptance 1 |
| 2 | the local file created with `permissions` | T1-INIT-HOOK-LOCAL 1 |
| 3 | other keys of an existing local file dropped | T1-INIT-HOOK-LOCAL 2 |
| 4 | the removal of R3 dropped | T1-INIT-HOOK-LOCAL 4 |
| 5 | the ignore entry added on every run | T1-INIT-HOOK-LOCAL 5 and 7; three `.gitignore` tests of `tests/infra/init.test.ts` |
| 6 | the ignore entry not added | T1-INIT-HOOK-LOCAL 1 and 7 |
| 7 | the parse of the local file moved after the write of the shared file | T1-INIT-HOOK-LOCAL 6 |
| 8 | the local file written under `dryRun` | T1-INIT-HOOK-LOCAL 5 |
| 9 | an event left as an empty list in the shared file | T1-INIT-HOOK-LOCAL 3; REPEATS rows "three times with no foreign hook" and "under another matcher, with no new-matcher entry" |
| 10 | `hooks` added to an existing shared file that has none (`(!local \|\| existing.hooks)` to `true`) | T1-INIT-HOOK-LOCAL 2 and 3 |
| 11 | a local file rewritten when it holds no dispatcher (`holdsDispatcher` dropped) | T1-INIT-HOOK-LOCAL 4 |
| 12 | the local file read under `--no-hooks` | T1-INIT-HOOK-LOCAL 5 |
| 13 | `options.hooks !== false` dropped from the absolute test | T1-INIT-HOOK-LOCAL 5; T1-INIT-SURFACE acceptance 1 |
| 14 | `Array.isArray` dropped from the object check | T1-INIT-HOOK-LOCAL 6 |
| 15 | `parsed === null` dropped from the object check | T1-INIT-HOOK-LOCAL 6 |
| 16 | `typeof parsed !== 'object'` dropped from the object check | T1-INIT-HOOK-LOCAL 6 |
| 17 | an existing local file reported in `created`, not `merged` | T1-INIT-HOOK-LOCAL 2 |

Not run: the changed test files on Linux. This host has no Node in WSL; CI runs the suite on Linux. `npm test` (the full suite) ran once on b0024738: 7323 tests, 7279 pass, 2 fail, 42 skipped. Neither failure is in a file this card touches. `tests/surface/evals-exit.test.ts` acceptance 1 timed out its child under the load of the full run and passed when run alone. `tests/surface/outcome-summary.test.ts` acceptance 2 also fails alone on this base; main fixed it after c77bfc4f (9e3a62b2, T0-OUTCOME-SUMMARY-NO-HISTORY, issue 802).

RED. Commit 402832be, `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-reporter=tap --test-name-pattern "T1-INIT-HOOK-LOCAL|the command init writes|a real hook process|one dispatcher per matcher entry|--no-hooks writes the file set" tests/surface/init-no-package.test.ts tests/infra/init.test.ts`, exit 1: 28 tests, 3 pass, 25 fail, each failure `ERR_ASSERTION`. The three that pass are the unchanged npx, local-install and no-hookEntry tests of "the command init writes". Complete output:

```
TAP version 13
# Subtest: T0-INIT-REVIEW-IGNORE: init ignores .review/
    # Subtest: T1-INIT-SURFACE acceptance 1: --no-hooks writes the file set of init, the deny list and no hooks entry [R1]
    not ok 1 - T1-INIT-SURFACE acceptance 1: --no-hooks writes the file set of init, the deny list and no hooks entry [R1]
      ---
      duration_ms: 3037.2109
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\infra\\init.test.ts:238:3'
      failureType: 'testCodeFailure'
      error: 'the plain init creates the local settings file'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/infra/init.test.ts:244:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    1..1
not ok 1 - T0-INIT-REVIEW-IGNORE: init ignores .review/
  ---
  duration_ms: 3353.6418
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\infra\\init.test.ts:87:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T1-INIT-HOOK-PATH: the command init writes
    # Subtest: acceptance 1: with no package.json every hook entry gets the absolute node form, with forward slashes [R1]
    not ok 1 - acceptance 1: with no package.json every hook entry gets the absolute node form, with forward slashes [R1]
      ---
      duration_ms: 398.175
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:85:3'
      failureType: 'testCodeFailure'
      error: 'settings.local.json exists'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        readText (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:46:10)
        hooksOf (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:51:22)
        commands (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:56:17)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:88:22)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
      ...
    # Subtest: acceptance 1: a package.json that lists nothing or does not parse counts as no package [R1]
    not ok 2 - acceptance 1: a package.json that lists nothing or does not parse counts as no package [R1]
      ---
      duration_ms: 116.4082
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:93:3'
      failureType: 'testCodeFailure'
      error: 'settings.local.json exists'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        readText (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:46:10)
        hooksOf (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:51:22)
        commands (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:56:17)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:97:24)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
      ...
    # Subtest: acceptance 1: a package.json holding the key aidlc keeps the npx form, whatever its version [R1]
    ok 3 - acceptance 1: a package.json holding the key aidlc keeps the npx form, whatever its version [R1]
      ---
      duration_ms: 564.0781
      type: 'test'
      ...
    # Subtest: acceptance 1: a local install keeps the direct node form, and the aidlc package its own [R1]
    ok 4 - acceptance 1: a local install keeps the direct node form, and the aidlc package its own [R1]
      ---
      duration_ms: 148.8267
      type: 'test'
      ...
    # Subtest: acceptance 3: with no hookEntry init writes the npx form [R2]
    ok 5 - acceptance 3: with no hookEntry init writes the npx form [R2]
      ---
      duration_ms: 82.2888
      type: 'test'
      ...
    1..5
not ok 2 - T1-INIT-HOOK-PATH: the command init writes
  ---
  duration_ms: 1312.072
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:84:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T1-INIT-HOOK-PATH: a real hook process
    # Subtest: acceptance 2: the written command exits 2 on a production command with no approval [R1] [R2]
    not ok 1 - acceptance 2: the written command exits 2 on a production command with no approval [R1] [R2]
      ---
      duration_ms: 122.9367
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:153:3'
      failureType: 'testCodeFailure'
      error: 'settings.local.json exists'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        readText (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:46:10)
        hooksOf (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:51:22)
        commands (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:56:17)
        runWritten (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:147:21)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:156:15)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 2: the written command exits 0 on echo hello [R1] [R2]
    not ok 2 - acceptance 2: the written command exits 0 on echo hello [R1] [R2]
      ---
      duration_ms: 215.3398
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:160:3'
      failureType: 'testCodeFailure'
      error: 'settings.local.json exists'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        readText (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:46:10)
        hooksOf (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:51:22)
        commands (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:56:17)
        runWritten (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:147:21)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:161:15)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..2
not ok 3 - T1-INIT-HOOK-PATH: a real hook process
  ---
  duration_ms: 339.1444
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:133:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T1-INIT-HOOK-PATH: one dispatcher per matcher entry
    # Subtest: acceptance 4: PreToolUse entry holding npx --no-install aidlc hook auto and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
    not ok 1 - acceptance 4: PreToolUse entry holding npx --no-install aidlc hook auto and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
      ---
      duration_ms: 662.8645
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:170:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
                },
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
              ],
              matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
            }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
      actual:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
            2:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:174:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: acceptance 4: PreToolUse entry holding node "C:/elsewhere/aidlc/bin/aidlc-hook.js" and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
    not ok 2 - acceptance 4: PreToolUse entry holding node "C:/elsewhere/aidlc/bin/aidlc-hook.js" and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
      ---
      duration_ms: 92.9145
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:170:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
                },
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
              ],
              matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
            }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
      actual:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
            2:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:174:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: Stop entry holding npx --no-install aidlc hook auto and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
    not ok 3 - acceptance 4: Stop entry holding npx --no-install aidlc hook auto and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
      ---
      duration_ms: 114.1637
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:170:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
                },
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
              ]
            }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
      actual:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
            2:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:174:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: Stop entry holding node "C:/elsewhere/aidlc/bin/aidlc-hook.js" and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
    not ok 4 - acceptance 4: Stop entry holding node "C:/elsewhere/aidlc/bin/aidlc-hook.js" and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
      ---
      duration_ms: 171.5151
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:170:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
                },
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
              ]
            }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
      actual:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
            2:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:174:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: UserPromptSubmit entry holding npx --no-install aidlc hook auto and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
    not ok 5 - acceptance 4: UserPromptSubmit entry holding npx --no-install aidlc hook auto and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
      ---
      duration_ms: 244.2428
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:170:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
                },
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
              ]
            }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
      actual:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
            2:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:174:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: UserPromptSubmit entry holding node "C:/elsewhere/aidlc/bin/aidlc-hook.js" and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
    not ok 6 - acceptance 4: UserPromptSubmit entry holding node "C:/elsewhere/aidlc/bin/aidlc-hook.js" and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]
      ---
      duration_ms: 359.0527
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:170:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
                },
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
              ]
            }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
      actual:
        0:
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
            2:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:174:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: a dispatcher twice and another spelling once ends once on the event, foreign order kept, and a second init changes no byte [R3]
    not ok 7 - acceptance 4: a dispatcher twice and another spelling once ends once on the event, foreign order kept, and a second init changes no byte [R3]
      ---
      duration_ms: 44.6708
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:196:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            {
              hooks: [
                {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       },
        +       {
                  command: 'gate-a',
                  type: 'command'
                },
                {
                  command: 'gate-b',
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'gate-b'
      actual:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
            1:
              type: 'command'
              command: 'gate-a'
            2:
              type: 'command'
              command: 'gate-b'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:199:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: a dispatcher three times with no foreign hook ends once on the event, foreign order kept, and a second init changes no byte [R3]
    not ok 8 - acceptance 4: a dispatcher three times with no foreign hook ends once on the event, foreign order kept, and a second init changes no byte [R3]
      ---
      duration_ms: 280.4672
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:196:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   {
        +     hooks: [
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
        +     ],
        +     matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
        +   }
        + ]
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:199:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: a dispatcher in two entries of one matcher ends once on the event, foreign order kept, and a second init changes no byte [R3]
    not ok 9 - acceptance 4: a dispatcher in two entries of one matcher ends once on the event, foreign order kept, and a second init changes no byte [R3]
      ---
      duration_ms: 168.8
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:196:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
            },
        +   {
        +     hooks: [
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
        +     ],
        +     matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
        +   }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
      actual:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
        1:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:199:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: a dispatcher only as an old spelling in a second entry of one matcher ends once on the event, foreign order kept, and a second init changes no byte [R3]
    not ok 10 - acceptance 4: a dispatcher only as an old spelling in a second entry of one matcher ends once on the event, foreign order kept, and a second init changes no byte [R3]
      ---
      duration_ms: 137.7414
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:196:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
                  type: 'command'
                },
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
              ],
              matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
            }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
      actual:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
            1:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:199:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: a dispatcher under another matcher ends once on the event, foreign order kept, and a second init changes no byte [R3]
    not ok 11 - acceptance 4: a dispatcher under another matcher ends once on the event, foreign order kept, and a second init changes no byte [R3]
      ---
      duration_ms: 224.8464
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:196:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
            },
        +   {
        +     hooks: [
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
        +     ],
        +     matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
        +   }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          matcher: 'Bash'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
      actual:
        0:
          matcher: 'Bash'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
        1:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:199:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: a dispatcher under another matcher, with no new-matcher entry ends once on the event, foreign order kept, and a second init changes no byte [R3]
    not ok 12 - acceptance 4: a dispatcher under another matcher, with no new-matcher entry ends once on the event, foreign order kept, and a second init changes no byte [R3]
      ---
      duration_ms: 514.9795
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:196:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   {
        +     hooks: [
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
        +     ],
        +     matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
        +   }
        + ]
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual:
        0:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:199:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: an absolute dispatcher comes off an old-matcher entry and a foreign hook stays [R4]
    not ok 13 - acceptance 4: an absolute dispatcher comes off an old-matcher entry and a foreign hook stays [R4]
      ---
      duration_ms: 82.7379
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:207:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            {
              hooks: [
                {
                  command: 'gate-a',
        ...
            },
        +   {
        +     hooks: [
        +       {
        +         command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +         type: 'command'
        +       }
        +     ],
        +     matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
        +   }
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          matcher: 'Bash|Edit|Write|MultiEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
      actual:
        0:
          matcher: 'Bash|Edit|Write|MultiEdit'
          hooks:
            0:
              type: 'command'
              command: 'gate-a'
        1:
          matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
          hooks:
            0:
              type: 'command'
              command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:210:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..13
not ok 4 - T1-INIT-HOOK-PATH: one dispatcher per matcher entry
  ---
  duration_ms: 3100.265
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:166:1'
  failureType: 'subtestsFailed'
  error: '13 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 1: with no package the dispatcher is written to settings.local.json for the three events, settings.json holds what --no-hooks writes, and the file is ignored [R1] [R2] [R4]
    not ok 1 - T1-INIT-HOOK-LOCAL acceptance 1: with no package the dispatcher is written to settings.local.json for the three events, settings.json holds what --no-hooks writes, and the file is ignored [R1] [R2] [R4]
      ---
      duration_ms: 211.5389
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:219:3'
      failureType: 'testCodeFailure'
      error: 'settings.local.json exists'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        readText (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:46:10)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:222:33)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
    not ok 2 - T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
      ---
      duration_ms: 212.2315
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:231:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          {
            custom: 1,
            hooks: {
              PreToolUse: [
                {
        ...
                    {
        +             command: 'node "C:/elsewhere/aidlc/bin/aidlc-hook.js"',
        -             command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
                      type: 'command'
                    }
                  ],
                  matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
                }
              ],
        -     Stop: [
        -       {
        -         hooks: [
        -           {
        -             command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        -             type: 'command'
        -           }
        -         ]
        -       }
        -     ],
        -     UserPromptSubmit: [
        -       {
        -         hooks: [
        -           {
        -             command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        -             type: 'command'
        -           }
        -         ]
        -       }
        -     ]
            },
            permissions: {
              allow: [
                'Bash(git *)'
              ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        permissions:
          allow:
            0: 'Bash(git *)'
        custom: 1
        hooks:
          PreToolUse:
            0:
              matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
              hooks:
                0:
                  type: 'command'
                  command: 'gate-a'
                1:
                  type: 'command'
                  command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
          Stop:
            0:
              hooks:
                0:
                  type: 'command'
                  command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
          UserPromptSubmit:
            0:
              hooks:
                0: <Circular>
      actual:
        permissions:
          allow:
            0: 'Bash(git *)'
        custom: 1
        hooks:
          PreToolUse:
            0:
              matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
              hooks:
                0:
                  type: 'command'
                  command: 'gate-a'
                1:
                  type: 'command'
                  command: 'node "C:/elsewhere/aidlc/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:235:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 3: a settings.json written by an earlier init with the absolute command loses it, and the local file gains it [R1] [R2]
    not ok 3 - T1-INIT-HOOK-LOCAL acceptance 3: a settings.json written by an earlier init with the absolute command loses it, and the local file gains it [R1] [R2]
      ---
      duration_ms: 545.3828
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:241:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + {
        +   PreToolUse: [
        +     {
        +       hooks: [
        +         {
        +           command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +           type: 'command'
        +         }
        +       ],
        +       matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
        +     }
        +   ],
        +   Stop: [
        +     {
        +       hooks: [
        +         {
        +           command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +           type: 'command'
        +         }
        +       ]
        +     }
        +   ],
        +   UserPromptSubmit: [
        +     {
        +       hooks: [
        +         {
        +           command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +           type: 'command'
        +         }
        +       ]
        +     }
        +   ]
        + }
        - {}
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        PreToolUse:
          0:
            matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
            hooks:
              0:
                type: 'command'
                command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
        Stop:
          0:
            hooks:
              0:
                type: 'command'
                command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
        UserPromptSubmit:
          0:
            hooks:
              0:
                type: 'command'
                command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:246:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 4: with a command that is not absolute the shared file is written as before and a local dispatcher is removed [R3]
    not ok 4 - T1-INIT-HOOK-LOCAL acceptance 4: with a command that is not absolute the shared file is written as before and a local dispatcher is removed [R3]
      ---
      duration_ms: 1989.6855
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:263:3'
      failureType: 'testCodeFailure'
      error: |-
        a local install
        + actual - expected
        ... Skipped lines
        
          {
            hooks: {
              PreToolUse: [
                {
                  hooks: [
        ...
                    },
        +           {
        +             command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"',
        +             type: 'command'
        +           }
                  ],
                  matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
                }
              ]
            },
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        permissions:
          allow:
            0: 'Bash(git *)'
        hooks:
          PreToolUse:
            0:
              matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
              hooks:
                0:
                  type: 'command'
                  command: 'gate-a'
      actual:
        permissions:
          allow:
            0: 'Bash(git *)'
        hooks:
          PreToolUse:
            0:
              matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit'
              hooks:
                0:
                  type: 'command'
                  command: 'gate-a'
                1:
                  type: 'command'
                  command: 'node "D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/bin/aidlc-hook.js"'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:269:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 5: --no-hooks and --dry-run [R5] [R7]
    not ok 5 - T1-INIT-HOOK-LOCAL acceptance 5: --no-hooks and --dry-run [R5] [R7]
      ---
      duration_ms: 357.8873
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:282:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            '.claude/settings.json',
        -   '.claude/settings.local.json'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '.claude/settings.json'
        1: '.claude/settings.local.json'
      actual:
        0: '.claude/settings.json'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:297:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 6: a settings.local.json that is not a JSON object stops init before either settings file is written [R6]
    not ok 6 - T1-INIT-HOOK-LOCAL acceptance 6: a settings.local.json that is not a JSON object stops init before either settings file is written [R6]
      ---
      duration_ms: 299.6362
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:301:3'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception (SyntaxError): { not json'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:306:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 7: the ignore entry is appended once and only when the local file is wired [R4]
    not ok 7 - T1-INIT-HOOK-LOCAL acceptance 7: the ignore entry is appended once and only when the local file is wired [R4]
      ---
      duration_ms: 1230.7314
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:312:3'
      failureType: 'testCodeFailure'
      error: |-
        {"before":".claude/\n","hookEntry":"D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\bin\\aidlc-hook.js"}
        
        0 !== 1
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 1
      actual: 0
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:325:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..7
not ok 5 - T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
  ---
  duration_ms: 4847.5764
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:215:1'
  failureType: 'subtestsFailed'
  error: '7 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..5
# tests 28
# suites 5
# pass 3
# fail 25
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13588.2094
```

DoD (attempt 1, b0024738 plus this card text): `npm run typecheck` exit 0, then the eight test files exit 0: 199 tests, 196 pass, 0 fail, 3 skipped (the three platform skips of `cli-cwd-paths.test.ts`).

Attempt 2 repairs the three findings of R3 decision 1 on 2702b28e.

- F1 (falsy-as-absent): a `.claude/settings.json` that parses to `null`, `false`, `0` or `""` was treated as absent and overwritten. `mergeSettings` now tests `existing === undefined`, so such a file throws a `TypeError` before any write, as on main, with and without `--no-hooks`.
- F2 (falsy-as-absent): with the absolute command, a shared file holding `"hooks": null` kept `null`. The check is now `Object.hasOwn(existing, 'hooks')`, so the key is merged to `{}` as on main. The other truthiness checks of the change were read again: `localExisting` is an object or `undefined` (`readSettingsObject` refuses every other value), and `settings.hooks ?? {}` and `localExisting?.hooks` treat only `null` and `undefined` as absent, as main's `existing.hooks ?? {}` does.
- F3 (non-atomic write): both settings files are now written to a sibling `<file>.<pid>.tmp` and moved over the file with one `renameSync`, so an interrupted write leaves the old file whole. A link is followed with `realpathSync`, so the file it names is replaced and the link stays. The sibling is removed in `finally`; a removal error is ignored, so the write error is the one init reports.

Input forms and failure paths of the repair hunks, each with its test in `tests/surface/init-no-package.test.ts`:

| Form or path | Test |
|---|---|
| shared file `null`, `false`, `0`, `""`, with and without `--no-hooks`: `TypeError`, bytes kept | acceptance 6 (eight rows) |
| shared file absent | acceptance 1 |
| shared file with `"hooks": null`, absolute command: `{}` | acceptance 3 |
| shared file with no `hooks` key, absolute command: none added | acceptance 3 |
| write of the sibling fails (a directory at its name): the error of the write (`syscall: 'open'`), local file bytes kept, the directory left | acceptance 2, "a write that fails" |
| local file that is a link: stays a link, the named file gets the hooks | acceptance 2, "a link" (skipped on this host: EPERM; runs on Linux CI) |
| rename succeeds: no sibling left | `tests/infra/init.test.ts` T1-INIT-SURFACE acceptance 1 compares the file sets of two inits |

Guard sweep of the repair, each a scratch change run with the T1-INIT-HOOK-LOCAL tests and restored:

| Scratch change | Tests that failed |
|---|---|
| `existing === undefined` back to `!existing` | acceptance 6 |
| `Object.hasOwn(existing, 'hooks')` back to `existing.hooks` | acceptance 3 |
| direct write of the file, no sibling and no rename | acceptance 2 "a write that fails" |
| removal error not caught | acceptance 2 "a write that fails" (the removal error replaced the write error) |
| `realpathSync` dropped | not run: the link test skips on this host; on Linux the rename would replace the link and the test fails on `isSymbolicLink` |
| sibling not removed after a failed rename | equivalent: no input reaches a failed rename after a successful sibling write without fault injection inside `fs`; the sibling name holds the pid, so it cannot be read as a settings file |

RED (attempt 2). Commit c85f0edd holds the new tests; `src/scaffold/init.ts` was that of b0024738 (the repair stashed). `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-reporter=tap --test-name-pattern "T1-INIT-HOOK-LOCAL acceptance (2|3|6)" tests/surface/init-no-package.test.ts`, exit 1: 5 tests, 1 pass, 3 fail (each `ERR_ASSERTION`), 1 skipped. Commit 6fb8318f then pinned the error of the failed write to `syscall: 'open'`, after the sweep showed that an uncaught removal error passed. Complete output:

```
TAP version 13
# Subtest: T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
    ok 1 - T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
      ---
      duration_ms: 40.6455
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a write that fails leaves the existing settings.local.json whole [R1]
    not ok 2 - T1-INIT-HOOK-LOCAL acceptance 2: a write that fails leaves the existing settings.local.json whole [R1]
      ---
      duration_ms: 21.2893
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:241:3'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:247:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 1)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1]
    ok 3 - T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1] # SKIP this host cannot create a file link: EPERM
      ---
      duration_ms: 1.2184
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 3: a settings.json written by an earlier init with the absolute command loses it, and the local file gains it [R1] [R2]
    not ok 4 - T1-INIT-HOOK-LOCAL acceptance 3: a settings.json written by an earlier init with the absolute command loses it, and the local file gains it [R1] [R2]
      ---
      duration_ms: 83.9741
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:267:3'
      failureType: 'testCodeFailure'
      error: |-
        a hooks key holding null is merged as on main
        
        null !== {}
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual: ~
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:279:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 6: a settings.local.json that is not a JSON object stops init before either settings file is written [R6]
    not ok 5 - T1-INIT-HOOK-LOCAL acceptance 6: a settings.local.json that is not a JSON object stops init before either settings file is written [R6]
      ---
      duration_ms: 115.6219
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:336:3'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception (TypeError): null hooks=undefined'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:349:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
      ...
    1..5
not ok 1 - T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
  ---
  duration_ms: 264.5308
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:215:1'
  failureType: 'subtestsFailed'
  error: '3 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 5
# suites 1
# pass 1
# fail 3
# cancelled 0
# skipped 1
# todo 0
# duration_ms 1079.685
```

DoD (attempt 2, 8e775018 plus this card text): `npm run typecheck` exit 0, then the eight test files exit 0: 201 tests, 197 pass, 0 fail, 4 skipped (the three platform skips of `cli-cwd-paths.test.ts` and the link test). The seven impact files outside the DoD: 196 tests, 196 pass.

Attempt 3 repairs the two findings of R3 decision 2 on 71b77eaa. Both came from the staged write of attempt 2.

- F4 (replacement-widens-permissions): the staged file took the default mode, so the rename could widen a 0600 file to 0644. The staged file is now written with the mode of the file it replaces (`statSync(real).mode & 0o777`, 0o666 for a new file, as `writeFileSync` uses), and `chmodSync` sets that mode again, since a file left at that name keeps its own mode through a write. An exclusive create (`wx`) is refused in `src/` outside `src/state/store.ts` by the tree check, so it is not used.
- F5 (unignored-private-settings-temp): a run stopped between the staged write and the rename left `settings.local.json.<pid>.tmp` beside the file, outside every ignore line. The stage is now the git directory of the target (`gitDirOf`, the `.git` directory or the directory a `.git` file names), which git never tracks. With no git directory the stage stays beside the file, as `aidlc-<name>.<pid>.tmp`. A stage on another file system (`EXDEV` from the rename) falls back to a direct write of the file.

Input forms and failure paths of the repair hunks, each with its test in `tests/surface/init-no-package.test.ts`:

| Form or path | Test |
|---|---|
| a git directory: the write is staged in it; a failed staged write reports the write error and keeps the local file | acceptance 2 "a write staged in the git directory that fails" |
| no git directory: staged beside the file; a failed staged write reports the write error and keeps the local file | acceptance 2 "a write staged beside the file, with no git directory, that fails" |
| a git directory: nothing staged beside the settings files, no staged file left in it | acceptance 2 "with a git directory nothing is staged beside the settings files" |
| a 0600 settings file under umask 022 keeps 0600, both files | acceptance 2 "a settings file of mode 0600" (skipped on Windows; runs on Linux CI) |
| a new file: mode 0o666 under the umask, as before | acceptance 1 and every test that creates the files |
| a rename across file systems (`EXDEV`) | not tested: no test target spans two file systems |

Guard sweep of the repair, each a scratch change run with the T1-INIT-HOOK-LOCAL tests and restored:

| Scratch change | Tests that failed |
|---|---|
| stage always beside the file (`stageDir` dropped) | "a write staged in the git directory that fails"; "with a git directory nothing is staged beside" |
| direct write of the file, no stage and no rename | both "a write staged ... that fails" rows |
| removal error not caught | both "a write staged ... that fails" rows |
| `Object.hasOwn(existing, 'hooks')` back to `existing.hooks` | acceptance 3 |
| mode dropped from the staged write | not run: the mode test skips on this host; on Linux the staged file gets 0644 and the test fails |
| `chmodSync` dropped | equivalent on every tested input: it changes the mode only of a file left at the staged name by an earlier run with the same pid |
| `EXDEV` fallback dropped | equivalent on every tested input: no test target spans two file systems |

RED (attempt 3). Commit 9ba0f686 holds the new tests; `src/scaffold/init.ts` was that of 8e775018 (the repair stashed). `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-reporter=tap --test-name-pattern "T1-INIT-HOOK-LOCAL acceptance 2" tests/surface/init-no-package.test.ts`, exit 1: 6 tests, 2 pass, 2 fail (each `ERR_ASSERTION`), 2 skipped. "with a git directory nothing is staged beside" passes there, since 8e775018 staged under another name. Complete output:

```
TAP version 13
# Subtest: T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
    ok 1 - T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
      ---
      duration_ms: 35.8525
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a write staged beside the file, with no git directory that fails leaves the existing settings.local.json whole [R1]
    not ok 2 - T1-INIT-HOOK-LOCAL acceptance 2: a write staged beside the file, with no git directory that fails leaves the existing settings.local.json whole [R1]
      ---
      duration_ms: 18.1476
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:245:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception: the error of the write, not of a removal'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        syscall: 'open'
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:251:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 1)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a write staged in the git directory that fails leaves the existing settings.local.json whole [R1]
    not ok 3 - T1-INIT-HOOK-LOCAL acceptance 2: a write staged in the git directory that fails leaves the existing settings.local.json whole [R1]
      ---
      duration_ms: 16.8912
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:245:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception: the error of the write, not of a removal'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        syscall: 'open'
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:251:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: with a git directory nothing is staged beside the settings files, and no staged file stays [R1]
    ok 4 - T1-INIT-HOOK-LOCAL acceptance 2: with a git directory nothing is staged beside the settings files, and no staged file stays [R1]
      ---
      duration_ms: 19.1602
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a settings file of mode 0600 keeps mode 0600 under umask 022 [R1]
    ok 5 - T1-INIT-HOOK-LOCAL acceptance 2: a settings file of mode 0600 keeps mode 0600 under umask 022 [R1] # SKIP Windows keeps no POSIX mode bits
      ---
      duration_ms: 0.259
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1]
    ok 6 - T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1] # SKIP this host cannot create a file link: EPERM
      ---
      duration_ms: 1.0917
      type: 'test'
      ...
    1..6
not ok 1 - T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
  ---
  duration_ms: 92.6114
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:215:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 6
# suites 1
# pass 2
# fail 2
# cancelled 0
# skipped 2
# todo 0
# duration_ms 681.4982
```

DoD (attempt 3, 32c89e02 plus this card text): `npm run typecheck` exit 0, then the eight test files exit 0: 204 tests, 199 pass, 0 fail, 5 skipped (the three platform skips of `cli-cwd-paths.test.ts`, the link test and the mode test). The seven impact files outside the DoD: 196 tests, 196 pass.

Attempt 4 repairs the four reasons of R3 decision 3 on 4c9789c7 (findings F4, F5 and F6). Each came from the stage of attempt 3, so the stage is simpler now.

- F4, new file: `chmodSync` set 0666 on a new file past the umask. Removed: a new file gets the umask default, as `writeFileSync` gives it on main; an existing file passes its mode to the staged write, where the umask can only narrow it.
- F4, private parent directory: a stage in the git directory sat under that directory's access, not the file's. The stage is now always beside the file (after a link is followed), so it shares the file's directory and access. Nothing is staged in the git directory.
- F5, nested target or no git directory: a stage left by an interrupted run stayed beside the file. Each write now removes every `aidlc-<name>.<digits>.tmp` file beside the file, of any process, before it stages; a directory at that name is not removed. A stage left by an interrupted run is therefore an untracked file in `.claude` until the next init; that window is the residual risk.
- F6, `EXDEV`: the stage is in the directory of the file it replaces, so the rename never crosses file systems. The direct-write fallback is removed; a failed rename leaves the file whole and init reports the error.

Input forms and failure paths of the repair hunks, each with its test in `tests/surface/init-no-package.test.ts`:

| Form or path | Test |
|---|---|
| the staged write fails, with no git directory and with one: the write error (`syscall: 'open'`), the local file whole, nothing in the git directory | acceptance 2 "a write staged beside the file, ... that fails" (two rows) |
| stages left by other processes (`aidlc-settings.local.json.1.tmp`, `aidlc-settings.json.2.tmp`): removed; `aidlc-settings.local.json.keep.tmp`: stays; no stage left after the run | acceptance 2 "a stage an interrupted run left" |
| existing 0600 under umask 022: 0600; new under 022: 0644; new under 077: 0600; both files | acceptance 2, three mode rows (skipped on Windows; run on Linux CI) |
| a local file that is a link: stays a link | acceptance 2 "a link" (skipped on this host) |
| a failed rename | not tested: no input makes a rename within one directory fail after the staged write succeeded |

Guard sweep of the repair, each a scratch change run with the T1-INIT-HOOK-LOCAL tests and restored:

| Scratch change | Tests that failed |
|---|---|
| no removal of left stages | "a stage an interrupted run left" |
| every name with the prefix removed, not only `<digits>.tmp` | "a stage an interrupted run left" (the `keep` file) |
| direct write of the file, no stage and no rename | both "a write staged beside the file" rows |
| a removal error not caught | both "a write staged beside the file" rows |
| `Object.hasOwn(existing, 'hooks')` back to `existing.hooks` | acceptance 3 |
| the mode of an existing file not passed to the staged write | not run: the mode rows skip on this host; on Linux the existing-0600 row fails |

RED (attempt 4). Commit 07a0e117 holds the new tests; `src/scaffold/init.ts` was that of 32c89e02 (the repair stashed). `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-reporter=tap --test-name-pattern "T1-INIT-HOOK-LOCAL acceptance 2" tests/surface/init-no-package.test.ts`, exit 1: 8 tests, 2 pass, 2 fail (each `ERR_ASSERTION`), 4 skipped. Commit efbb47a0 then added the `keep` file to the stage test. Complete output:

```
TAP version 13
# Subtest: T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
    ok 1 - T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
      ---
      duration_ms: 139.5917
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a write staged beside the file, with no git directory, that fails leaves the existing settings.local.json whole [R1]
    ok 2 - T1-INIT-HOOK-LOCAL acceptance 2: a write staged beside the file, with no git directory, that fails leaves the existing settings.local.json whole [R1]
      ---
      duration_ms: 27.1425
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a write staged beside the file, with git directory, that fails leaves the existing settings.local.json whole [R1]
    not ok 3 - T1-INIT-HOOK-LOCAL acceptance 2: a write staged beside the file, with git directory, that fails leaves the existing settings.local.json whole [R1]
      ---
      duration_ms: 37.7931
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:244:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception: the error of the write, not of a removal'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        syscall: 'open'
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:250:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a stage an interrupted run left, of another process, is removed by the next init, and no stage stays [R1]
    not ok 4 - T1-INIT-HOOK-LOCAL acceptance 2: a stage an interrupted run left, of another process, is removed by the next init, and no stage stays [R1]
      ---
      duration_ms: 32.7602
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:257:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'aidlc-settings.json.2.tmp',
        +   'aidlc-settings.local.json.1.tmp'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'aidlc-settings.json.2.tmp'
        1: 'aidlc-settings.local.json.1.tmp'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:262:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: an existing 0600 file keeps 0600 under umask 022, both settings files [R1]
    ok 5 - T1-INIT-HOOK-LOCAL acceptance 2: an existing 0600 file keeps 0600 under umask 022, both settings files [R1] # SKIP Windows keeps no POSIX mode bits
      ---
      duration_ms: 0.3402
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0644 under umask 022, both settings files [R1]
    ok 6 - T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0644 under umask 022, both settings files [R1] # SKIP Windows keeps no POSIX mode bits
      ---
      duration_ms: 0.1757
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0600 under umask 077, both settings files [R1]
    ok 7 - T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0600 under umask 077, both settings files [R1] # SKIP Windows keeps no POSIX mode bits
      ---
      duration_ms: 0.0732
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1]
    ok 8 - T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1] # SKIP this host cannot create a file link: EPERM
      ---
      duration_ms: 2.5829
      type: 'test'
      ...
    1..8
not ok 1 - T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
  ---
  duration_ms: 242.9144
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:215:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 8
# suites 1
# pass 2
# fail 2
# cancelled 0
# skipped 4
# todo 0
# duration_ms 1574.9441
```

DoD (attempt 4, 2d129a4d plus this card text): `npm run typecheck` exit 0, then the eight test files exit 0: 206 tests, 199 pass, 0 fail, 7 skipped (the three platform skips of `cli-cwd-paths.test.ts`, the link test and the three mode rows). The seven impact files outside the DoD: 196 tests, 196 pass.

Attempt 5 follows the owner amendment of 2026-12-06 (main 946cb531, revision 1: R10, R11, acceptance 12 and the non-goal on atomic replacement) and the deadline extension to 2026-12-06T12:38:07Z. The card file was synced from main: its front matter and sections up to acceptance detail 4 are main's text, and this evidence follows them.

- R11: the staged write of attempts 2 to 4 (a stage file, a rename, the removal of left stages, `realpathSync`) is removed. `writeJson` writes each settings file in place with one `writeFileSync` of its whole text, as main writes `.claude/settings.json`. The fixes of R3 decision 1 F1 and F2 (`existing === undefined`, `Object.hasOwn(existing, 'hooks')`) stay.
- R10: the `.gitignore` merge of `initProject` is now the closure `ignore`. `mergeSettings` takes a callback `beforeLocal`, which runs `ignore(true)` after both files are parsed and the shared file is written, and before the local file is written. A run that wires no local file runs `ignore(false)` at the place where the merge ran before. The entries, header and matching rule are unchanged, so the bytes of `.gitignore` are as before.
- R6 holds: both settings files are read and parsed before the shared file, `.gitignore` or the local file is written.
- Tests removed, because R11 forbids the behaviour they pinned: "a write staged beside the file, with git directory / with no git directory, that fails" and "a stage an interrupted run left ... is removed". Each pinned a stage file beside the settings file. Kept, because they hold for an in-place write too: the three mode rows and the link test (all skipped on this host).
- Acceptance 12: new test "T1-INIT-HOOK-LOCAL acceptance 12: ...". The local file is mode 0o444 (read-only on Windows), restored to 0o644 in `finally`; init throws, `.gitignore` holds the entry, and `.claude` holds only the two settings files. Acceptance 1 and 2 now call `onlyNamed` after each run: every file directly in `.claude` is named in `created` or `merged`.
- Acceptance 5: its dry-run row now requires `merged` to name `.gitignore` once, which catches a second merge of `.gitignore` in one run.

| Item | Proof | Result |
|---|---|---|
| 12 | test "T1-INIT-HOOK-LOCAL acceptance 12: ..." fails in RED 5 on its assertion (`.gitignore exists`); `onlyNamed` in the acceptance 1 and 2 tests. Code text: `writeJson` holds one `writeFileSync(file, ...)` and no other file call (reviewer) | pass |

Guard sweep of attempt 5, each a scratch change run with the two changed test files and restored:

| Scratch change | Tests that failed |
|---|---|
| `beforeLocal()` after the local write | acceptance 12 |
| `beforeLocal()` dropped | acceptance 1, 7 and 12 |
| `ignore(false)` run even after `ignore(true)` | acceptance 5 (the dry-run report names `.gitignore` twice) |

Revert table of the card hygiene, run again on c8907a6a with the same 17 rows as attempt 1 (row 10 now loosens `Object.hasOwn(existing, 'hooks')`): every row fails at least one test (rows 1 to 17: 18, 1, 1, 1, 5, 3, 1, 1, 3, 2, 1, 1, 2, 1, 1, 1 and 1 failing tests).

RED (attempt 5). Commit e59f439e holds the test changes; `src/scaffold/init.ts` was that of d0927236. `TEMP` and `TMP` set to `D:\tmp\aidlc-red-T1-INIT-HOOK-LOCAL`, command `node --test --test-reporter=tap --test-name-pattern "T1-INIT-HOOK-LOCAL acceptance (1|2|12):" tests/surface/init-no-package.test.ts`, exit 1: 7 tests, 2 pass, 1 fail (acceptance 12, `ERR_ASSERTION`), 4 skipped. Complete output:

```
TAP version 13
# Subtest: T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 1: with no package the dispatcher is written to settings.local.json for the three events, settings.json holds what --no-hooks writes, and the file is ignored [R1] [R2] [R4]
    ok 1 - T1-INIT-HOOK-LOCAL acceptance 1: with no package the dispatcher is written to settings.local.json for the three events, settings.json holds what --no-hooks writes, and the file is ignored [R1] [R2] [R4]
      ---
      duration_ms: 326.2626
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
    ok 2 - T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]
      ---
      duration_ms: 179.4184
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 12: the ignore entry is written before the local file, and no other file is left beside the settings files [R10] [R11]
    not ok 3 - T1-INIT-HOOK-LOCAL acceptance 12: the ignore entry is written before the local file, and no other file is left beside the settings files [R10] [R11]
      ---
      duration_ms: 87.8507
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:250:3'
      failureType: 'testCodeFailure'
      error: '.gitignore exists'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        readText (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:46:10)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-INIT-HOOK-LOCAL/tests/surface/init-no-package.test.ts:256:17)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: an existing 0600 file keeps 0600 under umask 022, both settings files [R1]
    ok 4 - T1-INIT-HOOK-LOCAL acceptance 2: an existing 0600 file keeps 0600 under umask 022, both settings files [R1] # SKIP Windows keeps no POSIX mode bits
      ---
      duration_ms: 0.1934
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0644 under umask 022, both settings files [R1]
    ok 5 - T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0644 under umask 022, both settings files [R1] # SKIP Windows keeps no POSIX mode bits
      ---
      duration_ms: 0.0766
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0600 under umask 077, both settings files [R1]
    ok 6 - T1-INIT-HOOK-LOCAL acceptance 2: a new file gets 0600 under umask 077, both settings files [R1] # SKIP Windows keeps no POSIX mode bits
      ---
      duration_ms: 0.1206
      type: 'test'
      ...
    # Subtest: T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1]
    ok 7 - T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1] # SKIP this host cannot create a file link: EPERM
      ---
      duration_ms: 21.7194
      type: 'test'
      ...
    1..7
not ok 1 - T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json
  ---
  duration_ms: 616.8327
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-INIT-HOOK-LOCAL\\tests\\surface\\init-no-package.test.ts:215:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 7
# suites 1
# pass 2
# fail 1
# cancelled 0
# skipped 4
# todo 0
# duration_ms 1434.8109
```

DoD (attempt 5, c8907a6a plus this card text): `npm run typecheck` exit 0, then the eight test files exit 0: 204 tests, 197 pass, 0 fail, 7 skipped (the three platform skips of `cli-cwd-paths.test.ts`, the link test and the three mode rows). The seven impact files outside the DoD: 196 tests, 196 pass.

## PR summary

### What
`aidlc init` on a repository with no aidlc package now writes its hook entries to `.claude/settings.local.json`. That file joins `.gitignore`, and the committed `.claude/settings.json` keeps no aidlc dispatcher. Before, the absolute path of the CLI went into `.claude/settings.json`.

### Why / Intent
The absolute path names a file on one machine only. On a teammate's machine the committed hook exits 1, and every guard is off. The owner decided on 2026-11-16 to move that command to the local file (card T1-INIT-HOOK-LOCAL). The npx form was not put in the shared file, because it exits 1 where no aidlc package exists.

### How / Behaviour
`mergeSettings` in `src/scaffold/init.ts` reads and parses both settings files before it writes either. When the resolved command is absolute, it settles the template entries into the local file and removes every dispatcher from the shared file. Otherwise the shared file is written as before, and a dispatcher left in the local file is removed. `initProject` writes the `.gitignore` entry for the local file before it writes the local file. Each settings file is written in place with one write, as before.
Read in this order: `src/scaffold/init.ts`, `tests/surface/init-no-package.test.ts`, `tests/infra/init.test.ts`.

### System impact
A repository with no aidlc package gets a new ignored file. The next init removes an absolute command that an earlier init put in `.claude/settings.json`.
CLI/API/state compatibility: No command, option or exit code changes. `init --json` can now list `.claude/settings.local.json` in `created` or `merged`. A local settings file that is not a JSON object now stops init with `.claude/settings.local.json is not a JSON object`.
Performance and resource lifetime: Init reads and writes one more small file. It starts no process and creates no temporary file.
Concurrency and locking: Not applicable: init takes no lock, as before. A second init with the same options changes no byte.

### Security
Permissions and trust boundaries: Init writes only inside the target's `.claude` directory and `.gitignore`, as before. The local file gets only the `hooks` key.
Untrusted input: The local file is parsed as JSON. Init refuses a value that is not an object before it writes either settings file.
Secrets and personal data: The absolute path of the CLI stays in an ignored file, so it no longer reaches the committed history. The ignore entry is written first, so a failed or stopped write of the local file leaves no unignored copy.
Dependency changes: Not applicable: no dependency changes.

### Tests and review
New tests in `tests/surface/init-no-package.test.ts` cover the new placement, the merge into an existing local file, the move from an earlier init, the non-absolute forms, `--no-hooks`, `--dry-run`, refused local files, the ignore entry and the write order. The assertions the card lists in the existing tests now read the local file. R3 decisions 2 to 4 blocked on a temporary-file write; the owner amended the card to in-place writes, and that write is gone.
Failure cases: The tests cover a local file holding `{ not json`, `[]`, `null`, `5` and `"x"`, a shared file holding `null`, `false`, `0` or `""`, a read-only local file, and an existing ignore line with spaces or CRLF line ends.
Evidence and verification limits: The DoD ran on Windows 11 with Node 22.23.1 and exited 0. Not verified: Linux, because this host has no Node in WSL; CI runs it. The link test and the mode tests skip on this host and run on Linux.

### Risk
Medium: the change moves where the guards of a repository with no aidlc package are wired.
Failure and detection: When the local file is absent, `aidlc doctor` prints `not wired` on its `hookCommand` line. A run killed during a write can leave a partial settings file, as on main; the next init then stops with a parse error.
Rollback and state recovery: Revert the commit and run `aidlc init` again; the old init writes the absolute command into `.claude/settings.json`. The local file and its ignore line stay until removed by hand.

### Ownership
Card T1-INIT-HOOK-LOCAL, plan `plans/install-portability.md`, goal g-20261206042721-0ee688.

### Docs
`changelog.d/T1-INIT-HOOK-LOCAL.md` holds the entry. README.md and docs/OPERATIONS.md still describe the old placement; card T1-INIT-HOOK-LOCAL-DOCS rewrites them.

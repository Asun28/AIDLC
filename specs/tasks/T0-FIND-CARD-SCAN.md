---
id: T0-FIND-CARD-SCAN
title: "A card command parses only the card files whose front-matter id is its card's id, not the whole registry"
status: merged
branch: T0-FIND-CARD-SCAN
worktree: D:\wt\AIDLC\T0-FIND-CARD-SCAN
allow_paths:
  - src/artifacts/card.ts
  - src/cli/main.ts
  - tests/surface/card-find.test.ts
  - changelog.d/T0-FIND-CARD-SCAN.md
  - specs/tasks/T0-FIND-CARD-SCAN.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/card-find.test.ts tests/scenarios/registry-per-call.test.ts tests/surface/card.test.ts tests/infra/cli-inprocess.test.ts tests/infra/dod-shell.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/card-amend-command.test.ts tests/scenarios/card-amend-continue.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/review-no-run.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/lessons.test.ts tests/surface/mutants.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/artifacts/card.ts` shall export `findRegistryCard(dir: string, archiveDir: string | undefined, id: string): ParsedCard | undefined`, which for an unchanged file system returns what `loadCardRegistry(dir, archiveDir).cards.find((p) => p.card.id === id)` returns whenever that call completes, and throws the loader's directory and file read errors: it reads with the `node:fs` `readdirSync` and `readFileSync(file, 'utf8')` every file the loader reads (`card.ts:229-233`: a missing directory skipped, names sorted, ending `.md` and not starting `_`, the card directory then the archive), files after a match included, and sets `archived` and the archive's empty findings as `:238-239` do.
  - R2. `findRegistryCard` shall call `parseCardText` (`card.ts:86`) only for a file whose first front-matter `id`, read as the parser reads it (`splitFrontMatter`, then `scalar(frontMatter, 'id')`, `:89`, `:96`), is `id`; continue past such a file whose parse returns an error; and parse no file after the first that parses. `loadCardRegistry` and `parseCardText` stay as on main.
  - R3. `findCard` (`src/cli/main.ts:216-219`) shall return `findRegistryCard` over the two directories it passes the loader on main and no longer call `loadCardRegistry`; in `main.ts` only that body and the import at `:31` change. Its callers stay as on main: `cardOf` (`:224`; `card next`, `attempt`, `withdraw`, `adopt-merge`, `continue`, `amend`, `close`, `ci-reconcile`, `mutants`, `review pre`, `r3`, `dispute`, `rule`, `accept`), `card takeover` (`:981`) and `web guidance --card` (`:1838`).
  - R4. `changelog.d/T0-FIND-CARD-SCAN.md` shall state R2 and R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/surface/card-find.test.ts`, new. Per case a registry under `tmpDir`, `findRegistryCard` compared with `loadCardRegistry(...).cards.find` by `deepEqual` of the card returned or the code and message thrown, and the scan's `Card.safeParse` calls counted with `mock.method` (zod 4.6.7 defines `safeParse` at its first read, so the test reads it first). Cases, with the scan's parses: the canonical file after a card whose front matter holds `id: T0-A`, then `id: T0-B`, and whose body holds `id: T0-B`, 1; an earlier file with the same id, 1; a file whose name differs from its id, 1; a file with the id failing the schema before the canonical file, 2; a directory `T0-Z.md` after the match, EISDIR from both, 1; an archived card, `archived: true` and findings `[]`, 1; an unknown id, `undefined`, 0; a directory `*.md` in the archive after an active match, EISDIR, 1. Each case holds a file the scan leaves unparsed, so on main plus only the export delegating to the loader every case fails on its count alone. [R1] [R2] [dod arm 3]
  - 2. Same file, a guard that passes on main plus that stub: `fs.readdirSync` replaced (with `syncBuiltinESMExports`, restored in a `finally`) to hand each listing back in reverse sorted order, and `fs.readFileSync` recording the paths read under the fixture root. For three active cards, `_TEMPLATE.md`, `notes.txt` and two archive cards, the loader reads the five cards, active then archive, each sorted, and `findRegistryCard` for the first card reads the same sequence. [R1] [dod arm 3]
  - 3. Same file, in process through `runCliInProcess`, a repository of a `.git` directory and three cards: `card mutants T0-B` gives status 1, stderr `aidlc: card T0-B has no run` and 1 parse; `card mutants T0-NONE` status 1, `aidlc: card T0-NONE not found in specs/tasks` and 0 parses. On main both give 3 parses with that status and stderr. [R3] [dod arm 3]
  - 4. The other DoD files pass unchanged, `tests/scenarios/registry-per-call.test.ts` among them; `git diff origin/main --stat -- tests/` lists only the new file. `web-guidance.test.ts:452` still gets its `readdirSync` failure of the card directory. [R1] [R3] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each change alone, then restored: a return at the match fails the EISDIR cases and item 2; a stop at a failed parse of a match fails the schema case; an `id:` test over the whole text, or of any front-matter `id` line, fails the canonical case; archive findings kept fails the archived case; no sort, or no read of later regular files, fails item 2; a parse of every file fails every count. [R1] [R2] [dod arm 3]
  - 6. Timing in the attempt evidence on this repository's `specs/tasks` at the candidate's base: the median of 15 runs of the loader's find and of `findRegistryCard` for one id, and every id giving a deep-equal result; no threshold (reviewer-verified). [R2]
  - 7. The changelog states R4 (reviewer-verified) and `changelog-fragments.test.ts` passes. [R4] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 145
tdd: true
sweep: "Main 87f67cd4. `git grep -n -E 'findCard[(]|cardOf[(]' -- src`: main.ts :217, :225, :756, :766, :813, :828, :845, :862, :981, :1007, :1350, :1838. DoD files: a load hook logging each `findCard` call, over the 126 test files that load the CLI, found 27, and 2 more (`dod-receipt-required`, `followup-issue`) once it also reached children whose env drops `NODE_OPTIONS`; `adopt-merge.test.ts` is refused before the card is read. Docs: none says how a card command finds its card."
forbid: [network, "a change of `loadCardRegistry` or `parseCardText`", "a change of tests/scenarios/registry-per-call.test.ts", "removing or weakening an assertion"]
non_goals:
  - "issue 601 Alternative A, the file named for the id wins (needs the owner)"
  - "the registry loads of `ensureCardRun` (`controller.ts:849`) and `writeBoard` (`:1286`), and every other `loadCardRegistry` call"
  - "equivalence for a parser exception in a file the scan leaves unparsed"
  - "a registry cache across commands"
hygiene: "Issue 601, Recommended, under the failure contract agreed with Codex. `src/cli/main.ts` is also in the logged card T0-REVIEW-POOL-LIMIT near `:1180-1190`; this card changes `:31` and `:216-219` only. Drafting prototype outside the repository, never committed: the scan 23 lines, the test 107; with it the 9 fixture tests pass; with a stub delegating to the loader the 8 cases and the CLI test (main) fail on the count alone, item 2 passes; each item 5 change fails a row. Budget, added plus deleted, the card registered on main before the run: about 23 in card.ts, 5 in main.ts, 107 to 115 in the test, 1 changelog. Drafting timing, Windows 11, Node 22.23.1, 578 card files, no archive: loader's find 712.5 ms median, scan 32.3 ms, 578 of 578 ids identical. A directory named `*.md` gives EISDIR, an archive path that is a file ENOTDIR, from both, on Windows and Linux (WSL, Node 24.3.0). DoD on main without the new file: exit 0 in 158.8 s (check:tree 102 tests; 32 files, 772 tests, 766 pass, 6 skipped)."
doc_sync: none
---

# T0-FIND-CARD-SCAN

## Deliverable
Issue 601, Recommended: `findCard` reads every card file in the loader's order and parses only the files whose first front-matter `id` is the id, up to the first that parses; result and read errors are the loader's. `ensureCardRun` and `writeBoard` keep their loads. Risk: a parser exception in a file left unparsed no longer stops a card command (a non-goal).

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
A card command now finds its card without a parse of the whole card registry. The new `findRegistryCard` in `src/artifacts/card.ts` does the lookup.

### Why / Intent
Issue 601: each card command parsed all 580 card files to find one card. That took about 0.7 s for each call on Windows.

### How / Behaviour
`findRegistryCard` reads every card file in the order of `loadCardRegistry`. It parses only a file whose first front-matter `id` is the card id, up to the first that parses. `findCard` in `src/cli/main.ts` calls it.

### System impact
The result and the read errors are the same as the full load. `loadCardRegistry`, `parseCardText` and the other registry loads do not change.

### Security
No new input, network access or secret. The scan reads the same files as the loader.

### Tests and review
The new `tests/surface/card-find.test.ts` compares the scan with the loader and counts the schema parses. The guard sweep and the timing are in the Attempt evidence. R3 review is by Codex.

### Risk
Low. A parser exception in a file that the scan does not parse no longer stops a card command. The card makes this a non-goal.

### Ownership
The aidlc maintainers own `src/artifacts/card.ts` and the CLI.

### Docs
No doc says how a card command finds its card. The changelog fragment `changelog.d/T0-FIND-CARD-SCAN.md` records the change.

## Attempt evidence
Attempt 1, base ce75dcb4. RED commit cfc7a226: the test with `findRegistryCard` as a stub that delegates to the loader. Logs: the card's scratch folder (`red.out`, `green.out`, `sweep.out`, `sweep-extra.out`, `sweep-exists.out`, `timing-wt.out`, `dod.out`).

RED, `node --test tests/surface/card-find.test.ts` on cfc7a226 (exit 1); each failure is the parse count only (for example `expected: 1, actual: 3`; test 10 `parses: 3` for `parses: 1`, status and stderr equal):
```
not ok 1 - findRegistryCard equals the loader's find: the canonical file after a card naming the id in a second front-matter id line and its body [R1] [R2]
not ok 2 - findRegistryCard equals the loader's find: an earlier file with the same id [R1] [R2]
not ok 3 - findRegistryCard equals the loader's find: a file whose name differs from its id [R1] [R2]
not ok 4 - findRegistryCard equals the loader's find: a file that fails to parse before the match [R1] [R2]
not ok 5 - findRegistryCard equals the loader's find: an unreadable later file [R1] [R2]
not ok 6 - findRegistryCard equals the loader's find: an archived card [R1] [R2]
not ok 7 - findRegistryCard equals the loader's find: an unknown id [R1] [R2]
not ok 8 - findRegistryCard equals the loader's find: an archive read failure after an active match [R1] [R2]
not ok 10 - card commands find their card through the scan: one parse for a three-card registry [R3]
# tests 10
# pass 1
# fail 9
```

Guard sweep, each change alone in `src/artifacts/card.ts`, `node --test tests/surface/card-find.test.ts`, then restored:
| Guard (loosened form) | Failing tests |
| --- | --- |
| return at the match (and no archive read after a hit) | 5 unreadable later file, 8 archive read failure, 9 reads |
| stop at a failed parse of a match (`return` for `continue`) | 4 file that fails to parse before the match |
| `id:` test over the whole text | 1 canonical file |
| any front-matter `id` line | 1 canonical file |
| archive findings kept | 6 archived card |
| no sort | 9 reads |
| later regular files not read (`statSync` skip after the hit) | 9 reads |
| a parse of every file | 1-8 and 10 (every count) |
| no skip of the parse after the hit (`hit ? undefined :` removed) | 2 earlier file with the same id |
| no name filter (`.md`, not `_`) | 9 reads |
| no missing-directory skip (`existsSync`) | none in card-find.test.ts; DoD files fail: `card-goal.test.ts` 1, 3; `mutants.test.ts` 9; `web-guidance.test.ts` 144, 192, 193, 195-198 |

Timing, `specs/tasks` of this worktree at base ce75dcb4 (580 files, no archive), Node v22.23.1, Windows 11, id T0-REVIEWER-UTF8:
```
{"node":"v22.23.1","files":580,"cards":580,"errors":0,"ids":580,"identical":580,"id":"T0-REVIEWER-UTF8","loadMs":{"min":"702.8","median":"740.4"},"scanMs":{"min":"30.5","median":"31.9"}}
```

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `tests/surface/card-find.test.ts` tests 1-8 (DoD TAP 406-413) | pass |
| 2 | `tests/surface/card-find.test.ts` test 9 (DoD TAP 414) | pass |
| 3 | `tests/surface/card-find.test.ts` test 10 (DoD TAP 415) | pass |
| 4 | the other 32 DoD files, `web-guidance.test.ts` included; `git diff origin/main --stat -- tests/` lists only `tests/surface/card-find.test.ts` (106 insertions) | pass |
| 5 | guard sweep table above | each guard fails a test |
| 6 | timing above: loader's find median 740.4 ms, scan 31.9 ms, 580 of 580 ids identical | recorded |
| 7 | `changelog.d/T0-FIND-CARD-SCAN.md`; `changelog-fragments.test.ts` in the DoD | pass |
| 8 | `npm run typecheck`, `npm run check:tree` in the DoD | pass |

DoD on 2ad9d2b4 (the `dod_command`), exit 0 in 150 s:
```
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit
> aidlc@0.2.0 check:tree
> node --test tests/core/parse-guard.test.ts tests/infra/update-json.test.ts tests/surface/layers.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/prose.test.ts tests/surface/test-audit.test.ts tests/surface/test-temp.test.ts
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
ok 406 - findRegistryCard equals the loader's find: the canonical file after a card naming the id in a second front-matter id line and its body [R1] [R2]
ok 407 - findRegistryCard equals the loader's find: an earlier file with the same id [R1] [R2]
ok 408 - findRegistryCard equals the loader's find: a file whose name differs from its id [R1] [R2]
ok 409 - findRegistryCard equals the loader's find: a file that fails to parse before the match [R1] [R2]
ok 410 - findRegistryCard equals the loader's find: an unreadable later file [R1] [R2]
ok 411 - findRegistryCard equals the loader's find: an archived card [R1] [R2]
ok 412 - findRegistryCard equals the loader's find: an unknown id [R1] [R2]
ok 413 - findRegistryCard equals the loader's find: an archive read failure after an active match [R1] [R2]
ok 414 - findRegistryCard reads what the loader reads, in its order, files after the match included [R1]
ok 415 - card commands find their card through the scan: one parse for a three-card registry [R3]
# tests 782
# suites 32
# pass 776
# fail 0
# cancelled 0
# skipped 6
# todo 0
```

---
id: T0-MANIFEST-READ
title: "EvidenceStore.read returns the stored evidence manifest or undefined, and load and aidlc audit verify read through it"
status: merged
branch: T0-MANIFEST-READ
worktree: D:\wt\AIDLC\T0-MANIFEST-READ
allow_paths:
  - src/audit/manifest.ts
  - src/cli/main.ts
  - tests/surface/manifest-read.test.ts
  - specs/tasks/T0-MANIFEST-READ.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/manifest-read.test.ts tests/surface/manifest.test.ts tests/surface/verifier.test.ts tests/surface/verifier-binding.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/scenarios/audit.test.ts tests/scenarios/seal-binding.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/evidence-id.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-amend-continue.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `EvidenceStore` (`src/audit/manifest.ts:89`) shall have a public `read(): Manifest | undefined` with the reading of `load` on main (`:101-102`): when `existsSync(this.manifestFile())` is true it returns `Manifest.parse(JSON.parse(readFileSync(<file>, 'utf8')))`, else `undefined`. It creates no file or directory; a malformed file throws the `SyntaxError` of `JSON.parse`, a schema-invalid one the `ZodError` of `Manifest.parse`, and an error of the read after the existence test propagates unchanged. No catch.
  - R2. `load` (`manifest.ts:100`) shall return the manifest `read()` gives, else main's default object `{ schemaVersion: 1, goalId, generation, revision, createdAt: now, entries: [], models: [] }` (`:103`), with no existence test or parse of its own. Its signature and its callers (`src/cli/main.ts:1711`, `:1746`, `src/loop/card-runner.ts:4166`) stay as on main.
  - R3. The `audit verify` action shall take its manifest from `ev.read()` in place of the parser at `src/cli/main.ts:1693`, and the import at `:56` shall drop `Manifest`, which only that parser uses; `existsSync` and `readFileSync` stay imported (other uses, such as `:180`). In `main.ts` only these two lines change.
acceptance:
  - 1. `tests/surface/manifest-read.test.ts`, new, a store under a `tmpDir` root with no evidence directory. `read()` is `undefined` and the root stays empty; `load('g1', 2, 3, T)` deep-equals the literal default object of R2 and the root stays empty. RED is behavioural: the RED commit holds this file and a stub `read()` that returns `this.load('', 0, 0, '')`, so the typecheck passes and this test fails on its first assertion (the default object, not `undefined`). Without the stub each `read` test fails on `ev.read is not a function`, which is not the RED. [R1] [R2] [dod arm 3]
  - 2. Same file. A stored manifest without `entries` and `models`: `read()` and `load('other', 0, 0, <another time>)` both deep-equal it with `entries: []` and `models: []`. [R1] [R2] [dod arm 3]
  - 3. Same file. A file `{` makes `read()` and `load` throw `SyntaxError`, a file with `schemaVersion: 2` `z.ZodError`, and the file bytes stay. Under `failingFs('readFileSync', <manifest file>, <EACCES error>)` (`tests/infra/helpers.ts:147`) `read()` and `load` throw that same error object. [R1] [R2] [dod arm 3]
  - 4. Same file, through `runCliInProcess` on a `makeFixture` goal with no manifest: `audit verify --goal <id> --json` exits 0, its report has no `manifest` key and the goal's evidence directory does not exist after it; with `{` as the manifest, status 1, empty stdout and stderr `aidlc: <message of JSON.parse('{')>`. Passes on main and after: a guard of R3. [R3] [dod arm 3]
  - 5. The other DoD files pass unchanged. Reviewer-verified against the diff: `git diff origin/main...HEAD --stat -- tests/` lists only the new file; `git grep -n -E "Manifest\.(parse|safeParse)" -- src` gives only the line in `read`; `load` holds no `existsSync` or parse; in `src/cli/main.ts` only `:56` (`Manifest` dropped) and `:1693` change; `src/loop/card-runner.ts` and the `load` callers are unchanged. [R2] [R3] [dod arm 3]
  - 6. Guard sweep in the attempt evidence, each change alone, then restored: a catch in `read` returning `undefined` fails items 3 and 4; a `mkdirSync` of the store directory in `read` fails items 1 and 4; `models` left out of the default fails item 1; no `Manifest.parse` in `read` fails items 2 and 3; `ev.load` in `audit verify`, or a catch around `ev.read()` there, fails item 4. `load` keeping its own parse fails no test (equivalent; item 5 checks it). [R1] [R2] [R3] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 130
tdd: true
sweep: "Main 7c220331 (no src change since c12a0237). `git grep -n -E 'Manifest\\.(parse|safeParse)' -- src`: manifest.ts:102, main.ts:1693. `git grep -n -E '\\b(ev|evidence)\\.load\\(' -- src`: main.ts:1711, :1746, card-runner.ts:4166. `Manifest` in main.ts: :56, :1693 only. DoD files: a traced full suite on the prototype (`read` logged the test file of each call, children included, none unattributed) found exactly the 16 existing files of the DoD, plus test-temp-cleanup.test.ts, which reaches it only through a child run of verifier.test.ts; its 3 failures (outcome-panel, outcome-summary) never reached `read`. Docs: none describes the second parser; `docs/OPERATIONS.md:785` (the load refuses a malformed manifest with its SyntaxError or ZodError) stays true."
forbid: [network, "a change of src/loop/card-runner.ts", "removing or weakening an assertion"]
non_goals:
  - "a change of `load`'s callers, of `retain` and `seal`, or of their `updateJson` reads"
  - "a catch-and-default for a manifest that cannot be read, or any other change of the error behaviour"
  - "the `evals run` action (`main.ts:1638-1677`, card T0-EVALS-EXIT) and the review pool lines near `:1187` (T0-REVIEW-POOL-LIMIT)"
hygiene: "Issue 572 (audit index 532), Proposed work, under the contract agreed with Codex at bdbdbf8b: extract today's behaviour unchanged, no owner decision. The issue cites lines of fc3b8684; this card cites 7c220331. T0-EVALS-EXIT changes main.ts :1638-1677 at the same time; this card changes :56 and :1693 only, and the second to merge merges main and runs both DoDs. No changelog fragment: changelog.d/README.md asks a card to record its behaviour change and this card has none, as T0-PLANNING-LIMIT-CONSTANTS. Drafting prototype outside the repository, never committed: manifest.ts 7 added and 3 deleted, main.ts 2 and 2, the test 86 lines, 100 in all. The budget counts added plus deleted lines with this card committed on main before the run; edits of the card during the run count; its 5 tests pass and the typecheck is clean; with the item 1 stub only item 1 fails, on its assertion; each item 6 change fails the items named. DoD on main without the new file, Windows 11, Node 22.23.1: exit 0 in 120 s (check:tree 102 tests; 16 files, 305 tests, 296 pass, 9 skipped)."
doc_sync: none
---

# T0-MANIFEST-READ

## Deliverable
Issue 572, Proposed work: one reader of the evidence manifest. `EvidenceStore.read` holds today's existence test, read and parse, `load` adds its default object, and `aidlc audit verify` calls `read` in place of its own parser. No behaviour changes.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
`EvidenceStore.read` returns the stored evidence manifest, parsed, or undefined. `load` and `aidlc audit verify` now read through it.

### Why / Intent
Issue 572 asks for one reader of the evidence manifest. Before this change, `load` and `audit verify` each held their own copy of the parser.

### How / Behaviour
`read` holds the existence test, the read and the schema parse. `load` adds its default object when `read` gives undefined. `audit verify` calls `read`. No behaviour changes.

### System impact
Only `src/audit/manifest.ts` and two lines of `src/cli/main.ts` change. The callers of `load`, `retain` and `seal` stay the same.

### Security
No new input, command or permission. A malformed manifest still throws, so `audit verify` still fails closed.

### Tests and review
A new test file covers an absent, a stored, a malformed and an unreadable manifest, and `audit verify` in-process. The other DoD files pass unchanged. R3 review by Codex.

### Risk
Low. The change moves existing code. Each guard was loosened in turn and a test failed, except one equivalent form.

### Ownership
Card T0-MANIFEST-READ, goal g-20261201084024-2ee5b8, issue 572.

### Docs
No doc change. `docs/OPERATIONS.md` does not describe the second parser, and its text about a malformed manifest stays true.

## Attempt evidence

Attempt 1. RED commit 5050551c (test file and the stub `read()` that returns `this.load('', 0, 0, '')`): typecheck exit 0; `node --test tests/surface/manifest-read.test.ts` exit 1, only test 1 fails, on its first assertion:

```
not ok 1 - read of an absent manifest is undefined and creates no file or directory; load gives its default object [R1] [R2]
  error: |-
    Expected values to be strictly equal:
    + actual - expected
ok 2 - read and load of a stored manifest give it parsed, with the schema defaults, whatever load is passed [R1] [R2]
ok 3 - a malformed or schema-invalid manifest throws from read and load, and the file stays as written [R1] [R2]
ok 4 - a read failure after the existence test propagates unchanged from read and load [R1] [R2]
ok 5 - aidlc audit verify: an absent manifest reports no manifest and creates no directory; a malformed one fails the command [R3]
# pass 4
# fail 1
```

GREEN commit ea8c4eb1. DoD, exit 0 in 101 s (Windows 11), raw tail of each arm:

```
> tsc -p tsconfig.test.json --noEmit
(no output)
check:tree: # tests 102 # suites 26 # pass 102 # fail 0 # cancelled 0 # skipped 0 # todo 0
ok 243 - read of an absent manifest is undefined and creates no file or directory; load gives its default object [R1] [R2]
ok 244 - read and load of a stored manifest give it parsed, with the schema defaults, whatever load is passed [R1] [R2]
ok 245 - a malformed or schema-invalid manifest throws from read and load, and the file stays as written [R1] [R2]
ok 246 - a read failure after the existence test propagates unchanged from read and load [R1] [R2]
ok 247 - aidlc audit verify: an absent manifest reports no manifest and creates no directory; a malformed one fails the command [R3]
# tests 310
# suites 5
# pass 301
# fail 0
# cancelled 0
# skipped 9
# todo 0
```

Item 5 commands on ea8c4eb1:

```
$ git diff origin/main...HEAD --stat -- tests/ src/loop
 tests/surface/manifest-read.test.ts | 86 +++++++++++++++++++++++++++++++++++++
 1 file changed, 86 insertions(+)
$ git grep -n -E "Manifest\.(parse|safeParse)" -- src
src/audit/manifest.ts:103:    return existsSync(f) ? Manifest.parse(JSON.parse(readFileSync(f, 'utf8'))) : undefined;
$ git diff origin/main...HEAD --stat
 src/audit/manifest.ts               | 10 +++--
 src/cli/main.ts                     |  4 +-
 tests/surface/manifest-read.test.ts | 86 +++++++++++++++++++++++++++++++++++++
 3 files changed, 95 insertions(+), 5 deletions(-)
```

| Item | Proof | Result |
|---|---|---|
| 1 | manifest-read.test.ts test 1 (ok 243); RED above | pass; RED failed on its first assertion |
| 2 | manifest-read.test.ts test 2 (ok 244) | pass |
| 3 | manifest-read.test.ts tests 3 and 4 (ok 245, ok 246) | pass |
| 4 | manifest-read.test.ts test 5 (ok 247) | pass |
| 5 | other 16 DoD files: 310 tests, 0 fail; item 5 commands above (main.ts changes only :56 and :1693; `load` holds no `existsSync` or parse) | pass |
| 6 | guard sweep below | each mutant fails the named items; M7 equivalent |
| 7 | typecheck exit 0; check:tree 102 pass | pass |

Guard sweep (each change alone on ea8c4eb1, `node --test tests/surface/manifest-read.test.ts`, then restored and compared byte for byte; test 3 and 4 are item 3, test 5 is item 4):

| Guard | Loosened form | Failing tests (items) |
|---|---|---|
| M1: no catch in `read` | `try { ... } catch { return undefined; }` | 3 4 5 (items 3, 4) |
| M2: `read` creates nothing | `mkdirSync(this.dir, { recursive: true })` in `read` | 1 5 (items 1, 4) |
| M3: default object has `models` | `models` left out | 1 (item 1) |
| M4: `audit verify` uses `read` | `ev.load(id, 0, 0, now)` | 5 (item 4) |
| M5: no catch around `ev.read()` in `audit verify` | `try { mf = ev.read() } catch { mf = undefined }` | 5 (item 4) |
| M6: `Manifest.parse` in `read` | raw `JSON.parse` result | 2 3 (items 2, 3) |
| M7: `load` has no parse of its own | `load` keeps main's existence test and parse | none: equivalent, both parse the same file with the same schema, so no input tells them apart; item 5 checks it in the diff |

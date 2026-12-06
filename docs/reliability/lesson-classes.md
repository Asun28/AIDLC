# Lesson classes: which mistakes the lessons repeat, and what holds each

Study of 2026-12-02. The owner asked for it after reading the `/correct` skill of pstack
0.15.50. Intent: `intent/lesson-classes.md`.

Population. `docs/LESSONS.md` at commit 18c09892: 320 lesson lines, 315 active. A lesson
added after that commit is in no count of this record. Review findings and card runs were
read from `.aidlc/` on the same day. They are local state records, not data that a commit
freezes. Card files and tests were read on main at ec768aa3.

CI cohort. The 215 distinct card runs with `startedAt` from 2026-11-18T00:00:00Z and before
2026-12-02T00:51:33.121Z. The later run of T0-ARCH-DOC-SYNC is outside it.

Both readers' assignments, line by line: `docs/reliability/lesson-classes.json`.

## Result
- Two readers classed the 315 active lessons apart. Codex gpt-6-astra found 58 classes with
  240 repeats. A Claude subagent found 50 classes with 248 repeats. Each left 17 lessons
  in no class. A repeat is a lesson after the first of its class.
- The readers agree on the largest class and on 30 of its lessons. The table lists the 20
  classes that share four or more lessons.
- Of the 1,277 lesson pairs that Codex puts in one class, Claude puts 881 in one class
  (69%). Of Claude's 1,549 pairs, Codex puts 881 in one class (57%). Counts below the
  level of the table are estimates.
- By actor (Claude's reading): implementer 180 lessons, card writer 79, coordinator 39.

## Levels
The `/correct` skill fixes a class at the highest level that works:
1. Architecture: the mistake cannot happen.
2. A type, a lint or a CI check whose error names the fix.
3. A behaviour test.
4. Docs or agent rules, for judgment only: nothing fails when an agent skips them.

A lesson line is level 4.

## Classes both readers found

"Lines" are line numbers of `docs/LESSONS.md` that both readers put in the class. "Level" is
the highest level a fix could have. Rows 1 to 10 carry an assessment by both readers. The
other rows were not assessed.

| # | Class (Claude slug; Codex slug) | Lines in both | What holds it today | Level | Next move |
|---|---|---|---|---|---|
| 1 | A test that pins what the card changes is outside the card's DoD or `allow_paths` (`existing-pin-missed`; `missed-test-impact`) | 30: 73, 84, 94, 103, 113, 116, 121, 131, 140, 173, 180, 181, 182, 184, 191, 200, 208, 213, 227, 243, 252, 255, 258, 262, 266, 294, 316, 325, 326, 328 | CI, after the R3 pass. `npm run check:tree` when the card's DoD names it | 2: the tests run before review, and a fixed list holds a part of the class. Both readers first named level 1; running every test does not put a pinned file in `allow_paths` | T0-TYPECHECK-TREE (level 2, for the tests of the list). T1-DOD-GATE and plan `execution-gate` wait for the owner |
| 2 | Tests stay green when a stated rule, clause or case is removed (`unpinned-rule`; `missing-test-cases`, `weak-assertions`, `indistinguishable-fixtures`) | 24 | Nothing. `aidlc card mutants` writes an advisory report | 2 or 3 | None: the mutant report stays advisory |
| 3 | A change reaches one site and another reader or caller keeps the old behaviour (`sibling-site-missed`; `incomplete-consumer-sweep`) | 11: 23, 57, 117, 127, 129, 218, 236, 257, 260, 271, 304 | Nothing general | 1, one fact at a time | None in this study |
| 4 | A card sentence about existing code or a tool is false (`card-claim-unchecked`; `card-code-mismatch`) | 10: 39, 67, 89, 145, 147, 168, 171, 217, 263, 302 | Nothing. A second reader of the draft finds some | 4 | Judgment |
| 5 | Code reads a format with its own pattern where a parser owns it (`reimplemented-reader`; `parser-divergence`) | 9: 26, 54, 55, 82, 108, 207, 238, 282, 301 | Source scans for three readers (`tests/core/parse-guard.test.ts`, `tests/infra/update-json.test.ts`) | 2 | The architecture audit of 2026-11-28 (issue 532) |
| 6 | The parts of one card cannot all be met (`unmeetable-contract`; `forbid-conflict`) | 7: 110, 165, 185, 197, 205, 212, 225 | Nothing at registration. `aidlc card amend` after the stop | 4 | Judgment |
| 7 | A pattern or guard covers only the forms its author listed (`listed-forms-only`; `syntax-gaps`, `guard-denylist`) | 9 | Each guard's own rows | 3 | None in this study |
| 8 | A card promises a guarantee over every input or interleaving (`unbounded-guarantee`; `atomicity-overclaim`, `unspecified-input-contract`) | 11 | One locked section per goal command for the concurrency half (T1-GOAL-UPDATE) | 4 for the rest | Judgment |
| 9 | Code accepts a record after checking some of its fields (`partial-record-check`; `incomplete-record-check`) | 7: 21, 40, 58, 64, 204, 224, 288 | The zod schemas at the boundary, where used | 1 | None in this study |
| 10 | Outside text is printed raw or joined into a path (`outside-text-trusted`; `unsafe-path-read`, `unescaped-data`) | 7 | Per site: `tests/scenarios/narration-quote.test.ts`, `tests/core/parse-guard.test.ts` | 2 | None in this study |
| 11 | A change of one rule changes what main decides for other inputs (`main-behaviour-changed`; `syntax-gaps`) | 4: 36, 37, 274, 280 | not assessed | | |
| 12 | A RED, revert or mutant row is recorded as proof although it failed earlier (`proof-row-unverified`; `masked-red`) | 5: 48, 158, 261, 272, 319 | not assessed | | |
| 13 | A document sentence claims more than the code does (`doc-wider-than-code`; `unconditional-doc-claim`) | 5: 17, 111, 146, 149, 153 | not assessed | | |
| 14 | Evidence the review must judge is not in the review input (`not-in-review-input`; `invisible-evidence`) | 4: 76, 128, 281, 313 | not assessed | | |
| 15 | A reported number comes from another value or population (`measure-wrong-source`; `wrong-metric-source`) | 4: 24, 28, 29, 269 | not assessed | | |
| 16 | A commit moves the candidate after `aidlc card attempt` pinned it (`candidate-moved-after-pin`; `candidate-after-pin`) | 4: 92, 99, 105, 317 | not assessed | | |
| 17 | A check is loosened to pass (`loosened-to-pass`; `weakened-repair`) | 4: 79, 114, 142, 169 | not assessed | | |
| 18 | A process is signalled by a name, a reused pid or a derived start time (`unproven-process-identity`; `unsafe-process-identity`) | 4: 157, 249, 293, 295 | not assessed | | |
| 19 | A card is registered without measuring it against a size limit (`card-size-unmeasured`; `budget-underestimate`) | 4: 177, 178, 309, 327 | not assessed | | |
| 20 | A throw, an early return or a failed append skips the step that settles or records state (`state-lost-on-failure-path`; `lost-recovery-fact`) | 4: 74, 95, 296, 298 | not assessed | | |

## Class 1 in the CI record
In the CI cohort, 14 of the 215 card runs failed CI after an R3 pass, and 13 more review
decisions followed. The failing check of each, from the failed job log:

| Kind of check | Count | Cards |
|---|---|---|
| A test that `check:tree` runs today | 5 | T1-TEST-AUDIT-LIST-2, T0-PREFETCH-TIMEOUT, T0-DOD-VENV, T0-PROTECT-GIT, T0-BOARD-SUPERSEDED |
| A document pin that `check:tree` does not run | 3 | T1-WEB-SKILL-GUIDANCE, T0-PR-TEMPLATE, T0-STE-WRITING-RULE |
| `npm run bench -- --check` | 2 | T1-CONTINUE-REVIEW, T0-PATH-MATCH-CORE |
| Tests merged on main after the base sync | 1 | T1-REVIEW-FOLLOWUP-ISSUE-2 |
| A test that fails on Linux only | 1 | T1-WEB-VERSION |
| A flake | 2 | T0-CARD-PHASE-DOC, T0-EVAL-SKILL-CHECK |

The first three cards of row 1 failed before `check:tree` existed. The other two had a
`dod_command` that did not name it.

## Lessons read for retirement
No lesson is retired. Each candidate asks for more than a merged check holds:
- Lines 130 and 233 also ask for the helper that removes the directory.
  `tests/surface/test-temp.test.ts` fails on a call or a reference to three named
  temporary-directory functions outside four allowed helpers.
- Line 258 asks for the source-scanning tests before the first SHIP and before the last R3
  decision is spent. The list of T0-TYPECHECK-TREE holds a part of those tests.
- Lines 102 and 156 name one place in `CHANGELOG.md`. `changelog.d/` fragments are the form
  for new entries since 2026-11-17, and T1-CHANGELOG-FRAGMENTS left writes to
  `CHANGELOG.md` possible.

## Other counts of the study
- Delivery. The median active lesson has 458 bytes. The first R3 pass fills 3,000 bytes
  from the newest rule back (`src/artifacts/lessons.ts:282`). That fill admits 6 of the 297
  active NEVER or ALWAYS rules.
- Reviewer tags. 781 findings carry a `(class: <slug>)` tag, with 599 slugs. 3 slugs occur
  in more than one card family.
- Re-raised findings, since 2026-11-10. 559 formal blocking findings, 66 re-raised by a
  later decision. 42 of the 66 have no repro and no dispute on record. This count is not
  limited to the time between the re-raise and the next decision.
- Nearest earlier lesson. 184 lessons have an earlier lesson that both readers put in the
  same class. Word overlap with idf weights ranks one in the top 3 for 95 of them (52%).
- Shared write target. Of the 219 card files added since 2026-11-18, 116 list
  `docs/OPERATIONS.md`. It is the only shared path of 4,735 card pairs. Waits were not
  measured.

## Method
1. Snapshot `docs/LESSONS.md` and `docs/LESSONS-RETIRED.md`. Leave out retired lines.
2. Give two readers the same brief and no sight of each other. The brief asks for:
   - one mistake class for every active lesson, or `single` when no other lesson states the
     same mistake;
   - a class only where its lessons come from two or more card families (`T0-X` and
     `T0-X-2` are one family);
   - a slug and one sentence that defines the mistake, not the remedy;
   - for the ten largest classes, the check that fails today (opened and confirmed, with
     file and line) and the highest level that could hold the class.
3. Count the lessons both readers put in one class. Count the pairs of one reader's class
   that the other reader also puts in one class. Keep a class that shares four or more.
4. For a kept class with a fix at level 1 to 3, find the past failures that the fix catches.
   Run the check on those commits before a card asks for it.
5. Retire a lesson only when a merged check holds its whole rule: `aidlc lessons retire
   --line <n> --by <m> --reason "<why>"`, where line `<m>` is a `NOTE` that names the check.

Limits. The classes come from lesson text, and a lesson is written only when a session
closes a card. A reader chooses where a class ends: the two readers split classes 2, 7, 8
and 10 differently. The level column is a reading of the code, not a test of a fix.

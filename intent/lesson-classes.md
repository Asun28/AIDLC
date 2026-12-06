---
slug: lesson-classes
title: The largest class of repeated lessons gets a check that every card's typecheck runs
author: asun28 (owner); drafted by the coordinator session
status: accepted
created: 2026-12-02T01:00:00Z
source: human
---

# Intent: The largest class of repeated lessons gets a check that every card's typecheck runs
Author: asun28 (owner); drafted by the coordinator session. Status: accepted.

## Problem
The owner pasted an article on pstack on 2026-12-02 and asked for a study, a plan and cards
that the coordinator and Codex gpt-6-astra both accept. The article describes 24
`principle-*` skills and the `/correct` skill (pstack 0.15.50, `github.com/cursor/plugins`
at eb55343a, MIT). `/correct` groups repeated mistakes into classes. It fixes each class at
the highest level that works: architecture, then a check whose error names the fix, then a
behaviour test, then docs. It asks for proof that a new check fails on a past mistake. It
drops a rule once the mistake cannot happen.

`intent/pstack-study.md` deferred `/correct` on 2026-11-07, because a lesson carries no
class. `intent/codebase-first-study.md` reopened it on 2026-11-25 with one class counted by
hand, which became `npm run check:tree` (T0-CHECK-TREE).

Lessons were measured in `docs/LESSONS.md` at 18c09892, cards and tests on main at
ec768aa3. Record: `docs/reliability/lesson-classes.md`.

- The frozen file holds 320 lessons, 315 active. Of the 139 lessons dated 2026-11-18 or
  later, 137 remain active. The 139 entries average 9.3 a day. A review prompt takes rules
  up to 3,000 bytes (`src/artifacts/lessons.ts:282`): 6 of the 297 active rules fit. Five
  lines were ever retired.
- A reviewer's `(class: <slug>)` tag does not count repeats: 781 tagged findings carry 599
  slugs, and 3 slugs occur in more than one card family.
- Two readers classed the lessons apart. Codex found 58 classes with 240 repeats; a Claude
  subagent found 50 classes with 248 repeats. Both name the same largest class, with 30
  lessons in common: a test that pins what the card changes is outside the card's DoD or
  `allow_paths`. Ten of the 30 are dated after T0-CHECK-TREE merged.
- In the cohort of the record (215 card runs started from 2026-11-18), 14 failed CI after
  an R3 pass, and 13 more review decisions followed. The failing check, from each job log:
  5 tests that `check:tree` runs today, 3 document pins it does not run
  (`tests/surface/readme.test.ts` twice, `tests/surface/claude-md-dupes.test.ts` once),
  2 bench ceilings, 1 test merged on main after the base sync, 1 Linux-only failure and
  2 flakes.
- A comment in `specs/tasks/_TEMPLATE.md` asks each `dod_command` for `check:tree`. Nothing
  checks it. 143 of the 147 `todo` cards do not name it, and 15 of the 125 cards added since
  2026-11-26 do not. T0-PROTECT-GIT and T0-BOARD-SUPERSEDED were two of the 15: each failed
  CI on a test of the list. The keep rule of T0-CHECK-TREE allows one such failure in 200
  cards.
- Eight test files that read `src/` or `tests/` whole were added after T0-CHECK-TREE. No
  card added one to the list, although T0-CHECK-TREE left that to each card.
- 134 of the 147 `todo` cards run `npm run typecheck` as a DoD arm. 12 run `npm run check`,
  which calls it, and 1 runs neither. CI calls it in five job runs
  (`.github/workflows/ci.yml:39`, `:61`).

## Proposed outcome
1. In this repository, `npm run typecheck` also runs `npm run check:tree`, so a card's DoD
   that runs the typecheck runs the list.
2. The list gains the three document pins and the eight whole-tree tests. A test fails
   when a file under `tests/` holds the call form of the card and is outside the list.
3. `docs/reliability/lesson-classes.md` records the classes, the levels and the method.
   `docs/reliability/lesson-classes.json` holds both readers' assignments.

This is a check at level 2 for one part of the class. It does not put a pinned file in a
card's `allow_paths`, and it does not run every test. The guard reads one call form: it
does not find every new whole-tree test.

## Affected users and systems
Every session that runs a card's DoD in this repository, and the five CI job runs that call
the typecheck: each `npm run typecheck` takes 6 to 11 s more. The twenty files ran three
times in 6.3 s to 7.6 s at ec768aa3; eighteen of them took 10.2 s and 11.0 s earlier the
same day. `aidlc card mutants` runs the DoD once a mutant and takes the same per mutant. No
file under `src/` changes, and no downstream repository changes: `aidlc init` installs
neither `package.json` nor this card template.

## Constraints
- No new gate in `aidlc cards validate`, no configuration key and no change to another
  card file.
- The loop records its own DoD run and reads it nowhere (`src/loop/card-runner.ts:1751`).
  Until T1-DOD-GATE merges, the list stops only a session that reads its DoD output.
- No lesson is retired. Codex read the candidate lines: each asks for more than the list
  holds (lines 130, 233, 258), and `changelog.d/` fragments did not end writes to
  `CHANGELOG.md` (lines 102, 156).

## Cut or deferred
- A failed loop-run DoD as a failed attempt: card T1-DOD-GATE of plan `execution-gate`
  (2026-11-17) is `todo` and needs no secret scan. The owner decides when it runs.
- CI before the R3 decision is spent: 6 of the 14 failures need CI or a build. Plan
  `execution-gate` starts CI beside R3 and does not wait for it, and its publish cards need
  a local secret scan (`gitleaks` is not installed on the owner's machine). Early CI would
  not end platform failures, flakes or a base that moves. The owner decides.
- `npm run bench -- --check` in every DoD: it compares the `dist` entry, and a build in
  the worktree changes which entry `bin/aidlc.js` loads there. Lesson line 213 stays.
- Repair text or a refusal for a re-raised finding: 42 of 66 re-raised findings have neither
  a repro nor a dispute on record. Two points stop a card. `aidlc review repro` compares the
  finding's first candidate, not the latest blocked one (`src/review/repro.ts:213`). The
  repaired candidate must be recorded before `review repro` compares it, so a refusal of
  that record until a repro exists would block its own prerequisite. Three earlier keep
  rules of this kind have no recorded evaluation (issue 584). Evaluate those first.
- A companion skill adapted from `/correct`, and a rule table in `CLAUDE.md`: nothing in the
  loop would call the skill, and 315 rules do not fit a file capped at 200 lines. The
  record holds the method.
- A print of the nearest earlier lessons at `aidlc card close --lesson`: by word overlap it
  holds a same-class lesson for 95 of 184 repeats (52%).
- A class field on a lesson: no reader of it is named.
- `docs/OPERATIONS.md` as a shared write target: 116 of 219 recent cards list it, and it is
  the only shared path of 4,735 card pairs. Those pairs are possible conflicts, not
  measured waits. Reopen with a count of waits among cards that were ready together.
- A budget that does not count deleted lines: no lesson records a deletion that a budget
  stopped.
- The other large classes: `docs/reliability/lesson-classes.md` names what holds each.

## Open questions
- (none)

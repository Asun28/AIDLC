---
slug: ste-writing
title: New prose in cards and docs follows STE-inspired targets, so reviewers read shorter claims with stated conditions and every session reads fewer tokens
author: asun28 (owner); drafted by the coordinator session
status: accepted
created: 2026-12-01T12:40:00Z
source: human
---

# Intent: New prose in cards and docs follows STE-inspired targets, so reviewers read shorter claims with stated conditions and every session reads fewer tokens
Author: asun28 (owner); drafted by the coordinator session. Status: accepted.

## Problem
Card and doc edits sometimes take extra review decisions. The owner asked on 2026-12-02 to
apply ASD-STE100 (Simplified Technical English) rules at about 80% strictness to new cards
and docs: the result first, one action or one fact a sentence, a strict sentence length,
active voice, and no pleasantries or padding. Chat and console output are out of scope.
Existing cards and docs stay as they are. The owner expects a token saving too.
The coordinator and Codex gpt-6-astra agreed the plan in two rounds on 2026-12-02.

Measured on main at 51485a2b with a heuristic sentence splitter (recipe below):
- Cards first added in the commits that `git log --since=2026-11-18 --diff-filter=A` lists
  (committer date, local midnight +13:00), files still present, `_TEMPLATE.md` excluded:
  205 cards, median 1,689 words a file. An author-date filter gives 207 cards (Codex).
  Their 2,372 requirement and acceptance items have a mean of 51.9 words; 52% are over 40
  words and 30% are over 60 words.
- `docs/OPERATIONS.md` holds 69,794 words. Its mean sentence has 26.8 words; 43% of its
  sentences are over 25 words. `docs/ARCHITECTURE.md`: mean 28.0, 44% over 25.
  `changelog.d/` fragments: mean 29.5, 51% over 25. `REVIEW.md`: mean 14.0, 10% over 25.
- `docs/LESSONS.md` holds 305 lesson lines in 145,135 bytes, a mean of 76 words a line.
  Each PREPARE directive carries the newest five lines. A review prompt takes NEVER and
  ALWAYS lines up to 3,000 bytes (`src/artifacts/lessons.ts:282`), so shorter lines let
  more lessons fit.
- In the 7 days to 2026-11-29, 8 of 67 R3 blocks rested only on findings that cite prose
  (hygiene of `specs/tasks/T0-CARD-WRITING-RULES.md`). `docs/LESSONS.md` lines 146, 149,
  153, 231 and 242 record a block or a pre-review finding on a doc sentence. Each sentence
  held only under an unstated condition, said more than its test, or summarized a clause.
  This is an association, not a measured cause.

The templates already meet the targets. `specs/tasks/_TEMPLATE.md` has 13% of its sentences
over 25 words; the intent, spec and plan templates have 0 to 5%. A rewrite of the templates
would add review work for little gain, so this intent does not ask for one.

## Proposed outcome
1. The `### Writing density` section of `CLAUDE.md` and `templates/CLAUDE.aidlc.md` states
   the targets for new prose in cards and docs. Every session and subagent loads it.
2. The planner agent and both card templates state the targets for card items. A
   requirement states one behaviour, its condition first where applicable, in at most 40
   words. An acceptance item names its proof and its requirement.
3. The lessons header asks a new entry for one rule sentence of at most 25 words and at
   most two evidence sentences.

"80% strictness" means: targets, not gates; no STE approved dictionary; technical terms
allowed; a needed condition, exception or exact term wins over a shorter sentence.

## Affected users and systems
Every session that writes a card or a doc after the merge: the coordinator, the planner
agent, the implementer and the session that writes a lesson at CLOSE. A downstream
repository gets the changed templates only in the files and the `CLAUDE.md` section that
`aidlc init` creates (`templates/CLAUDE.aidlc.md`, `templates/cards/_TEMPLATE.md`,
`templates/claude/agents/planner.md`, `templates/docs/LESSONS.md`). `aidlc init` skips an
existing file unless forced (`src/scaffold/init.ts:116`) and keeps an existing aidlc
section (`src/scaffold/init.ts:169`). Updating existing installations is outside this intent.

## Constraints
- No gate: no `aidlc cards validate` finding, no test of prose style, no REVIEW.md change.
  The reviewer does not block on these targets.
- The targets apply to text a change adds, in a new or an existing file. They are no reason
  to rewrite existing prose.
- `CLAUDE.md` stays within 200 lines (192 at b57b6c8f) and ends with
  `templates/CLAUDE.aidlc.md` verbatim.
- Cards that edit the planner or the card templates run after T0-CARD-WRITING-RULES, which
  edits the same lines (goal g-20261201122252-f508a1).
- Every effect is an estimate until measured. After 30 new cards merge, compare with the
  numbers above: words a card, words an item, items a card, R3 decisions a card, and
  prose-only R3 blocks.

## Measurement recipe
Script: split text after `.`, `;`, `!` or `?` followed by white space, at a list marker and
at a blank line. Drop fenced code. Count an inline code span or a URL as one word. Drop
sentences under 3 words. Items: lines that match `^  - (R[0-9]+|[0-9]+)\. ` in the card
files; words = fields after the marker. Cohort: `git log --since=<date> --diff-filter=A`
on `specs/tasks/`, which filters by committer date; use the same filter when comparing.

## T0 draft trial (issue 1387)
A new T0 card starts a small patch with a failing test and prototypes only for unresolved
feasibility. Prototype diffs, mutant transcripts and sizing arithmetic stay in a draft file
outside the tracked card, such as under the ignored `_local/` (issue 1382). The card keeps its
scope, binding requirements and evidence checks. The trial changes no registered card and adds
no gate. For two weeks after the merge, compare short and full T0 cards on first-pass R3, STOP
rate and tokens per merge, and record each card's advisory apart from its length. A blocking
rule needs a separate owner decision.

## Cut or deferred
- A rewrite of existing cards, docs or templates: the owner excluded existing text, and
  the templates already meet the targets.
- A prose linter or a sentence-length check: a gate brings false refusals.
- A change to the CLOSE narration lesson hint: tests pin its text
  (`tests/scenarios/lesson-dup.test.ts:18`).
- A `bench/` report script for the measurement: defer until repeated reports are needed.
- Code comments, commit messages and PR bodies (T0-PR-TEMPLATE owns PR bodies).

## Open questions
- (none)

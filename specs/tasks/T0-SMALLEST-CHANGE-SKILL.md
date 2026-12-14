---
id: T0-SMALLEST-CHANGE-SKILL
title: "aidlc init installs a companion skill smallest-change, adapted from DietrichGebert/ponytail, and the implementer reads it before GREEN"
status: todo
branch: T0-SMALLEST-CHANGE-SKILL
worktree: D:\wt\AIDLC\T0-SMALLEST-CHANGE-SKILL
allow_paths:
  - templates/claude/skills/smallest-change/SKILL.md
  - .claude/skills/smallest-change/SKILL.md
  - templates/claude/agents/implementer.md
  - .claude/agents/implementer.md
  - templates/docs/THIRD-PARTY-NOTICES.md
  - docs/THIRD-PARTY-NOTICES.md
  - docs/OPERATIONS.md
  - docs/references/README.md
  - tests/surface/templates.test.ts
  - tests/infra/init.test.ts
  - changelog.d/T0-SMALLEST-CHANGE-SKILL.md
  - specs/tasks/T0-SMALLEST-CHANGE-SKILL.md
dod_command: npm run typecheck && node --test tests/infra/init.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The skill `smallest-change` shall be one ASCII file of at most 3500 bytes, the same in `templates/claude/skills/` and `.claude/skills/`, whose front matter opens with `name: smallest-change` and a folded `description: >-`.
  - R2. The skill shall carry the attribution line `Adapted from DietrichGebert/ponytail (MIT, (c) 2026 DietrichGebert); notice in docs/THIRD-PARTY-NOTICES.md.`
  - R3. Both copies of `THIRD-PARTY-NOTICES.md` (`docs/`, `templates/docs/`) shall carry a section `## DietrichGebert/ponytail (MIT)` that names the skill, the upstream URL and revision `5cc613617728`, then the upstream MIT license text whole.
  - R4. Both copies of `implementer.md` shall tell the implementer to read `.claude/skills/smallest-change/SKILL.md` before GREEN.
  - R5. The skill text shall state (a) the card's `allow_paths`, `budget` and acceptance items as the scope; (b) the test first, as the tdd skill and the card's `tdd:` field say, with no exemption for a small change.
  - R6. The skill text shall state (a) the two lists made before writing: the places the change must reach and the breaks it could cause users; (b) the options in this order: leave out what no item asks for, the codebase, the standard library or platform, an installed dependency, one clear line, the least code.
  - R7. The skill text shall state that no dependency is added for a few lines, and that the package check the project's CLAUDE.md sets runs first, where the project sets one.
  - R8. The skill text shall state the upstream rules: finish every part, no code that no acceptance item asks for, the shortest complete diff, comments for reasons only, callers grepped before a bug fix, moved code keeps its checks, the option correct on edge cases, the `shortcut:` comment.
  - R9. The skill text shall state that no change cuts validation at a trust boundary, error handling that prevents data loss, security, accessibility, calibration that real hardware needs, or anything an acceptance item asks for.
  - R10. The skill text shall state (a) that an item asking for more than the need is built as stated and named in the report; (b) that the card contract is never changed; (c) that the report names the parts left out, each check not run and each risk, the implementer report in a lane.
  - R11. The skill shall hold no session mode, no levels, no `argument-hint`, no persona sentence such as upstream's "You are a lazy senior developer", and no exemption of a trivial change from a test.
  - R12. `aidlc init` shall install `.claude/skills/smallest-change/SKILL.md` in the target repository.
  - R13. The Setup section of `docs/OPERATIONS.md` shall name the skill in the companion skills group of its init sentence and list `.claude/skills/smallest-change/SKILL.md` in its path list.
  - R14. The Companion skills table of `docs/OPERATIONS.md` shall carry a `smallest-change` row stating (a) BUILD before GREEN; (b) read by the implementer agent; (c) named by no directive; (d) that it must not exempt a change from RED or the `tdd:` field, change the card contract, or cut validation, data-loss error handling, security or accessibility.
  - R15. `docs/references/README.md` shall carry a source row for DietrichGebert/ponytail with revision `5cc613617728`, what was taken and where it landed.
  - R16. `changelog.d/T0-SMALLEST-CHANGE-SKILL.md` shall state in one line that `aidlc init` installs the adapted skill and that the implementer reads it before GREEN.
acceptance:
  - 1. `tests/surface/templates.test.ts` gains one test after the T0-UI-VERIFY-SKILL test. For the template skill file it asserts at most 3500 bytes, ASCII, front matter that matches `^---\nname: smallest-change\ndescription: >-\n( {2}\S.*\n)+---\n`, and the R2 line with runs of white space read as one space. RED on main, where the file is missing. [R1] [R2] [dod arm 2]
  - 2. Same test. In both notices copies the ponytail section holds `smallest-change`, the URL, `revision 5cc613617728` and `MIT License\n\nCopyright (c) 2026 DietrichGebert\n`, and its license text equals the mattpocock section's text with the holder changed. Both implementer copies hold "Before GREEN, read `.claude/skills/smallest-change/SKILL.md`". [R3] [R4] [dod arm 2]
  - 3. `tests/infra/init.test.ts`, the test of an empty directory, lists `.claude/skills/smallest-change/SKILL.md`, and the pinned Setup sentence names the skill in the companion group. RED on main. [R12] [R13] [dod arm 2]
  - 4. `tests/surface/mirror.test.ts`, `tests/surface/readme.test.ts` and `tests/surface/prose.test.ts` pass with no change (`npm run typecheck` runs them); the readme test checks the Setup path list against what init writes. [R1] [R3] [R12] [R13] [dod arm 1]
  - 5. The skill text reads as R5 to R11 say; the Adaptation table gives the reason for each choice (reviewer-verified against the diff). [R5] [R6] [R7] [R8] [R9] [R10] [R11]
  - 6. The table row, the source row and the fragment read as R14, R15 and R16 say (reviewer-verified against the diff); the fragment test passes. [R14] [R15] [R16] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main at d0055a8a. `git grep -n -E 'skills/\\{tdd|merge-conflicts|mattpocock|THIRD-PARTY'` outside specs/: docs/OPERATIONS.md:13 (pinned at tests/infra/init.test.ts:168), the Setup path list (compared with init output by tests/surface/readme.test.ts), the Companion skills table, docs/references/README.md:13, tests/infra/init.test.ts:29, and docs/ARCHITECTURE.md:176, which lists directive skills only and stays. src/scaffold/init.ts:190 copies the whole skills tree. tests/surface/budget-doc.test.ts and guard-sweep.test.ts pin the step 2 lines of implementer.md, so the pointer goes in its opening lines. mirror.test.ts checks both trees and that each init file, the notices included, equals the repository copy."
forbid: [network, a new dependency, a change under src/, a change to REVIEW.md or reviewPolicyVersion, a change to the companion-skills test or COMPANION_CAPS]
non_goals:
  - "naming the skill in `aidlc-loop/SKILL.md` (4496 of its 4500-byte cap) or `card-loop.md` (6496 of 6500)"
  - "adding the name to the `skills` of a build directive (router, `buildSkills`): a BUILD done without the implementer agent does not read the skill"
  - "a REVIEW.md, R2 or R3 change (owner ruling)"
  - "the upstream lite and ultra levels"
  - "trigger-rate eval cases for the skill"
hygiene: "Owner request of 2026-12-13 (session 462b5ede), no GitHub issue. Placement ruling: R1 is the author's pass in BUILD; the implementer reads the skill before GREEN, as it reads the tdd skill. Upstream text: `skills/ponytail/SKILL.md` and `LICENSE` of DietrichGebert/ponytail at 5cc613617728, MIT, (c) 2026 DietrichGebert. The skill has one line per paragraph and list item, as ui-verify and orch have, so the two copies fit the budget. A prototype changes 145 lines."
doc_sync: docs/OPERATIONS.md, docs/references/README.md, changelog.d/T0-SMALLEST-CHANGE-SKILL.md
---

# T0-SMALLEST-CHANGE-SKILL

From the owner's request of 2026-12-13; there is no issue.

## Deliverable
`aidlc init` installs a companion skill `smallest-change`, and the implementer reads it before GREEN. The skill adapts the full level of upstream ponytail to a card lane. The notices carry the upstream MIT text.

## Adaptation
| Upstream | smallest-change |
|---|---|
| Name `ponytail`; "lazy senior developer"; "the best code is the code never written" | Name `smallest-change`; the title and rules state the aim in literal words |
| Session mode, `/ponytail` levels, levels table, `argument-hint` | Left out: a lane takes no slash argument and runs one level |
| Full level: Before you write, the six options, the rule list, Never cut | Kept, one fact per sentence; "anything the user asked for" reads "anything an acceptance item asks for" |
| A vague request gets the smallest version | Left out: the acceptance items are the request |
| Trivial changes need no test | Replaced: the test comes first, as the tdd skill and the `tdd:` field say |
| No dependency for a few lines | Kept, plus the check the project's CLAUDE.md sets before a new package |
| Ultra: push back on the request | Build the item as stated, name the part in the report, never change the card contract |
| Closing lines: what was skipped or not checked, risks | The report names them; in a lane that is the implementer report, which already names checks not run |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/init.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is the typecheck with the tree checks, dod arm 2 the `node --test` command.

## PR summary

### What
`aidlc init` now installs the companion skill `.claude/skills/smallest-change/SKILL.md`. The implementer agent reads it before GREEN. The skill adapts the full level of DietrichGebert/ponytail to a card lane.

### Why / Intent
The owner asked for the ponytail rules in the loop on 2026-12-13; there is no issue. The skill is not named in `aidlc-loop/SKILL.md` or `card-loop.md`, because both files are within a few bytes of their caps. A build directive does not name it either.

### How / Behaviour
The skill states the card scope, the test first, two lists before writing, six options in order, the rules and what is never cut. It has no session mode, no levels and no persona sentence. Read order: the skill, `implementer.md`, `THIRD-PARTY-NOTICES.md`, `docs/OPERATIONS.md`, the tests.

### System impact
A new init installs one more file; an existing file is skipped unless `--force` is set.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: init copies one more file of 3378 bytes; no process starts.
Concurrency and locking: Not applicable: no lock is taken or changed.

### Security
The change adds text only; no code path changes.
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: Not applicable: no new input is read.
Secrets and personal data: Not applicable: no value reaches logs or records.
Dependency changes: Not applicable: no package changes. The adapted text is MIT; both notices copies carry its licence text whole.

### Tests and review
`tests/surface/templates.test.ts` gains one test for the skill form, its attribution, both notices and both implementer pointers. `tests/infra/init.test.ts` lists the new init path and pins the Setup sentence with the skill.
Failure cases: 26 mutants of the skill, the notices, the implementer copies, the Setup text and the fragment each fail their named test.
Evidence and verification limits: the card DoD passed locally on Windows. CI runs the full suite and the build. The skill wording is reviewer-verified.

### Risk
Low: the change adds advisory text and one installed file.
Failure and detection: a missing or changed copy fails `mirror.test.ts`, `readme.test.ts`, `init.test.ts` or `templates.test.ts`.
Rollback and state recovery: revert the commit; no stored state changes. A downstream repository keeps an installed copy until it removes the file.

### Ownership
Card T0-SMALLEST-CHANGE-SKILL; owner request of 2026-12-13, no issue.

### Docs
`docs/OPERATIONS.md` names the skill in Setup, its path list and the Companion skills table. `docs/references/README.md` gains a source row. The changelog fragment records the change.

## Attempt evidence
Base: main b9044e2d. The prototype `proto.diff` of the draft evidence applied by hand; the test gained an `existsSync` check so RED fails at an assertion. RED commit e6330454: on main text `init.test.ts` fails by `.claude/skills/smallest-change/SKILL.md not created` and the pinned Setup sentence, and `templates.test.ts` fails by `smallest-change/SKILL.md missing`; tests 119, pass 116, fail 3. Diff outside the card file: 146 lines of the 150 budget.

| Item | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts` T0-SMALLEST-CHANGE-SKILL test: cap, ASCII, front matter, R2 line | pass; RED on main by the missing file |
| 2 | same test: both notices sections, the licence equality, both implementer pointers | pass |
| 3 | `init.test.ts` empty-directory test and T0-INIT-REVIEW-IGNORE acceptance 4 | pass; RED on main by the init path and the Setup sentence |
| 4 | `npm run typecheck`, which runs `mirror.test.ts`, `readme.test.ts` and `prose.test.ts` in `check:tree`, with no change to them | exit 0; check:tree tests 470, pass 470 |
| 5 | diff: the skill text against R5 to R11 and the Adaptation table | reviewer to verify |
| 6 | diff: the table row, the source row and the fragment; `changelog-fragments.test.ts` | fragment test pass (DoD node --test: tests 123, pass 123, fail 0, on Windows, TEMP and TMP outside the checkouts); rows reviewer to verify |

Guard sweep: each mutant applied alone in the worktree, the named test file run, then the file restored (`_local/lanes/T0-SMALLEST-CHANGE-SKILL/mutants.sh`).
- Skill: file removed, 200 bytes over the cap, a non-ASCII character, name changed, `>` for `>-`, description indented one space, description emptied, closing `---` removed, a line before the front matter, attribution holder changed: each fails `templates.test.ts`.
- Attribution wrapped over two lines: passes, as the white space fold intends.
- Template notice: heading, skill name, URL, revision, holder, one licence word; docs notice: revision, one licence line: each fails `templates.test.ts`.
- Pointer removed from the template or the live implementer: fails `templates.test.ts`.
- Live skill differs from the template: fails `mirror.test.ts`. Setup sentence without the skill: fails `init.test.ts`. Path list line removed: fails `readme.test.ts`. Template skill removed: fails `init.test.ts`. Fragment with two lines: fails `changelog-fragments.test.ts`.

Impact run: the 86 test files that `aidlc cards impact T0-SMALLEST-CHANGE-SKILL --worktree` lists, plus the fragment test, in one `node --test` batch on the candidate: tests 2572, pass 2548, fail 0, skipped 24.

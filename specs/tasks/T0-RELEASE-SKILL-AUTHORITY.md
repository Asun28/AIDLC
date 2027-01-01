---
id: T0-RELEASE-SKILL-AUTHORITY
title: "The release module of the aidlc-loop skill states when production approval is checked and which records a recovery needs"
status: merged
branch: T0-RELEASE-SKILL-AUTHORITY
worktree: D:\wt\AIDLC\T0-RELEASE-SKILL-AUTHORITY
allow_paths:
  - .claude/skills/aidlc-loop/release.md
  - templates/claude/skills/aidlc-loop/release.md
  - tests/surface/templates.test.ts
  - changelog.d/T0-RELEASE-SKILL-AUTHORITY.md
  - specs/tasks/T0-RELEASE-SKILL-AUTHORITY.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The section "Authority (LC6)" of both copies of `release.md` shall say that a new production deploy or publication needs a production approval that has not expired and belongs to the current goal generation.
  - R2. The section shall say that a recovery needs a recovery record of its own, and shall no longer say that a production approval carries through a recovery.
  - R3. The section shall say that a recovery that publishes also needs a production approval that covers the operation `recover`.
  - R4. The section shall keep its other rules, the two copies shall stay identical, and each shall stay within the cap of 4500 bytes.
acceptance:
  - 1. tests/surface/templates.test.ts :: T0-RELEASE-SKILL-AUTHORITY acceptance 1 - the section of each copy holds the three rules and not the old one [R1] [R2] [R3] [dod arm 2]
  - 2. tests/surface/templates.test.ts :: the five aidlc-loop skill files exist, are ASCII and stay under their measured caps - passes with no line changed [R4] [dod arm 2]
  - 3. Reviewer-verified against the diff - each rule of the old section other than the one in R2 is still there, and the new rules say the same as `docs/DELIVERY-OPS.md`, section "Tags and publication". [R1] [R2] [R3] [R4]
  - 4. Typecheck and tree checks pass, with the check that the two copies are identical. [R4] [dod arm 1]
  - 5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the deliverable in one line. [R1] [dod arm 2]
depends_on: [T0-RELEASE-AUTH-RECHECK]
budget: 70
tdd: true
diagnosis:
  root_cause: "`release.md` says that a production approval carries through retries and recovery of the same operation. T0-RELEASE-AUTH-RECHECK (PR 1773) made the runner check the approval again at each new production deploy or publication, and its card named `docs/DELIVERY-OPS.md` but not this skill file."
  same_class: "A search for `carries through` on main 895649c6 finds the sentence in the two copies of `release.md` only, apart from old cards and plans. `.claude/agents/release-specialist.md` and `SKILL.md` do not state the rule."
forbid:
  - a change under src/ or docs/
  - a higher byte cap in tests/surface/templates.test.ts
non_goals:
  - No rule of the release runner changes, and no approval is given, widened or narrowed.
  - The other sections of `release.md` stay as they are.
---

# T0-RELEASE-SKILL-AUTHORITY

## Deliverable
An agent that loads `release.md` learns the approval rules that the release runner applies. Today the file says that a production approval carries through a recovery. The runner asks for a recovery record, and since PR 1773 it also checks the production approval again at each new deploy. An agent that follows the file prepares too few records, and the attempt stops with `rollback-auth` or `release-auth`.

Terms: a production approval and a recovery record are what `aidlc authorize production` and `aidlc authorize recovery` store. The goal generation is the number that rises when a goal is admitted again. A recovery publishes when its binding has `triggersPublication: true`.

## Decisions
Decision D12 of 2027-01-01, under the owner's delegation of 2027-01-01T01:33Z. The wrong sentence was found in the run of T0-RELEASE-AUTH-RECHECK and has no issue.

- The text follows the runner. The runner does not change.
- The file has 4495 of 4500 bytes on main, so the section is written again in fewer words. The cap stays.
- The test compares fixed sentences, as the other tests of these files do. `docs/reliability/test-audit.md` does not count files under `.claude/` and `templates/` as prose files, because an agent loads them as instructions.
- `docs/DELIVERY-OPS.md` already states the rules and does not change.

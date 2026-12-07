---
id: T0-UI-VERIFY-PILOT-FIXES
title: "The ui-verify skill covers the five gaps of its Android pilot: host data, visibility, cleanup, capture names and capture provenance, within its 3000-byte cap"
status: merged
branch: T0-UI-VERIFY-PILOT-FIXES
worktree: D:\wt\AIDLC\T0-UI-VERIFY-PILOT-FIXES
allow_paths:
  - .claude/skills/ui-verify/SKILL.md
  - templates/claude/skills/ui-verify/SKILL.md
  - changelog.d/T0-UI-VERIFY-PILOT-FIXES.md
  - specs/tasks/T0-UI-VERIFY-PILOT-FIXES.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Evidence item 4 of `ui-verify/SKILL.md` shall state (a) to keep host data off the screen, naming the clipboard, keyboard suggestions and notifications, (b) an emulator with no window as one way, (c) to look at each capture before keeping it.
  - R2. Evidence item 2 shall state (a) that a presence assertion does not show visibility, and (b) that when visibility matters the element's bounds are compared with what covers it and the capture is looked at.
  - R3. The Cleanup item shall state (a) to stop only what the run started, (b) host processes matched by pid and start time, (c) with children and tool-started servers, restarted ones included, and (d) a Windows job object as one way for host processes.
  - R4. The Cleanup item shall state (a) to stop a recorder on a device on that device, (b) to wait until each process ends, and (c) to remove no app or data that existed before the run.
  - R5. Section Keep it shall state that `<capture>` is a unique row name, with `before`, `after`, `step-<n>`, `video` and one other name as examples.
  - R6. Section Keep it shall state that the note of a kept file names (a) the commit the capture was taken at and (b) the sha256 of the installed build.
  - R7. Section Keep it shall state (a) that a capture of the candidate is kept only when no covered file changed from its commit to the candidate, (b) that the note says so, and (c) that the audit does not report a stale capture.
  - R8. `ui-verify/SKILL.md` shall keep (a) its optional use as its description states it, (b) that it adds no gate, (c) the made-up data, no-secret and no-signed-in-account rule, and (d) the `Unverified` row of a flow not run.
  - R9. The two copies of `ui-verify/SKILL.md` shall be identical, ASCII, LF-ended and at most 3000 bytes each.
  - R10. `changelog.d/T0-UI-VERIFY-PILOT-FIXES.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Skill text (reviewer-verified against the diff): the statements of R1 to R7. [R1] [R2] [R3] [R4] [R5] [R6] [R7]
  - 2. Skill text (reviewer-verified against the diff): R8 (a) to (d) hold, and every other statement of main's skill stays, reworded where section Draft shortens it. [R8]
  - 3. `tests/surface/templates.test.ts` T0-UI-VERIFY-SKILL acceptance 2 (ASCII, cap 3000, frontmatter, description terms) and T1-WEB-SKILL-DEVTOOLS acceptance 8 (both copies within 3000 bytes, the Drive item names `web-devtools`) pass with no line changed; `mirror.test.ts` and `prose.test.ts` pass in `npm run typecheck`. [R9] [dod arm 1] [dod arm 2]
  - 4. Every other test of the DoD passes with no line changed. [R9] [dod arm 2]
  - 5. The fragment of R10 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R10] [dod arm 2]
depends_on: []
budget: 170
tdd: false
sweep: "Main 81719dd3 (the skill unchanged since b4232b4a): 2989 bytes in both copies, identical, LF (`.gitattributes` eol=lf). Gaps: issue 496, Keep it :45-55; 495, Cleanup :28; 494, `<capture>` :51-52; 493, Evidence item 2 :34-37; 492, Evidence item 4 :40. Readers: templates.test.ts :191-207 and :1163-1173; mirror.test.ts and prose.test.ts (check:tree); init.test.ts and init-no-package.test.ts install it. No test reads another sentence of it. docs/OPERATIONS.md:917 stays true. Screenshots stay outside `CANDIDATE_BOUND_KINDS` (src/audit/manifest.ts:50), so R7 is guidance. The rows follow the columns of .claude/agents/verifier.md:32. Measured fit: the draft is 2998 bytes, ASCII and LF, and a probe that applies the cap, frontmatter, description, Drive and removed-instruction checks passes it. DoD on main, Windows, TEMP in a scratch directory: 29 s. Count (added plus deleted, `git diff --no-index --numstat` of main's copy and the draft): 44 plus 39 per copy, 166 for both; changelog 1; total 167."
non_goals:
  - "a check that a capture is stale: screenshot and video stay outside `CANDIDATE_BOUND_KINDS`, so prose adds no enforcement"
  - "raising the 3000-byte cap: an owner decision; the draft fits"
  - "a test that pins a new sentence: the reviewer checks the statements (items 1 and 2)"
forbid: [network, credentials]
hygiene: "From issues 492 to 496 (pilot of 2026-11-25 on an Android emulator), one card per the triage of 2026-12-08 (_local/triage-2-2026-12-08/answer.txt), agreed under the owner's delegation of 2026-11-24; Codex rounds in _local/T0-UI-VERIFY-PILOT-FIXES-consensus/. The budget is high for prose because the second copy repeats the first byte for byte; edit one copy, copy it over the other, and measure both with `wc -c` before the commit. ASCII only: no em dash, no curly quote. tdd false: prose only. Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); own TEMP and TMP (T0-BUDGET-COUNT-RULE). No todo card names either copy at main 81719dd3."
doc_sync: "none: docs/OPERATIONS.md:917 stays true"
---

# T0-UI-VERIFY-PILOT-FIXES

From issues 492 to 496.

## Deliverable
The ui-verify skill covers the five gaps of its Android pilot, issues 492 to 496, within its 3000-byte cap.

## Draft
A measured draft that makes R1 to R8 in 2998 bytes. The lane may reword it within R1 to R9.

```text
---
name: ui-verify
description: >-
  Runtime check of a user-visible interface change: run the app, drive the
  changed flow, keep screenshots, and video when motion or timing matters.
  Use when an acceptance item asks for it or the card changes a file
  the project's interface verify skill covers. Never otherwise.
---
# ui-verify

Optional; it adds no gate.

## Set up once per interface
With no verify skill for the interface, write
`.claude/skills/verify-<surface>/SKILL.md` from the repository, no
placeholder left:
- Coverage: the interface paths and the sync commit (base-branch
  commit of the last confirmed check).
- Launch: start command, a sign the app is usable (not just a process
  answering), stop command.
- Drive: the project's harness (browser tests, a device bridge), or
  `web-devtools` for a web page with none. Prefer roles, labels and test
  ids to coordinates. Add no dependency.
- Flows: per main flow, how a user reaches it and its end state.
- Cleanup: stop only what this run started. Match host processes by pid
  and start time, with children and tool-started servers, restarted ones
  too (adb). Stop a device recorder on the device. Wait until each ends.
  A Windows job object can hold the host processes. Remove no app or
  data that existed before.
Run it end to end before committing it.

## Evidence per acceptance item
1. Capture before (base) and after (candidate), same viewport and data.
   A new screen has no before: say so.
2. Assert the end state as text, role or stored data: one row per capture
   in the columns of `.claude/agents/verifier.md`. A picture alone is not
   a pass. Presence is not visibility: when it matters, compare the
   element's bounds with what covers it and look at the capture.
3. Video only for motion, timing or a multi-step flow; with no
   recorder, one numbered capture per step.
4. Made-up data only: no real user data, secret or signed-in account.
   Keep host data off the screen: no shared clipboard, keyboard
   suggestions or notifications (a windowless emulator). Look at
   each capture before keeping it.
5. A flow not run is a row too: `Unverified` with the reason.

## Keep it
Captures stay outside the worktree. After `aidlc card attempt` records
the success, read `candidate.digest` from `aidlc card status <card>
--json` and keep each file:

    aidlc evidence retain --goal <goal> --card <card> --candidate <digest> --kind <screenshot|video> --id <card>-<sha7>-<item>-<capture>.<ext> --file <path> --note "<expected>; <observed>; <verdict>; <commit>; <build sha256>"

`<sha7>` starts the candidate commit, `<item>` the item number and
`<capture>` a unique row name (`before`, `after`, `step-<n>`, `video`,
`negative`). A reused id replaces its file. `<commit>` is the capture's
commit, `<build sha256>` the installed build's. Keep a capture of the
candidate only if no covered file changed from its commit to the
candidate; say so in the note. Else retake it; the audit does not report
a stale capture.
```

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: every DoD test passes with no line changed; both copies are at most 3000 bytes.

## PR summary

### What
The ui-verify skill now covers the five gaps that its Android emulator pilot found. Both copies hold the same text, at 2998 of 3000 bytes.

### Why / Intent
Issues 492 to 496 report the gaps: host data on captures, presence taken as visibility, loose cleanup, capture names and stale captures. A raised byte cap was the option not taken: it is an owner decision, and the text fits.

### How / Behaviour
Evidence item 4 keeps host data off the screen and has each capture looked at. Evidence item 2 separates presence from visibility. Cleanup stops only what the run started, by pid and start time, and waits for each process to end. Keep it names each capture uniquely, and the note records the capture commit and the build sha256.
Read `.claude/skills/ui-verify/SKILL.md` first. `templates/claude/skills/ui-verify/SKILL.md` is a byte copy of it.

### System impact
The change is to skill text only. No code, command or stored record changes.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or record changes.
Performance and resource lifetime: Not applicable: no process, file access or resource changes.
Concurrency and locking: Not applicable: no lock or concurrent path changes.

### Security
The skill text keeps its rule of made-up data, with no secret and no signed-in account. It adds a rule to keep host data off captures.
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: Not applicable: no new input is read.
Secrets and personal data: The new text lowers the chance that a capture holds clipboard text, keyboard suggestions or notifications.
Dependency changes: Not applicable: no package changes.

### Tests and review
No test changes. The existing tests check the byte cap, ASCII form, frontmatter, description terms, the Drive item and the identity of the two copies.
Failure cases: Not applicable: prose only; the reviewer checks each new statement against the card.
Evidence and verification limits: The DoD passed on Windows at the candidate commit, 167 pass, 0 fail, 4 platform skips. The full suite runs in CI.

### Risk
Low: the change is guidance text, and the skill adds no gate.
Failure and detection: A copy over 3000 bytes or a non-ASCII byte fails `tests/surface/templates.test.ts`.
Rollback and state recovery: Revert the commit. The change leaves no state behind.

### Ownership
Card T0-UI-VERIFY-PILOT-FIXES, goal g-20261207230143-8fb399, issues 492, 493, 494, 495 and 496.

### Docs
Not applicable: `docs/OPERATIONS.md` line 917 stays true. The changelog fragment is `changelog.d/T0-UI-VERIFY-PILOT-FIXES.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 (R1 to R7) | Skill text: Evidence items 2 and 4, Cleanup, Keep it; reviewer check against the diff (R3) | Text present; review pending |
| 2 (R8) | Skill text keeps "Optional; it adds no gate", the made-up data rule and the `Unverified` row; reviewer check | Text present; review pending |
| 3 (R9) | `tests/surface/templates.test.ts` in the DoD; `npm run typecheck` (mirror, prose); `wc -c` both copies 2998; `cmp` identical | pass |
| 4 | DoD: `tests/infra/init.test.ts`, `tests/surface/init-no-package.test.ts` | pass |
| 5 (R10) | `tests/surface/changelog-fragments.test.ts` in the DoD | pass |

Guard sweep: none. The card adds no guard in code; it changes prose only.

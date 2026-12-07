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

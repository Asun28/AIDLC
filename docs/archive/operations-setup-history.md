# Setup history of docs/OPERATIONS.md

This file keeps the dated probe, incidents and counts that left the Setup section of `docs/OPERATIONS.md` under issue 1342. The guide states each current rule without them.

From section "Setup" of `docs/OPERATIONS.md` at 9fe1fd28, each text as the guide stated it, after the card whose pull request added it.

- Card T0-AGENT-GIT-READONLY, issue 628: "A probe with Claude Code 2.1.346 on 2026-12-13 started the investigator under `claude -p` in a scratch repository. In `default` mode Claude Code refused the granted `git log --no-ext-diff --no-textconv -1` with `This command requires approval`; in `bypassPermissions` mode it ran that command. In neither mode did Claude Code run `git log -1` or `git -c alias.probe='!echo PROBE-628' probe`, the two commands outside the grant. The subagent declined both because of its procedure line, so the probe does not show whether Claude Code enforces the `tools:` specifier."
- Card T1-IMPLEMENTER-MODEL: "The implementer's model is named since card T1-IMPLEMENTER-MODEL: before it the implementer took the model of the session that started it, so the coordinator's model was also the implementer's."
- Card T1-PARSE-GUARD: "A whitespace-only `preReview.answerMarker` used to read the whole stdout as if no marker were set."
- Card T0-CARD-SIZE-150: "The limit was 250 until card T0-CARD-SIZE-150. On the records of 2026-11-28, code cards with a budget of 150 or less passed their first R3 decision in 51 of 73 runs, those with 151 to 250 in 50 of 108 and those above 250 in 62 of 178."
- Card T0-DOCTOR-BASE-SYNC-2: "Card branches start from `origin/<base>`, so a planning commit left only on local main is invisible to them, and a card PR that edits the same text conflicts with it when main is next synced: on 2026-10-07 local main was 53 commits ahead and 4 behind, and PR 146 had rewritten a plan section those commits also edited."
- Card T0-DOCTOR-STRAY-PROCESSES-2: "CLAUDE.md (Hard limits) and the installed implementer agent tell every session to write a script to a file and run the file instead of feeding it to an interpreter on standard input, and to leave no process running: on 2026-11-12 four `python -` processes left by implementer agents had each run at a full CPU core for 8.8 to 21.9 hours while doctor reported nothing about them."

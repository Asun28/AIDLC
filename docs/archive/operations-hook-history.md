# Hook history of docs/OPERATIONS.md

This file keeps the descriptions of superseded hook failures and a past hook measurement that left `docs/OPERATIONS.md` under issue 1342. The guide states each current rule without them.

From section "Hooks" of `docs/OPERATIONS.md` at 7a118135, each passage as the guide stated it, after the card of its paragraph. The guide keeps each rule and its card.

- Card T0-HOOK-LAZY-2: "Measured on Windows in two interleaved runs of 15: each hook event takes about 35 ms less (PreToolUse Bash 217 ms to 180 ms and 208 ms to 174 ms) and loads 109 to 113 modules instead of 189."
- Card T0-SECRET-PLACEHOLDER-READ, issue 649: "Before that card the Anthropic, `sk-`, AWS, `ghp_`, `github_pat_`, Slack and inline-assignment entries passed over a token that starts inside one of their placeholder matches; a text that holds tokens of several entries can now get the reason of an earlier entry."
- Card T0-NOTEBOOK-EDIT-GUARDS, issue 625: "Before this card the dispatcher selected no guard for a NotebookEdit, the matcher did not name it, and no guard read `notebook_path` or `new_source`."
- Card T0-HOOK-EXIT-AFTER-LOOKUP, issue 645: "Before that card, on an event whose guards did not wait for the lookup, the process could end while git was still running with the hook's working directory, which is the event's directory when the hook runs there, as its working directory; on Windows that directory then could not be removed for some tens of milliseconds (issue 645)."

From section "Hooks" of `docs/OPERATIONS.md` at 2f87a387, each passage as the guide stated it, after the card of its paragraph.

- Card T0-HOOK-FAIL-CLOSED: "Before this card the entry exited 0 and `aidlc hook` exited 1, and Claude Code runs the tool on both."
- Card T0-HOOK-STDIN-EOF: "The three entries, `bin/aidlc-hook.js`, `aidlc hook auto` and `aidlc hook <name>`, read the event to the end of stdin with no time limit (card T0-HOOK-STDIN-EOF), so a `PreToolUse` event that arrives late or in parts still reaches the guards; before this card the entry read for at most 2 s, a cut event did not parse and the tool call ran."
- Card T0-HOOK-NAME-FAIL-CLOSED, issue 597: "Before this card the throw reached `bin/aidlc.js`, which exited 1, and Claude Code ran the tool call."
- Card T0-HOOK-CWD-FAIL-CLOSED, issue 660: "Before this card the command exited 1, and Claude Code ran the tool call."
- Card T0-HOOK-CWD-FAIL-CLOSED, issue 660: "`bin/aidlc-hook.js` blocked this case before this card, with the same line."
- Card T0-HOOK-START-BLOCK, issue 622: "Before this card such a failure let the tool call run."

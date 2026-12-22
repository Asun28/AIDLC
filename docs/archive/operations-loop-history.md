# Loop history of docs/OPERATIONS.md

This file keeps comparisons with past behaviour and a superseded card lineage that left `docs/OPERATIONS.md` under issue 1342. The guide states each current rule without them.

From section "T0 bugfix" of `docs/OPERATIONS.md` at b8e09d4c, each passage as the guide stated it, after the card of its paragraph. The guide keeps each rule and its card.

- Card T0-EXIT-ZERO-NOT-MERGED-3: "Every exit-0 receipt that was read as merged before is now either `merged` or `merge-unconfirmed`, and every receipt that was read as a failure keeps its failure class (card T0-EXIT-ZERO-NOT-MERGED-3): `[SAGA-DONE]` beside a failure marker, a failure sentinel without `[SAGA-FAIL]`, and a merge word (MERGED, 合并, `merged_pr=`) beside `[SAGA-FAIL]` are all `merge-unconfirmed`, since the words only route a receipt to verification, while an exit 0 that reports `[SAGA-FAIL]` with no merge word or `[SAGA-DONE]` keeps its failure class, or stays `unclassified`."
- Card T0-DOD-VENV, issue 450: "A worker whose DoD passed with the repository's virtualenv active and a loop-run DoD that used the system `python` no longer disagree on the interpreter."
- Card T0-DOD-SCAFFOLD-SHELL-4, issue 348: "DoD shell on the scaffold ship path (card T0-DOD-SCAFFOLD-SHELL-4, issue 348, replaces T0-DOD-SCAFFOLD-SHELL-3, which replaced T0-DOD-SCAFFOLD-SHELL-2 and T0-DOD-SCAFFOLD-SHELL)."

From section "Goal writes" of `docs/OPERATIONS.md` at b8e09d4c, each passage as the guide stated it, after the card of its paragraph.

- Card T0-STORE-RENAME-RETRY, issue 619: "On POSIX a lasting `EACCES` or `EPERM` on a rename now fails after 2 s, not at once."

# Ship history of docs/OPERATIONS.md

This file keeps two past incidents and an obsolete statement of the Ship gates section that left `docs/OPERATIONS.md` under issue 1342. The guide states each current rule without them.

From section "Ship gates (GitHub ship path)" of `docs/OPERATIONS.md` at 2775e776, each passage as the guide stated it, after the card of its paragraph. The guide keeps each rule and its card.

- Card T0-GITLEAKS-LESSON-FP: "A closure commit reaches `main` by a direct push, outside the required checks, which is how that line was merged with the scan red: scan a closure commit with gitleaks before pushing it."
- Card T0-SHIP-BASE-SYNC-2: "Before this sync a branch that conflicted with its base became a PR GitHub ran no `pull_request` workflow on, and the CI gate timed out after `ciTimeoutMs` into STOP/ci (PR #15)."
- Card T1-SHIP-PUBLISH: "Nothing calls `publish` until card T1-SHIP-PUBLISH-WIRE."

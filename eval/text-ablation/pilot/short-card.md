# Short-card comparison: protocol for a future paired run

Card T0-PILOT-SHORT-CARD (issue 1367) adds this protocol and a model-free fixture. It authorizes no run and no spend.
In the text pilot, conditions A and C get one task card (`prereg.md`, Sanitized task card). Their score difference cannot isolate repeated card prose.

## Fixture
Test `T0-PILOT-SHORT-CARD acceptance 1` of `tests/surface/text-pilot.test.ts` builds two A snapshots from one fixture repository and one `prereg.md`.
- Short card: the sanitized task card, 2334 bytes of UTF-8.
- Long card: the short card with its deliverable and its acceptance item appended again under one heading, 2557 bytes of UTF-8.
- The two trees differ only at `specs/tasks/T0-PILOT-TASK.md`. Both cards parse to one front matter: requirements, acceptance, DoD command and allowed paths.
- The prompt, hidden probes, caps, launch recipe and trace search are the same.
The 223-byte difference is text size only. It is not a token count and not a measured token or cost saving.

## Paired comparison
- Pair: one short-card run and one long-card run of condition A. Both use the model, effort, caps, prompt, boundary and launch recipe of `prereg.md`.
- Order: counterbalanced. A seed fixed before the first run decides which card runs first in each pair, half of the pairs each way.
- Observed card reads: the task card row of `exposure`.
- Input tokens and cost: `usage`, cache reads and writes included, and `total_cost_usd` of the transcript's `result` record, as `src/providers/claude-code.ts` reads them.
- Failed probes: the hidden probes that `evaluator.json` reports false.
- Repair attempts: the attempts of the card-run record after the first.
- Analysis: per pair, long minus short for each count, and the two task card states side by side. A measure that a run lacks is missing, never zero. Only measured input tokens and cost show a saving, never the byte counts.

## Authority
This protocol is separate from the frozen A/C allocation, run order and outcome rules of `prereg.md`, and changes none of them.
A run card sets the number of pairs and a money cap before the first run, and the owner approves both. The issue 914 execution hold and the US$70 cap stand.

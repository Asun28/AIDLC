---
id: T1-ARMS-REPORT-2
title: "(replaces T1-ARMS-REPORT) docs/reliability/arms.md reports the rounds, field-order and DeepSeek R2 arms of 2026-11-16 against the owner's keep rules from a bench/outcome/arms.json that holds the cases of the run and the spend of each batch with no account balance, and changelog.d carries the entry of goal review-recall"
status: merged
branch: T1-ARMS-REPORT-2
worktree: D:\wt\AIDLC\T1-ARMS-REPORT-2
plan_ref: plans/review-recall.md#order-of-work
allow_paths:
  - bench/outcome/arms.ts
  - bench/outcome/arms.json
  - bench/outcome/deepseek-r2.json
  - bench/outcome/README.md
  - docs/reliability/arms.md
  - tests/surface/outcome-arms.test.ts
  - changelog.d/T1-ARMS-REPORT-2.md
  - specs/tasks/T1-ARMS-REPORT-2.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/outcome-arms.test.ts tests/surface/outcome-baseline.test.ts tests/surface/outcome-panel.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `missTriples(cases, misses)` (exported from bench/outcome/arms.ts, pure) shall return, sorted, the ids of the bug cases in `cases` whose candidate/base/card triple holds at least one case whose id is in `misses`.
  - R2. `r2RunOrder(cases, batch0)` (exported, pure) shall return the R2 run order fixed before the R2 probe (Claude Fable 5.2 consult, 2026-11-16), which is the batch-0 triple first (the constant `BATCH0`, the triple `r2-batch-0.json` reviewed before the order was fixed), then the triples of the clean cases, then the other triples of the bug cases, each of the last two lists in ascending order of the hex sha256 of `review-recall-r2:<candidate> <base> <card path>`.
  - R3. `node bench/outcome/arms.ts assemble --commit <sha> [--dir <directory>]` shall take as the cases of the run the bug cases whose ids `/run/cases` of bench/outcome/replay-main.json holds and the clean cases whose ids rounds-clean.json holds, open for each only its case file `<id>.json` under evals/review/replay/ (bug) or evals/review/clean/ (clean), and read of that file `candidate`, `base` and `card.path` and nothing else, so that a case file added to either directory after the run is neither opened nor a case of the run.
  - R4. `assemble` shall refuse, writing nothing and exiting 1 with a message that names the fault, in exactly these cases, (a) `--commit` is absent or names no commit of the repository, (b) an input file that section Inputs names is absent, or an input file, a case file of the run included, is not JSON, (c) an input lacks a field declared required in Inputs or a present field read by assemble has a different declared type; fields declared optional may be absent, and fields not read are ignored, (d) a report's `stage` or `options` differ from those of its arm (section Inputs), an absent `order` read as `verdict-first` and an absent `preCommand` as null, (e) a report holds other than one trial or its `leftCheckouts` array is nonempty, (f) the reports differ in `policyHash`, the formal reports differ in `reviewer`, or an R2 report's `reviewer` or `options.preCommand` differs from deepseek-r2.json, (g) a case of the run has no case file, (h) the case ids of rounds-miss.json or order-miss.json differ from `missTriples` of the run's cases and the baseline misses, or those of order-clean.json from those of rounds-clean.json, (i) an R2 report, taken in the order r2-batch-0.json, r2-c01.json onward, does not hold exactly the cases of the triple that the run order of R2 gives its position, (j) the names of `probe.reviews`, each with `.json` appended, are not the `r2-c<NN>.json` report names one to one, (k) the probe baseline or final reading of spend.json is not settled, or a spend of R7 would be below zero.
  - R5. bench/outcome/arms.json shall hold, beside `commit`, `policyHash`, `rules` (the thresholds of R10) and `inputs` (the sha256 of each input file under `--dir` as read), `cases` with one entry per case of the run (`id`, `kind`, `candidate`, `base`, `card` for the card path, sorted by id) and `baseline` with `file`, `recall` and `misses` (the ids scored `miss` in the baseline run, sorted), so that every measure, every verdict and the run order are recomputed from arms.json alone.
  - R6. `reports` of arms.json shall hold, per report file name, `stage`, `reviewer`, `rules`, `options`, `policyHash` and `cases` in id order, each case cut to those of `id`, `kind`, `confirmed`, `outcome`, `runStatus`, `detail`, `durationMs`, `rounds` (each round `outcome`, `durationMs`, `cited`) and `matched.severity` that it has, and no other field of a report: `totals`, `summary`, `roundTotals` and the trial copy of the cases are not kept.
  - R7. `spend` of arms.json shall hold exactly `{currency, batches, probe}`. Each batch holds exactly `report`, `exit`, `aborted` (absent in the input becomes false) and `spentCny` (before less after). The probe holds exactly `reviews` (the input review names in their recorded order), `spentCny` (baseline less final), `settledReadings` and `stop` (the text before the first colon). `settledReadings` holds exactly `reviews` (the number of reviews through the last settled per-review reading) and `spentCny` (baseline less that reading); both are zero when no per-review reading is settled. Each amount is rounded to 0.01 CNY.
  - R8. No account balance, cap or floor of spend.json shall stand in a file or a commit message of the card branch.
  - R9. `measures` of arms.json shall hold, each computed by an exported pure function from `cases`, `reports` and `spend` of arms.json, for the rounds arm the hits after round 1, 2 and 3 on the miss subset, the hits added by rounds 2 and 3 and by round 3 alone, the median over the triples blocked in round 1 (a case of the triple has a round-1 hit, false block or cited reason) of the summed round wall time and of round 1's wall time with their ratio, and the false blocks on the clean cases after round 1 and after the last round; for the order arm the hits on the miss subset, the gain over the rounds arm's round-1 hits, the false blocks on the clean cases and their change from the rounds arm's round 1; for the R2 arm the candidates reviewed (clean and replay), the bug cases of the reviewed replay candidates and their hits, the recall over those cases with a 95% interval from a seeded bootstrap over candidates (2000 draws, seed 20261116), the false blocks over the reviewed clean candidates, the cases with no verdict, the bug and clean cases of the run, the billed spend as the probe plus the batches with `aborted` false and `exit` 0, in CNY and in USD at 6.669 CNY per USD (X-Rates, 2026-11-10 08:03 UTC), the aborted spend as every other batch, a null `exit` included, apart from the billed spend, the CNY and USD per review as the probe spend over the probe reviews, all of which count as settled reviews for R10 because the baseline and the final reading are settled, and beside it the mean over the settled per-review readings with the reviews it spans, null when it spans none; the P2 share as the hits of the rounds arm whose `matched.severity` is P2 over its hits; and the Codex reviews of the formal reports.
  - R10. `keep` of arms.json shall give, by the owner's rules of intent/review-recall.md (Decisions, 2026-11-16) applied to `measures`, rounds `keep` when rounds 2 and 3 add at least 6 hits and the wall-time ratio is at most 2, else `drop`; round 3 `keep` only when rounds are kept and round 3 adds at least 2; the field order `keep` when it gains at least 3 hits and adds no false block; R2 `keep` only when every bug case and every clean case of the run was reviewed, recall is at least 0.20, false blocks are at most 2 and the USD per review is at most 0.30, `drop` when a leg has failed for certain (USD per review above 0.30 after at least three settled reviews, three or more false blocks, or recall below 0.20 even with every unreviewed bug case counted a hit), and otherwise `not determined`, which the second goal treats as off; and P2 non-blocking `keep` when the P2 share is at most 0.15.
  - R11. docs/reliability/arms.md (new) shall begin `# Review arms`, hold in this order the sections `Method`, `Rounds inside one decision`, `Verdict field order`, `DeepSeek R2 prefilter`, `Severity of the hits`, `Keep rules` and `What these numbers do not show`, hold no em dash and no corner bracket, and report every measure named by R9, every verdict of R10 and every batch's spend from R7, giving every number in a table row `| <measure> | <value> | <source> |` whose source is a code span holding a JSON pointer into bench/outcome/arms.json, a number being a digit run that stands alone once dates and times are removed (ids, commits, file names and names such as R2 or REVIEW.md@7 join their digits to other characters); Method names the commit, the commands of the arms run, bench/outcome/deepseek-r2.json and that arms.json holds the spend of each batch and no account balance; What these numbers do not show states the eight limits of section Limits.
  - R12. bench/outcome/deepseek-r2.json shall be a byte-for-byte copy of the input deepseek-r2.json, with its `command` and `reviewer` equal to `options.preCommand` and `reviewer` of every R2 report in arms.json.
  - R13. bench/outcome/README.md shall gain the section `Review arms (`arms.ts`)`, which names the command, its inputs under `_local/arms/`, arms.json and docs/reliability/arms.md, and says that the spend it writes is the difference of balance readings and holds no balance.
  - R14. changelog.d/T1-ARMS-REPORT-2.md shall hold, in the form of changelog.d/README.md with the qualifier `goal review-recall`, the one entry of that goal, which names the severity tag `[P0]`, `[P1]` or `[P2]` of a block reason, `findingIdentity`, the clean cases under `evals/review/clean/`, the bench options `--rounds`, `--order analysis-first` and `--pre-command`, the GhProbe methods `issuesWithLabel` and `createIssue`, and `docs/reliability/arms.md` with `bench/outcome/arms.json`.
  - R15. tests/surface/outcome-arms.test.ts shall open, beside the fixtures it writes to a temporary directory, only bench/outcome/arms.json, bench/outcome/deepseek-r2.json and docs/reliability/arms.md, so that a later change under evals/review/ or to bench/outcome/replay-main.json fails none of its tests.
acceptance:
  - 1. `tests/surface/outcome-arms.test.ts` (new), "T1-ARMS-REPORT-2 acceptance 1": on fixture cases `missTriples` returns the sorted bug ids of the triples that hold a miss and no clean id, and `r2RunOrder` returns the batch-0 triple, then the clean triples, then the other bug triples, each list in ascending order of the seeded sha256, with a triple of several cases once. Fails on main (no module). [R1] [R2] [dod arm 3]
  - 2. Same file, "T1-ARMS-REPORT-2 acceptance 2": one fixture row for each fault that the cases (a) to (k) of R4 name is refused with a message that names the fault, and nothing is written. [R4] [dod arm 3]
  - 3. Same file, "T1-ARMS-REPORT-2 acceptance 3": the fixture run assembles. Reversing every case array leaves arms.json unchanged apart from `inputs`. Removing report-level `totals`, `summary` and `roundTotals`, and case-level `cited`, `verdictRef` and `logRef`, while retaining `rounds[].cited`, leaves `reports`, `spend`, `measures` and `keep` unchanged. Adding an unknown field to a report, case or spend document has the same result. Adding valid bug and clean case files whose ids are outside the run's selected id sets leaves the published `cases` unchanged, and no such file is opened. Every explicit refusal branch maps to R4; no additional report cross-field validator is present (reviewer-verified against the diff). [R3] [R4] [R5] [R6] [dod arm 3]
  - 4. Same file, "T1-ARMS-REPORT-2 acceptance 4": the fixture measures have hand-computed values; `keep` is right at each rule edge (6 and 5 added hits, ratio 2 and 2.01, round 3 adding 2 and 1, a gain of 3 and 2, one added false block, P2 share 0.15 and 0.16 and no hit; R2 keep with full coverage, not determined with one clean case unreviewed, drop on cost after three settled reviews and not determined after two, drop on three false blocks, drop when recall stays below 0.20 with every unreviewed case a hit, not determined on a partial sample). The spend fixtures include a nonzero exit and a null exit with `aborted` false, each counted only as aborted spend, and a probe with no settled per-review reading, whose settled-reading mean is null. For the committed arms.json the measures equal those recomputed from its `cases`, `reports` and `spend`, `keep` follows them, the case ids of its two miss reports equal `missTriples(cases, baseline.misses)`, and its R2 reports follow a prefix of `r2RunOrder(cases, BATCH0)`, which has 72 entries. [R1] [R2] [R5] [R9] [R10] [dod arm 3]
  - 5. Same file, "T1-ARMS-REPORT-2 acceptance 5": for a fixture spend.json whose balances, cap and floor are figures that occur nowhere else in the fixture, the text assemble writes holds none of those figures, `spend` holds exactly the keys of R7 with the differences, and `stop` is cut at the colon; `spend` of the committed arms.json holds exactly the keys of R7. [R7] [R8] [dod arm 3]
  - 6. Same file, "T1-ARMS-REPORT-2 acceptance 6": arms.md has the title, the seven sections in order, no banned character and no number outside a table row; every row is `| measure | value | pointer |` with a value equal to its pointer in arms.json, a percentage or a rounded value to the precision shown; and every numeric or null leaf under `/measures`, every number under `/rules`, every verdict under `/keep` and every `spentCny` under `/spend` is the source of a row. [R11] [dod arm 3]
  - 7. Same file, "T1-ARMS-REPORT-2 acceptance 7": the sha256 of bench/outcome/deepseek-r2.json equals its recorded input hash in arms.json, and its `command` and `reviewer` equal those of every committed R2 report. [R12] [dod arm 3]
  - 8. tests/surface/outcome-arms.test.ts opens no file under evals/ or _local/ and not bench/outcome/replay-main.json (reviewer-verified against the diff). [R15]
  - 9. Method and the eight limits of arms.md, the README section and the fragment satisfy R11, R13 and R14. No account balance, cap or floor from spend.json occurs in any file version or commit message introduced by the card branch; verification covers every introduced commit, including earlier versions later removed, as well as the final diff and this card (reviewer-verified against the diff and branch history). [R8] [R11] [R13] [R14]
  - 10. `npm run check:tree`, outcome-baseline.test.ts, outcome-panel.test.ts and changelog-fragments.test.ts pass with no line of an existing test changed, and the typecheck is clean. [R13] [R14] [dod arm 1] [dod arm 2] [dod arm 3]
depends_on: [T1-REPLAY-CLEAN, T1-BENCH-ORDER-PRE, T1-CHANGELOG-FRAGMENTS, T0-REVIEW-REPORT-SCRIPTS]
budget: 6000
tdd: true
sweep: "Main at 646cc2db, 2026-11-25. The stopped candidate 3c570324 merged with main in a throwaway clone: typecheck clean, `npm run check:tree` 87 of 87, outcome-baseline, outcome-panel and changelog-fragments 14 of 14, and its own outcome-arms.test.ts 4 of 6, failing where it read evals/review/clean/ as the run's clean cases (`totalClean` 15 against 41; a run order of 98 against 72). evals/review/clean/ holds 41 files, 40 confirmed (T1-BENCH-CLEAN-40-2); the 15 ids of rounds-clean.json all have a file, and every case file is named `<id>.json` (124 under replay/, 41 under clean/). A read-only script over `_local/arms/` (2026-11-25): the baseline run holds 124 cases, 35 of them misses, each with a case file; the miss subset is 64 cases on 25 triples and both miss reports hold it; the run has 139 cases on 57 bug and 15 clean triples, none shared; the run order has 72 entries and the 29 R2 reports follow its prefix, each with every case of its triple; all 33 reports hold one trial, an empty `leftCheckouts`, `rules` `newest` and one `policyHash`; `options` is `{rounds: 3}` on the two rounds reports, `{rounds: 1, order: analysis-first, preCommand: null}` on the two order reports and `{rounds: 1, order: verdict-first, preCommand: <the argv of deepseek-r2.json>}` on the R2 reports; `detail` holds four texts of the form `no verdict from <perspective> (malformed|timeout)`; the spend as differences is 0.6 CNY for batch 0, 8.5 and 2.57 for the two aborted runs and 39.78 for the probe of 28 reviews, 4.33 over the 3 settled per-review readings, `stop` `floor`, no reading above the one before it. The reduced reports with the run's cases come to about 126 kB in 4,400 lines. `.gitattributes` gives every text file LF on checkout, and `_local/arms/deepseek-r2.json` holds 214 bytes with no CR and the keys `command`, `reviewer`, `answerMarker`, `timeoutMs` and `maxDiffBytes`. `git grep -n 'arms\\.ts\\|arms\\.json\\|reliability/arms' -- docs README.md src tests bench` on main finds no line: the files are new. plans/review-recall.md (item 7, the task split row and the CHANGELOG sentence) names T1-ARMS-REPORT; the commit that registers this card changes those lines."
forbid: [network, "a new bench run or a rerun of an arm", "a merge, cherry-pick or push of branch T1-ARMS-REPORT or of a commit of it", "a write under _local/arms/, under evals/review/ or to bench/outcome/replay-main.json"]
non_goals:
  - "switching any arm on in the loop (the second goal)"
  - "a change under src/"
  - "a report edited after the bench wrote it: beyond the cases of R4, assemble checks no relation between the fields of a report (an outcome against its rounds or its matched site, the trial against the top-level cases, the wall times of the cases of one triple) and computes from what the file holds"
  - "the fields of spend.json that section Inputs does not name (its own `spentCny` and `totals`, the cap, the floor, the times): not read"
  - "the other fields of a case file of the run, and every case file outside the run: not read and not opened (R3); an absent or unparsable case file of the run and a missing or wrongly typed field of the three follow R4 (g), (b) and (c)"
  - "a rerun of the arms on the 40 confirmed clean cases of main, or under REVIEW.md@8"
hygiene: "Starts from main. The planned hand-written changes are at most 800 lines; the declared budget includes the generated arms.json. Code, tests and text of 3c570324 (local branch T1-ARMS-REPORT, not on origin) may be reused where they meet these requirements, copied by content (`git show T1-ARMS-REPORT:<path>`) and changed before the first commit that holds them: its arms.json, arms.md and card state account balances, so no commit of this branch may hold a copy, and the PR publishes every commit. Before each commit, read the staged arms.json for the keys `before`, `after`, `balanceAfter`, `baseline`, `final`, `startCny`, `finalSettledCny`, `capCny` and `floorCny` and the staged arms.md for a balance row. The inputs are under `_local/arms/` of the main checkout, on this machine only; if they are missing, STOP/capability. The Attempt evidence compares every measure and verdict with those of 3c570324 and names each difference (expected: the mean over the settled per-review readings in its last float digits, since it is now computed from an amount rounded to 0.01 CNY) and states no balance. RED first. New fixtures make their directories with `tmpDir` of tests/infra/helpers.ts. Run `npm run check` in the worktree before the attempt is recorded, and merge origin/main again right before the R3 that ships. A mutation sweep is optional. Checked against the newest lessons on 2026-11-25: a temporary directory through tmpDir (T0-PREFETCH-TIMEOUT), forbid holds hard boundaries only (T1-CARD-WRITER-LESSONS), each expected value computed before registration (T0-DOD-VENV; the sweep states them), every sentence of the candidate read against the clauses (T0-UI-VERIFY-SKILL), the sweep rerun with the expected changes applied (T0-REVIEW-REPORT-SCRIPTS)."
doc_sync: bench/outcome/README.md, docs/reliability/arms.md, changelog.d/T1-ARMS-REPORT-2.md
---

# T1-ARMS-REPORT-2

Replaces T1-ARMS-REPORT, which stopped at R3 decision 4 on 2026-11-16 and stays stopped.

## Why
The owner's keep rules (intent/review-recall.md, Decisions 2026-11-16) decide which review change a second goal switches on, and the arms run of 2026-11-16 measured them. The report of that run is not on main. The stopped candidate 3c570324 cannot ship: it read every file of evals/review/clean/ as a clean case of the run, and that directory has grown from 15 to 41 files, so its own tests fail on main. Its arms.json and arms.md also state the balance of the DeepSeek account. The owner decided on 2026-11-25 that a successor publishes the report with the spend of each batch and without the balances.

## Deliverable
The owner reads in one page whether each measured change met its keep rule, with every number traced to one committed file that is checked without any other file.

## Inputs
Under `_local/arms/` of the main checkout (gitignored, on the coordinator's machine), as the arms run left them:
- Written by `aidlc review bench run`, each file the report the command printed, not edited since:
  - `rounds-miss.json`: `--stage formal --rounds 3` with `--dir` holding the miss subset; `rounds-clean.json`: the same on the 15 clean case files of that day. Both ran from a worktree at 35de54fe, before T1-BENCH-ORDER-PRE added `order` and `preCommand` to the report options, so their `options` hold `rounds` alone.
  - `order-miss.json`, `order-clean.json`: `--stage formal --order analysis-first` on the same two directories, at ef3e0ac3.
  - `r2-batch-0.json`, then `r2-c01.json` onward: `--stage pre --pre-command bench/outcome/deepseek-r2.json`, one candidate/base/card triple each, at ef3e0ac3.
- Supported beside them:
  - `spend.json`, written by the coordinator's runner from readings of the DeepSeek account balance. Fields read: `currency` (required, the literal `CNY`); `batches` (required array) and `probe` (required object), with the following required fields except where an absent default is stated: of each entry of `batches`, `report` (text), `exit` (integer or null), `aborted` (boolean, absent reads as false), `before` and `after` (numbers); of `probe`, `baseline` and `final` (each `cny`, a number, and `settled`, a boolean), `reviews` (array, each entry `name`, a text, and `balanceAfter` with `cny` and `settled`) and `stop` (text).
  - `deepseek-r2.json`: `command` (required, an argv array) and `reviewer` (required, text).
- Fields read of a report. Required: `stage` (`pre` or `formal`), `reviewer` and `rules` (texts), `options.rounds` (1 to 3), `policyHash` (text), `leftCheckouts` (array), `trialResults` (array), `cases` (array), and of each entry of `cases` `id` (text), `kind` (`bug` or `clean`) and `outcome` (one of the bench's outcomes). Optional: `options.order` (`verdict-first` or `analysis-first`), `options.preCommand` (an argv array or null), and of a case `confirmed` (boolean), `runStatus` (a run status of src/core/types.ts), `detail` (text), `durationMs` (number), `rounds` (array of objects, each requiring `outcome`, one of the bench's outcomes, `durationMs`, a number, and `cited`, a number counting cited reasons) and `matched.severity` (`P0`, `P1` or `P2`).
- The arm of a report, by its file name: `rounds-miss.json` and `rounds-clean.json` are stage `formal`, 3 rounds, verdict first, no pre-command; `order-miss.json` and `order-clean.json` are stage `formal`, 1 round, analysis first, no pre-command; `r2-batch-0.json` and `r2-c<NN>.json` are stage `pre`, 1 round, verdict first, with the `command` of deepseek-r2.json as pre-command.

Read from the repository:
- bench/outcome/replay-main.json: `/run/cases` (required array, each entry `id`, a text, and `outcome`, one of the bench's outcomes) and `/run/totals/recall` (required number).
- The case file of each case of the run. Each selected case file requires text fields `candidate`, `base` and `card.path`. The selected id supplies `id`; membership in the baseline or clean id set supplies `kind`.

Published: bench/outcome/arms.json (R5 to R10) and docs/reliability/arms.md (R11).

## Limits
What these numbers do not show states:
1. The miss subset was chosen for its baseline misses, so the hits of the rounds and field-order arms are no recall over the replay set.
2. The R2 cost per review is the probe spend over its reviews at the stated rate and date, a mean and not a median, and no single review's cost was read.
3. A drop on cost says nothing about recall.
4. The R2 recall is over the bug cases of the sampled candidates, with its seed, draws, counts and interval, and is no rate over the bug cases of the replay set.
5. Each arm ran once.
6. The arms ran under REVIEW.md@7, the recall baseline under REVIEW.md@6, and the policy in force since 2026-11-25 is REVIEW.md@8.
7. The clean case that both formal arms blocked, `T0-INTAKE-TARGET-2.g-20261107061914-d4ca11.clean`, was marked unconfirmed by T1-BENCH-CLEAN-40-2 after a hand check reproduced two defects in its candidate; the false block of each formal arm is counted as the run scored it.
8. evals/review/clean/ has held more cases since the run; the report covers the clean cases of the run only.

## The findings of the stopped card
| Finding of T1-ARMS-REPORT | Here |
|---|---|
| F1 batch 0 taken from its own report | R2 (`BATCH0` is a constant), R4 (i) |
| F2 a missing last R2 report | R4 (j) |
| F3 a report without every case of its triple | R4 (i) |
| F4, raised at decision 1 and at 8 further sites: relations between the fields of a report that the bench keeps and an edited report breaks | non-goal 3 (REVIEW.md, Report scripts) |
| F5 the trial copy of the cases | R6 keeps the top-level cases; R4 (e) |
| F6, F7 a number in the prose of arms.md | R11, acceptance 6 |
| F8 `totals`, `summary` and `roundTotals` dropped with no requirement | R6 names the kept fields |
| After the stop: every file of evals/review/clean/ read as a case of the run | R3, R5, R15 |
| After the stop: account balances in arms.json and arms.md | R7, R8 |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/outcome-arms.test.ts tests/surface/outcome-baseline.test.ts tests/surface/outcome-panel.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the seven new tests pass, the existing tests pass unchanged, and the committed arms.json is checked from its own content.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/outcome-arms.test.ts`, test `T1-ARMS-REPORT-2 acceptance 1`; RED at 4aab5247, where the file fails with `ERR_MODULE_NOT_FOUND` for `bench/outcome/arms.ts` | pass |
| 2 | Same file, test `acceptance 2`: 61 rows for the faults (a) to (k) of R4, each refused with a message that names the fault and nothing written | pass |
| 3 | Same file, test `acceptance 3`, with batch 0 alone and with a six-character `--commit` abbreviation that reaches the repository check, each of which assembles; each refusal branch of `assembleArms` names one case of R4 (reviewer-verified) | pass |
| 4 | Same file, test `acceptance 4`: the rule edges, three clean cases on one reviewed clean triple, and the committed `arms.json` with 139 cases, a miss subset of 64, a run order of 72 and 29 R2 reports | pass |
| 5 | Same file, test `acceptance 5`; the balance check below | pass |
| 6 | Same file, test `acceptance 6` | pass |
| 7 | Same file, test `acceptance 7`; `bench/outcome/deepseek-r2.json` has the sha256 of `_local/arms/deepseek-r2.json` | pass |
| 8 | The test opens only `ARMS`, `PRE` and `DOC`, and writes its fixtures under `tmpDir` (reviewer-verified) | pass |
| 9 | Method and the eight limits of `docs/reliability/arms.md`, section Review arms of `bench/outcome/README.md`, `changelog.d/T1-ARMS-REPORT-2.md`; the balance check below (reviewer-verified) | pass |
| 10 | DoD: typecheck clean, `npm run check:tree` 87 of 87, the four test files 21 of 21, no line of an existing test changed; `npm run check` in the worktree after the merge of origin/main: 4441 tests, 4407 pass, 0 fail, 34 skipped | pass |

Measures and verdicts against 3c570324, read by a script that prints no balance: 51 leaves under `/measures` and `/keep` are equal. One differs in its last float digits, as expected: `/measures/r2/cnyPerReviewPerReviewReadings` is 1.4433333333333327 at 3c570324 and 1.4433333333333334 here, since it is now computed from an amount rounded to 0.01 CNY. 3c570324 kept the two aborted runs under `/measures/r2/aborted`; here they are `/spend/batches/1` and `/spend/batches/2` with the same amounts, and `/measures/r2/abortedCny` is equal. One leaf is new: `/measures/r2/cleanCases`, 15, which the R2 keep rule reads since the repair of R3 decision 3. No verdict differs.

Balance check: a scan of every commit message of the branch and of every blob that one of its commits adds or changes (the merge compared with its main side) found no balance, cap or floor figure of `_local/arms/spend.json` that a text search can tell from other numbers. `arms.json` holds no key that names a reading, and `arms.md` no balance row.

`arms.json` is the output of `node bench/outcome/arms.ts assemble --commit ef3e0ac370e6df4ab0441d65a62033aa60f2d0ef --dir _local/arms`. The command, run again on 2026-11-29 after the merge of origin/main, gives the same bytes.

The test change after RED (2a4898fe): the RED fixtures shared one `matched` object and one options object for each arm, so a row of acceptance 2 that changed one of them changed every later fixture. Each use now builds a fresh object; no assertion changed.

Repair of R3 decision 1 (RED 8210166f, fix 222077e4). The input forms and failure paths of the two repair hunks, each with its test:

| Hunk | Input form or failure path | Behaviour | Test |
|---|---|---|---|
| F1, R2 report numbers | `r2-c01.json` onward with no number skipped | assembles | acceptance 3 and 4 (the fixture run, the committed `arms.json`) |
| F1 | the first probe report removed with its probe review | refused: `r2-c02.json does not hold exactly the cases of <triple at position 1> ... (r2-c01.json is missing)` | acceptance 2, row `(i) the first probe report removed with its probe review` |
| F1 | an interior probe report removed with its probe review, later reports unchanged | refused, naming `r2-c02.json` as missing | acceptance 2, row `(i) an interior probe report removed with its probe review` |
| F1 | a skipped number whose report holds another triple | refused by the content check first, as before | acceptance 2, row `(i) a report number skipped` |
| F1 | a number past the end of the run order | refused, as before | acceptance 2, row `(i) a report past the end of the run order` |
| F1 | batch 0 alone, no probe report | assembles; the probe must then hold no review (R4 j) | acceptance 3, `batch 0 alone assembles` |
| F2, `--commit` | absent | refused | acceptance 2, row `(a) no --commit` |
| F2 | a value with a character that is not hexadecimal, such as an option | refused before git runs | acceptance 2, row `(a) --commit shaped as an option` |
| F2 | hexadecimal that the repository check refuses (unknown, ambiguous or too short for git) | refused | acceptance 2, row `(a) --commit names no commit` |
| F2 | hexadecimal of any length that the repository check accepts | assembles and records the value as given | acceptance 3, the six-character abbreviation |

On the real inputs: `assemble --commit ef3e0a` resolves through git and assembles, and a copy of `_local/arms/` without `r2-c01.json` and its probe review is refused with `r2-c02.json does not hold exactly the cases of ... the triple at position 1 of the run order (r2-c01.json is missing)`, exit 1, nothing written. The full commit run still gives the committed `arms.json` byte for byte.

Repair of R3 decision 3, the second pass before the ship (RED 68f0106e, fix 3ac6a333). R9 counts the R2 false blocks over the reviewed clean candidates and R10 asks that every clean case of the run be reviewed; the candidate counted clean cases for the first and clean triples for the second. The input forms of the two repair hunks, each with its test:

| Hunk | Input form | Behaviour | Test |
|---|---|---|---|
| F4, R2 false blocks | one clean case on each clean triple (the run) | one false block for each blocked triple; `/measures/r2/falseBlocks` stays 1 | acceptance 4, the committed `arms.json` |
| F4 | three clean cases on one clean triple, all `false-block` | one reviewed clean candidate, three clean cases, one false block | acceptance 4, `three blocked clean cases on one triple` |
| F3, R2 coverage | every clean case of the run reviewed, three of them on one triple | `cleanCases` equals `totalClean`, and R2 is `keep` when every other rule holds | acceptance 4, `every clean case of the run reviewed on one triple is full coverage` |
| F3 | one clean case of the run not reviewed | `not determined` | acceptance 4, row `one clean case unreviewed` |

The false blocks of the rounds and field-order arms stay counted over the clean cases, as R9 states them ("on the clean cases"). The new measure has its row in `arms.md`, and every other measure and verdict of `arms.json` is unchanged.

## PR summary

### What
`bench/outcome/arms.ts` writes `bench/outcome/arms.json` from the saved reports of the arms run of 2026-11-16. `docs/reliability/arms.md` reports each arm against the owner's keep rules. The verdicts are: rounds drop, round 3 drop, field order drop, R2 not determined, P2 non-blocking drop.

### Why / Intent
The owner's keep rules decide which review change the second goal of review-recall switches on. The report of the arms run was not on main. The owner decided on 2026-11-25 to publish it with the spend of each batch and no balance.

### How / Behaviour
`arms.ts assemble` reads the reports under `_local/arms/` and only the case files of the cases of the run. It refuses each fault that R4 names, such as a gap in the R2 reports, and then writes nothing. It writes each spend as the difference of two balance readings.

### System impact
Nothing under `src/` changes, and the loop runs as before. The change adds a bench script, its data file, a report, a README section and a changelog fragment.

### Security
The new files and the commit messages hold no account balance, cap or floor. A scan of every commit of the branch found none.

### Tests and review
`tests/surface/outcome-arms.test.ts` adds seven tests, which failed on main before the code existed. They cover the refusals, the measures, the keep rule edges, the spend keys and each table value of `arms.md`. R3 found four defects in two decisions, and each now has a regression test.

### Risk
Low: a person runs the script by hand, and no gate reads its output. The tests compute the committed measures and verdicts again from `arms.json` alone.

### Ownership
`bench/outcome/` and `docs/reliability/`, for goal review-recall.

### Docs
`bench/outcome/README.md` gains the section Review arms. `changelog.d/T1-ARMS-REPORT-2.md` carries the entry of goal review-recall.

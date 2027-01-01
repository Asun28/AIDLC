# evals/review/ (reviewer bench cases)

`aidlc review bench run --stage pre|formal` scores a stage's configured reviewer on the confirmed cases in this directory (docs/OPERATIONS.md, Reviewer bench). Each case is one JSON file named `<id>.json`, and `aidlc evals run` never reads it. Every case file of the directory is loaded and checked on each run, `--case` included, so one file that does not load refuses the run.

`--trials <n>` reviews every selected case n times and adds the median and range of recall and of the false-block rate; `aidlc review bench compare <before.json> <after.json>` says whether a change to the review made the scores `better`, `worse`, `no-measurable-difference` or `inconclusive` (docs/OPERATIONS.md, Reviewer bench).

A report records, under `inputs`, the commit and state of the checkout, the hash of each case file and, per dispatched review, the command, the effort, the lesson hash and the prompt hashes (docs/OPERATIONS.md, Reviewer bench).

Fields (`ReviewBenchCase` in `src/core/types.ts`; an unknown key is refused):
- `kind`: `bug` (the candidate has a defect at the expected sites) or `clean` (the candidate is correct and a review should pass it).
- `id`: the file name without `.json`; letters, digits, dot, underscore and dash.
- `candidate`: the reviewed commit, 40 lowercase hex characters.
- `base`: the commit the candidate's diff starts from, 40 lowercase hex characters.
- `card`: `id`, the card id, and `path`, the card file's repository path at the candidate commit.
- `confirmed`: true once a person has checked the case; only confirmed cases are scored by default.
- `confirmedBy`: who confirmed the case, required when `confirmed` is true.
- `origin`: where the case came from (a card run and finding id, an incident, a hand-written defect).
- `note`: optional free text.
- `expected` (bug cases only): one or more sites, each a repository `file`, a positive `line`, a `window` of 0 to 50 lines on either side of it, and a `class`.

The `class` is any lowercase kebab-case name (lowercase letters and digits joined by single dashes); by convention it is `dim-<n>`, where `<n>` is the REVIEW.md dimension number the finding's reason cites.

The `base` is `git merge-base <base> <candidate>`, where `<base>` is the card run's `base.oid`, else its `base.ref`; read both, and the candidate, with `aidlc card status <card> --json`.

A hand-written case pins its candidate so that git never collects it: `git update-ref refs/aidlc/bench/<id> <candidate>`.

To confirm a case, check out the candidate (`git worktree add --detach <dir> <candidate>`), find the defect at the expected lines (for a clean case, check that the candidate has none), then set `confirmed` to true and `confirmedBy` to your name.

## Drafting cases with the export

`aidlc review bench export --card <id>` drafts one unconfirmed bug case per R3 finding of that card's runs, and `aidlc review bench export --clean` drafts one unconfirmed clean case per card run whose first R3 decision passed (docs/OPERATIONS.md, Reviewer bench). The export fills in every field above, sets `confirmed` to false and pins each candidate with a ref under `refs/aidlc/bench/`, so a drafted case needs no pin command.

A draft comes from the finding's reason alone, so check it as you would a hand-written case: find the defect at the expected lines and narrow the `window` to it. Running the export again after a card gains findings is safe, since a case that exists keeps its bytes.

`.gitignore` lists `/evals/review/*.json`, so plain `git status` leaves out a case file that is not tracked and `git add` adds it only with `-f`: commit a confirmed case with `git add -f evals/review/<id>.json`. A case file that is tracked stays tracked, and `git status` shows a change to it as before.

`evals/review/replay/` holds the recall baseline of card T1-OUTCOME-REPLAY, scored with `aidlc review bench run --stage formal --dir evals/review/replay`. Its cases are the bug cases the export drafts from the findings that `bench/outcome/labels-final.jsonl` labels `true-defect` with the source `agreed` (both models gave that label) or `owner`; it holds no clean case, and a label of the adjudicator model gives no case. No person checked the cases: `confirmed` is true because both models or the owner labelled the finding a true defect, `confirmedBy` says which, and each `window` is the export's.

`evals/review/clean/` holds the 40 confirmed clean cases of cards T1-REPLAY-CLEAN and T1-BENCH-CLEAN-40-2 and one unconfirmed clean case, scored with `aidlc review bench run --stage formal --dir evals/review/clean`. `node bench/outcome/clean.ts` wrote them from the drafts of `aidlc review bench export --clean --dir _local/clean-drafts`, run first: it keeps the drafts whose card file `specs/tasks/<id>.md` has `status: merged` and no `superseded_by`, that the bench can score (the card id at the candidate, a diff within `formalReview.maxDiffBytes`) and whose candidate is no candidate of `evals/review/replay/`; it takes one draft per card (the smallest id), orders them by the sha256 of the id, hex ascending, and writes the first 40 with distinct candidates. It prints the counts of drafts, eligible drafts, kept cases and written cases, and how many it is short of 40 when fewer are eligible, and refuses (exit 2, nothing written) when `evals/review/clean/` already holds a file. `node bench/outcome/clean.ts --extend` keeps every case the directory holds and leaves its file as it is, skips each draft whose card or candidate a held case has, and adds drafts by the same rule until the directory holds 40 confirmed cases, writing only the added files; card T1-REPLAY-CLEAN wrote 15 cases and card T1-BENCH-CLEAN-40-2 added 26 this way. No person checked these cases: `confirmed` is true by that rule, and `confirmedBy` states it, in the words of card T1-REPLAY-CLEAN, which name the first 15.

The case `T0-INTAKE-TARGET-2.g-20261107061914-d4ca11.clean` has `confirmed` false, so it is scored only with `--include-unconfirmed` and does not count toward the 40. Both arms of 2026-11-16 blocked it, and a hand check of its candidate 72db0897 under card T1-BENCH-CLEAN-40 found the two defects its `note` gives.

## Screening two saved formal reports

`node bench/reviewer-check.ts <before.json> <after.json>` screens two saved reports of `aidlc review bench run --stage formal --trials 3 --json`, offline, and prints one JSON object with the verdict of `aidlc review bench compare`, the `screen`, its `causes` and the ids of the cases with more misses or more false blocks. It exits 0 when the `screen` is `inspect`, 2 when it is `hold`, and 1 with the cause on stderr for a wrong number of arguments, a file it cannot read, a file that is not valid UTF-8 or a report it rejects. The `screen` is `hold` when the verdict is worse or inconclusive, when the numbers of trials differ, when a case has more misses or more false blocks, when the median recall is lower or when the median false-block rate is higher. It is also `hold` when a report has a null rate, a stage other than `formal`, a scored case that is not confirmed or a `leftCheckouts` that is not empty, and when the two reports have different rules or policy hashes. It is `hold` too unless `inputs` of both reports names the same known commit and a clean checkout, and `inputs.cases` of both lists each scored case exactly once and no other case, each with a SHA-256 of 64 lower-case hex digits that is the same in both. Cases that a run skipped as unconfirmed cause no `hold`. After `inspect` a person still compares the prompts, the command, the effort, the routing, the other `options`, the finding severities, the cost and the case labels of the two runs. Never promote a reviewer from a comparison alone: `inspect` approves no upgrade.

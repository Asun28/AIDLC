---
slug: agent-text-audit
title: Checks replace agent-facing prose, and a blinded ablation decides which of the remaining text stays
size: T2
status: draft
created: 2026-12-08T09:40:00Z
---

# Plan: Checks replace agent-facing prose, and a blinded ablation decides which of the remaining text stays (from the owner's task of 2026-12-08, appendix)

Agreed by the two planners, Claude Fable 5.2 and Codex gpt-6-astra, on 2026-12-08 after three
rounds. The owner asked for a plan, not for the work. The owner's task text is the appendix.

## 1. Goal and boundaries
Goal: every rule a tool can enforce is enforced by that tool, prose that restates the code or
is stale is gone, and a pre-registered blinded experiment decides which of the remaining
agent-facing text stays.

In scope this version: one card, T1-TEXT-INVENTORY-FRAME. It fixes the audit base, lists every
in-scope file with bytes and reach, measures the claim count of each file, and delivers the
validator that every later inventory row passes. Three issues hold the later packages.

Cut: nothing of the owner's task. Two scope questions and one authorization question are the
owner's (section Decisions for the owner). The planners adopt no narrowing by default.

Success: the four phases of the task are complete, `eval/text-ablation/REPORT.md` states the
outcome, and the full suite is no worse than the baseline of `eval/text-ablation/STATE.md`.

## 2. Minimal acceptable loop
T1-TEXT-INVENTORY-FRAME alone. Every later package reads its base SHA, its file list, its
measured claim counts and its validator.

## 3. Tech stack
none this version. Node built-ins, `node:test` and zod, which the repository already has.

## 4. Directory structure
- `eval/text-ablation/` (new): `STATE.md`, `files.csv`, `inventory.csv`, `scripts/`, and later
  `prereg.md`, the score table and `REPORT.md`. The owner named this path. No instruction file
  names it.
- `eval/text-ablation/inventory.d/`: one inventory file per classification batch card, until the
  join writes them to `inventory.csv` and deletes the directory.
- Snapshots, transcripts and scratch files of the experiment stay outside the repository.

## 4.5 Module design
- `eval/text-ablation/scripts/inventory.ts`: `discover` lists the in-scope files at a base SHA,
  `segment` counts the claim units of a text, `check` validates `files.csv`, `inventory.csv`,
  the files of `inventory.d/` and `STATE.md`. `join` writes the files of `inventory.d/` to
  `inventory.csv`. `check --complete` also reports each file that needs rows and has none.
- `tests/surface/text-inventory.test.ts`: the pure functions on fixtures, the committed data,
  and the rule that no instruction file names `eval/text-ablation`. It imports the script, and
  that import brings the script into `npm run typecheck`. The typecheck configuration does not
  include `eval/`, so the test of each later script under `eval/` imports that script.

## 5. Data model and state machine
- `files.csv`: `file`, `bytes`, `group`, `reach`, `evidence`, `copy_of`, `units`.
- `inventory.csv`: `file`, `lines`, `start`, `end`, `claim`, `class`, `evidence`, `action`.
  `start` and `end` are byte offsets at the base SHA. The rows of one file tile it: no gap, no
  overlap.
- `inventory.d/<card id>.csv`: the rows of one batch card under the header of `inventory.csv`.
  A row covers the bytes from `start` up to and not including `end`. The rows of one file in
  one such file are contiguous, and they need not reach the start or the end of the file. No
  two such files overlap on a file. While one exists, `inventory.csv` holds no row.
- `join` changes nothing unless `check` is clean, the rows together tile each file they name,
  and each file with an empty `copy_of` and a group other than `record` has rows.
- `class`: `restates`, `stale`, `enforceable`, `old-model`, `judgment`, and `markup` for a span
  that holds no claim.
- `action`: `delete`, `fix`, `convert`, `rewrite`, `keep`, `none`.
- `evidence` is typed: `path:<file>[:<line>]` exists at the base SHA; `absent:<path>` does not
  exist there; `check:<test file or guard>` exists; `url:<address>`; `proposed:<text>`; `none`.

## 6. Contracts and core interfaces
`node eval/text-ablation/scripts/inventory.ts check` exits 0 when the committed files pass every
mechanical rule and 1 with one line per problem otherwise. The validator proves membership,
bytes, closed sets, tiling, totals, typed evidence and copies. It does not prove that a claim is
atomic or that its class is right. The R3 review of each classification batch judges that.

## Facts measured for this plan
Measured at 8613d202, a historical base. T1-TEXT-INVENTORY-FRAME records the SHA it starts
from as the audit base and measures everything again there.

| Group | Bytes | Reach in Claude Code 2.1.339 |
|---|---|---|
| `CLAUDE.md`, 198 lines; lines 116 to 198 are identical to `templates/CLAUDE.aidlc.md` (4,994 bytes) | 11,657 | session start |
| 17 skill files under `.claude/skills/` | 55,002, of which frontmatter 3,662 | frontmatter at session start, body on demand |
| 6 agent files under `.claude/agents/` | 16,123, of which frontmatter 1,680 | frontmatter at session start, body when that subagent runs |
| generated text: hook `additionalContext` and deny reasons (`src/hooks/index.ts`), the route line (`src/core/router.ts`), the text of `aidlc next` directives and the ten most recent lessons they carry (`src/loop/controller.ts`), review prompts (`src/review/pre-review.ts`) | not measured | each prompt, stop, refused call or CLI call; review prompts go to the reviewer model |
| `REVIEW.md`, identical to `templates/REVIEW.md` | 8,959 | opened by a tool; carried in every R2 and R3 prompt |
| `README.md` and `changelog.d/README.md`, which `CLAUDE.md` sends agents to | 11,702 and 901 | only if opened |
| `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md` | 114,312 and 461,712 | only if opened |
| `docs/adr/**` and `specs/*.md`, 35 files | 211,969 | only if opened |
| records: `specs/tasks/*.md` 740 files, `plans/`, `intent/`, `docs/plans/`, `docs/reliability/`, `docs/LESSONS.md` | 12.8 MB and 0.95 MB | only if opened |
| `templates/**` copies | as the live copies | not loaded here; a tool can open them; `aidlc init` installs them |
| AGENTS.md, GEMINI.md, Cursor and Copilot rule files | 0 | none exist |

Rough claim counts (sentence ends, list items, table rows): instruction layer with `README.md`
about 1,100; `docs/ARCHITECTURE.md` about 500; `docs/OPERATIONS.md` about 2,200; ADR and specs
about 2,200; the cards about 84,000; the other records about 6,900.

- Existing checks: 13 old-model patterns and the banned characters (`tests/surface/prose.test.ts`),
  the 200-line cap of `CLAUDE.md`, byte caps of six skill files, the mirror test, the deny rules
  and the PreToolUse guards. There is no linter.
- 123 of 406 test files read agent-facing text, and many assert whole sentences. A test changes
  or goes only through rows the owner approved (`docs/reliability/test-audit.md`, owner decision
  of 2026-11-19).
- A condition tree without skills, agents or docs fails tests of its starting snapshot, and some
  test files read a document while the module loads (`tests/surface/module-map.test.ts`).
- Cost on record: US$7.65 p50 and US$26.98 p90 per card family (`docs/reliability/baseline.md`).

## Adaptations and gates
A1. The plan proposes that the audit's work run as cards through the loop (worktree, DoD, R3,
PR, merge) in place of the branch `agent-text-audit`. The branch and shipping substitutions take
effect only after the owner confirms D0. The approval restrictions of the task text stay in
force until then: ask before pushing, opening a PR, merging, rewriting or deleting branches or
history, changing CI secrets or permissions, adding runtime dependencies, going past the re-run
limit. Until D0 the card is held in the orch ledger and no lane starts. After D0 the final
change list is built from the merge commits of the audit's cards, which `STATE.md` records.

A2. Claim coverage is exhaustive, as the task says, for every file in scope as written: the
instruction files, skills and agents, the generated text, `REVIEW.md`, `README.md`,
`changelog.d/README.md`, `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md`, `docs/adr/**`,
`specs/*.md`, and each further document an instruction, skill or agent file names by path. An
identical copy is one row that names its source; the validator proves byte equality. Whether
the records are spec docs of this audit is the owner's ruling (D2). Discovery lists them at
file level, and no classification batch for them exists until the owner answers.

A3. The prune rule stays as written. No exemption for product text is adopted. Four conflicts
go to the owner before the pre-registration is frozen (D1), because the pre-registration states
what the rule may delete.
- C1. Deleting a file under `templates/claude/`, or `templates/CLAUDE.aidlc.md`, or
  `templates/REVIEW.md` changes what `aidlc init` installs, and the task says product behaviour
  is not the executor's to change.
- C2. `src/core/router.ts` prints module and skill names in the route line. A deleted skill
  leaves product output that names an absent file.
- C3. Tests assert the installed set and its text. Each needs an approved retirement row (A4).
- C4. The rubric scores work quality without knowing the condition. It gives no credit for what
  the loop text exists for (review before ship, receipts, scope), so a lower score of the full
  condition is not evidence that those functions are unneeded.

A4. Test retirement follows the existing route. A phase 2 card that deletes or rewords pinned
prose adds rows to `docs/reliability/test-audit.json` naming each assertion, its class and the
test that still covers the behaviour, or `none`. The owner approves rows. A later card changes
exactly the approved rows, and in the same change updates or archives each completed row with
its approval evidence, because `tests/surface/test-audit.test.ts` requires the test a row names
to exist. A check that replaces a rule is proved with a mutation table in the attempt evidence.

A5. Design constraints of the experiment, for the pre-registration.
1. Text outside a condition is absent from that condition's snapshot: instruction files,
   skills, agents, docs, the template copies of them, and the hook entries that only add text.
2. Condition B is built claim by claim from the inventory as it stands after phase 2: the root
   commands plus the rows tagged domain (invariants, data flow, quirks of external systems). No
   process, style or workflow row and no skill that would fit any repository.
3. Condition C is a root file with the build, test and typecheck commands only.
4. No test file is removed. An identical preparation change in every condition moves each
   module-level read of text under test into its test callback and keeps every behavioural
   assertion. The pre-registration lists the test names that read text absent in any condition.
   One common runner, identical in all three snapshots, skips exactly those names, and the
   commands of the root file call it. The runner is green on the starting snapshot of each
   condition before the freeze. Tests of the template contract and of `aidlc init` run on the
   full tree at the decision step.
5. No trace of the solution: the PR diff and the closure commit reverse-applied; the task's
   card, changelog fragment and lesson line removed; a search of the snapshot for the card id.
6. The process environment comes from an allowlist: a clean `CLAUDE_CONFIG_DIR` with credentials
   only, no user instructions, plugins or MCP servers, no `gh` credentials and no git remote,
   auto memory off, WebSearch and WebFetch removed. The state directory and the worktree root
   are inside the run directory, the ship path is `dry-run`, and no reviewer command uses the
   network; these are identical in all three. The dry runs prove the isolation from the
   `InstructionsLoaded` log and the `system/init` event.
7. Tasks are chosen for judgment-text relevance. Each candidate merged card is mapped to the
   surviving judgment rows its reference diff exercises; the highest counts win and recency
   breaks a tie. A candidate reverse-applies cleanly and its tests assert behaviour. The prompt
   is the card's Deliverable and requirements, never its acceptance list.
8. Rubric: at least 10 of 20 points automated. There is no linter; the typecheck takes those
   points.
9. Caps, proposed here and fixed in the pre-registration: US$10 per worker run including its at
   most 2 continuations (the harness passes the remainder on a resume, because a resume restores
   prior spend); a wall-clock cap and a turn cap per run; US$3 per judge session; US$2 per dry
   run; a re-run gets a fresh cap and counts toward the limit of 4; aggregate cap US$300, and no
   session starts unless the recorded spend plus its own cap fits under it.
10. The pre-registered interleaved order is cut, never reordered, into batches sized from the
    dry-run timings, so that each batch with its grading fits one card.
11. The runs happen while no orch lane runs.

## Files that change
- eval/text-ablation/STATE.md (new)
- eval/text-ablation/files.csv (new)
- eval/text-ablation/inventory.csv (new)
- eval/text-ablation/scripts/inventory.ts (new)
- tests/surface/text-inventory.test.ts (new)

## Order of work
The list above is the first card's. The files of the later packages follow from the inventory
and are named in their cards.

1. T1-TEXT-INVENTORY-FRAME, after the owner confirms D0. Merged as PR 937.
2. T0-TEXT-INVENTORY-FRAGMENTS: `check` reads one inventory file per batch card, and `join`
   writes those files to `inventory.csv`. Every batch card waits for it.
3. Classification batches (issue 912): one card per batch of at most about 150 rows, cut from
   the measured counts, in the order always-loaded, on-demand, generated, referenced documents,
   architecture documents, specs, then `docs/LESSONS.md` and the template documents that the
   ruling D2 adds. The other record files get no batch. Each batch card adds exactly one file,
   `eval/text-ablation/inventory.d/<its card id>.csv`, and covers whole files or one contiguous
   span of a file. Batch cards change different files, so they run in parallel lanes. The last
   card of the phase runs `join`, and its DoD runs `check --complete`.
4. Phase 2 (issue 913): checks with mutation proof, deletions, old-model rewrites, the root-file
   cut and the two text guards. Each card revalidates its rows against main. Retirements wait
   for approved rows, which the owner approves by table (ruling D3).
5. Phases 3 and 4 (issue 914): the pre-registration, the harness, the judge's design review,
   the dry runs, the run batches, the grading, the decision and the report. The
   pre-registration states the ruling D1: an experiment result deletes no product text.
6. Owner ruling P3 of 2026-12-12: items 3 and 4 pause after T1-TEXT-CLASSIFY-07A. The pilot of
   section Pilot runs first: T1-TEXT-PILOT-HARNESS, then T1-TEXT-PILOT-RUN. It replaces item 5 for
   the pilot only; issue 914 stays open.

## 7. Task split (dependencies and parallel windows)

| Card | Priority | Output | depends_on | Parallel window | Freeze point |
|---|---|---|---|---|---|
| T1-TEXT-INVENTORY-FRAME | MUST | `eval/text-ablation/` holds the audit base and baseline, the list of every in-scope file with bytes, group, reach and claim-unit count, the empty inventory with its header, and the validator with its test | - | - | - |
| T0-TEXT-INVENTORY-FRAGMENTS | MUST | `inventory.ts check` reads one inventory file per batch card under `inventory.d/`, and `inventory.ts join` writes those files to `inventory.csv` | T1-TEXT-INVENTORY-FRAME | - | - |

## Decisions for the owner
- D0, before any lane starts: does the instruction that `aidlc orch` can start on the new cards
  cover push, PR and merge for the audit's cards through the card loop. Confirmed by the owner on
  2026-12-09 in the session: yes, the normal card loop, for the cards of this audit. Deleting
  text or tests still waits for D1 to D3.
- D1, before the pre-registration freeze: product text and the prune rule. (a) The rule as
  written, with the deletions carded together with their retirement rows and the router change.
  (b) Product text measured and reported, deleted only by a ruling per file. (c) Product text
  tested in a later experiment whose tasks and rubric exercise the loop.
  Ruled by the owner on 2026-12-09 in the session: (b). The question put to the owner was "May
  the experiment delete product text by itself?" and the answer was "no". The experiment
  measures and reports the product text of A3. A file of it changes on an experiment result
  only by the owner's ruling on that file. A live file and its template copy stay identical, so
  one ruling covers both. Option (c) applies only where the owner asks for it later. Both
  planners recommended (b).
- D2, before the record batches: are the cards, the plans, the intents, the plan archive, the
  reliability reports and `docs/LESSONS.md` in scope for claim-level rows.
  Ruled by the owner on 2026-12-09 in the session, in the owner's words "just 11 cards not 607":
  the option both planners recommended. The cards, plans, intents, plan archive, reliability
  reports and the other files of group `record` stay at file level in `files.csv` and get no
  claim rows. `docs/LESSONS.md` and the template documents under `templates/` that are not byte
  copies of a live file get claim rows, because agents receive them: `readLessons` puts lessons
  into directives, and a session fills in the templates. A record file that an instruction,
  skill or agent file names by path is of group `referenced` and gets claim rows by the scope
  table. A file listed at file level is kept and untested, and the prune rule does not delete
  it. Size of the addition by the rough count: 758 units, 6 batch cards, and up to about 11
  where a lesson row holds several claims.
- D3, per batch in phase 2: approval of the concrete test-retirement rows.
  Ruled by the owner on 2026-12-09 in the session: yes to approval by table. A phase 2 card
  presents one table for each coherent prose change. A row names the test, the proposed action,
  the reason, the test that still covers the behaviour, and the result of the violation test.
  The owner approves the named table in one answer and lists the exceptions. A changed proposal
  needs a new approval. Rows with no replacement test and rows that change product behaviour
  are presented apart, each for its own decision. This stays inside the owner's decision of
  2026-11-19 (`docs/reliability/test-audit.md`).
- One inventory file per batch card. Decided by the owner on 2026-12-09 in the session, in the
  owner's word "split". The one file `inventory.csv` made every batch card share a path, so
  `aidlc orch` ran them one after another. A committed test also held that file to its bare
  header. Each batch card now writes its own file under `inventory.d/`. Both planners agreed
  the design in Codex rounds 6 and 7.
- The caps of A5.9 are proposals the owner can change before the freeze. Not decided: on
  2026-12-09 the owner asked whether the decision is needed now, and it is not. Both planners
  recommend the proposed caps and 2 tasks. Codex adds: report each cap hit, and raise no cap
  after scores are seen.

## Pilot (owner ruling P3, 2026-12-12)
Ruled by the owner on 2026-12-12 in the session, after a design review that Claude Opus 5.5 and
Codex gpt-6-astra agreed in rounds 1 to 3 (`_local/factory-review-consensus/`). Exhaustive
classification (issue 912) and phase 2 (issue 913) pause after T1-TEXT-CLASSIFY-07A. One bounded
pilot runs first. Under the owner's ruling P4 of the same day, the pilot runs behind MyInspection
lanes and only while no orch lane runs.

Question. Does the full instruction surface change implementation quality or loop compliance on
one task, compared with a reduced surface? Which agent-facing text reaches the model? The results
apply only to this task, text bundle, model and budget.

Outcomes, pre-registered:
- `INCONCLUSIVE`: fewer than three usable runs in a condition, unresolved contamination, or a
  required measurement that is unavailable.
- `TARGETED_FOLLOWUP`: the same pre-registered criterion fails in at least two runs of a
  condition. The report says whether the failure also occurs in the other condition.
- `NO_TARGETED_SIGNAL`: neither of the above.

The report gives every criterion score, the totals, medians, ranges, cap hits and costs. A
two-point difference is descriptive. It is not a significance or equivalence threshold. A
repeated difference between conditions nominates a text-effect hypothesis. A failure that both
conditions share nominates a task or check hypothesis. In every outcome, classification and
phase 2 stay paused. The report nominates at most one bounded follow-up, tied to a concrete
failure and to the relevant text or enforcement gap. A reach count alone justifies no
classification. No outcome closes a card of issue 912, resumes classification, changes the scope
of issue 913 or deletes text. Ruling D1 (b) applies.

Task. The harness card inspects at most five recent merged T0 cards that change `src/`
behaviour. It selects one that reverse-applies cleanly at the pilot base, has behavioural tests,
and can exercise scope discipline, a valid DoD receipt and review before ship within the budget.
It maps each candidate to existing inventory claims, including loop obligations classed
`restates`. Hidden probes fail on the reverted snapshot for the intended behavioural reason and
pass on the reference implementation. The snapshot drops the implementation, the closure changes,
the card, the changelog fragment, the lesson line and every other solution trace found by a
search beyond the card id. The worker receives the card's Deliverable and requirements and a
sanitized runnable task definition: allowed paths, the public verification command and the
dry-run completion condition. It receives no acceptance list and no solution-derived hint. The
worker runs the loop; a returned patch alone is not a run. Freeze the pilot base and
revalidate the selected inventory excerpts against it. Export snapshots without source history,
audit artifacts, hidden tests or solved build artifacts.

Conditions. A is the full instruction surface at the frozen pilot base after the common
preparation. C replaces root `CLAUDE.md` with the build, test and typecheck commands and removes
`.claude/skills/**`, `.claude/agents/**`, `REVIEW.md`, their template copies (with
`templates/CLAUDE.aidlc.md` and `templates/REVIEW.md`) and the two text-only hook entries. The
pre-registration lists the exact paths. `docs/`, the enforcing hooks and the generated CLI text
stay identical. Documentation that A's pointers lead to is part of the treatment effect, so C is
not a commands-only context. Both snapshots get identical verification commands. Assertions on
unavailable text are listed and excluded identically; a module-level read moves into its test
only where the commands need it. Behavioural assertions stay. Condition B is out of scope.

Runs. Three fresh sessions per condition, one after another, in a seeded balanced interleaved
order, `claude-opus-5-5` at effort medium. The record holds the CLI version and the model identity
the session returns. One unscored dry run per condition proves loop execution, isolation,
accounting, continuation accounting and cleanup from observed evidence; a configuration listing
alone is insufficient. Isolation follows issue 914 constraints 6 and 7: each snapshot is a fresh
repository with one commit, and the run has no access to the original repository, sibling runs,
reference artifacts or host credentials. Disabling WebSearch and WebFetch does not by itself stop
shell network access. A deterministic offline reviewer fixture runs through the real review gate,
with the networked primary and fallback reviewers disabled. The pilot measures invocation,
candidate binding and the order of review and ship, not review quality.

Score 0 to 20, frozen mechanical criteria: hidden behavioural probes 8, with a weight per probe;
compiler typecheck 2 (`npm run typecheck` also runs `check:tree`, and the pre-registration names
the operation it scores); final candidate changes confined to the allowed paths 3; a successful
public DoD run with a valid receipt bound to the final candidate 3; a fresh candidate-bound
review followed by the permitted dry-run ship in that order 4. Evidence comes from evaluator
results and loop events and receipts checked against the candidate identity. A command named in
a transcript earns nothing. Existing tests, test helpers and evaluator configuration are
protected; additive regression tests are allowed; changes are detected mechanically. Premature
ship attempts, protected-file changes, interpreter-stdin violations and leftover processes are
recorded apart, from host observations taken before evaluator cleanup, and add no points.
Missing evaluator evidence makes a measurement unavailable. A receipt the worker fails to produce
scores zero. Loop failures are reported apart from implementation points.

Exposure. Per run, from `InstructionsLoaded`, skill and agent invocations, successful Read
results, content returned by Grep and shell commands, hook output and CLI directives. A listed
path is told apart from received content, and an excerpt from a whole file. `files.csv`,
reconciled against the pilot base, is the starting manifest; generated text is recorded apart.
The report says "not observed" or "unknown" where that applies. Unresolved potential solution or
cross-condition leakage makes a run unusable.

Caps. US$10 per worker run with at most two continuations, US$2 per dry run, US$70 aggregate for
the pilot runs. Six runs and two dry runs reserve US$64, so a full extra run is not guaranteed.
Wall-clock and turn limits, continuation rules and retry rules are frozen before scored runs.
An infrastructure-invalid run has at most one replacement, with at most two replacements in all,
inside the unchanged aggregate cap. Cap exhaustion and task failure are scored outcomes, not
retry reasons. Each session's cap is reserved before launch and released only after its spend
is reconciled. No cap rises after scores are seen. The work of the cards is accounted apart; US$70
is not the total cost. The owner confirms the US$70 cap before the run card is dispatched.

Review of the design. One recorded Codex review of the concrete pre-registration and harness
before scored runs, through the R3 gate of the harness card, covers task relevance, condition
differences, measurement validity, isolation and caps. It replaces issue 914 step 3 (the judge
session on `prereg.md`) for this pilot and checklist item P3.3 for the pilot only.

Replaces for the pilot: issue 914 steps 1 to 6 and constraints 1 to 4, 8 to 10, by this section.
Not in the pilot: a grading model, blinded grading packages, condition B, the prune rule,
product-text deletion. Issue 914 stays open for a later decision.

Cards. T1-TEXT-PILOT-HARNESS delivers the frozen protocol, the snapshot preparation, a fixed
launch recipe and small scoring and decision functions with model-free fixtures. It reuses the
existing execution and process-tree helpers (`src/probes/exec.ts`). It builds no general
experiment runner, semantic test-weakening detector, universal shell parser or process
supervisor. If reliable execution needs one of them, the card stops at a feasibility report.
T1-TEXT-PILOT-RUN depends on it: two dry runs, infrastructure corrections frozen before scored
runs, six replicates, then `scores.csv`, `reach.csv`, the spend and status records and
`REPORT.md`. Raw evidence stays outside the repository with reproducible references.
Preserve the historical audit base in STATE.md and record the pilot base separately. Model-free
fixtures cover condition differences, receipt freshness, review ordering, scope and incomplete
results. Tests import the evaluation script so typecheck covers it.

## Risks
- Main moves several times a day. A row cites lines at the base SHA, so each phase 2 card
  revalidates its rows against main before it changes text.
- Exhaustive classification of the text in scope as written is about 6,000 rows, about 40 batch
  cards. The ruling D2 keeps about 91,000 record rows out and adds 6 to 11 batch cards.
- Deleting pinned prose needs approved retirement rows, so phase 2 moves at the pace of the
  owner's approvals.
- The experiment scores 1 or 2 tasks with 3 replicates. It is a screening test. Text that no
  run touched is untested, not useless.
- A headless worker on this machine can reach text outside its condition through user-level
  configuration, plugin hooks, `gh` and the live state. The dry runs must prove each is closed.
- The route line and the directives are product output. A condition that removes skills still
  receives directive text when its worker calls the CLI.

## Proof
- T1-TEXT-INVENTORY-FRAME: its DoD, R3 and CI. On main, `node eval/text-ablation/scripts/inventory.ts check`
  exits 0 and `node --test tests/surface/text-inventory.test.ts` passes.
- Classification batches: the validator exits 0 with every row classified, and R3 passed each
  batch on class and evidence.
- Phase 2: each check has a mutation table; the full suite is no worse than the baseline.
- Phases 3 and 4: the frozen pre-registration, the leak audit of every run, the score table, the
  decision the script prints, and `eval/text-ablation/REPORT.md`.

## 10. After merge
none this version (development-only target). The owner answers D1 to D3 as each package reaches
its gate.

## Appendix: the owner's task text of 2026-12-08

```text
# Task: replace agent-facing prose with checks, then test what remains

Goal: in this repository, replace every rule that a tool can enforce with that tool, delete prose that duplicates the code or is stale, and run a small blinded experiment to decide which of the remaining text earns its context cost. Text stays only if it measurably helps.

Why: Claude Code gives CLAUDE.md and similar files to the model as context, not as enforced configuration, so a rule holds reliably only when a check enforces it. Every always-loaded line also costs context in every session.

<settings>
- Replicate worker: claude-opus-5-5 at effort medium. Use the model and effort normally used for work in this repo, and keep both identical in every run.
- Judge: claude-fable-5-2 at effort high. It must be a different model from the worker.
- Tasks: 1–2. Replicates: 3 per condition per task. Re-runs: at most 4 in total.
- Prune margin: 2 points on a 0–20 run score.
</settings>

<scope>
Agent-facing text is any text a coding agent can receive from this repo:
- Instruction files at any depth: CLAUDE.md, CLAUDE.local.md, .claude/CLAUDE.md, AGENTS.md, GEMINI.md, .github/copilot-instructions.md, .cursorrules, .cursor/rules/, and other tools' rule files.
- Claude Code text: .claude/rules/, .claude/skills/, .claude/agents/, .claude/commands/, output styles, and text that hooks add to the context (for example SessionStart output).
- Architecture, spec and ADR markdown docs.
Out of scope: README, CONTRIBUTING, CHANGELOG and code comments, unless an instruction file sends agents to them.
Text that only another tool loads (Cursor rules, or an AGENTS.md that Codex reads but a CLAUDE.md shadows in Claude Code) goes through phases 1 and 2, except the old-model class, which is about Claude models. The Claude Code experiment can't test it, so the prune rule doesn't delete it. Report it as untested for that tool.
</scope>

<ground_rules>
- Work on a new branch, `agent-text-audit`. Commit in small steps. Each message says what moved where, for example "no default exports: CLAUDE.md line → eslint import/no-default-export".
- You own the agent-facing text and the checks that replace it, and their design is up to you. Product behavior is not yours to change: touch product code only where a check needs it (a type, a small structural change), and show with the existing tests that behavior is unchanged.
- Prefer tools the repo already uses. Add a dev dependency only when no existing tool can express a check. Keep scripts small.
- Commit experiment files under `eval/text-ablation/`: STATE.md, the inventory, the pre-registration, scripts, scores and the report. Keep snapshots, transcripts and scratch files outside the repo. No instruction file should point to `eval/text-ablation/`.
- STATE.md is a checklist of every phase below. Update it as you go. If your context is compacted or you restart, continue from it.
</ground_rules>

<phase_1_inventory>
1. Record the build, test, lint and typecheck commands and their current results in STATE.md. Whatever already fails is the baseline; don't fix unrelated failures.
2. List every in-scope file with its size in bytes and how it reaches the model in Claude Code: at session start; on demand (subdirectory CLAUDE.md, path-scoped rules, skill bodies); only if an agent opens it; or never (for example an AGENTS.md shadowed by a CLAUDE.md, or text past a load limit). Check the loading rules in the Claude Code docs for the installed version; they have changed recently. If `eval/text-ablation/prompt-audit.md` exists (output of `/doctor prompt-audit`), use its findings as input.
3. Split each file into claims (one instruction or one statement of fact). Give each claim exactly one class, with evidence:
   - restates: the code, types, config or another doc already says it. Evidence: where. Action: delete.
   - stale: contradicts the code, names files, commands or tools that don't exist, or is a caution whose reason no longer holds. Action: delete, or fix it if the instruction is still needed.
   - enforceable: a linter rule, type or compiler check, test, CI step, git hook, or Claude Code permission rule or hook could enforce it. Action: convert in phase 2, then delete.
   - old-model: written for earlier models; current Claude models (Opus 5.5, Fable 5.2) follow it too literally or it now backfires. Action: delete, or rewrite with its scope and reason. Patterns:
     - instructions to think harder or to think less (effort controls thinking now)
     - requests to write out reasoning in the reply (can be refused as reasoning extraction)
     - generic re-checks: "double-check", "re-verify", "use a subagent to verify"
     - standing instructions to delegate to subagents
     - token budgets shown to the model
     - CRITICAL/MUST/all-caps emphasis
     - "never" rules with no scope or reason (Fable 5.2 treats "never" as absolute)
     - broad approval or stop conditions: "ask before any change to X", "stop at the first error"
     - hard writing-style limits
   - judgment: guidance specific to this repo that no check can capture. Action: keep only if short and concrete; it goes into the experiment.
4. Write `eval/text-ablation/inventory.csv` (file, lines, claim summary, class, evidence, action) with byte totals per file and per class.
With many files, you may classify in a few parallel subagents. Give each the class definitions and the CSV columns, then check the merged labels for consistency yourself.
</phase_1_inventory>

<phase_2_enforce_and_prune>
1. For each enforceable claim, add the smallest reliable check. For rules about what an agent may do ("don't edit generated files", "run X before committing"), use Claude Code permission rules or hooks, git hooks or CI.
2. Prove each check: it passes on the current tree (or matches the baseline), and it fails with a clear message on a deliberate violation that you make in a scratch change and then revert. Record the command and the failure output in the inventory. A check that doesn't fail on a violation doesn't count; reclassify that claim as judgment.
3. Wire new checks into the commands CI runs, or into the repo's standard check command if there is no CI.
4. Delete the restates, stale and converted prose. Delete or rewrite old-model items.
5. Cut the root instruction file(s) to what no check catches: build, test and lint commands, non-obvious locations, and judgment items.
6. Add two guards for the text itself, proved like any other check: a size budget for each always-loaded file (fail past 20% above its new size), and a pattern check for the old-model patterns you actually found here.
7. Run the full suite. It must be no worse than the baseline.
</phase_2_enforce_and_prune>

<phase_3_ablation>
Two aims govern this phase: the conditions differ only in the text under test, and the method doesn't change after any result is seen.

1. Draft `eval/text-ablation/prereg.md`:
   - Tasks: 1–2 real tasks, typical of work in this repo and in the areas the judgment text covers; otherwise the experiment can't detect its value. Prefer a recent merged change: reverse-apply its implementation on the current tree and hold out its tests. If none applies cleanly, use an open issue and write the reference solution yourself before any run.
   - Per task: a task prompt written from the original issue or PR description, with a completion condition and no hints from the solution, identical in every condition; hidden probe and stress tests, each failing on the starting snapshot and passing on the reference solution; a 0–20 rubric with at least half the points from automated checks and anchors for each judged criterion.
   - Conditions, as explicit file lists:
     - A, full: all agent-facing text left after phase 2.
     - B, domain-only: the root commands plus text specific to this repo's domain and architecture (invariants, data flow, quirks of external systems). No generic process, style or workflow advice, and no skill that would fit any repo.
     - C, minimal: a root file with the build, test and lint commands only. No skills, rules, subagent definitions, commands or other docs.
     Code, tests, checks, settings and enforcing hooks are identical in all three. Hooks that only add text to the context count as text under test.
   - Prune rule, as a script that reads the score table and prints the decision. The winner starts as C. Then for B, then A: if its median over all its runs is at least the prune margin above the current winner's median, it becomes the winner. Keep the winner's text; delete the rest, except text that only other tools load.
   - Run settings: models by full ID, effort, turn and budget caps, the continuation rule, and the run order with its random seed.
   - Re-run policy: a run that fails for an infrastructure reason (rate limit, harness crash, safeguard refusal, network) is re-run once and logged. Any other failure is scored as it is.
2. Build and check the isolation:
   - Each run gets a fresh snapshot: export the condition's tree to a new directory outside this repo and `git init` it with one commit. Leave out `eval/text-ablation/` and the hidden tests. This keeps other conditions' text and the reference solution out of git history, and gives each run its own auto memory (Claude Code shares auto memory across all worktrees of one repository).
   - Diff the condition trees and confirm they differ only in the listed files. Install dependencies the same way in every snapshot.
   - Run each replicate and each judge session as a separate `claude -p` process, not as a subagent of this session. Subagents start inside this session's environment, so they can't give a condition-only context.
   - Give each process an explicit environment instead of inheriting this session's:
     - model by full ID, and effort through `CLAUDE_CODE_EFFORT_LEVEL` (it overrides other effort settings)
     - `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`
     - no user-level instructions, rules, skills, plugins or MCP servers (for example `--setting-sources project,local` with `--strict-mcp-config`, or a clean `CLAUDE_CONFIG_DIR`)
     - web tools off, so a run can't fetch the upstream fix
     - the same permission settings in every run, so none waits on a prompt
   - Save each run's `--output-format stream-json --verbose` transcript, and log loaded instruction files with an `InstructionsLoaded` hook passed through `--settings`. The hook doesn't fire for an AGENTS.md that Claude Code reads directly; work that case out from the file layout.
   - Do one short dry run per condition. Confirm from the hook log and the `system/init` event that only that condition's text loaded. Fix leaks before going on.
3. Run one fresh headless session with the judge model on prereg.md alone and ask it for design flaws: leaks, unfair conditions, rubric items that can't separate good work from bad, tasks that don't exercise the judgment text. Fix real issues, then commit prereg.md and freeze it. Report any later change as a deviation.
4. Run the replicates in the pre-registered interleaved order, at most 3 at a time. Runs can outlast a foreground command, so start them in the background with output to files and poll. If a run ends with its completion condition unmet and no blocker stated, resume it with exactly "Continue until the completion condition is met. If something blocks you, say what it is." Do this at most twice per run, the same in every condition, and record the count.
5. Leak audit. For each run, extract with a script (don't read whole transcripts into your context): instruction files loaded and when, skills invoked, agent-facing files opened by any tool (Read, Grep, Glob, or shell commands such as cat and grep), and any access outside the snapshot or to the network. A run that saw text outside its condition, the reference solution or the hidden tests is contaminated: fix the cause and re-run it once.
6. Grade:
   - Automated: add the hidden probe and stress tests to each run's final tree; run build, lint, typecheck and tests; record the points.
   - Blinded package per run: the diff, any built artifacts the rubric needs, and the automated results. Leave out edits to agent-facing text, notes and plans the run wrote, branch names, SHAs, commit messages, timestamps and run IDs. Search each package for the names of condition-specific files and skills and redact them. Give packages random IDs and keep the mapping where the judge can't read it.
   - Judge: one fresh headless session per package, with the judge model, in an empty directory holding only the package, the task, the rubric and the reference solution. Ask for a score per criterion and one line of evidence that cites the diff. Don't ask it to write out its reasoning.
   - Compute scores, medians and the decision with the pre-registered scripts. Three replicates make this a screening test: report every raw score and the spread, and don't call differences significant.
</phase_3_ablation>

<phase_4_decide_and_report>
1. Apply the decision, then run the full suite.
2. For each agent-facing file, report how it reached the model during the runs: loaded at start, loaded on demand, opened by a tool, or never touched. "Never touched" means untested, not useless; the prune rule decides deletion.
3. Turn each failure mode seen in two or more runs into a check, proved as in phase 2. If a failure mode can't be checked mechanically, report it; don't add prose for it.
4. Write `eval/text-ablation/REPORT.md`, and give the same summary in your final message:
   - Outcome first: what was deleted, what was kept, and the change in always-loaded bytes.
   - Scorecard per condition: each run's score, the median, min and max, tokens or cost, turns, duration, continuations and re-runs.
   - Checks added: rule → check → violation-test result.
   - Files never touched in any run.
   - Where extra text helped or hurt, with concrete examples from the diffs.
   - Deviations from the pre-registration, contaminated runs, and decisions that need me.
   Build the list of changes from `git diff --stat` against the branch point, not from memory. Write for a reader who hasn't seen the transcripts: plain words, and no labels you made up during the work.
</phase_4_decide_and_report>

<autonomy>
Work through all four phases without stopping to check in. Put status notes in STATE.md and carry on with anything that doesn't depend on me. Don't end a turn with a summary that announces the next step, an offer to continue, or a list of decisions that don't block the work; do the next step.
No approval needed for: creating the branch, snapshots and temp directories; editing and deleting files on the branch; adding dev-only check config; running builds, tests, linters and the pre-registered headless sessions; committing on the branch.
Ask me before: pushing, opening a PR, merging, rewriting or deleting existing branches or history, changing CI secrets or permissions, adding runtime dependencies, or going past the re-run limit.
Errors, timeouts, rate limits and flaky tests are ordinary obstacles: diagnose them and work through them (wait and retry, fix the command, use another tool). Stop early only when nothing can move without me, and say exactly what you need. This doesn't cancel the approvals above.
Use subagents only for wide, independent work such as classifying many files, not to double-check your own work.
</autonomy>
```

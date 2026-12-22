---
# id naming (machine-checked): T<stage>-<UPPER-KEBAB>, regex ^T\d+-[A-Z0-9]+(-[A-Z0-9]+)*$
#   OK: T0-SCAFFOLD / T2-API / T3-REVIEW-GATE   NOT: t1-foo / T1_FOO / my-task
#   id == file name == branch == worktree leaf. The T?-EXAMPLE below is a deliberate placeholder
#   violation; validators skip files starting with "_". Required fields first, optional block after.
id: T?-EXAMPLE
title: one-sentence deliverable
status: todo            # todo | in-progress | in-review | merged
branch: T?-EXAMPLE
worktree: D:\wt\AIDLC\T?-EXAMPLE   # = <WorktreeRoot>\<id>; see aidlc.config.json worktreeRoot
allow_paths:            # the paths this card may change; the ship scope gate blocks anything outside them
  - path/to/...
dod_command: npm run typecheck && node --test <tests>   # the card's own tests and fast static checks; the full suite runs in CI; only tools CI already has, or that the card installs
# in this repository `npm run typecheck` also runs `npm run check:tree`: the tests that read whole directories of the tree or pin a document that any card can change
dod_exit: 0
review_gate: codex {verdict:pass}   # optional; declaring it invokes the independent reviewer
requirements:          # optional `R<n>.` items, one EARS line each, exactly one `shall`; cite `[R<n>]` in acceptance
  - R1. WHEN the input is empty, the <system> shall reject it.
  - R2. The <system> shall <observable response>.
acceptance:            # CLOSED numbered list the reviewer judges against; required once review_gate is set
  # A change of 30 src lines or fewer gets a card of about 400 words or fewer.
  # Doc text is proved with `(reviewer-verified against the diff)` unless a program reads that exact text.
  # A card that reads input or adds I/O names in these items each input form and failure path it handles; non_goals names each form it leaves out and what the code does with it (refuse, ignore or fail closed).
  # A card for a report script under `bench/` names its input-producing commands, any other input it explicitly supports, and the results it publishes; a required refusal covers a failure one of those commands can produce or an explicit owner requirement, and more input validation is a non-goal.
  # The directive that asks for cards (`plan`, `project-cards`) carries the most recent lessons of `docs/LESSONS.md`; check this card against them before it is registered.
  # State each behaviour, boundary and exception once, in requirements. A test-backed item is one line: the test file, ` :: `, the stable test name, its requirements and DoD arm. An item with no executable test states its observable proof criterion. Unique edge cases and rationale stay; fixtures and implementation instructions are not repeated.
  # requirements, acceptance, non_goals and forbid hold every behaviour, exclusion, proof id and required edge case. A fresh checkout implements and reviews the card from them, without the drafter's local files.
  # A requirement that asks for documentation lists each statement the text must make, as (a), (b) and so on; a reference to another requirement may follow a statement and never replaces the list. Ask for exact wording only where a program or a person reads that wording as an interface.
  # A changelog requirement asks for one line that states the deliverable.
  # No item asks for output the reviewer can derive from the candidate, such as a pasted diff or a file list; ask for evidence of a run result, an external result or a fact the diff does not hold.
  # A requirement states one observable behaviour, with its condition first where applicable, in one sentence of at most 40 words; a literal counts as one word. An acceptance item names its proof and its requirement.
  # Shorten an item first. Split only behaviours that are verifiable apart, and keep each condition and exception with the behaviour it qualifies.
  # The Deliverable section opens with the result in one sentence.
  - 1. tests/foo.test.ts :: rejects an empty input [R1] [dod arm 2]
  - 2. reviewer-verified against the diff: <the observable fact that proves R2 where no executable test exists; a gap outside this list is [FOLLOW-UP], not a block> [R2]
# ------- Optional below. Absent is silent; no gate asks for any of these.
# depends_on: []       # prerequisite card ids (topological order decides what may run in parallel)
# parallelizable_with: []   # parallel card ids; their allow_paths must not overlap (machine-checked)
# plan_ref: plans/<slug>.md#section   # this card's plan section
# budget: 150          # declared net changed lines (added+deleted) outside the card file; a merge gate only on the scaffold ship path, advisory on github and dry-run
# size_exception: "<who approved, why>"   # [CARD-SIZE] blocks a card that changes a code path (codePaths of aidlc.config.json, default src/) with a budget over 150 unless this records the approval; split the card instead where you can
# tier: S              # acceptance tier; computed from allow_paths, may only be RAISED, never lowered
# sweep: "git grep -n '<changed name>': <n> hits, all in allow_paths"   # REQUIRED above five allow_paths: the search and its result, one line
# forbid: [<hard boundaries only: network, credentials, a frozen API named; no incidental line, function-body or import-line restriction, and none restated in requirements, which state observable behaviour>]
# non_goals: [<a capability this card deliberately does not build>]
# diagnosis:           # bugfix cards only: repair the root cause, not the symptom
#   root_cause: <why it broke, not how it showed>
#   same_class: <sibling call sites checked too?>
# dod_assert: <the machine-checkable assertion the command produces, in prose>
# hygiene: "<one outcome line, such as: each mutant fails the test it names>"   # prototype diffs, mutation transcripts and sizing arithmetic go in an untracked draft evidence file under _local/, not in the card
# doc_sync: <docs to bring back in step after merge>
# superseded_by: <the later card that deliberately deleted what this card asserted>
# ------- aidlc extensions (optional)
# tdd: false           # explicit non-TDD exemption (pure docs/config); default true requires a RED receipt
# freeze: true         # shared interface/contract card: runs alone before its dependents
# migration_phase: expand   # expand | deploy | backfill | verify | contract; contract never runs first
# resources: [db:main, port:8080]   # shared resources beyond paths; two cards sharing one never run in parallel
---

# T?-EXAMPLE

## Deliverable
(The single deliverable, matching this card's section of the plan.)

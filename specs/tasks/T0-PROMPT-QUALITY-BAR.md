---
id: T0-PROMPT-QUALITY-BAR
title: "The implementer, investigator, verifier and planner agents carry the quality-bar rules of the Opus 5.5 and Fable 5.2 guides that the loop does not yet state"
status: merged
branch: T0-PROMPT-QUALITY-BAR
worktree: D:\wt\AIDLC\T0-PROMPT-QUALITY-BAR
allow_paths:
  - .claude/agents/implementer.md
  - templates/claude/agents/implementer.md
  - .claude/agents/investigator.md
  - templates/claude/agents/investigator.md
  - .claude/agents/verifier.md
  - templates/claude/agents/verifier.md
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - changelog.d/T0-PROMPT-QUALITY-BAR.md
  - specs/tasks/T0-PROMPT-QUALITY-BAR.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/guard-sweep.test.ts tests/surface/loop-evidence-docs.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The implementer agent, step GREEN, shall state that the change makes the general behaviour of each acceptance item pass, and that code which recognizes a test input to pass is not GREEN.
  - R2. The implementer agent report shall name, as not done, each check the agent did not run and each stub, TODO, skipped step or test-specific workaround left in the candidate.
  - R3. The implementer agent report shall state that a better approach outside the card is one sentence in the report, and that the follow-up issue rule and the stop-and-ask threshold still apply.
  - R4. The implementer, investigator and verifier agents shall each state that the report serves a reader who saw none of the work: outcome first, then anything needing attention, in plain terms, without labels made up during the run.
  - R5. The implementer, investigator and verifier agents shall each state that the report names each assumption the result rests on.
  - R6. The verifier agent shall permit one outcome sentence before its report table and keep its table, verdict rules and final `VERIFY:` line unchanged.
  - R7. The planner agent Ready check shall state that a card that changes a visual design names the design direction and the specific default styles to avoid.
  - R8. Each edited agent file shall stay identical to its `templates/claude/agents/` copy and keep its frontmatter unchanged.
  - R9. `changelog.d/T0-PROMPT-QUALITY-BAR.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable.
acceptance:
  - 1. The implementer agent states R1, R2 and R3; R3 keeps step 2's 150-line stop-and-ask and the Hard limits follow-up issue rule in force (reviewer-verified against the diff). [R1] [R2] [R3]
  - 2. The implementer, investigator and verifier agents each state R4 and R5; the investigator `CI:`/`DIAG:` output and the verifier table and `VERIFY:` line are unchanged (reviewer-verified against the diff). [R4] [R5] [R6]
  - 3. The planner Ready check states R7 (reviewer-verified against the diff). [R7]
  - 4. `tests/surface/templates.test.ts` passes: agent copies identical, model and effort unchanged. `npm run typecheck`, which runs `check:tree` with `mirror` and `prose`, exits 0, so no edited file holds a removed instruction. [R8] [dod arm 1] [dod arm 2]
  - 5. `tests/surface/guard-sweep.test.ts`, `tests/surface/loop-evidence-docs.test.ts` and `tests/infra/stray-processes.test.ts`, which read the implementer agent text, pass unchanged. [R1] [R2] [R3] [dod arm 2]
  - 6. `tests/surface/changelog-fragments.test.ts` passes with the new fragment. [R9] [dod arm 2]
depends_on: [T1-ORCH-SKILL]
budget: 40
tdd: false
sweep: "Main 2695aa9d. No rule of R1 to R7 is on main: `grep -riE \"special-cas|stub|TODO|saw none|plain terms|assumption\"` over `.claude/agents`, `.claude/skills/aidlc-loop`, `.claude/skills/tdd` and `REVIEW.md` finds none. Already stated: the end-of-turn rule (implementer, reviewer, `arc.md`; card T1-OPUS55-PROMPTS); traceable figures through receipts and quoted lines (implementer DoD and RED receipts, investigator `No opinions without a quoted line`, verifier SHA binding and Evidence column, planner `[TBD: ...]`); reuse before new code (CLAUDE.md Conventions); scope limits (allow_paths, budget, implementer step 2, Hard limits follow-up issue); what could not be verified (investigator, verifier). `aidlc cards impact T0-PROMPT-QUALITY-BAR` lists five readers: four are in the DoD; `tests/infra/init.test.ts:29` checks only that `.claude/agents/verifier.md` exists, which this card leaves true. `mirror` and `prose` run in `check:tree` through the typecheck. Orch: T1-ORCH-SKILL O4 starts each lane as an implementer subagent, so R1 to R5 reach every lane through `implementer.md`. O8 (`only the owner ends this loop`) covers orchestrator persistence only; the lane stop, authority and release rules of T1-ORCH-SKILL stay as they are."
forbid: [network, credentials]
non_goals:
  - "the pasted `quality_bar` block verbatim in CLAUDE.md: CLAUDE.md must stay under 199 lines (`tests/surface/claude-md-dupes.test.ts:42`), and T1-ORCH-SKILL keeps it at 198"
  - "a report rule in the Writing density section: it has no free line, and the owner-facing report rule there would need a CLAUDE.md line; R4 covers the subagent reports"
  - "a `task_brief` template: the card is the brief (Deliverable, acceptance, non_goals, dod_command); only its design-direction line is new (R7)"
  - "the aidlc-loop skill files: no rule of this card is a coordinator step, and `SKILL.md`, `card-loop.md` and `arc.md` are within 62 bytes of their caps"
  - "the tdd skill GREEN step: R1 qualifies it in the implementer, which reads the tdd skill, and `tdd/SKILL.md` has 39 bytes under its cap"
  - "the orch skill: its O and L statements are test literals of T1-ORCH-SKILL, and its lanes reach R1 to R5 through `implementer.md`"
  - "the Opus 5.5 survey-before-acting line: this repository shows no premature action that it fixes, and `card-loop.md` forbids a survey rerun in PREPARE"
  - "the Fable 5.2 code-ownership line: it raises unrequested refactors, which allow_paths and budget refuse"
  - "rewording `Never` as `Ask before`: the Hard limits are meant as absolute rules"
  - "agent effort levels: `tests/surface/templates.test.ts` pins them (card T1-EFF-AGENTS-DOD), and both guides ask for a measured gain before a change"
  - "the R2 and R3 reviewer prompts and the reviewer agent: their verdict contract already states the review behaviour the guides ask for (T1-OPUS55-PROMPTS)"
  - "a `REVIEW.md` dimension 6 block on code that special-cases a test input: a change to the must-block policy is the owner's decision"
hygiene: "Edit both copies of each file in one commit. Keep the implementer procedure numbering, the investigator output form, and the verifier table, verdict rules and final line. Overlap, main 2695aa9d: `.claude/agents/implementer.md` and `.claude/agents/planner.md` are in the allow_paths of T0-BUDGET-COUNT-RULE; this card runs in no parallel lane beside it. The owner holds new T0 cards until the T1-ORCH cards land, so this card depends on T1-ORCH-SKILL."
doc_sync: "none: the change adds agent text and no command, flag, state or loop step; docs/OPERATIONS.md describes agent model and effort, which stay unchanged"
---

# T0-PROMPT-QUALITY-BAR

## Deliverable
Four agent files state the quality-bar rules from the Opus 5.5 and Fable 5.2 prompting guides that the loop does not yet carry.

## Why
The owner supplied a quality-bar prompt reviewed against the Opus 5.5 and Fable 5.2 guides. Most of its clauses already exist in this repository in a checkable form. Six do not reach the subagents: solve the general case, report what was not checked, report a better approach as a follow-up, write the report for a reader who saw none of the work, name the assumptions, and name the styles a visual design avoids.

## Mapping
| Pasted clause | Where it lands |
|---|---|
| Solve the general problem, not the tests | R1, implementer GREEN |
| Report real state; a stub or skip is not done | R2, implementer report |
| A better approach: one sentence, then continue | R3, implementer report |
| Final report for a reader who saw none of the work | R4, R6: implementer, investigator, verifier |
| List the assumptions that matter | R5: implementer, investigator, verifier |
| Design direction and defaults to avoid | R7, planner Ready check |
| Everything else | Already stated (sweep), or a non-goal |

## PR summary

### What
Four agent files gain the quality-bar rules. The implementer, investigator, verifier and planner change in both copies.

### Why / Intent
The Opus 5.5 and Fable 5.2 guides ask for six rules. The subagents did not state them before this change.

### How / Behaviour
The implementer GREEN step refuses code that recognizes a test input. Its report names what was not done, the assumptions and a better approach. The investigator and verifier reports serve a reader who saw none of the work and name their assumptions. The planner Ready check asks a visual design card for its direction and the default styles to avoid.

### System impact
Agent prompt text changes only. No command, flag, state or loop step changes.

### Security
No secrets, network access or permissions change.

### Tests and review
The DoD runs the typecheck with `check:tree` and five surface and infra test files. R3 reviews the wording against acceptance items 1 to 3.

### Risk
Low. The new text sits outside the lines that existing tests pin, and each copy pair stays identical.

### Ownership
The aidlc loop maintainers own the agent files.

### Docs
None. The verifier table, the investigator output form and agent model and effort stay unchanged.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | Diff of `.claude/agents/implementer.md`: step 2 first line (R1); report paragraph after `Do not claim done` (R2, R3, with step 2's stop-and-ask and the CLAUDE.md Hard limits follow-up issue rule kept) | reviewer-verified |
| 2 | Diff of implementer, investigator and verifier: R4 and R5 text added; investigator `CI:`/`DIAG:` lines and verifier table, verdict rules and `VERIFY:` line not edited; verifier permits one outcome sentence before the table (R6) | reviewer-verified |
| 3 | Diff of `.claude/agents/planner.md`: Ready check line on design direction and default styles to avoid | reviewer-verified |
| 4 | `npm run typecheck` (tsc and `check:tree` with `mirror` and `prose`) and `tests/surface/templates.test.ts` | pass, see DoD receipt |
| 5 | `tests/surface/guard-sweep.test.ts`, `tests/surface/loop-evidence-docs.test.ts`, `tests/infra/stray-processes.test.ts`, unchanged | pass, see DoD receipt |
| 6 | `tests/surface/changelog-fragments.test.ts` with `changelog.d/T0-PROMPT-QUALITY-BAR.md` | pass, see DoD receipt |

Guard sweep: the change adds no code, so it adds no guard.

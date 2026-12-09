---
id: T0-PLAN-REF-VALIDATE
title: "T0-PLAN-REF-VALIDATE: aidlc cards validate blocks an active card whose plan_ref the context pack refuses"
status: merged
branch: T0-PLAN-REF-VALIDATE
worktree: D:\wt\AIDLC\T0-PLAN-REF-VALIDATE
allow_paths:
  - src/artifacts/card.ts
  - src/loop/context-pack.ts
  - src/loop/controller.ts
  - src/cli/main.ts
  - tests/surface/card-plan-ref.test.ts
  - tests/scenarios/context-pack.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-PLAN-REF-VALIDATE.md
  - specs/tasks/T0-PLAN-REF-VALIDATE.md
dod_command: npm run typecheck && node --test tests/surface/card-plan-ref.test.ts tests/scenarios/context-pack.test.ts tests/surface/cards-validate-one.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/artifacts/card.ts` shall export `isPlanSource(file, root, plansDir)`, true only for a `.md` file (any letter case) inside `root` and inside `plansDir` or `docs/plans`, and `loadContextPack` shall use it for both of its plan checks.
  - R2. WHEN `validateRegistry` is given a root and `plansDir`, it shall report `[CARD-PLAN-REF]` for a card outside the archive whose `plan_ref` part before the first `#` is not empty and fails R1.
  - R3. The R2 finding shall be blocking on a card that is neither `merged` nor superseded, a warning otherwise, with the message `plan_ref <value> is not Markdown under plansDir (<plansDir>) or docs/plans, so the context pack refuses it; move the plan there or point plan_ref to a plan file there`.
  - R4. `aidlc cards validate` (the main checkout, or with `--worktree` the checkout it runs in), `aidlc doctor` (the main checkout) and the goal controller's card step (the main checkout) shall pass that root and the configured `plansDir` to `validateRegistry`.
  - R5. `docs/OPERATIONS.md` shall state (a) that `cards validate` and the `project-cards` step report `[CARD-PLAN-REF]` and when, and that `doctor` counts it; (b) blocking versus warning; (c) that a goal with such a card stays in `project-cards` and names the finding; (d) that a goal already past that step still fails at the pack; (e) the remedy.
  - R6. `changelog.d/T0-PLAN-REF-VALIDATE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/card-plan-ref.test.ts`, `validateRegistry` on a temporary registry. A `todo` card with `plan_ref` `specs/design.md`, `docs/TASK-BOARD.md#anchor`, `docs/adr/1.md`, `plans/notes.txt`, `plans-old/x.md`, `../outside.md` or `docs/plans/../x.md` gets exactly one blocking finding with the R3 message; `in-progress` blocks too; `plansDir` `../shared` with `../shared/a.md` blocks; `plansDir` `design` names `design` in the message. Fails on main. [R2] [R3] [dod arm 2]
  - 2. Same file. `plans/a.md`, `plans/sub/a.MD#section`, `docs/plans/a.md#x`, no `plan_ref`, and `design/a.md` with `plansDir` `design`, and a registry card whose `plan_ref` is set to `#section` after loading (card text cannot hold it unquoted) give no `[CARD-PLAN-REF]` finding; `merged` and superseded cards get a warning; an archived card gets none. [R1] [R2] [R3] [dod arm 2]
  - 3. Same file. `cards validate --card` exits 1 with the one JSON `blocking` entry `<id>: [CARD-PLAN-REF] <R3 message>` for `specs/design.md`, and exits 0 for `plans/design.md`; with `aidlc.config.json` setting `plansDir` to `design`, `plans/design.md` exits 1 with the message naming `design`. Fails on main. [R3] [R4] [dod arm 2]
  - 4. Same file, scenario harness. A T0 goal whose card has `plan_ref` `specs/design.md` answers `cards-projected` and the next `aidlc next` with a `project-cards` directive whose narration starts `Projection invalid: <id>: [CARD-PLAN-REF]`. Fails on main, where the report throws. [R4] [dod arm 2]
  - 5. `tests/scenarios/context-pack.test.ts`: the `../outside.md` row of `controller reports missing source data and refuses an outside plan reference` now expects the R4 directive in place of the throw, since the controller no longer builds the pack. The direct `loadContextPack` refusals (`../escape.md`, `.env`, `private.md`, link targets) and every other test pass unchanged. [R1] [R4] [dod arm 2]
  - 6. `tests/surface/public-surface.txt` lists `isPlanSource`; the typecheck and `npm run check:tree` pass. [R1] [dod arm 1]
  - 7. Reviewer-verified against the diff, not by a test: `aidlc doctor` passes the main checkout and `plansDir`; `cards validate` passes the root it reads the cards from, so `--worktree` checks against that checkout; the docs state R5 (a) to (e); the fragment states the deliverable in one line. [R4] [R5] [R6]
depends_on: []
budget: 135
tdd: true
diagnosis:
  root_cause: "`loadContextPack` (`src/loop/context-pack.ts:124,129`) refuses a plan_ref outside `plansDir` and `docs/plans`, a rule of card T1-RUN-CONTEXT-PACK R3 that keeps other repository files out of the pack. `validateRegistry` (`src/artifacts/card.ts:279`) does not check `plan_ref`, so the refusal first shows at the first `run-card`, after `cards-projected`, and every later `aidlc next` throws it."
  same_class: "`git grep -n plan_ref -- src` gives card.ts:120 and :390, types.ts:188 and context-pack.ts:95, :143, :167. `loadContextPack` is the only reader that opens the file, and it has one caller (controller.ts:498)."
sweep: "Main 74326d1a. `git grep -n validateRegistry -- src` gives cli/main.ts:467 (doctor), :1113 (cards validate) and controller.ts:384 (nextInCards). `tests/surface/cards-validate-one.test.ts:44` mirrors the command without the new argument; its cards have no plan_ref, so it stays unchanged. `src/index.ts` re-exports card.ts, so the public surface list gains one name. This repository's 241 card plan_refs are all under plans/ or docs/plans/. OPERATIONS.md:125 states the pack rule; the new paragraph goes before line 101."
forbid: [network, credentials]
non_goals:
  - "accepting other plan sources in the context pack (any Markdown in the checkout, or a configured list): issue 947 question 2, an owner decision; the pack keeps its rule and its refusals"
  - "a link or real-path check in validate: the finding is lexical; a plan_ref through a link to outside the plan sources still fails at the pack as on main"
  - "a check that the plan file or its anchor exists: the pack lists those in missingSources as on main"
  - "a goal already in RUN or WAIT: it does not pass the card step again, so its first `run-card` still throws the pack's refusal as on main"
  - "a quoted plan_ref value: the card readers keep the quotes as on main, and validate reports the quoted value"
hygiene: "From issue 947, option (b). Estimate from `git diff --numstat` of a prototype in a scratch worktree at 74326d1a: card.ts 14, cli/main.ts 4, context-pack.ts 3, controller.ts 2, context-pack.test.ts 3, card-plan-ref.test.ts 78, public-surface.txt 1, OPERATIONS.md 2, changelog 1; total 108. Budget 135 adds 25% for review repairs. A mutation sweep of the prototype (drop the root check, force block, case-sensitive extension, drop docs/plans, drop the anchor split, drop the empty-file exemption) failed the new test for each mutant. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T0-PLAN-REF-VALIDATE

## Deliverable
`aidlc cards validate` blocks an active card whose `plan_ref` is not Markdown under `plansDir` or `docs/plans`, so the stop shows at registration, not at the first `run-card`.

## Context
Issue 947. On 2026-12-09 a downstream repository card had `plan_ref: specs/android-module-boundaries.md`. Its goal stopped after `cards-projected`: each `aidlc next` threw `Context plan source must be Markdown in plansDir or docs/plans`. About 70 todo cards there have such a `plan_ref`, and `cards validate` accepted all of them. This card answers question 1 of the issue. Question 2, which plan sources the pack accepts, stays with the owner.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card-plan-ref.test.ts tests/scenarios/context-pack.test.ts tests/surface/cards-validate-one.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; the other DoD tests pass with only the item 5 row changed.

## PR summary
### What
`aidlc cards validate` reports `[CARD-PLAN-REF]` for a card whose `plan_ref` the context pack refuses.

### Why / Intent
Issue 947: such a goal stopped after `cards-projected`, and `aidlc next` gave only an error.

### How / Behaviour
One predicate, `isPlanSource`, serves the pack and the validator. The goal stays in `project-cards` and names the finding.

### System impact
Downstream cards with such a `plan_ref` now fail `cards validate`.

### Security
The pack keeps its read rule and its link checks.

### Tests and review
`tests/surface/card-plan-ref.test.ts`; one row of `tests/scenarios/context-pack.test.ts` changes.

### Risk
Low. Lexical check only.

### Ownership
Card registry validation.

### Docs
`docs/OPERATIONS.md`, Plan references.

## Draft evidence
| Check | Result |
|---|---|
| DoD at 74326d1a with the prototype tests | exit 2: typecheck `card-plan-ref.test.ts(26,42): error TS2554: Expected 1-2 arguments, but got 3` |
| DoD tests without the typecheck, at 74326d1a | pass 82, fail 4: items 1 to 4; item 4 throws `Context plan source must be Markdown in plansDir or docs/plans` |
| Prototype | DoD tests pass; full suite 7909 pass, 1 fail (changelog fragment without the card file in the scratch worktree) |
| Codex agreement | round 1 AGREE WITH CHANGES (3, all accepted); round 2 AGREE |

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/card-plan-ref.test.ts` acceptance 1 | pass; fails at 52bfd321 (RED 723ca9c1) |
| 2 | `tests/surface/card-plan-ref.test.ts` acceptance 2 | pass; fails at 52bfd321 (no warning on merged) |
| 3 | `tests/surface/card-plan-ref.test.ts` acceptance 3 | pass; fails at 52bfd321 (exit 0) |
| 4 | `tests/surface/card-plan-ref.test.ts` acceptance 4 | pass; fails at 52bfd321 (report throws the pack refusal) |
| 5 | `tests/scenarios/context-pack.test.ts`, `../outside.md` row only changed | pass |
| 6 | `public-surface.txt` lists `isPlanSource`; `npm run typecheck` (runs `check:tree`) | pass |
| 7 | reviewer: doctor and `cards validate` pass root and `plansDir`; OPERATIONS.md "Plan references"; changelog fragment | for R3 |

Guard sweep (each mutant run against `card-plan-ref.test.ts` and `context-pack.test.ts`, restored from a copy outside the worktree):

| Guard | Loosened form | Failing test |
|---|---|---|
| `.md` extension, any case | case-sensitive / dropped | acceptance 2 / acceptance 1 |
| inside `root` | dropped | acceptance 1 (`../shared/a.md`) |
| `docs/plans` source | dropped | acceptance 2; context-pack plansDir test |
| `plansDir` source | dropped | acceptance 2, 3; most context-pack tests |
| `within`: `..` prefix / `rel !== '..'` / `isAbsolute` | each dropped | acceptance 1 (`plans-old/x.md`; parent of plansDir; plansDir `Q:/plans`) |
| anchor split before `#` | whole value | acceptance 2 (`plans/sub/a.MD#section`) |
| empty file part exempt | `planFile !== undefined` | acceptance 2 (`#section`) |
| block when active | always block / always warn | acceptance 2 / acceptance 1, 3, 4 |
| superseded is not active | dropped | acceptance 2 (superseded) |
| archived cards skipped | check archived cards | acceptance 2 (archived) |
| `cards validate` passes root and `plansDir` | no argument / default `plans` | acceptance 3 |
| controller passes root and `plansDir` | no argument | acceptance 4; context-pack item 5 row |
| doctor passes root and `plansDir` | not tested | reviewer-verified (item 7) |
| quoted value reported as read (R3 decision 2, F1) | strip the quotes before the check | acceptance 1 (`plan_ref: "plans/a.md"` blocks with the quoted value in the message) |

R3 decision 2 repair (F1, class untested-quoted-plan-ref): the repair adds one test row and no code. Input forms of `plan_ref` now covered: absent, empty file part (`#section`), plain path, path with anchor, quoted value.

---
id: T0-PROD-GATE-CARD-ID
title: "The default production patterns do not read a prod, production or live word inside a card id as a production target, so `orch release T1-AMBITION-LIVE-MEASURES` passes the production gate"
status: merged
branch: T0-PROD-GATE-CARD-ID
worktree: D:\wt\AIDLC\T0-PROD-GATE-CARD-ID
allow_paths:
  - src/config.ts
  - aidlc.config.json
  - templates/aidlc.config.json
  - tests/surface/prod-gate-card-id.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PROD-GATE-CARD-ID.md
  - specs/tasks/T0-PROD-GATE-CARD-ID.md
dod_command: npm run typecheck && node --test tests/surface/prod-gate-card-id.test.ts tests/core/config.test.ts tests/surface/hooks.test.ts tests/surface/command-lines.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/init-no-package.test.ts tests/surface/task-ps1-argv.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE `prod`, `production` or `live` directly follows a card-id prefix in a command segment, the default `productionPatterns` shall not match that word as a production word.
  - R2. A card-id prefix of R1 shall be text that matches `(?<![\w-])T\d+-(?:[A-Z0-9]+-)*` under the hook's `i` flag, with the trailing `\b` of the production word unchanged.
  - R3. WHEN a segment holds a deploy verb and a production word outside every card-id token, in the order either default pattern reads, the production gate shall refuse the command as on main.
  - R4. `aidlc.config.json` and `templates/aidlc.config.json` shall each set `hooks.productionPatterns` to exactly `DEFAULT_PRODUCTION_PATTERNS`.
  - R5. A new paragraph of `docs/OPERATIONS.md` shall state (a) the R1 exclusion with the R2 prefix, (b) that `deploy to t1-live` passes, and (c) that a configuration listing the earlier patterns keeps them until updated.
  - R6. `changelog.d/T0-PROD-GATE-CARD-ID.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/prod-gate-card-id.test.ts`. `productionGate` with `DEFAULT_HOOK_CONFIG` and no approval returns exit 0 for `node bin/aidlc.js orch release T1-AMBITION-LIVE-MEASURES --generation 1`, `aidlc orch release T0-PROD-GATE-GENERATION --generation 2`, `aidlc orch claim T0-PROD-DEPLOY-X`, `aidlc card next T1-RELEASE-LIVE` and `git push origin T2-PRODUCTION-X && aidlc orch release t2-production-x`. RED on main, exit 2 for each. [R1] [R2] [dod arm 2]
  - 2. Same file. The gate returns exit 2 for `deploy to live`, `make deploy ENV=production`, `fly deploy --app myapp-prod`, `gh workflow run deploy-live.yml`, `deploy myapp-t1-live`, `deploy --stage=t1x-live`, `deploy T1-AMBITION-LIVE-MEASURES to live`, `release T1-X-PROD-Y production`, `aidlc card next T1-RELEASE-X --env prod` and `prod release`. [R2] [R3] [dod arm 2]
  - 3. Same file. The `hooks.productionPatterns` of `aidlc.config.json` and of `templates/aidlc.config.json` each equal `DEFAULT_PRODUCTION_PATTERNS`. [R4] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed, among them the whole-row pin of the `production-gate` row (`tests/surface/command-lines.test.ts:117`) and T0-CONFIG-DEFAULTS-ONE acceptance 2 (`tests/core/config.test.ts:124`). [R3] [R4] [dod arm 2]
  - 5. Reviewer-verified against the diff. The new paragraph makes statements (a) to (c) of R5, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6]
  - 6. The typecheck and `npm run check:tree` pass. [R1] [dod arm 1]
depends_on: []
budget: 55
tdd: true
diagnosis:
  root_cause: "`DEFAULT_PRODUCTION_PATTERNS` (`src/config.ts:18`) bounds each word with `\\b`, and a hyphen is a word boundary, so the `LIVE` of `T1-AMBITION-LIVE-MEASURES` is a production word after the verb `release`. This repository's `aidlc.config.json:42` lists the same two patterns, so a change to the default alone leaves its hook as on main."
  same_class: "The second pattern reads `prod` or `production` before a verb, so `aidlc orch claim T0-PROD-DEPLOY-X` is refused on main the same way; R1 covers both patterns. The `gh issue list --search` refusal of the issue is a different cause (`gh` is not on the read-only list) and is a non-goal."
sweep: "Main 772b6b81. `git grep -n -E 'productionPatterns|DEFAULT_PRODUCTION_PATTERNS'` gives src/config.ts:18, the only matcher `src/hooks/index.ts:456` (`new RegExp(p, 'i')` per segment, so the card-id class reads any case), the default copy `src/hooks/index.ts:102`, aidlc.config.json:42, templates/aidlc.config.json:35, `tests/core/config.test.ts:121` and `:126` (template equals default), and rows in tests/surface/hooks.test.ts that pass custom patterns. The `production-gate` row of docs/OPERATIONS.md:444 is pinned whole by tests/surface/command-lines.test.ts:117, so the doc text is a new paragraph after the hook-config paragraph (:465). Card ids holding LIVE, PROD or PRODUCTION in specs/tasks: T0-PROD-GATE-GENERATION, T0-PROD-GOAL-STAGES, T1-AMBITION-LIVE-MEASURES."
forbid: [network, credentials]
non_goals:
  - "an exemption of `aidlc orch` or of any command by name: the hook keeps testing every mutating segment with the patterns"
  - "the read-only `gh issue list --search` refusal named in issue 959: `gh` is not on the read-only list; that classification is a separate change"
  - "a production word inside another hyphenated name (`myapp-prod`, `deploy-live.yml`, `myapp-t1-live`): refused as on main (acceptance 2)"
  - "a verb inside a card id followed by a production word outside it (`card next T1-RELEASE-X --env prod`): refused as on main (acceptance 2)"
  - "a downstream `aidlc.config.json` that lists the earlier patterns: unchanged; it keeps the earlier patterns until its owner copies the new ones"
hygiene: "Prototype in a scratch worktree at 772b6b81, `git diff --numstat`: src/config.ts 2, aidlc.config.json 4, templates/aidlc.config.json 4, new test 28; with the doc paragraph (2) and the fragment (1) the estimate is 41; budget 55 adds 34%. Mutants the prototype test catches: drop the lookbehind of pattern 1 (acceptance 1); drop it in pattern 2 (`orch claim T0-PROD-DEPLOY-X`); drop the inner `(?<![\\w-])` or narrow it to `\\w` (`deploy myapp-t1-live` passes); leave either config file on the earlier patterns (acceptance 3). The 507 tests of the other hook and config files pass on the prototype. Lessons checked (docs/LESSONS.md, 2026-12-09): each kept-as-main form has a row."
---

# T0-PROD-GATE-CARD-ID

Issue: 959

## Deliverable
The default production patterns skip a `prod`, `production` or `live` word that is part of a card id, so aidlc's own commands on such a card pass the production gate.

## Context
On 2026-12-09 the hook refused `node bin/aidlc.js orch release T1-AMBITION-LIVE-MEASURES --generation 1`, the orch lane step after a stop, and the claim stayed held. The fix changes data only: each default pattern gets a negative lookbehind for a card-id prefix before the production word.

```
\b(deploy|release|rollout|promote|apply)\b[^\n]*(?<!(?<![\w-])T\d+-(?:[A-Z0-9]+-)*)\b(prod|production|live)\b
(?<!(?<![\w-])T\d+-(?:[A-Z0-9]+-)*)\b(prod|production)\b[^\n]*\b(deploy|release|rollout|promote|apply)\b
```

The prefix reads any letter case and checks no suffix, and `\w` is ASCII. So a target that starts like a card id also passes: `deploy to t1-live`, `deploy t1-live.yaml`, `deploy t1-live--blue`, and a `t1-live` directly after a non-ASCII letter. R5 (b) documents this narrowing.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prod-gate-card-id.test.ts tests/core/config.test.ts tests/surface/hooks.test.ts tests/surface/command-lines.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/init-no-package.test.ts tests/surface/task-ps1-argv.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test at 772b6b81 with the base patterns | acceptance 1 fails (exit 2 for each row); acceptance 2 and 3 pass |
| Prototype test with the new patterns | pass 3 of 3 |
| Related hook and config tests on the prototype (ps-guard, init, task-ps1, prod-gate-generation, hook-*, config, protect-git, stdin-script, readme) | pass 507, fail 0 |
| Codex agreement | round 1 OBJECT: the narrowing is safe and preferred over an `orch` exemption; two changes (R2 as the exact prefix, R5 under 40 words), both accepted; round 2 AGREE |

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/prod-gate-card-id.test.ts` acceptance 1. RED on 7484606e: exit 2 for each of the 5 rows | pass |
| 2 | Same file, acceptance 2, 10 rows exit 2 | pass |
| 3 | Same file, acceptance 3 | pass |
| 4 | The other 10 DoD files, no line changed: DoD exit 0, 343 pass, 0 fail, 9 skipped | pass |
| 5 | `docs/OPERATIONS.md`, paragraph "Which production words the default patterns skip"; `changelog.d/T0-PROD-GATE-CARD-ID.md`; `tests/surface/changelog-fragments.test.ts` | pass; reviewer reads the diff |
| 6 | `npm run typecheck`, which runs `npm run check:tree` | pass |

Guard sweep: `src/config.ts` was mutated in each pattern separately, 16 mutants. The new test `R2` holds the rows the acceptance rows did not reach. Each mutant failed a test:

| Guard, loosened form | Pattern 1 fails | Pattern 2 fails |
|---|---|---|
| Card-id lookbehind dropped | acceptance 1 | acceptance 1 |
| Inner `(?<![\w-])` dropped, or narrowed to `(?<!\w)` | acceptance 2 (`deploy myapp-t1-live`) | R2 (`myapp-t1-prod deploy`) |
| `(?:[A-Z0-9]+-)*` to `?` | R2 (`T12-A-B-LIVE`) | R2 (`T12-A-B-PROD-DEPLOY`) |
| `\d+` to `\d` | R2 | R2 |
| `T` to `[A-Z]` | R2 (`deploy x1-live`) | R2 (`x1-prod deploy`) |
| `[A-Z0-9]+` to `\w+` | R2 (`T1-A_B-live`) | R2 (`T1-A_B-prod deploy`) |
| `[A-Z0-9]+` to `[A-Z0-9]*` | R2 (`T1--live`) | R2 (`T1--prod deploy`) |

A config file left on the earlier patterns fails acceptance 3.

## PR summary

### What
The default production patterns skip a `prod`, `production` or `live` word that is part of a card id. Before, the hook refused `node bin/aidlc.js orch release T1-AMBITION-LIVE-MEASURES --generation 1`. Now that command passes.

### Why / Intent
Issue 959: the hook refused an orch lane step for a card whose id holds LIVE, so the claim stayed held. An exemption of `aidlc orch` by name was not taken, because the hook must test every mutating segment.

### How / Behaviour
Each default pattern gets a negative lookbehind for a card-id prefix before the production word. The prefix is `(?<![\w-])T\d+-(?:[A-Z0-9]+-)*`, read in any letter case. Read `src/config.ts`, then the two config files, then the test.

### System impact
CLI/API/state compatibility: `DEFAULT_PRODUCTION_PATTERNS` changes, and `aidlc.config.json` and `templates/aidlc.config.json` list the new value. A downstream config that lists the earlier patterns keeps them until its owner updates it.
Performance and resource lifetime: Not applicable: two regular expressions change; no process, file or lock is added.
Concurrency and locking: Not applicable: the hook takes no lock.

### Security
Permissions and trust boundaries: the production gate admits a narrower set. A target that starts like a card id, such as `deploy to t1-live`, now passes; the owner accepted this on 2026-12-09.
Untrusted input: the command text is matched as before, segment by segment.
Secrets and personal data: Not applicable: no output changes.
Dependency changes: Not applicable: no package changes.

### Tests and review
New `tests/surface/prod-gate-card-id.test.ts` proves card-id rows pass, other production rows are refused, and both config files equal the default. An R2 row set catches each loosened form of the prefix.
Failure cases: 10 refused rows, and 8 refused rows for the prefix guards.
Evidence and verification limits: the DoD passed on Windows with Node 22. CI runs the full suite and the build.

### Risk
Low: the change is data in two patterns, and the refused rows pin what the gate still refuses.
Failure and detection: a wrong pattern lets a production command pass the gate without authorization; the test rows detect the known forms.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T0-PROD-GATE-CARD-ID, goal g-20261209165907-431e7a, issue 959.

### Docs
`docs/OPERATIONS.md` gets a paragraph after the hook-config paragraph. `changelog.d/T0-PROD-GATE-CARD-ID.md` holds the entry.

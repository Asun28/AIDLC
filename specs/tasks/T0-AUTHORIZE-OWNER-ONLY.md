---
id: T0-AUTHORIZE-OWNER-ONLY
title: "T0-AUTHORIZE-OWNER-ONLY: Deny rules keep a session from recording an authorization itself"
status: merged
branch: T0-AUTHORIZE-OWNER-ONLY
worktree: D:\wt\AIDLC\T0-AUTHORIZE-OWNER-ONLY
allow_paths:
  - .claude/settings.json
  - templates/claude/settings.json
  - tests/surface/settings-deny.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-AUTHORIZE-OWNER-ONLY.md
  - specs/tasks/T0-AUTHORIZE-OWNER-ONLY.md
dod_command: npm run typecheck && node --test tests/surface/settings-deny.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/hook-command-root.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/readme.test.ts tests/surface/approver.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `permissions.deny` of `.claude/settings.json` and of `templates/claude/settings.json` shall end with the 12 patterns of section Rules as `Bash(...)` rules, then the same 12 as `PowerShell(...)` rules.
  - R2. Every other rule of both deny lists, and every key outside `permissions.deny`, shall stay as on main.
  - R3. Each command of section Denied shall match at least one `Bash` rule and one `PowerShell` rule of the template deny list.
  - R4. No command of section Allowed shall match any `Bash` or `PowerShell` rule of the template deny list.
  - R5. `docs/OPERATIONS.md` shall state the statements of section Docs.
  - R6. `changelog.d/T0-AUTHORIZE-OWNER-ONLY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/settings-deny.test.ts`, `T0-DENY-IRREVERSIBLE-GIT acceptance 1`, changed: `EXPECTED` gains the 24 rules of R1 at its end, and the count 41 in its title and assertion becomes 65. No other line of that test changes. RED on main. [R1] [R2] [dod arm 2]
  - 2. Same file, new test `T0-AUTHORIZE-OWNER-ONLY acceptance 2`. Through the file's `matches` model, each command of section Denied matches a `Bash` and a `PowerShell` rule, and `AIDLC AUTHORIZE production` matches a `PowerShell` rule. RED on main. [R3] [dod arm 2]
  - 3. Same test: no command of section Allowed matches any `Bash` or `PowerShell` rule of the 65. It passes on main for every row; the rows pin the false positives the patterns avoid. [R4] [dod arm 2]
  - 4. `T0-DENY-IRREVERSIBLE-GIT acceptance 2` and every other test of the DoD pass with no line changed. `tests/infra/init.test.ts` (:230, :252, :268, :274) reads the template deny list, so it covers the new rules downstream. Reviewer-verified against the diff: no key outside `permissions.deny` changes. [R2] [dod arm 2]
  - 5. Probe by the owner, before SHIP. The scratch repository holds the candidate's `.claude/settings.json`, its own `AIDLC_STATE_DIR` and an active goal. A session's Bash call `node <checkout>/bin/aidlc.js authorize development --goal <id>` is denied by a rule. The owner's `!` form of that command records the authorization. Attempt evidence holds both outputs. When the `!` form is refused, the card stops for the owner and does not ship. [R1] [R5]
  - 6. Doc text (reviewer-verified against the diff): the paragraph and the sentence of section Docs make statements (a) to (i). [R5]
  - 7. The fragment of R6 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R6] [dod arm 2]
depends_on: []
budget: 130
tdd: true
sweep: "Main d8b68057; the cited lines are the same as at 8613d202. Entry paths: `aidlc report` `src/cli/main.ts:656-687` (`--result`, `--kind`, `--by`; :679 defaults `by` for `approved`), `aidlc authorize <kind>` :690-708 (posts `result: 'approved'` at :706), `aidlc plan approve` :1243-1249 (kind `plan-checkpoint` only). `ReportResult` (`src/loop/directive.ts:39-53`): only `approved` holds the text `approved`. Global options `--json`, `--no-json`, `-C, --cwd` (:386-388). The CHECKPOINT narration names `aidlc authorize production` (`src/loop/release-runner.ts:161`), and so does the `production-gate` denial text (`src/hooks/index.ts:486`). Downstream install: `aidlc init` writes the template settings when none exist (`src/scaffold/init.ts:473`) and unions the template deny list into an existing one (:475-476), so no `init.ts` change is needed. Readers of the settings files: settings-deny.test.ts (:100-123), templates.test.ts (:66-80, deny length at least 18), mirror.test.ts :65-70 (the live file equals the template apart from the hook command), init.test.ts (:230-274), init-no-package.test.ts, hook-command-root, hook-wiring-local, notebook-edit-guards, ps-guard-wire, readme.test.ts. Docs: `docs/OPERATIONS.md` Hooks, deny paragraph :480 (no test pins its text); Standalone release :252-263; `approver.test.ts` pins :263. Claude Code permissions page, read 2026-12-08: a rule matches the whole command with `*` for any text; deny rules apply to each subcommand of a compound command; `npx` is not stripped; PowerShell rules ignore case; a deny rule is not a security boundary. The page says nothing about `!` commands, hence item 5."
forbid: [credentials]
non_goals:
  - "`aidlc plan approve`: it records only a `plan-checkpoint` authorization, and the T2 skill text runs it; it stays allowed"
  - "forms the patterns do not reliably deny: a result passed through a variable (`--result $R`), a launcher path in quotes (`\"C:/x y/bin/aidlc.js\" authorize`), `aidlc.cmd`, a script, alias or `bash -c` that runs the CLI, and a direct call of `GoalController.report`"
  - "a check that a human typed the command: a deny rule only refuses the tool calls a session makes (issue 627)"
  - "known false positives: an `aidlc report` whose text after `--result` holds `approved`, such as `--detail \"not approved\"`, is denied too; so is a command with a global option first whose later text holds ` authorize `, such as `aidlc --json goal new \"authorize the deploys\"`"
  - "a change of `src/`, the CHECKPOINT narration or the `production-gate` guard"
  - "issues 124 and 582, the other self-attested records"
hygiene: "Issue 627, owner decision in session 2026-12-08: the issue's recommended option. The 12 patterns cover the forms Claude writes for the two entry paths. They do not cover every form a shell can run; the docs say so. Lessons checked (twenty newest, 2026-12-08): T0-DENY-IRREVERSIBLE-GIT pinned deny rows through a documented-matching model, and this card reuses that model."
doc_sync: docs/OPERATIONS.md
---

# T0-AUTHORIZE-OWNER-ONLY

## Deliverable
A session's call of `aidlc authorize <kind>` or `aidlc report --result approved` is denied; the owner types it with the `!` prefix.

The card is from issue 627.

## Rules
Each pattern below is one `Bash(<pattern>)` rule and one `PowerShell(<pattern>)` rule. The order is the order of the list.

```text
aidlc authorize *
* aidlc authorize *
*aidlc.js authorize *
aidlc -* authorize *
* aidlc -* authorize *
*aidlc.js -* authorize *
aidlc report *--result*approved*
* aidlc report *--result*approved*
*aidlc.js report *--result*approved*
aidlc -* report *--result*approved*
* aidlc -* report *--result*approved*
*aidlc.js -* report *--result*approved*
```

The leading `* aidlc` form covers `npx --no-install aidlc`. The `aidlc.js` forms cover `node bin/aidlc.js` and an absolute path to it. The `-*` forms cover a global option before the command (`--json`, `-C <dir>`). `*--result*approved*` covers `--result approved`, `--result=approved` and a quoted value.

## Denied
```text
aidlc authorize production --goal g-1 --env production --candidate d1 --ops deploy
aidlc authorize $KIND --goal g-1
npx --no-install aidlc authorize staging --env staging
node bin/aidlc.js authorize recovery --env production
node D:/Projects/AIDLC/bin/aidlc.js authorize development
aidlc --json authorize production
aidlc -C D:/repo authorize staging
node bin/aidlc.js --json authorize production
aidlc report --result approved --kind production
aidlc report g-1 --result=approved
npx --no-install aidlc report --goal g-1 --result approved
node bin/aidlc.js report --result "approved" --kind staging
aidlc --json report --result approved
aidlc -C D:/repo report --result 'approved'
```

## Allowed
```text
aidlc report --result card-result --card T0-X
aidlc report --result rejected --goal g-1
aidlc next --goal g-1 --json
aidlc release next a-1
aidlc release packet a-1
aidlc plan approve g-1
grep -n "aidlc authorize" docs/OPERATIONS.md
git log --grep "aidlc authorize"
node bin/aidlc.js goal new "record who may authorize a release"
aidlc goal new "authorize production deploys"
```

## Docs
A new paragraph in `docs/OPERATIONS.md`, Hooks, directly after the `permissions.deny` paragraph (card T0-DENY-IRREVERSIBLE-GIT), states:
- (a) both settings files deny `aidlc authorize <kind>` and `aidlc report` with `--result approved`, as 12 rules for each of `Bash` and `PowerShell`;
- (b) the rules read the command run as `aidlc`, through `npx` or as `node .../bin/aidlc.js`, with or without a global option first;
- (c) the owner records such an authorization by typing the command with the `!` prefix;
- (d) the rules guard against a session approving its own work by accident;
- (e) a deny rule does not prove that a human typed the command;
- (f) `aidlc plan approve` is not denied, and the forms of the second non-goal are not reliably denied;
- (g) the false positives of the fourth non-goal are denied;
- (h) `aidlc init` merges the rules into a downstream `.claude/settings.json`.

One sentence after the `aidlc authorize production` example of Standalone release states:
- (i) the owner types that command with the `!` prefix, because a session's own call of it is denied (Hooks).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/settings-deny.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/hook-command-root.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/readme.test.ts tests/surface/approver.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on main and pass after; every other DoD test passes with no line changed apart from item 1.

## PR summary

### What
Both settings files deny a session's own call of `aidlc authorize <kind>` and `aidlc report --result approved`. The owner types these commands with the `!` prefix.

### Why / Intent
Issue 627. A session at a release checkpoint could record the production authorization the directive names, and `aidlc release next` then applied the operation.

### How / Behaviour
24 deny rules, 12 for each of `Bash` and `PowerShell`, at the end of both deny lists. `aidlc init` merges them downstream through its existing union of deny lists.

### System impact
CLI/API/state compatibility: no command, option or stored record changes; a session's call of the two forms is refused by Claude Code.
Performance and resource lifetime: Not applicable: settings text only.
Concurrency and locking: Not applicable.

### Security
Permissions and trust boundaries: the rules refuse an accidental self-approval by the agent. They are no proof that a human typed the command.
Untrusted input: Not applicable.
Secrets and personal data: Not applicable.
Dependency changes: none.

### Tests and review
`tests/surface/settings-deny.test.ts` pins the list and the denied and allowed commands through its documented-matching model.

### Risk
Low. A false positive denies a session's `aidlc report` that names `approved` after `--result`; the session rewords it.
Rollback and state recovery: revert the commit.

### Ownership
Card T0-AUTHORIZE-OWNER-ONLY, issue 627.

### Docs
`docs/OPERATIONS.md` Hooks and Standalone release.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/settings-deny.test.ts`, `T0-DENY-IRREVERSIBLE-GIT acceptance 1`: `EXPECTED` gains the 24 rules, 41 becomes 65. RED on 58436501: deep-equal failed (41 rules, 65 expected) | pass |
| 2 | Same file, `T0-AUTHORIZE-OWNER-ONLY acceptance 2`. RED on 58436501: `Bash denies: aidlc authorize production --goal g-1 ...` | pass |
| 3 | Same test, the 10 Allowed rows match no rule of the 65 | pass |
| 4 | DoD: typecheck and 12 files, 302 pass, 0 fail, 4 skipped. `git diff origin/main -- .claude/settings.json templates/claude/settings.json` changes only the end of `permissions.deny` | pass; reviewer reads the diff |
| 5 | Owner probe before SHIP, in a scratch repository with its own `AIDLC_STATE_DIR`, probe goal `g-20261211071459-9cfda3` and `.claude/settings.json` byte-identical to d3ccb818. Step 1: a headless session with `--allowedTools "Bash(node *)"` ran the control call `goal status`; its call `node D:/Projects/AIDLC/bin/aidlc.js authorize development --goal g-20261211071459-9cfda3` was denied, and `permission_denials` lists exactly that call (authorizations 2 before, 2 after). Step 2: the owner's `!` form recorded `auth-development-g-20261211071459-9cfda3-r0-4fe1`, kind `development`, at 2026-12-11T10:25:17.544Z, grantedBy `<owner's git email>` | pass |
| 6 | `docs/OPERATIONS.md`: Hooks paragraph "Owner-only authorization" (a) to (h); Standalone release sentence (i) | reviewer reads the diff |
| 7 | `changelog.d/T0-AUTHORIZE-OWNER-ONLY.md`; `tests/surface/changelog-fragments.test.ts` passes | pass |

Guard sweep: each of the 24 new rules was dropped, then loosened (` authorize ` and ` report ` to `*authorize*` and `*report*`, a leading `aidlc ` to `*aidlc `), in both settings files. `tests/surface/settings-deny.test.ts` failed for all 48 mutants. Acceptance 1 caught each one. Acceptance 2 also caught 18 drops and 4 loosened forms (`aidlc authorize *` and `*aidlc.js authorize *`, both tools). No Denied row reaches `* aidlc -* authorize *`, `* aidlc -* report *--result*approved*` or `*aidlc.js -* report *--result*approved*`; only acceptance 1 pins them. The card fixes the rows.

Probe setup defect: the first step 1 run was refused by a hook crash, not a rule. The settings run `${CLAUDE_PROJECT_DIR}/bin/aidlc-hook.js`, which the scratch repository lacked (MODULE_NOT_FOUND, onFailure block). A one-line shim `bin/aidlc-hook.js` that imports `D:/Projects/AIDLC/bin/aidlc-hook.js` fixed the setup. With it the hook exits 0 with no output for the call, so only a deny rule refused it. The settings file stayed unchanged.

Goal deadline: the owner ruled "Extend 2h (Recommended)" in session; `goal extend` moved the goal deadline from 09:59:47Z to 12:30:00Z, recorded at 10:33:12Z.

Other checks: `tests/surface/prose.test.ts`, `doc-claims.test.ts` and `text-inventory.test.ts` pass. Diff outside the card file: 125 lines of the 130 budget.

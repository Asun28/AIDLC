---
id: T0-SHIP-AUTH-HTTP-401
title: "The github ship reads exit 1 of gh api user with a stderr line `gh: ... (HTTP 401)` as not logged in, an auth stop"
status: merged
branch: T0-SHIP-AUTH-HTTP-401
worktree: D:\wt\AIDLC\T0-SHIP-AUTH-HTTP-401
allow_paths:
  - src/probes/gh.ts
  - src/delivery/github-ship.ts
  - tests/infra/github-ship-account.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-AUTH-HTTP-401.md
  - specs/tasks/T0-SHIP-AUTH-HTTP-401.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/github-ship-account.test.ts tests/infra/github-ship.test.ts tests/infra/gh.test.ts tests/infra/exec-sync-tree.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GhProbe.account` (`src/probes/gh.ts`) shall return neither `login` nor `unavailable`, as for exit code 4, for a `gh api user -q .login` receipt with exit code 1, `timedOut` false and a stderr line, one carriage return before its line feed removed, matching `^gh: .* \(HTTP 401\)$`; the ship then ends with main's `[SHIP-AUTH]` line, class `auth-failed`, and makes no later call.
  - R2. Every other receipt shall give what it gives on main, exit 4 the `[SHIP-AUTH]` line and every other answer without a login its `[SHIP-GH-UNAVAILABLE]` line, a 401 line under another exit code or with `timedOut` true included; `GhProbe.login` shall return what it returns on main, and a ship shall make one lookup call with main's options.
  - R3. `docs/OPERATIONS.md`, Ship gates, the paragraph that starts `The account lookup of the GitHub ship` shall state R1 and R2 where it says only exit 4 is not logged in and in its last sentence, naming this card, that the rule reads the HTTP status and not gh's words, and that `aidlc card continue` lifts the `auth` stop after `gh auth login`. No other paragraph changes.
  - R4. `changelog.d/T0-SHIP-AUTH-HTTP-401.md` shall state R1 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/infra/github-ship-account.test.ts`, a new describe block on `shipWith` and `assertOneLookup` of that file. Each row gives main's `[SHIP-AUTH]` line, as a literal, as the first line, outcome `auth-failed` and the one lookup call. Exit 1 with stderr (a) `gh: Bad credentials (HTTP 401)\n`, (b) `gh: other words (HTTP 401)\nA new release of gh is available\n`, (c) `warning\r\ngh: Bad credentials (HTTP 401)\r\n`. RED on main, `[SHIP-GH-UNAVAILABLE]` and `pr-failed`. [R1] [dod arm 3]
  - 2. Same block, guards that pass on main. Exit 1 with `gh: Bad credentials`, `gh: Bad credentials (HTTP 403)`, `x gh: Bad credentials (HTTP 401)` or `gh: Bad credentials (HTTP 401) x`, exit 2 with the stderr of row (a), and `timedOut` true with exit 1 and that stderr each give a first line starting `[SHIP-GH-UNAVAILABLE] gh api user ` and `pr-failed`. Exit 4 with that stderr gives the `[SHIP-AUTH]` line. `GhProbe.login` returns undefined for exit 1 with it. [R2] [dod arm 3]
  - 3. The test `exit 1 with a token GitHub rejects ends with the text gh printed` (line 61 on main) gets a new name and keeps its stderr `gh: Bad credentials (HTTP 401)` with no line feed; its expected result changes in place to main's `[SHIP-AUTH]` line as a literal, `auth-failed` and the one lookup call. The file comment and the describe title (lines 11 and 56 on main) may name the new rule; no other existing line of the file changes and `git diff origin/main...HEAD --stat -- tests/` lists only that file (reviewer-verified). The other DoD test files pass unchanged. [R1] [R2] [dod arm 3]
  - 4. Guard sweep in the attempt evidence, each change alone, its failure recorded, then restored. The exit code check dropped fails the exit 2 row; the `timedOut` check dropped fails the timeout row; `Bad credentials` matched in place of the pattern fails row (b); the pattern unanchored fails an `x` row; the first line only, or the whole trimmed stderr, fails row (c). [R1] [R2] [dod arm 3]
  - 5. `docs/OPERATIONS.md` states R3 and the changelog file holds one line that states R4 (reviewer-verified against the diff). [R3] [R4] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 80
tdd: true
diagnosis:
  root_cause: "`GhProbe.account` gives no reason only on exit 4 (`src/probes/gh.ts:261`). gh answers a rejected token with exit 1 and `gh: Bad credentials (HTTP 401)`, so the ship prints `[SHIP-GH-UNAVAILABLE]` (`src/delivery/github-ship.ts:341`), read as `pr-failed` (`src/delivery/ship.ts:273`), which the runner stops as final `tool` (`src/loop/card-runner.ts:3770`)."
  same_class: "Exit 4 gives `[SHIP-AUTH]` (`github-ship.ts:342`), `auth-failed` (`ship.ts:95`), STOP/auth (`card-runner.ts:3732`), lifted by `aidlc card continue` (`card-runner.ts:742`). The lookup is the first gh call of the ship."
sweep: "Main e50e3a5c. `git grep -n -E 'HTTP 401|Bad credentials' -- . ':!specs'`: `docs/OPERATIONS.md:818` (R3), `tests/infra/github-ship-account.test.ts:62` (item 3), `changelog.d/T0-SHIP-AUTH-EXIT-CODE.md:1` (kept). `git grep -n '\\.account(' -- src tests`: `github-ship.ts:340`, `gh.ts:250`. No test pins line 818."
forbid: [network, credentials]
non_goals:
  - "a new sentinel, outcome class or stop reason, or a change of `src/delivery/ship.ts` or `src/loop/card-runner.ts`"
  - "reading HTTP 401 from a later gh call, HTTP 403, or gh's words"
  - "a second try of the lookup (issue 613), and the scaffold ship path"
hygiene: "The stderr text was measured on gh 2.87.0 only; other words inside a line that matches the pattern still give `[SHIP-AUTH]`, and exit-1 stderr with no matching line keeps `[SHIP-GH-UNAVAILABLE]`. Every gh answer comes from `scriptedRunner`: no token, no gh process, no network. Against main, only exit 1, not timed out, with a 401 line changes class."
doc_sync: none
---

# T0-SHIP-AUTH-HTTP-401

## Deliverable
Issue 655, the part left open after T0-CONTINUE-AUTH-STOP (PR 688). Since T0-SHIP-AUTH-EXIT-CODE (PR 653) a rejected token, exit 1 with `gh: Bad credentials (HTTP 401)`, stops the card as final `tool`. Here `GhProbe.account` returns neither field for it, so the existing `[SHIP-AUTH]` branch ends the ship, the card stops as `auth`, and after `gh auth login` the owner's `aidlc card continue` lifts the stop. This replaces the HTTP 401 non-goal of T0-SHIP-AUTH-EXIT-CODE and narrows its exit-4 rule by this one case, on purpose.

- The `[SHIP-AUTH]` line stays main's text, with no gh text added.
- `src/delivery/github-ship.ts` changes only its comment at line 339; the doc comment of `GhProbe.account` names this card.
- `docs/OPERATIONS.md` changes only the paragraph at line 818; T0-HOOK-COMMAND-ROOT edits its Hooks section.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/github-ship-account.test.ts tests/infra/github-ship.test.ts tests/infra/gh.test.ts tests/infra/exec-sync-tree.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The GitHub ship now reads a token GitHub rejects as not logged in. It stops the card as `auth`, not as `tool`.

### Why / Intent
Issue 655: gh answers a rejected token with exit 1 and `gh: Bad credentials (HTTP 401)`. That answer stopped the card as a final tool failure.

### How / Behaviour
`GhProbe.account` returns no login and no reason for exit 1, not timed out, with a stderr line that matches `^gh: .* \(HTTP 401\)$`. The ship then prints the existing `[SHIP-AUTH]` line and makes no later call.

### System impact
Only that one lookup answer changes class, from `pr-failed` to `auth-failed`. Exit 4 and every other answer give what they gave before.

### Security
No token, gh process or network call is in the tests. The `[SHIP-AUTH]` line adds no gh text.

### Tests and review
New rows in `tests/infra/github-ship-account.test.ts` prove the auth stop and the unchanged answers. The guard sweep shows each loosened guard fails a row.

### Risk
Low. The rule reads the HTTP status, not gh's words, so a different gh message with the same status still works.

### Ownership
The aidlc maintainers own the GitHub ship path and `GhProbe`.

### Docs
`docs/OPERATIONS.md`, Ship gates, states the new rule and keeps the exit 4 exception. `changelog.d/T0-SHIP-AUTH-HTTP-401.md` records it.

## Attempt evidence

RED: commit e432e2e0, `node --test tests/infra/github-ship-account.test.ts`: 25 pass, 4 fail (rows (a), (b), (c) and the renamed exit-1 401 test give `[SHIP-GH-UNAVAILABLE] ...` where `[SHIP-AUTH] ...` is expected).

| Item | Test or command | Result |
|---|---|---|
| 1 | `T0-SHIP-AUTH-HTTP-401 acceptance 1` rows (a), (b), (c) | RED on main, pass after the fix |
| 2 | `T0-SHIP-AUTH-HTTP-401 acceptance 2`: no status, HTTP 403, `x` before, `x` after, exit 2, timed out, exit 4, `GhProbe.login` | pass on main and after the fix |
| 3 | renamed test `exit 1 with a token GitHub rejects ends with the [SHIP-AUTH] line of main (card T0-SHIP-AUTH-HTTP-401)`; other DoD files unchanged | RED on main, pass after the fix; `git diff --stat -- tests/` lists one file |
| 4 | guard sweep (below), each form alone on `src/probes/gh.ts`, then restored | each form fails at least one row |
| 5 | `docs/OPERATIONS.md` line 818 paragraph; `changelog.d/T0-SHIP-AUTH-HTTP-401.md` one line | `tests/surface/changelog-fragments.test.ts` pass |
| 6 | `npm run typecheck && npm run check:tree` | exit 0 (in the DoD run) |
| R3 F1 | Repair hunks: `docs/OPERATIONS.md` line 818, the sentence after `the rule reads the HTTP status, not gh's words.`; the same claim at `src/delivery/github-ship.ts` line 339 and the `GhProbe.account` doc comment. A reviewer reads each against `account` in `src/probes/gh.ts` (`if (login || r.exitCode === 4 || rejected)` before the `timedOut` reason). The corrected sentence covers: login present (the ship goes on); exit 4, timed out or not (`[SHIP-AUTH]`); exit 1, not timed out, with a 401 line (`[SHIP-AUTH]`); exit 1 timed out (`[SHIP-GH-UNAVAILABLE]`); other exit codes, no exit code or exit 0 with no login (`[SHIP-GH-UNAVAILABLE]`). Changelog line and PR summary checked: they already name `not timed out` and leave exit 4 as it was. | docs and comments only; DoD exit 0 |

Guard sweep (`node --test tests/infra/github-ship-account.test.ts` per form):

| Loosened form | Row that failed |
|---|---|
| `r.exitCode === 1` dropped | exit 2 with the 401 line |
| `!r.timedOut` dropped | exit 1 with the 401 line that timed out |
| `/Bad credentials/` in place of the pattern | (b), and no status, HTTP 403, `x` before, `x` after |
| `^` anchor dropped | exit 1 with text before gh: on the 401 line |
| `$` anchor dropped | exit 1 with text after (HTTP 401) on the line |
| first line only | (c) |
| whole trimmed stderr | (b), (c) |
| split on LF only (CR not removed) | (c) |

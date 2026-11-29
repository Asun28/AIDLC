---
id: T0-SECRET-TOKEN-PATTERNS
title: "secrets-guard matches the token forms gh and current OpenAI keys use"
status: todo
branch: T0-SECRET-TOKEN-PATTERNS
worktree: D:\wt\AIDLC\T0-SECRET-TOKEN-PATTERNS
allow_paths:
  - src/hooks/index.ts
  - tests/surface/secret-token-patterns.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SECRET-TOKEN-PATTERNS.md
  - specs/tasks/T0-SECRET-TOKEN-PATTERNS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/secret-token-patterns.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The GitHub-token pattern of `SECRET_PATTERNS` (`src/hooks/index.ts`) shall also match `gho_`, `ghu_`, `ghs_` and `ghr_` followed by 36 characters of `A-Za-z0-9`, with its name `GitHub token`, its place in the list and the placeholder exemption of `secretsGuard` as on main.
  - R2. The OpenAI-style pattern shall also match `sk-proj-`, `sk-svcacct-` and `sk-admin-` followed by 32 or more characters of `A-Za-z0-9_-`, with its name `OpenAI-style secret key`, its place in the list and the placeholder exemption as on main.
  - R3. A text that holds no token of the new forms outside a placeholder shall get the decision and the reason it gets on main, with the secret-file rule, every existing pattern and the order of the list kept; a text with a new-form token is denied with the reason of the first pattern of the list that matches it.
  - R4. `docs/OPERATIONS.md`, Hooks section, the `secrets-guard` row of the guard table shall keep its text, and the paragraph after the table that describes that guard, or a new sentence after the table when there is none, shall name the token prefixes of R1 and R2 (card T0-SECRET-TOKEN-PATTERNS).
acceptance:
  - 1. `tests/surface/secret-token-patterns.test.ts`, new file. `secretsGuard` denies a `content`, a `new_string`, a `command` and a MultiEdit `edits` entry that hold each of the four prefixes of R1 with 36 characters built in the test, and the reason names `GitHub token`. RED on main, where each is allowed. [R1] [dod arm 3]
  - 2. Same file, the same four positions for each of the three prefixes of R2 with 40 characters that include `_` and `-`; the reason names `OpenAI-style secret key`. RED on main. [R2] [dod arm 3]
  - 3. Same file. Each prefix of R1 with 36 characters and each prefix of R2 with 32 is denied, and each with one character less is allowed. The word `ghost_` followed by 36 characters and the placeholder line `ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxxxxxxxexample` are allowed, as on main. A new-form token that holds `example` or `xxxx` is allowed, and the same placeholder followed by a new-form token without one is denied. A write to a `.env` file is denied by the secret-file rule whatever its text. A text that holds an AWS key id and then an `sk-proj-` key is denied with the reason of the pattern that stands first in the list. [R1] [R2] [R3] [dod arm 3]
  - 4. `tests/surface/hooks.test.ts` passes unchanged, and `npm run bench -- --check` passes on the candidate (output pasted in the attempt evidence). [R3] [dod arm 3]
  - 5. `docs/OPERATIONS.md` states R4 (reviewer-verified against the diff), and `changelog.d/T0-SECRET-TOKEN-PATTERNS.md` holds one line in the form of `changelog.d/README.md`. [R4] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 80
tdd: true
diagnosis:
  root_cause: "`SECRET_PATTERNS` (`src/hooks/index.ts:523-531`) holds `sk-[A-Za-z0-9]{32,}`, which the hyphen of `sk-proj-` ends before 32 characters, and `ghp_[A-Za-z0-9]{36}|github_pat_...`, which names one of GitHub's five token prefixes. `gh auth token` prints a `gho_` token after a browser login."
  same_class: "The Anthropic, AWS, Slack, private-key and inline-assignment patterns of the same list were read and stay. `NotebookEdit` reaches no guard (`src/hooks/entry.ts:32`, the matcher of both settings files); that is issue 625, since it needs the matcher, the `new_source` field and the path guards together."
forbid: [network, a real credential in a test or a document, removing a pattern]
non_goals:
  - "`NotebookEdit` (issue 625)"
  - "other vendors' token forms, and a scan of the diff before a push (card T1-SHIP-SCAN)"
  - "the follow-up issue text a reviewer writes (issue 629)"
hygiene: "Issue 624 (audit of 2026-11-29, index issue 600), accepted by both planners as two steps; this is the first and issue 625 the second. Reproduced on main with synthetic values: `ghp_` with 36 characters is denied, `gho_`, `ghs_`, `ghu_` and `sk-proj-` are allowed. Build each test value by string concatenation, as `tests/surface/hooks.test.ts:1206` does, so no file of the repository holds a token-shaped literal the gitleaks history scan would report."
doc_sync: none
---

# T0-SECRET-TOKEN-PATTERNS

## Deliverable
Issue 624. Two patterns of `secrets-guard` widened. The guard denies a write or a command that carries a `gho_`, `ghu_`, `ghs_` or `ghr_` GitHub token or an `sk-proj-`, `sk-svcacct-` or `sk-admin-` key, and decides everything else as before.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/secret-token-patterns.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
Two patterns of `secrets-guard` in `src/hooks/index.ts` now match more token forms. The GitHub pattern adds `gho_`, `ghu_`, `ghs_` and `ghr_`. The OpenAI-style pattern adds `sk-proj-`, `sk-svcacct-` and `sk-admin-`.

### Why / Intent
Issue 624: the guard allowed a `gho_` token, which `gh auth token` prints after a browser login. It also allowed current OpenAI project keys, because the hyphen of `sk-proj-` ended the old match.

### How / Behaviour
The GitHub pattern uses the class `gh[pousr]_` with 36 characters of `A-Za-z0-9`. The OpenAI-style pattern adds an alternative: one of the three prefixes, then 32 or more characters of `A-Za-z0-9_-`. Names, list order, the placeholder exemption and the secret-file rule do not change.

### System impact
Only the PreToolUse decision of `secrets-guard` changes, and only for a text with a new-form token. `npm run bench -- --check` passes.

### Security
The guard now denies more credential forms before they enter a diff or a command. Each test value is built from parts, so no file holds a token-shaped literal.

### Tests and review
The new file `tests/surface/secret-token-patterns.test.ts` covers acceptance 1 to 3 in four input positions. `tests/surface/hooks.test.ts` passes unchanged. A guard sweep loosened each new regex part, and a test failed each time.

### Risk
Low. A text that held a new-form token was allowed and is now denied. Near forms such as `ghost_`, `gha_` and `sk-live-` are still allowed.

### Ownership
Card T0-SECRET-TOKEN-PATTERNS, goal g-20261129070432-df9395.

### Docs
`docs/OPERATIONS.md`, Hooks, has a new paragraph after the guard table that names each token prefix. The `secrets-guard` row keeps its text. `changelog.d/T0-SECRET-TOKEN-PATTERNS.md` holds the changelog line.

## Attempt evidence
Build attempt 1, fork point 6123d841. RED receipt `27228240:tests/surface/secret-token-patterns.test.ts` (at RED: 5 of 7 tests failed; new-form tokens allowed, and the AWS-then-`sk-proj-` text got the AWS reason).

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1: a gho_, ghu_, ghs_ or ghr_ token ...` in `tests/surface/secret-token-patterns.test.ts` (content, new_string, command, MultiEdit edits) | pass (failed at RED) |
| 2 | `acceptance 2: an sk-proj-, sk-svcacct- or sk-admin- key ...` (40 characters with `_` and `-`, four positions) | pass (failed at RED) |
| 3 | the five `acceptance 3:` tests: 36/35 and 32/31 bounds; `ghost_` and the Anthropic placeholder line allowed; `example`/`xxxx` tokens allowed and a token after the placeholder denied; `.env` write denied; AWS id then `sk-proj-` key gets the OpenAI reason; near forms (`gha_`, `ghz_`, `gho`, `gho-`, `sk-live-`, `sk-proj_`, `sk-projx-`, `sk-admin`) allowed, as at 6123d841 | pass, 8 of 8 tests in the file |
| 4 | `tests/surface/hooks.test.ts`, no line changed against 6123d841 (`git diff --quiet 6123d841 -- tests/surface/hooks.test.ts`) | pass, 47 of 47 |
| 4 | `npm run bench -- --check` | `bench: every count within its ceiling (6 journeys)`, exit 0 |
| 5 | `docs/OPERATIONS.md` Hooks: new paragraph after the table names `ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `sk-proj-`, `sk-svcacct-`, `sk-admin-` and the card id; `secrets-guard` row unchanged; `changelog.d/T0-SECRET-TOKEN-PATTERNS.md` one line, `tests/surface/changelog-fragments.test.ts` | pass, 4 of 4 |
| 6 | `npm run typecheck`; `npm run check:tree` | exit 0 (in the DoD) |

Guard sweep (each loosened form applied to `src/hooks/index.ts`, test file run, source restored):

| Guard | Loosened form | Test that failed |
|---|---|---|
| `gh[pousr]` class | `gh[a-z]` | acceptance 3 near forms |
| `gh[pousr]` class | `gh[pusr]` (drop `o`) | acceptance 1, acceptance 3 bounds and placeholder |
| `_` after the GitHub prefix | `_?` and `[_-]` | acceptance 3 near forms |
| GitHub `{36}` | `{35}` | acceptance 3 bounds |
| `(?:proj\|svcacct\|admin)` | `[a-z]+` and `proj\w*` | acceptance 3 near forms |
| `(?:proj\|svcacct\|admin)` | drop `svcacct` | acceptance 2, acceptance 3 bounds |
| `-` after the OpenAI prefix | `-?` and `[-_]` | acceptance 3 near forms (and bounds for `-?`) |
| OpenAI new-form `{32,}` | `{31,}` | acceptance 3 bounds |
| class `[A-Za-z0-9_-]` | `\S` | acceptance 3 bounds (a `;` after a 31-character key) |

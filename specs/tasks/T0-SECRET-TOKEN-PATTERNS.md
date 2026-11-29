---
id: T0-SECRET-TOKEN-PATTERNS
title: "secrets-guard matches the token forms gh and current OpenAI keys use"
status: merged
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
`secrets-guard` in `src/hooks/index.ts` now denies more token forms. The GitHub token check adds `gho_`, `ghu_`, `ghs_` and `ghr_`. The OpenAI-style key check adds `sk-proj-`, `sk-svcacct-` and `sk-admin-`.

### Why / Intent
Issue 624: the guard allowed a `gho_` token, which `gh auth token` prints after a browser login. It also allowed current OpenAI project keys, because the hyphen of `sk-proj-` ended the old match.

### How / Behaviour
Each newer form is a list entry of its own, right after the older entry of the same name. So a newer-form placeholder cannot hide an older-form token inside it. After a newer-form placeholder match, the scan continues just after its last placeholder word. The older entries, names, order and the secret-file rule do not change.

### System impact
Only the PreToolUse decision of `secrets-guard` changes, and only for a text with a new-form token. `npm run bench -- --check` passes.

### Security
The guard now denies more credential forms before they enter a diff or a command. Each test value is built from parts, so no file holds a token-shaped literal.

### Tests and review
The new file `tests/surface/secret-token-patterns.test.ts` covers acceptance 1 to 3 in four input positions. `tests/surface/hooks.test.ts` passes unchanged. R3 decision 1 found that a placeholder hid an older key; attempt 2 repairs this and adds regression tests.

### Risk
Low. A text that held a new-form token was allowed and is now denied. Near forms such as `ghost_` and `sk-live-` are still allowed. A test bounds the scan time of a one-million-character text.

### Ownership
Card T0-SECRET-TOKEN-PATTERNS, goal g-20261129070432-df9395.

### Docs
`docs/OPERATIONS.md`, Hooks, has a new paragraph after the guard table that names each token prefix. The `secrets-guard` row keeps its text. `changelog.d/T0-SECRET-TOKEN-PATTERNS.md` holds the changelog line.

## Attempt evidence
Fork point 6123d841. Build attempt 1: RED receipt `27228240:tests/surface/secret-token-patterns.test.ts` (at RED: 5 of 7 tests failed; new-form tokens allowed, and the AWS-then-`sk-proj-` text got the AWS reason).

Repair attempt 2 (R3 decision 1, F1 and F2, class placeholder-masks-legacy-key). Reproduction commit `e67e41a0`: test 7 (`a new-form placeholder does not hide a token of the form main denies that starts inside it`) passes on the 6123d841 source and fails on 6adae22f, for `sk-proj-`, `sk-svcacct-`, `sk-admin-` followed by `xxxx-` and an `sk-` key of 32 characters. The same class held at the GitHub site of 6adae22f: `gho_` + `xxxx` + 30 characters + `gh` swallowed the `gh` of a following `ghp_` token, and `gho_` + `xxxx` + 26 characters swallowed the `github` of a `github_pat_` token. Test 7 covers both; the sweep row "separate GitHub entry" shows the `ghp_` case fails on the 6adae22f GitHub entry. Test 8 (a new-form token that starts inside a new-form placeholder) fails on 6adae22f too. Repair: the older entries of 6123d841 are restored unchanged, and each newer form is a list entry of its own right after them, so the older entry scans the text independently. A newer entry reads on from just after the last placeholder word of a placeholder match. A first repair with a lookahead at every start was quadratic (129 s for one million characters, against 13 ms on 6adae22f); the final repair takes 34 ms, and test 10 bounds it at 5 s.

| Item | Proof | Result |
|---|---|---|
| 1 | test 1 `acceptance 1: a gho_, ghu_, ghs_ or ghr_ token ...` in `tests/surface/secret-token-patterns.test.ts` (content, new_string, command, MultiEdit edits) | pass (failed at RED) |
| 2 | test 2 `acceptance 2: an sk-proj-, sk-svcacct- or sk-admin- key ...` (40 characters with `_` and `-`, four positions) | pass (failed at RED) |
| 3 | tests 3 to 13 (`acceptance 3:`): 36/35 and 32/31 bounds; `ghost_` and the Anthropic placeholder line allowed; near forms (`gha_`, `ghz_`, `gho`, `gho-`, `sk-live-`, `sk-proj_`, `sk-projx-`, `sk-admin`) allowed; `example`/`xxxx` tokens allowed and a token after the placeholder denied; placeholder tests 7 to 9; time bound 10; `.env` write denied; AWS id then `sk-proj-` key gets the OpenAI reason | pass, 13 of 13 tests in the file; tests 4, 5, 7, 9, 10, 11, 12 also pass on the 6123d841 source |
| 4 | `tests/surface/hooks.test.ts`, no line changed against 6123d841 (`git diff --quiet 6123d841 -- tests/surface/hooks.test.ts`) | pass, 47 of 47 |
| 4 | `npm run bench -- --check` on the repaired source | `bench: every count within its ceiling (6 journeys)`, exit 0 |
| 5 | `docs/OPERATIONS.md` Hooks: the paragraph after the table names `ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `sk-proj-`, `sk-svcacct-`, `sk-admin-` and the card id, and states the separate entries and the read-on rule; `secrets-guard` row unchanged; `changelog.d/T0-SECRET-TOKEN-PATTERNS.md` one line, `tests/surface/changelog-fragments.test.ts` | pass, 4 of 4 |
| 6 | `npm run typecheck`; `npm run check:tree` | exit 0 (in the DoD) |

Input forms the repair hunks handle (directive step 3):

| Input form | Test | Result |
|---|---|---|
| new form alone | tests 1, 2, 3 | denied |
| legacy form alone (`sk-` + 32, `ghp_` + 36) | test 11 | denied, reason of its pattern |
| placeholder new form alone | test 6 | allowed |
| placeholder new form followed by a real legacy key inside the same run | test 7 (`sk-proj-xxxx-sk-...`, `gho_xxxx...ghp_...`, `gho_xxxx...github_pat_...`) | denied (allowed on 6adae22f) |
| placeholder new form followed by a real new-form key inside the same run | test 8 | denied (allowed on 6adae22f) |
| placeholder line followed by a separate new-form key | test 6 | denied |
| real new form followed by a legacy key | test 11 | denied, OpenAI reason |
| AWS key id, then an `sk-proj-` key | test 13 | denied, OpenAI reason (first in the list) |
| older entries keep their placeholder reading (`sk-ant-xxxx-sk-ant-...`, Slack `xoxb-xxxx-xoxp-...`) | test 9 | allowed, as at 6123d841 |
| one million characters of repeated `sk-proj-xxxx-` | test 10 | allowed within 5 s |

Guard sweep (each loosened form applied to `src/hooks/index.ts`, test file run, source restored; rerun on the repaired source):

| Guard | Loosened form | Test that failed |
|---|---|---|
| `gh[ousr]` class | `gh[a-z]` | 5 near forms |
| `gh[ousr]` class | `gh[usr]` (drop `o`) | 1, 3, 6 |
| `_` after the GitHub prefix | `_?` and `[_-]` | 5 near forms |
| GitHub `{36}` | `{35}` | 3 bounds |
| `(?:proj\|svcacct\|admin)` | `[a-z]+` and `proj\w*` | 5 near forms |
| `(?:proj\|svcacct\|admin)` | drop `svcacct` | 2, 3 |
| `-` after the OpenAI prefix | `-?` and `[-_]` | 5 (and 3 for `-?`) |
| OpenAI new-form `{32,}` | `{31,}` | 3 bounds |
| class `[A-Za-z0-9_-]` | `\S` | 3 bounds (a `;` after a 31-character key) |
| separate OpenAI entry | merged into the older entry (6adae22f form) | 7 |
| separate GitHub entry | merged into the older entry (6adae22f form) | 7 |
| read-on flag on the OpenAI entry | off | 8 |
| read-on flag on the GitHub entry | off | 8 |
| read-on only for the newer entries | on for every entry | 9 |
| last placeholder word (`lastIndexOf`) | first (`indexOf`) | 10: the test file run did not end within 240 s, so the 5 s bound fails |
| read on from after the placeholder word | from the match start + 1 | 10: the run did not end within 240 s |
| `+ 1` after the last placeholder word | `+ 0` | equivalent: a match starts with `sk-` or `gh`, so no placeholder word starts at its index 0 and the read always moves forward; no token form starts with a placeholder word, so a search from the word start finds the same next token as a search from one character later |

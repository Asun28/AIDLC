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

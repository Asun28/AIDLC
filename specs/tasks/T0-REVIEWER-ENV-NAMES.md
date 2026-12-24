---
id: T0-REVIEWER-ENV-NAMES
title: "A reviewer process and the command of `aidlc orch agree` start without the variables whose name says they hold a secret; the listed variables of the model providers stay"
status: todo
branch: T0-REVIEWER-ENV-NAMES
worktree: D:\wt\AIDLC\T0-REVIEWER-ENV-NAMES
allow_paths:
  - src/core/env-name.ts
  - src/review/pre-review.ts
  - src/cli/main.ts
  - tests/surface/reviewer-env-names.test.ts
  - tests/surface/orch-cli.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEWER-ENV-NAMES.md
  - specs/tasks/T0-REVIEWER-ENV-NAMES.md
dod_command: npm run typecheck && node --test tests/surface/reviewer-env-names.test.ts tests/surface/reviewer-env.test.ts tests/surface/orch-cli.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `reviewerEnv` shall leave out each variable whose name says that it holds a secret, and each variable whose value holds a URL with a password (`## Names`).
  - R2. `reviewerEnv` shall keep every other variable, the listed variables of the model providers, the token limits of Claude Code, the keys of git settings and the proxy variables.
  - R3. WHILE `CLAUDE_CODE_USE_BEDROCK` has a value, `reviewerEnv` shall keep the variables that start with `AWS_`. WHILE `CLAUDE_CODE_USE_VERTEX` has a value, it shall keep the variables that start with `GOOGLE_`. WHILE `CLAUDE_CODE_USE_FOUNDRY` has a value, it shall keep the variables that start with `AZURE_`.
  - R4. WHEN `aidlc orch agree` runs `orch.agree.command`, it shall start the command without the variables that R1 leaves out and with those that R2 and R3 keep.
  - R5. `changelog.d/T0-REVIEWER-ENV-NAMES.md` shall hold one line that states the deliverable.
  - R6. `docs/OPERATIONS.md` shall state R1 in the paragraph on the environment of a reviewer process and R4 in the paragraph "Agreement".
acceptance:
  - 1. tests/surface/reviewer-env-names.test.ts :: `T0-REVIEWER-ENV-NAMES acceptance 1`, one name for each word of `## Names`, in upper and in lower case, three values with a password in a URL, and a numbered git setting with one. [R1] [dod arm 2]
  - 2. Same file :: `T0-REVIEWER-ENV-NAMES acceptance 2`, names that hold a listed word only inside a longer word, the login of each provider, two token limits, a numbered git setting, and proxies with a password. It passes on the base and after. [R2] [dod arm 2]
  - 3. Same file :: `T0-REVIEWER-ENV-NAMES acceptance 3`, each setting alone, an empty setting, and on Windows a setting in lower case. [R3] [dod arm 2]
  - "4. tests/surface/orch-cli.test.ts :: `T0-REVIEWER-ENV-NAMES acceptance 4`: the command prints which of five variables it received: a token, a URL with a password, the login of a provider, the login of a cloud in use, and a plain one. [R4] [dod arm 2]"
  - 5. The other tests of the DoD pass with no line changed. [R2] [dod arm 2]
  - "6. Attempt evidence: each mutant alone fails a test of 1 to 4: each word of `## Names` left out; the letter case counts; no rule for a URL; each kept name left out; the cloud variables always kept, never kept, or kept for the other setting; the Windows letter case ignored; the numbered git settings kept in part; the whole environment for a reviewer, and for `orch agree`. [R1] [R2] [R3] [R4]"
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R5. [R5] [dod arm 2]
  - 8. tests/surface/reviewer-env.test.ts keeps the three sentences that it quotes, and reviewer-verified against the diff: the text of R6. [R6] [dod arm 2]
depends_on: []
budget: 90
tdd: true
sweep: "`git grep -n reviewerEnv -- src` on e6ad66dc: the definition and one caller, the spawn of every R2 and R3 reviewer, fallback and bench review (`src/review/pre-review.ts`). `orch.agree.command` is the only other reviewer command that aidlc starts, in `src/cli/main.ts`."
forbid:
  - network
  - "a change of `process.env`"
non_goals:
  - "a configuration key that names more variables to keep: a reviewer that needs one more reads it from its own login file, or gets a card of its own"
  - "the environment of the worker of `aidlc run`, of a DoD, of an ops command and of `aidlc review repro`"
  - "files that hold a login, such as `~/.aws/credentials`"
doc_sync: "docs/OPERATIONS.md (R6)"
---

# T0-REVIEWER-ENV-NAMES

## Deliverable
A reviewer reads a diff and gives a verdict. It starts without the variables that R1 names, and with the listed variables of the model providers.

## Names
A name counts when it holds one of these, in any letter case:
- anywhere: `TOKEN`, `SECRET`, `PASSW`, `PASSPHRASE`, `CREDENTIAL`, `APIKEY`, `API_KEY`, `DATABASE_URL`, `CONNECTION_STRING`, `CONNECTIONSTRING`;
- as a whole word between underscores: `KEY`, `PAT`, `PASS`, `JWT`, `DSN`;
- at the end: `_PWD`, `_AUTH`.

These names stay, with the one exception for git below:
- `OPENAI_`, `AZURE_OPENAI_`, `CODEX_`, `ANTHROPIC_`, `CLAUDE_`, `DEEPSEEK_` and `GEMINI_` at the start;
- `MAX_..._TOKENS`, the limits that Claude Code reads;
- `GIT_CONFIG_KEY_<number>`, which holds the name of a git setting and no key;
- `PROXY` at the end, since a reviewer reaches its model through the proxy.

A URL counts anywhere in the value. White space ends it, so a password that holds a space as such, which a URL writes as `%20`, is not found.

Git reads its numbered settings as a whole. When the value of one is left out, `GIT_CONFIG_COUNT` and every `GIT_CONFIG_KEY_<number>` and `GIT_CONFIG_VALUE_<number>` are left out with it.

## Decision
- A list of names to keep would be shorter, but each reviewer command, shell and operating system needs its own names. A name left out by mistake would end each review without a verdict.
- `AWS_PROFILE` is no secret and stays, so another reviewer on Bedrock can use a profile.
- The filter is a function of `src/core/env-name.ts`, which `reviewerEnv` and `orch agree` call. `orch agree` adds neither Python variable of `reviewerEnv`.

## Effect on a user
A reviewer command that reads its login from another variable, such as `OPENROUTER_API_KEY`, no longer finds it. Without another login its review ends with no verdict, which never counts as a pass. The changelog line names the kept names.

## Order
This card starts after T0-REVIEW-FIXES-DOCS, whose change of `docs/OPERATIONS.md` merged as 87dd044f. Cards with status todo at e6ad66dc share files: T0-ENV-CASE has `src/core/env-name.ts`, 14 cards such as T1-R3-PANEL have `src/review/pre-review.ts`, and more have `src/cli/main.ts`, where this card changes two lines.

## RED
On the base, acceptance 1, 3 and 4 fail. Acceptance 2 passes and guards what stays.

## Attempt evidence
| Item | Test or command | Result |
|---|---|---|
| 1 | reviewer-env-names.test.ts, acceptance 1 | fails on the base, passes |
| 2 | reviewer-env-names.test.ts, acceptance 2 | passes on the base, passes |
| 3 | reviewer-env-names.test.ts, acceptance 3 | fails on the base, passes |
| 4 | orch-cli.test.ts, acceptance 4 | fails on the base, passes |
| 5 | the other tests of the DoD | pass, no line changed |
| 6 | 141 mutants, each alone on a copy of the code, with two green control runs | each fails a test of 1 to 4 |
| 7 | changelog-fragments.test.ts; the diff of `changelog.d/` | passes; one line states the deliverable |
| 8 | reviewer-env.test.ts; the diff of `docs/OPERATIONS.md` | passes; both paragraphs state the rule |

Mutants of 6:
- `SECRET_NAME`: each word left out, each optional underscore fixed to one form, the word borders, the end anchor and the letter case. Killed by acceptance 1, 2 or 3.
- `holdsUrlPassword`: no rule, only one of its two patterns, and in each pattern: only at the start of the value, each character that ends the login part, an empty user, an empty password, no colon, a user that holds `@`, each web scheme left out, the letter case, each part of the border before a scheme. Also each form of the slashes, `file` left out, any scheme with no `//`, no reading of JSON, JSON inside a string of JSON left out, an escaped quote, and a key that JSON holds twice. Killed by acceptance 1 or 2.
- `REVIEWER_KEEPS`: each name left out, each anchor, the underscore after a prefix, and the letter case. Killed by acceptance 1 or 2.
- Cloud variables: always kept, never kept, kept for the other setting, no Foundry, the prefix anywhere in a name, and the letter case of the setting and of the variable. Killed by acceptance 3.
- Numbered git settings: kept in part, never kept, each anchor, each name and the letter case. Killed by acceptance 1 or 2.
- The whole environment for a reviewer (acceptance 1 and 3) and for `orch agree` (acceptance 4).

Equivalent form, which no input can tell apart: `v ?? ''` as `v!`. An undefined value is no JSON, and the rule then tests the text `undefined`, which holds no URL.

In a plain text only white space ends a URL, as `## Names` says. A password can hold a quote, a comma or a bracket, so `"https://host:8080","me@mail.example"` reads as a URL with a password and its variable is left out. In a JSON value each string is read by itself, and its end is certain.

`## Names` does not say which text is a URL when `//` is missing. It also does not say what a backslash means. The rule follows the URL parser of Node in both cases: `http`, `https`, `ws`, `wss` and `ftp` need no `//` and take a backslash for a slash, any other scheme needs `://`, and a `file` URL has no password. On 1,482,443 different made-up addresses the rule missed none of the 239,562 in which the parser found a password. It found 6 more, each with a second `://` in its path. Limit: in `https://DOMAIN\user:p@host` the parser reads `DOMAIN` as the host and finds no password, and it rejects `https://u:a\b@host`, so the variable stays in both cases, although another program can read a password there. A program that follows the URL standard needs `%5C`. No login of a listed provider depends on this rule, since those names stay whatever their value is.

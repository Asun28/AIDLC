---
id: T1-WEB-GUIDANCE-CMD
title: "aidlc web guidance search and retrieve: a closed input check before any process, the version line, the saved-file path line, the network skip of --card, and every failure as one web line"
status: merged
branch: T1-WEB-GUIDANCE-CMD
worktree: D:\wt\AIDLC\T1-WEB-GUIDANCE-CMD
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web.ts
  - src/cli/main.ts
  - tests/surface/web-guidance.test.ts
  - changelog.d/T1-WEB-GUIDANCE-CMD.md
  - specs/tasks/T1-WEB-GUIDANCE-CMD.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/web-guidance.test.ts tests/infra/web-version.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R11. WHEN `aidlc web guidance search <query>` or `aidlc web guidance retrieve <ids>` receives a query or an id list outside its closed character set or over its length limit, the command shall refuse it with class `refused` before it starts any process.
  - R12. WHEN the guidance tool saved a retrieval to a temporary file, the command shall print the path of that file on a line of its own.
  - R13. WHEN a guidance command is given `--card <id>` and the `forbid` list of that card names the network, the command shall skip the guidance lookup, start no package-registry check, install or tool process, print one line that names the card and the skipped lookup, and exit with code 0, with the repository-identity lookup of the CLI permitted.
acceptance:
  - 1. `tests/surface/web-guidance.test.ts`, new file: ten generated tests at module scope, one per refused form (a percent sign, an ampersand, a double quote, a line feed, a leading dash) for `search` and for `retrieve`: exit code 1, one line `web: refused: ...`, no runner call, and nothing written under the state root or the cache root. RED on main: the export is missing. [R11]
  - 2. A query of 201 characters and an id list of 501 characters are refused the same way (one test each). [R11]
  - 3. A valid `search` prints the version line first and then the tool output unchanged. [R11]
  - 4. A retrieval whose tool output holds `Output (12.3 KB, 240 lines) saved to <path> to prevent CLI stdout truncation.` prints `[web] saved retrieval: <path>` on a line of its own. [R12]
  - 5. `--card <id>` on a card whose `forbid` holds `network` makes no runner call, prints the skip line and exits with code 0. [R13]
  - 6. `--card` with an id no card has is refused with class `refused`. [R13]
  - 7. A tool exit other than 0 whose output holds `No guide found for use case` has class `guide-not-found`; one whose output holds `[!CAUTION]` has class `feature-gate`; any other has class `tool-failed` (one test each). [R11]
  - 8. An error that is not a `WebError`, thrown inside the action (an injected file-system failure), prints `web: internal: ...` on standard error with exit code 1, and no line that starts `aidlc:`. [R11]
  - 9. Through `runCliInProcess`: `web guidance search a&b` exits 1 with `web: refused:` on standard error, and the `--card` case in a temporary repository prints the skip line. [R11] [R13]
  - 10. With the registry unreachable: exit 1 and `web: registry-unreachable:` on an empty cache; `cached (freshness unverified)` on the first line of standard output with one complete install. [R11]
  - 11. The attempt evidence holds the output of `npm run build && npm run bench -- --check`, inside the ceilings of `bench/baseline.json` (reviewer-verified). [R11]
depends_on: [T1-WEB-VERSION]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the `list`, `legacy-scan`, `install` and opt-in commands of the tool"
  - "caching search results"
  - "the DevTools commands"
hygiene: "Main at c56da31c. Plus the three cards before it. Line numbers below are of main at 126f485c. `src/cli/main.ts:77-87` builds the context, `:1097` is the `review` group to model the `web` group on, `:31` imports `loadCardRegistry`; the last catch of `main` prints `aidlc: <message>` for an error nobody caught, which spec R9 does not allow here (Codex finding 8); `Card.forbid` is `src/core/types.ts:187`; `runCliInProcess` is `tests/infra/cli-inprocess.ts:123`. `bench/baseline.json:81-92` holds the `cli.start` ceilings with 2 percent slack on dependency bytes, and CI runs `npm run bench -- --check`: the action loads the adapter with `await import`. Upstream `modern-web-guidance` 1.0.2, read as data: `modern-web.mjs:1073-1075` prints `Output (<n> KB, <m> lines) saved to <path> to prevent CLI stdout truncation.` and a second line that starts `Read <path> in full`; `:394` throws `No guide found for use case: <id>`; `:373-389` build a gate message that starts `> [!CAUTION]`; `:398` reads `.mwgrc` from the working directory. Every `id` of the package files matches `[a-z0-9-]+`. try/catch: the action catches every error, prints `failureLine` of it and sets exit code 1; none reaches the outer handler. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-GUIDANCE-CMD

## Deliverable
The `web` command group of the CLI with `guidance search <query>` and `guidance retrieve <ids>`, each with `--card <id>`, on top of `selectVersion`, `ensureInstall` and `runBin`, and `webAction`, the wrapper every `aidlc web` action runs in.

## Design
- Query: first character a letter or a digit, then letters, digits, spaces and the characters `. , : _ + ( ) / -`, at most 200 characters. Id list: ids of `[a-z0-9-]+` separated by commas, at most 500 characters. A value outside is `refused` before any process starts and before any record is read or written.
- The tool runs with the worktree root as `cwd`, so its `.mwgrc` applies, bound 60000 ms.
- Standard output: the version line, then the tool output unchanged, then `[web] saved retrieval: <path>` when the tool reported a saved file.
- `webAction(fn)`: runs the action and, for any error, prints `failureLine(error)` on standard error and sets exit code 1. T1-WEB-DEVTOOLS-CLI uses the same wrapper.
- Skip line: `[web] skipped guidance <search|retrieve> for card <id>: its forbid names the network`, for a `forbid` entry that holds the word `network` in any case; exit code 0.
- The action loads the adapter with `await import('../delivery/web.ts')`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/web-guidance.test.ts tests/infra/web-version.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

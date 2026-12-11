---
id: T0-FRONTMATTER-LAZY-YAML
title: "splitFrontMatter runs the strict YAML parse only when a caller reads its result"
status: merged
branch: T0-FRONTMATTER-LAZY-YAML
worktree: D:\wt\AIDLC\T0-FRONTMATTER-LAZY-YAML
allow_paths:
  - src/artifacts/frontmatter.ts
  - tests/surface/frontmatter-lazy.test.ts
  - changelog.d/T0-FRONTMATTER-LAZY-YAML.md
  - specs/tasks/T0-FRONTMATTER-LAZY-YAML.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/frontmatter-lazy.test.ts tests/surface/frontmatter.test.ts tests/surface/card.test.ts tests/surface/intent.test.ts tests/surface/incident.test.ts tests/core/contract.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The document `splitFrontMatter` (`src/artifacts/frontmatter.ts`) returns shall run `YAML.parse` on its front matter at the first read of `yaml` or of `yamlError`, once for the document, and never when neither is read.
  - R2. A read of `yaml` or of `yamlError` shall give the value main gives for the same text (the mapping, `front matter is not a mapping`, the parser's message, or undefined), and `raw`, `frontMatter` and `body` shall be as on main.
  - R3. `changelog.d/T0-FRONTMATTER-LAZY-YAML.md` shall state that the card, plan and spec readers no longer run the strict whole-front-matter parse of `splitFrontMatter` and that intent validation reads it as before.
acceptance:
  - 1. `tests/surface/frontmatter-lazy.test.ts`, new file, counts the calls of `YAML.parse` (the default export of the `yaml` package, wrapped for the test and restored after it). `parseCardText` on a valid card text makes 0 calls, and `loadCardRegistry` over a temporary directory of three card files makes 0. RED on main, where they make 1 and 3. [R1] [dod arm 3]
  - 2. Same file. Right after `splitFrontMatter` returns, before either field is read, the count is 0. Two reads of `yaml` of one document make 1 call, and a read of `yamlError` after them makes no further call; a document whose `yamlError` is read first makes 1 call too. For a front matter the strict parser refuses, `yamlError` is the message `YAML.parse` throws and `yaml` is undefined, 1 call in all. For a front matter that is a list, `yamlError` is `front matter is not a mapping`. For an empty front matter both fields are undefined and repeated reads of either make 1 call in all. `raw`, `frontMatter` and `body` equal the values main derives from `FM_RE`, `m[1]`, `text.slice(m[0].length)` and the input text. [R1] [R2] [dod arm 3]
  - 3. `tests/surface/frontmatter.test.ts`, `tests/surface/card.test.ts`, `tests/surface/intent.test.ts`, `tests/surface/incident.test.ts` and `tests/core/contract.test.ts` pass unchanged, and `git diff origin/main --stat -- tests/` lists only the new file. [R2] [dod arm 3]
  - 4. `changelog.d/T0-FRONTMATTER-LAZY-YAML.md` holds one line in the form of `changelog.d/README.md` that states R3 (reviewer-verified against the diff). [R3] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. The attempt evidence gives the time of one `loadCardRegistry` over this repository's `specs/tasks` before and after the change, five runs each. [dod arm 1] [dod arm 2]
depends_on: []
budget: 70
tdd: true
sweep: "Main at 71e98577. `splitFrontMatter` has six callers, `src/artifacts/card.ts:89` and `:218`, `src/artifacts/intent.ts:93`, `src/artifacts/plan.ts:68` and `:112`, `src/artifacts/spec.ts:55`. `git grep -n -E '[.]yamlError|[.]yaml[^.a-zA-Z]' -- src tests` finds the two fields read at `src/artifacts/intent.ts:96-97` and at `tests/surface/frontmatter.test.ts:23` and `:56-58`, nowhere else. The `try` at `frontmatter.ts:26-33` catches every throw of the parse, so no caller sees one today."
forbid: [network, changing a finding or an error text of a card plan spec or intent reader]
non_goals:
  - "`referenceCuts` and the other readers of `frontmatter.ts`"
  - "reading one card file in place of the registry (issue 601)"
  - "a second YAML parser or a cache across documents"
hygiene: "Issue 602 (audit of 2026-11-29, index issue 600), accepted by both planners. Measured on main: one `loadCardRegistry` over 507 files makes 506 `YAML.parse` calls, 361 of them throw, 974 ms of a 1,933 ms median load; with the parse stubbed the load is 1,063 ms and the cards are the same. Either getter computes and stores both values, the undefined result included."
doc_sync: none
---

# T0-FRONTMATTER-LAZY-YAML

## Deliverable
Issue 602. `splitFrontMatter` computes `yaml` and `yamlError` on first read. A card registry load stops paying for 506 strict parses nobody reads, about half its time; intent validation still gets its `front matter:` problem.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/frontmatter-lazy.test.ts tests/surface/frontmatter.test.ts tests/surface/card.test.ts tests/surface/intent.test.ts tests/surface/incident.test.ts tests/core/contract.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

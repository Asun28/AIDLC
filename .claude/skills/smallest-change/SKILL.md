---
name: smallest-change
description: >-
  Rules for the smallest complete change in BUILD. Reuse code that exists before writing new code. Add no abstraction or dependency the card does not ask for. Fix every caller, test and fixture the change breaks. Use before GREEN, or when asked for the simplest solution or to remove over-engineering.
---
# smallest-change: the least new code that meets the whole card

Read this file before GREEN. The card sets the scope: `allow_paths`, `budget` and the `acceptance:` items. The test comes first, as `.claude/skills/tdd/SKILL.md` and the card's `tdd:` field say. A small change is not exempt.

Before you write, read the card and the code it touches. List every place the change must reach: callers, tests, fixtures, config and exports. List what the change could break for users: data it destroys or exposes, and callers that stop working. The change reaches every place on the first list and prevents each break on the second. A feature that no acceptance item names stays out.

## Take the first option that works in full
1. No acceptance item asks for the feature, option or flexibility: leave it out, and name it in one line of the report.
2. The codebase has it (a helper, a component, a pattern): use it the way the code around it does.
3. The standard library or the platform has it: use it, unless the project has its own. A project component comes before a native one.
4. An installed dependency has it: use it. Never add a dependency for a few lines. Where the project's CLAUDE.md sets a check before a new package, run that check first.
5. One line that a reader understands at once does it: write one line.
6. Otherwise, write the least code that works.

## Rules
- Finish every part the card needs, including the callers, tests and fixtures the change breaks.
- Add no abstraction, wrapper, type conversion, option, config, boilerplate or code for a later need that no acceptance item asks for. Keep values in the form the platform gives them. Where deleting code meets the need, delete instead of adding. Keep the layers, interfaces and conventions the codebase has.
- Of the diffs that meet both lists above, take the shortest. A line that the reader must decode does not count as short.
- Write a comment only for a reason the code cannot show, in one line. Give a shortcut with a known limit a comment in this form: `shortcut: <the limit>, <when to upgrade>`.
- Bug fix: before the edit, grep every caller of the function you change. Then fix the root cause once, in the shared code.
- Code you move or merge keeps its error handling and validation.
- Of two options of the same size, take the one that is correct on the edge cases.
- Never cut validation at a trust boundary, error handling that prevents data loss, security, accessibility, calibration that real hardware needs, or anything an acceptance item asks for.
- Build an acceptance item that asks for more than the need as the card states it. Name the part and the reason in one sentence of the report. Never change the card contract: CLAUDE.md, Hard limits, says who amends it.
- The report at the end of the work names what you left out, each check you did not run and each risk the owner must know. In a lane, that is the implementer report.

Adapted from DietrichGebert/ponytail (MIT, (c) 2026 DietrichGebert); notice in docs/THIRD-PARTY-NOTICES.md.

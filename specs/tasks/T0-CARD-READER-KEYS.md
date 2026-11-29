---
id: T0-CARD-READER-KEYS
title: "The typecheck ties the keys the card reader sets to the keys of the Card schema"
status: merged
branch: T0-CARD-READER-KEYS
worktree: D:\wt\AIDLC\T0-CARD-READER-KEYS
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card-reader-keys.test.ts
  - specs/tasks/T0-CARD-READER-KEYS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/card-reader-keys.test.ts tests/surface/card.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `rawCard` object literal in `src/artifacts/card.ts` shall end in `satisfies Record<Exclude<keyof Card, 'diagnosis'>, unknown>`, so that a key of `Card` the literal does not set, or a key the literal sets that `Card` does not have, fails `npm run typecheck`.
  - R2. The change shall leave every run-time line of the reader as it is: the value of every key, the later assignments to `rawCard.forbid`, `rawCard.non_goals` and `rawCard.tier`, and the `diagnosis` handling.
acceptance:
  - 1. `tests/surface/card-reader-keys.test.ts`, new file, reads `src/artifacts/card.ts` with the TypeScript syntax tree (the approach of `tests/surface/layers.test.ts`) and asserts that the initializer of the `rawCard` variable is a `satisfies` expression whose type text, after `.replace(/\s+/g, ' ')`, is `Record<Exclude<keyof Card, 'diagnosis'>, unknown>`, and that the expression inside it is an object literal. RED on main on the `satisfies` assertion, not on a compile error. [R1] [dod arm 3]
  - 2. Same file, a test asserts that the property names of the initializer when it is an object literal, or of its inner object literal when it is a `satisfies` expression (this test does not require `satisfies`), sorted, equal the keys of `Card.shape` without `diagnosis`, sorted, so a key added to both the schema and the reader is still listed once. GREEN on main and after the change. [R1] [dod arm 3]
  - 3. Guard sweep in the attempt evidence, each change made in the worktree, `npm run typecheck` run, then restored: removing the `resources` line from `rawCard` fails the typecheck; adding a line `extra: 1` to `rawCard` fails the typecheck. Both name `src/artifacts/card.ts`. [R1] [dod arm 1]
  - 4. `tests/surface/card.test.ts` passes unchanged and `git diff origin/main -- src/` shows one changed line in `src/artifacts/card.ts`. [R2] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
sweep: "Issue 553, audit index 532, main at b76f3dad. `rawCard` is `src/artifacts/card.ts:106-135` (28 keys); `diagnosis` is built at `:142` and passed at `:143`. `Card` is `src/core/types.ts:169-204` (29 keys, the 28 plus `diagnosis`); a key-by-key comparison on main finds no other difference. The literal is then changed at `:136-140` by assignment only, which `satisfies` keeps (the variable type stays the literal type). No behaviour changes, so there is no changelog fragment."
forbid: [network, changing a key value or a default of the reader, changing src/core/types.ts]
non_goals:
  - "deriving the reader from the schema"
  - "checking the keys of other front-matter readers (intent, incident, plan)"
---

# T0-CARD-READER-KEYS

## Deliverable
Issue 553: one `satisfies` clause on the `rawCard` literal of the card reader, so the typecheck compares its keys with the `Card` schema, and a test that keeps the clause in place.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/card-reader-keys.test.ts tests/surface/card.test.ts
```
- Expected exit code: 0

## PR summary

### What
The `rawCard` literal of the card reader now ends in `satisfies Record<Exclude<keyof Card, 'diagnosis'>, unknown>`. A new test keeps this clause in place.

### Why / Intent
Issue 553. The reader set its keys by hand, and no check compared them with the `Card` schema. A key added to one side only could go unseen.

### How / Behaviour
The typecheck now fails when the literal misses a key of `Card` or sets a key that `Card` does not have. The `diagnosis` key stays outside the literal, as before. Run-time behaviour does not change.

### System impact
One changed line in `src/artifacts/card.ts`. The variable type stays the literal type, so the later assignments still compile.

### Security
No security impact. The change is a type check only, and the test reads repository files only.

### Tests and review
Two tests in `tests/surface/card-reader-keys.test.ts`. RED at 7508152f on the `satisfies` assertion; the key test is GREEN on main by design. `tests/surface/card.test.ts` passes unchanged.

### Risk
Low. A future key change to `Card` or to the reader without the other now fails the typecheck, as intended.

### Ownership
Card T0-CARD-READER-KEYS, goal g-20261129051325-273628.

### Docs
No docs change. No behaviour changes, so there is no changelog fragment.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | test 1 of `card reader keys`: initializer is a `satisfies` expression with the given type text over an object literal; RED at 7508152f (`rawCard initializer is a ObjectLiteralExpression, not a satisfies expression`) | pass |
| 2 | test 2: sorted property names equal the sorted keys of `Card.shape` without `diagnosis` (28 keys); GREEN at 7508152f and after the change | pass |
| 3 | guard sweep below: both mutations fail `tsc -p tsconfig.test.json --noEmit` (the `npm run typecheck` command) at `src/artifacts/card.ts` | pass |
| 4 | `tests/surface/card.test.ts` in the DoD, unchanged; `git diff origin/main --stat -- src/` gives `src/artifacts/card.ts`, 1 insertion, 1 deletion | pass |
| 5 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |

Guard sweep (each change made in the worktree, typecheck run, restored):

| Guard | Loosened form | Failing check |
| --- | --- | --- |
| `satisfies` clause, missing key | `resources` line removed | typecheck exit 2: `src/artifacts/card.ts(134,5): error TS1360 ... Property 'resources' is missing` |
| `satisfies` clause, extra key | line `extra: 1` added | typecheck exit 2: `src/artifacts/card.ts(135,5): error TS2353 ... 'extra' does not exist in type` |
| `satisfies` clause | removed | test 1 of `card reader keys` (the RED at 7508152f) |

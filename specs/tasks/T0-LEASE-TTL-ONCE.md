---
id: T0-LEASE-TTL-ONCE
title: "The default lease TTL is defined once in core/types.ts and the hook heartbeat reads it there"
status: merged
branch: T0-LEASE-TTL-ONCE
worktree: D:\wt\AIDLC\T0-LEASE-TTL-ONCE
allow_paths:
  - src/core/types.ts
  - src/coordination/lease.ts
  - src/hooks/index.ts
  - tests/surface/lease-ttl-once.test.ts
  - specs/tasks/T0-LEASE-TTL-ONCE.md
dod_command: npm run typecheck && npm run check:tree && npm run bench -- --check && node --test tests/surface/lease-ttl-once.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-lazy.test.ts tests/infra/lease.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall declare `export const DEFAULT_LEASE_TTL_MS = 10 * 60 * 1000;`, next to the other limit constants, and it shall be the only declaration of a lease TTL value under `src/`.
  - R2. `src/coordination/lease.ts` shall import `DEFAULT_LEASE_TTL_MS` from `../core/types.ts`, use it at its three current sites, and keep `DEFAULT_LEASE_TTL_MS` as a named export of the module, so `import { DEFAULT_LEASE_TTL_MS } from '.../coordination/lease.ts'` and from `src/index.ts` keep working with the value 600000.
  - R3. `src/hooks/index.ts` shall import `DEFAULT_LEASE_TTL_MS` in its existing value import from `../core/types.ts`, use it at the two sites that read `LEASE_TTL_MS` today, and shall delete the hook-local `LEASE_TTL_MS` constant and its comment.
  - R4. The change shall leave the lease acquisition, renewal and heartbeat behaviour as it is: the TTL stays 600000 ms and the heartbeat still renews a lease with less than half of the TTL left.
acceptance:
  - 1. `tests/surface/lease-ttl-once.test.ts`, new file, reads every `.ts` file under `src/` with the TypeScript syntax tree (the approach of `tests/surface/layers.test.ts`) and asserts that exactly one variable declaration has a name that ends in `TTL_MS`, and that it is `DEFAULT_LEASE_TTL_MS` in `src/core/types.ts`. A separate test asserts that `src/hooks/index.ts` declares no variable whose name ends in `TTL_MS`. RED on main for both, each on its own assertion (main declares one in `src/coordination/lease.ts` and one in `src/hooks/index.ts`). [R1] [R3] [dod arm 4]
  - 2. Same file, GREEN after the implementation: `DEFAULT_LEASE_TTL_MS` imported from `src/core/types.ts`, from `src/coordination/lease.ts` and from `src/index.ts` are each 600000. Record the two RED assertion failures of item 1 before this test adds its import of the new core export, because that import fails at load on main. [R1] [R2] [dod arm 4]
  - 3. `tests/surface/lease-heartbeat.test.ts`, `tests/surface/hook-lazy.test.ts` and `tests/infra/lease.test.ts` pass unchanged; `git diff origin/main --stat -- tests/` lists only the new file. [R4] [dod arm 4]
  - 4. `npm run bench -- --check` passes; the attempt evidence records the hook module counts of `npm run bench -- --check --json` before and after the change, in the same entry mode, and no count rises. [R3] [R4] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each change made, the named test file run directly and its assertion failure recorded, then restored before the full DoD: a `const LEASE_TTL_MS = 600000` put back in `src/hooks/index.ts` fails acceptance 1; the half-TTL comparison of the heartbeat changed to the full TTL fails `tests/surface/lease-heartbeat.test.ts`. [R1] [R4] [dod arm 4]
  - 6. The typecheck is clean and `npm run check:tree` passes (the layer rules hold: `core/` imports nothing outside `core/`, and `coordination/` may import `core/`). [dod arm 1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
sweep: "Issue 534, audit index 532, main at 0e3748a6. `DEFAULT_LEASE_TTL_MS` is `src/coordination/lease.ts:20`, read at `:69`, `:104`, `:114`. The hook copy is `src/hooks/index.ts:573-574` (comment and `LEASE_TTL_MS`), read at `:622` (half-TTL check) and `:631` (heartbeat ttlMs). `src/hooks/index.ts:37` already imports values from `../core/types.ts`, so the hook loads no new module. `src/index.ts:7` and `:30` export `*` from both `core/types.ts` and `coordination/lease.ts`; a check with `tsc` on two `export *` of the same binding gives no error. No test or doc names the hook-local `LEASE_TTL_MS` (`grep -rn 'LEASE_TTL_MS' tests docs` finds only `DEFAULT_LEASE_TTL_MS`). The card T0-FIX-TASK-PATH changes the body of `src/hooks/index.ts:511-521`, separate from this card's body edits, but the import lines `src/hooks/index.ts:37` and `:39` are adjacent and may conflict: the second card to ship syncs its base, keeps both imports and reruns its DoD. No behaviour changes, so there is no changelog fragment."
forbid: [network, changing the TTL value, changing the heartbeat window or lock wait, adding a module import to the hook]
non_goals:
  - "a configurable lease TTL"
  - "other constants of the hook heartbeat (`HEARTBEAT_LOCK_MS`)"
---

# T0-LEASE-TTL-ONCE

## Deliverable
Issue 534: one definition of the default lease TTL, in `src/core/types.ts`. The lease store re-exports it and the hook heartbeat reads it; the hook copy goes.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && npm run bench -- --check && node --test tests/surface/lease-ttl-once.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-lazy.test.ts tests/infra/lease.test.ts
```
- Expected exit code: 0

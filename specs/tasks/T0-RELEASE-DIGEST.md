---
id: T0-RELEASE-DIGEST
title: "A script writes the next version, its digest and the list of README sections to check, and CI fails while that list has an open box"
status: in-review
branch: T0-RELEASE-DIGEST
worktree: D:\wt\AIDLC\T0-RELEASE-DIGEST
allow_paths:
  - scripts/release.ts
  - tests/surface/release-digest.test.ts
  - tests/surface/release-version.test.ts
  - tests/surface/web-devtools-cli.test.ts
  - README.md
  - changelog.d/README.md
  - changelog.d/T0-RELEASE-DIGEST.md
  - specs/tasks/T0-RELEASE-DIGEST.md
dod_command: npm run typecheck && node --test tests/surface/release-digest.test.ts tests/surface/release-version.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/time-limits.test.ts tests/surface/changelog-fragments.test.ts tests/surface/readme.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN no card is new since the last release, `prepare` shall write nothing and print no version.
  - R2. WHEN a card is new, `prepare` shall raise the minor version in package.json, package-lock.json, README.md and src/cli/main.ts, and refuse a file that does not hold the old version in its known places.
  - R3. The digest `docs/releases/<version>.md` shall name the commits it covers, the new cards with the bug fixes apart, and the changed files of `templates/`.
  - R4. WHILE the R3 command, its effort, its prompt or REVIEW.md differs from the last full release, the digest shall have the kind `pre-release` and name the difference.
  - R5. The digest shall hold an open box for each README section whose sources a card changed without README.md, for each new command README.md does not name, and for cards that changed src/ and no guide.
  - R6. The suite shall fail while a digest has an open box, and when README.md or CLAUDE.md names a model that aidlc.config.json does not.
  - R7. `notes` shall print the digest without its check list, with a link in place of the full list above 100,000 bytes, and refuse an open box.
acceptance:
  - "1. tests/surface/release-digest.test.ts :: `T0-RELEASE-DIGEST acceptance 1` [R1] [dod arm 2]"
  - "2. The same file :: `T0-RELEASE-DIGEST acceptance 2` [R2] [R3] [R5] [R7] [dod arm 2]"
  - "3. The same file :: `T0-RELEASE-DIGEST acceptance 3` [R4] [dod arm 2]"
  - "4. The same file :: `T0-RELEASE-DIGEST acceptance 4` [R7] [dod arm 2]"
  - "5. The same file :: `T0-RELEASE-DIGEST acceptance 5` [R6] [dod arm 2]"
  - "6. release-version.test.ts and web-devtools-cli.test.ts read the version from package.json in place of the literal 0.2.0, and hold each other assertion. [R2] [dod arm 2]"
depends_on: []
budget: 250
tdd: true
sweep: "`git grep -nF 0.2.0` outside specs/ and changelog.d/ on 5ab6c8c6: the five places of R2, the two tests of acceptance 6, fixtures that do not read the version, and records"
forbid:
  - "a model call, a network call or a credential in the script"
  - "a tag, a release or a push"
non_goals:
  - "the workflow that runs the script (card T0-RELEASE-WEEKLY)"
  - "a new wording of a README section: the person who ticks the box writes it"
  - "a complete list of bug fixes: a card counts as a fix when it has `diagnosis`, or a fragment qualifier with the word `fix` or `bugfix`"
  - "moving entries of CHANGELOG.md: many tests read them where they are"
doc_sync: "none after merge"
---

# T0-RELEASE-DIGEST

## Deliverable
One command prepares a release: the version, a digest of what changed and which bugs were fixed, and a check list that keeps README.md from being forgotten.

## Attempt evidence
Written in a cloud session without aidlc's npm packages. The five tests of release-digest.test.ts passed there with a stand-in for tests/infra/helpers.ts. The typecheck and the other files of the DoD ran only in CI. No RED receipt, no DoD receipt and no R3 is recorded.

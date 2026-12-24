---
id: T0-HOOK-RANDOM-TEXT
title: "A seeded test gives random shell text to the four hook guards that read shell commands (issue 1562)"
status: todo
branch: T0-HOOK-RANDOM-TEXT
worktree: D:\wt\AIDLC\T0-HOOK-RANDOM-TEXT
allow_paths:
  - tests/surface/shell-reader-random.test.ts
  - changelog.d/T0-HOOK-RANDOM-TEXT.md
  - specs/tasks/T0-HOOK-RANDOM-TEXT.md
dod_command: npm run typecheck && node --test tests/surface/shell-reader-random.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test shall give 5,000 random texts, each as a Bash and as a PowerShell command, to `protect-git`, `stdin-script`, `production-gate` and `protect-paths`. IF a guard throws on one, THEN the test shall fail.
  - R2. The test shall put up to seven random harmless lines before `git push --force` and before `echo 1 | python -`, 5,000 times each. IF `protect-git` does not refuse the first or `stdin-script` the second, in either shell, THEN the test shall fail.
  - R3. The test shall give six long runs of one piece, of 4,500 to 20,000 characters, to the four guards. IF a guard gives another exit code than 0 or 2, or none, THEN the test shall fail. A refusal because the stack ended is an answer.
  - R4. The reads of R1, R2 and R3 shall each run in a child process that the test ends after 120 seconds. IF a child does not exit 0, THEN the failure shall show the first 1,000 characters of the last text read, how the child ended and its error output.
  - R5. Each run shall read the same texts, made from a seed that the test names show.
  - R6. `changelog.d/T0-HOOK-RANDOM-TEXT.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/surface/shell-reader-random.test.ts :: `T0-HOOK-RANDOM-TEXT: no guard throws on a random text`. It looks for the text `could not decide`, because `runHook` turns a throw into a refusal with exit code 2. [R1] [R4] [R5] [dod arm 2]"
  - "2. Same file :: `T0-HOOK-RANDOM-TEXT: a refused command after harmless ones stays refused`. [R2] [R4] [R5] [dod arm 2]"
  - "3. Same file :: `T0-HOOK-RANDOM-TEXT: each guard ends on a long run of one piece`. [R3] [R4] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3. In protect-git: an escape without `u{` read as one (a throw); a here-string with no end that goes back to the start (a loop); a comment that runs to the end of the text. In stdin-script: a delimiter read as a match (a throw); a heredoc body that does not move on (a loop); a comment that runs to the end of the text. In index.ts: a git command with no subcommand that throws, in `production-gate` and in `protect-paths`; a throw that `runHook` does not turn into a refusal. For the two loops the limit is cut to 6 seconds. Each mutant is taken back before the commit. [R1] [R2] [R3] [R4]"
  - 5. The candidate changes no file under src/. tests/surface/changelog-fragments.test.ts passes, and the changelog line is reviewer-verified against the diff. [R6] [dod arm 2]
depends_on: []
budget: 60
tdd: false
sweep: "`git grep -n \"tool_input?.\\['command'\\]\" -- src/hooks` on 339c3c3e: `protect-git`, `stdin-script`, `production-gate` and `protect-paths` read the shape of a command. `secrets-guard` searches the text for tokens, and the config error path compares it with a fixed list."
forbid:
  - network
  - a change under src/
non_goals:
  - "a comparison of the readers with Bash (option B of the issue): it finds a wrong reading, needs Bash and needs a grammar of commands without an effect"
  - "a limit on the time that one text takes"
doc_sync: none
---

# T0-HOOK-RANDOM-TEXT

Issue: 1562

## Deliverable
Each run of the suite shows that no guard throws or loops on the same 5,000 random shell texts, and that harmless commands before a refused one do not hide it.

## Differences from the trial in the issue
- The trial accepts exit code 0 or 2. A guard that throws also gives 2, so the trial passes when a reader throws. This test looks for the text of that refusal.
- The trial reads in the test process. A reader that loops would hold the file until the CI job ends. Here a child process does the reads, and the test ends it.
- The random numbers of the trial repeat after 65,536 numbers, so its 5,000 texts hold 1,055 different ones. This test uses the high bits of the generator: 4,898 are different.
- The trial covers two guards. `production-gate` and `protect-paths` read commands too, with the code that T0-HOOK-NESTED-COMMANDS changes.

## Time
Measured on 2026-12-24 on a Windows machine at full load: 1.2 to 1.8 seconds for each child. The limit of 120 seconds is about 65 times that. The slowest job of the last 20 days on CI took 3.5 times its usual time.

## Known behaviour that stays
- 4,000 nested `$(` or 8,000 nested `(` ended the stack of `protect-git` and `stdin-script` with Node 22 on Windows. The depth depends on the stack size, so the test accepts both answers. `runHook` then refuses the command. The issue says that no text crashed a reader. That is not correct for these two texts.
- The time of some readers grows with the square of the length. A text of 100,000 characters takes up to 11 seconds. The long runs here are at most 20,000 characters.

## RED
No defect is known, so the tests pass on the base, and `tdd` is false. The mutants of acceptance 4 show that each test can fail.

## Order
This card shares no file with another waiting card and waits for none. The test passes on 339c3c3e, and also with the src/hooks/index.ts of the branch T0-HOOK-NESTED-COMMANDS at 1449bfd8.

## Attempt evidence
Measured on 2026-12-24 on Windows 11 with Node 22, on the source of 8f025fe2. Each mutant ran alone in a copy outside the worktree, so the candidate never held one. The unchanged copy passed.

The first candidate failed on CI on Linux: the child wrote each text to a pipe, and a full pipe refused a write (EAGAIN). The child now writes to a file. With Node 22.23.1 on Ubuntu, item 2 failed in 8 of 8 runs before this repair, and all three tests passed in 8 of 8 runs after it. The mutants below ran again on the repaired test.

| Item | Proof | Result |
|---|---|---|
| 1 | `no guard throws on a random text` | passes |
| 2 | `a refused command after harmless ones stays refused` | passes |
| 3 | `each guard ends on a long run of one piece` | passes |
| 4 | the mutants below | each fails a test |
| 5 | `git diff --stat origin/main -- src` is empty; `tests/surface/changelog-fragments.test.ts` | passes |

| Mutant | Failed test |
|---|---|
| protect-git: an escape without `u{` read as one | 1 |
| protect-git: a here-string with no end goes back to the start, limit 6 s | 1, child ended by the limit |
| protect-git: a comment runs to the end of the text | 2 |
| stdin-script: a delimiter read as a match | 1 |
| stdin-script: a heredoc body that does not move on, limit 6 s | 1, child ended by the limit |
| stdin-script: a comment runs to the end of the text | 2 |
| production-gate: a git command with no subcommand throws | 1 |
| protect-paths: a git command with no subcommand throws | 1 |
| `runHook` does not turn a throw into a refusal | 3 |
| not in item 4: the refusal of a throw has exit code 1 | 3 |
| not in item 4: stdin-script throws in place of its refusal | 1 and 2 |

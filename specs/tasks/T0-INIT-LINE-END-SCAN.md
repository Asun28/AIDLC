---
id: T0-INIT-LINE-END-SCAN
title: "`aidlc init` drops the line ends that close a `CLAUDE.md` or a `.gitignore` in one scan from the end (issue 1585)"
status: todo
branch: T0-INIT-LINE-END-SCAN
worktree: D:\wt\AIDLC\T0-INIT-LINE-END-SCAN
allow_paths:
  - src/scaffold/init.ts
  - tests/infra/init.test.ts
  - changelog.d/T0-INIT-LINE-END-SCAN.md
  - specs/tasks/T0-INIT-LINE-END-SCAN.md
dod_command: npm run typecheck && node --test tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc init` adds to a `CLAUDE.md` or a `.gitignore`, it shall find the CR and LF characters that close the text in one scan from the end, which stops at the first other character.
  - R2. The text that `aidlc init` writes shall be the same as before for every text. Only CR and LF count as line ends, and other white space stays.
  - R3. `changelog.d/T0-INIT-LINE-END-SCAN.md` shall state R1 and that the written text stays the same.
acceptance:
  - "1. tests/infra/init.test.ts :: `T0-INIT-LINE-END-SCAN acceptance 1`: six texts, each as `CLAUDE.md` and as `.gitignore`, five of them with a run of about 100 CR and LF characters inside. They end with no line end, with LF, with mixed CR and LF, with a tab before CRLF, with U+2028 before LF, and one holds line ends alone. Each compares the start of the written file, and the number of `charAt` calls on the text: one for each closing character and one more. [R1] [R2] [dod arm 2]"
  - "2. Same file: the other tests pass with no line changed. [R2] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test of 1 or 2: the regular expression again, for each of the two files; each character of the text read once more; a scan from the start; only LF; only CR; each white space; one line end only; no bound at the start of the text. [R1] [R2]"
  - "4. Attempt evidence: the new function and `/[\\r\\n]+$/` of the base give equal results for each text of 0 to 7 characters from `a`, space, CR, LF, U+2028 and half a surrogate pair (335,923 texts), and for 100,000 longer made-up texts. [R2]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R3, and that the function and its two calls read the text in no way but the one scan. [R1] [R3] [dod arm 2]"
depends_on: []
budget: 36
tdd: true
sweep: "`git grep -nF '[\\r\\n]+$' -- src bin scripts templates` on 83b8faf8: two places, both in `src/scaffold/init.ts`, the merge into `.gitignore` and the one into `CLAUDE.md`. Both take the new function."
forbid:
  - a new export of `src/scaffold/init.ts`, because `src/index.ts` exports all of them
  - a test that measures time
non_goals:
  - "a change of the text that `init` writes"
  - "another regular expression, such as `/[ \\t\\r]+$/` in `src/artifacts/frontmatter.ts`, which takes the same time on a long run of spaces inside a line"
doc_sync: "none. No sentence of docs/ or README.md says how `init` finds the end of a text."
---

# T0-INIT-LINE-END-SCAN

## Deliverable
Issue 1585. `/[\r\n]+$/` starts again at each character of a run of CR and LF inside the text, so its time grows with the square of the length of the run: 1.0 s for one run of 40,000 on this computer, 1.19 s in the issue. The scan from the end reads one character of the same text.

## Decision
- One function in `src/scaffold/init.ts`, `withoutClosingLineEnds`, for both places. It is not exported.
- `(?<![\r\n])[\r\n]+$` would be shorter. Its cost depends on the regular expression engine, and no test can count its steps.
- The test counts the calls of `String.prototype.charAt` on the text of the file, so it measures no time. It does not count a further read by an expression, an index or `charCodeAt`. The reviewer checks that in the diff (acceptance 5).

## RED
On 83b8faf8 acceptance 1 fails at its first row: the text is equal, and the number of `charAt` calls is 0 in place of 1. This shows that the base does not scan from the end. It does not show the time, which no test measures.

## Order
This card waits for no card. It shares no file with T0-EMPTY-VERDICT-SHA or T0-PROD-GATE-LONG-LINE.

## Attempt evidence
On Windows 11, Node 22.23.1, base df007002. Each mutant ran alone against the whole of `tests/infra/init.test.ts`, on a copy of the candidate; the copy without a mutant passes. Each run ended by itself.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-INIT-LINE-END-SCAN acceptance 1` in `tests/infra/init.test.ts` | On the base it fails at its first row: 0 `charAt` calls in place of 1, the text equal. With the change it passes. |
| 2 | the other tests of the file; the diff adds one test and changes no line | All pass. |
| 3 | nine mutants: the expression again for `.gitignore`; the same for `CLAUDE.md`; each character read once more; a scan from the start; only LF; only CR; each white space; one line end only; no bound at the start | Each fails acceptance 1. The first four change the reads and not the text. The other five change the text too. |
| 4 | a script outside the repository, which takes the function from the candidate | 335,923 short and 100,000 longer texts: equal. One run of 40,000 LF inside a text: 1,006 ms with the expression, 0.01 ms with the scan. |
| 5 | `tests/surface/changelog-fragments.test.ts`; the diff read | It passes. The function reads the text through `length`, one `charAt` in the loop and the last `slice`; its two calls pass the text and read nothing. |

Guard sweep: `end > 0` loosened to `end > -9` and tightened to `end > 1`, and the character set `\r\n` changed in three ways (item 3). Each fails acceptance 1.

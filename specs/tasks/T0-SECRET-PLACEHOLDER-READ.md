---
id: T0-SECRET-PLACEHOLDER-READ
title: "secrets-guard reads a token that starts inside a placeholder match, in every entry of its pattern list"
status: merged
branch: T0-SECRET-PLACEHOLDER-READ
worktree: D:\wt\AIDLC\T0-SECRET-PLACEHOLDER-READ
allow_paths:
  - src/hooks/index.ts
  - tests/surface/secret-token-patterns.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SECRET-PLACEHOLDER-READ.md
  - specs/tasks/T0-SECRET-PLACEHOLDER-READ.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/secret-token-patterns.test.ts tests/surface/hooks.test.ts tests/surface/stdin-script.test.ts tests/surface/protect-git.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After a match that holds a placeholder word (`example`, `placeholder`, `xxxx`, `<your` or `${`), every entry of `SECRET_PATTERNS` (`src/hooks/index.ts`) shall be read on from the character after the start of the last placeholder word of that match (`lastPlaceholderStart`), as main reads only the two entries whose third tuple value is `true`, so that an entry denies a token of its own form that starts inside its placeholder match, with the reason that names the entry.
  - R2. The two forms of main's older GitHub entry, `ghp_` followed by 36 characters of `A-Za-z0-9` and `github_pat_` followed by 22 or more characters of `A-Za-z0-9_`, shall be two entries at the place of that entry, in that order, each named `GitHub token`, so that a placeholder match of one form hides no token of the other; with R1 on main's one entry the text of acceptance 3 (a), which main denies, would be allowed.
  - R3. Apart from R1 and R2 `secretsGuard` shall decide as on main, with the secret-file rule, every pattern, name and placeholder word, the order of the names and the deny at the first match that holds no placeholder word kept; so a text main denies is denied, and its reason is that of the first entry of the list that reads a token in the first text of the event that holds one, which is main's reason unless an earlier entry or text now reads a token main passed over.
  - R4. For each entry that can hold a placeholder word, which is every entry but `private key`, a text of one million characters of the unit acceptance 4 names for it shall be decided as allowed within 5 seconds, with the existing test that bounds the `sk-proj-` text left as it is.
  - R5. `docs/OPERATIONS.md`, Hooks section, the paragraph that begins `Which GitHub and OpenAI token forms` shall change in three statements and in nothing else. (a) Its sentence `The newer forms ... starts inside it.` also says that the `ghp_` form and the `github_pat_` form are two list entries, in that order, so that a placeholder of one does not hide a token of the other. (b) Its sentence `After a placeholder match of a newer form, ...` states the reading of R1 for every entry of the list and names card T0-SECRET-PLACEHOLDER-READ and issue 649. (c) Its sentence `The older entries read placeholders as before: a token that starts inside one of their placeholder matches is passed over.` is replaced by one that says the Anthropic, `sk-`, AWS, `ghp_`, `github_pat_`, Slack and inline-assignment entries passed such a token over before this card, and that a text which holds tokens of several entries can now get the reason of an earlier entry. This card changes no other paragraph of the file.
  - R6. `changelog.d/T0-SECRET-PLACEHOLDER-READ.md` shall state that `secrets-guard` denies a token that starts inside a placeholder match of its own pattern entry, or of the other GitHub form, where it allowed the text, and that no text it denied is allowed.
acceptance:
  - 1. `tests/surface/secret-token-patterns.test.ts`, 44 tests, one for each pair of a head and a token, so each shows its own failure. Heads, each a placeholder match of its entry on its own, are `sk-ant-`, `xxxx-` and 20 characters of `A-Za-z0-9`; `sk-`, `xxxx` and 30; `xoxb-`, `xxxx-` and 8; `github_pat_`, `xxxx` and 18. Tokens, one of each form the guard denies, with the name of its entry, are `sk-ant-` and 24 characters of `A-Za-z0-9`, `rk-ant-` and 24 (`Anthropic API key`); `sk-` and 32, `sk-proj-` and 40 of `A-Za-z0-9_-` (`OpenAI-style secret key`); `AKIA` and 16 of `0-9A-Z` (`AWS access key id`); `ghp_` and 36, `github_pat_` and 22, `gho_` and 36 (`GitHub token`); the header line of a PEM private key (`private key`); `xoxp-` and 12 (`Slack token`); the keyword `token`, `=` and 14 characters in double quotes (`inline credential assignment`). The head directly followed by the token is denied in the four positions of `assertDenied` with the reason of the token's entry. RED on main for the six pairs whose token is of the head's entry, which main allows (the Anthropic head with each Anthropic token, the `sk-` head with the `sk-` token, the `xoxb-` head with the Slack token, the `github_pat_` head with the `ghp_` and with the `github_pat_` token); the other 38 pass on main. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file, six tests, one for each text, each RED on main, where (a) to (e) are allowed and (f) gets `AWS access key id`. (a) `AKIA`, `XXXX`, 9 characters of `0-9A-Z` and the AWS token, whose first 20 characters are a placeholder match that ends inside the token's prefix, is denied with `AWS access key id`. (b) `ghp_`, `xxxx`, 29 characters and the `ghp_` token, and (c) `ghp_`, `xxxx`, 26 characters and the `github_pat_` token, are denied with `GitHub token`. (d) `github_pat_` directly followed by the `ghp_` token and `_xxxx`, where the token stands before the last placeholder word, is denied with `GitHub token`. (e) The keyword `password`, `=`, a double quote, twelve `x` and the inline token of item 1 are denied with `inline credential assignment`. (f) The AWS token, a space, the Anthropic head and the `sk-ant-` token are denied with `Anthropic API key`, the reason change R3 names. [R1] [R2] [R3] [dod arm 3]
  - 3. Same file, kept behaviour, passing on main too. (a) In a test of its own, `ghp_`, `xxxx`, 26 characters, `github_pat_`, the `ghp_` token and `_xxxx` are denied with `GitHub token`. (b) Allowed are each head of item 1 alone; the Anthropic head followed by `sk-ant-`, 20 characters and `xxxx`, a match that holds a placeholder word itself; `AKIA`, 9 characters of `0-9A-Z` and `EXAMPLE`; and an inline assignment whose quoted value starts with `${`. (c) For each of the nine entries that can hold a placeholder word, a placeholder match of the entry, a space and a token of that entry are denied with the entry's reason. (d) Each token of item 1 alone is denied with the reason of its entry. [R2] [R3] [dod arm 3]
  - 4. Same file, eight tests, one for each entry that can hold a placeholder word other than the `sk-proj-` entry, passing on main too. A text of 200000 characters of the entry's repeated unit is decided as allowed within 1 second, and then one of one million characters within 5 seconds; the first step makes a loosened reading fail within seconds instead of running for minutes. The units are `sk-ant-xxxx-`; `sk-`, `xxxx` and 28 characters; `AKIA`, `XXXX`, 9 characters and `AKI`; `ghp_`, `xxxx`, 29 characters and `ghp`; `github_pat_xxxx_`; `gho_`, `xxxx`, 30 characters and `gh`; `xoxb-xxxx-`; and the keyword `password`, `=`, a double quote, twelve `x`, the keyword and `=`. [R4] [dod arm 3]
  - 5. Of the existing lines of `tests/surface/secret-token-patterns.test.ts` only the test `acceptance 3: the entries main has keep its placeholder reading: a token inside one of their placeholder matches is allowed, as on main [R3]` (lines 115 to 118 at main 9085a64b) changes, since it pins the behaviour issue 649 reports. It is replaced at its place by two tests, one for each of its two texts, which assert that the text is denied with `Anthropic API key` and with `Slack token`; each is RED on main. `git diff origin/main...HEAD -U0 -- tests/surface/secret-token-patterns.test.ts`, pasted in the attempt evidence, shows no other removed or changed line, the existing one-million test included; `git diff origin/main...HEAD --stat -- tests/` lists that file alone, and the other test files of the DoD pass unchanged. [R1] [R3] [R4] [dod arm 3]
  - 6. Guard sweep in the attempt evidence, each change made alone, the test file run, the failing tests recorded, then restored. The reading of R1 removed (the plain `continue` of main) fails item 1 for five of its six RED pairs (all but the `github_pat_` head with the `ghp_` token), both tests of item 5, and item 2 (a), (b), (e) and (f). Main's one GitHub entry in place of the two fails item 2 (d) and item 3 (a). The first placeholder word in place of the last, and a read from the match start plus one, each fail the first step of item 4 for the Anthropic, `github_pat_` and Slack entries; these two are run with `--test-name-pattern` on the tests of item 4, since the existing one-million test does not end on them within 240 s (card T0-SECRET-TOKEN-PATTERNS). The `+ 1` after the word start changed to `+ 0` is recorded as equivalent, with the reason. [R1] [R2] [R4] [dod arm 3]
  - 7. `docs/OPERATIONS.md` holds the three statements of R5, and `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` shows that one paragraph alone; `changelog.d/T0-SECRET-PLACEHOLDER-READ.md` holds one line in the form of `changelog.d/README.md` that states R6 (both reviewer-verified against the diff). [R5] [R6] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`secretsGuard` passes over a match that holds a placeholder word with a plain `continue` (`src/hooks/index.ts:569-572`), so the entry's next search starts at the end of that match; only the two entries with the third tuple value `true` (`:529`, `:532`) set `lastIndex` back to just after the start of the last placeholder word (`:571`). A token of the entry's own form whose first characters lie inside the placeholder match is then never matched. That holds where the class of an open-ended repetition takes in the whole prefix (Anthropic `:525`, Slack `:534`, `github_pat_` `:531`), where the match ends inside the prefix (the `sk` before the hyphen of the older OpenAI form, `:526`) and where a fixed length ends inside it (`AKIA` `:530`, `ghp_` `:531`). The one GitHub entry (`:531`) also reads only one of its two forms at a given index."
  same_class: "The inline-assignment entry (`:535`) passes over a second assignment whose keyword stands inside the first quoted value. The private-key entry (`:533`) holds no placeholder word, so the reading never applies to it. Entries scan a text independently (`:565-567`), so a token of another entry's form is read by its own entry: the 38 pairs of acceptance 1 that pass on main. The two newer entries have the reading on main, and the tests `a new-form placeholder does not hide ...` of the test file pin it. `secretsGuard` has one caller, `decideGuard` (`:908`), which `runHook` calls for `dispatchHook`, `bin/aidlc-hook.js` and `aidlc hook` alike, so no entry needs a change of its own."
sweep: "Main at 9085a64b. Tests that read the guard's decisions: `tests/surface/secret-token-patterns.test.ts`, `tests/surface/hooks.test.ts` (`:151`, `:164`, `:179`, `:1207`), `tests/surface/stdin-script.test.ts:84`, `tests/surface/protect-git.test.ts` and `tests/surface/ps-guard-wire.test.ts`, which pins the `secrets-guard` table row (`:145`); all are in the DoD and only the first changes. The paragraph at `docs/OPERATIONS.md:413` is the only text that states the reading: the table row at `:404` and `README.md:84` name none, and `docs/ARCHITECTURE.md` does not mention placeholders or the pattern list. `git grep -n` in `tests/` for `reads on from`, `passed over`, `list entries of their own`, `Which GitHub and OpenAI` and `names the first pattern` finds no pin of that paragraph, and no file outside the test file names the replaced test (`docs/reliability/test-audit.json` included)."
forbid: [network, a real credential in a test or a document, removing a pattern]
non_goals:
  - "a text of an entry's own form that stands inside a placeholder match and holds a placeholder word itself, such as the Anthropic-form text of acceptance 3 (b): its match is a placeholder and the text is allowed, as on main"
  - "the placeholder words, a new token form and a pattern of another vendor: a near form such as `sk-live-` stays allowed, which the existing test `a near form that is none of the new prefixes is allowed` pins"
hygiene: "Issue 649, left by card T0-SECRET-TOKEN-PATTERNS (PR 648). Checked on main at 9085a64b on Windows with Node 22.23.1, with values built from parts and in the four positions: the six RED pairs of acceptance 1, the texts of 2 (a) to (e) and the two texts of acceptance 5 are allowed; the 38 other pairs and the rows of 3 (a), (c) and (d) are denied with the reasons named; 2 (f) gets `AWS access key id`; the rows of 3 (b) are allowed. A prototype of R1 and R2 on a copy of main (20 changed lines of `src/hooks/index.ts`) gave every result this card names: the six test files of the DoD failed only in the test acceptance 5 replaces; the units of acceptance 4 took 2 to 5 ms at 200000 characters and 12 to 23 ms at one million; under the two loosened readings of acceptance 6 the Anthropic, `github_pat_` and Slack units took 2.8 to 15.1 s at 200000 characters. Two runs before the first review, each written into the `## Attempt evidence` section of this card with the commit and the tool versions. First, a comparison of main with the candidate by a script kept outside the worktree that imports `secretsGuard` from a checkout of `origin/main` and from the worktree: over every ordered pair and triple of 20 segments, joined by nothing and, again, by single spaces, and every text of four segments joined by nothing whose first is a `ghp_` head, no text that main denies may be allowed; the segments are the four heads and eleven tokens of acceptance 1, the `ghp_` heads of 2 (b) and (c), the AWS head of 2 (a), the `github_pat_` prefix alone and `_xxxx`. On the prototype that set had 32800 texts, 26446 denied on main, none of them allowed, and both guards decided it in 235 ms; record these three counts for the candidate. Second, the test file on Linux: WSL Ubuntu 24.04 has Node 24.3.0 at `~/.nvm/versions/node/v24.3.0/bin/node` and git 2.43.0, which are not the CI versions, and the evidence says so. Build every test value from parts, as line 5 of the test file says, so no file holds a token-shaped literal; this card names each form by prefix, class and length for that reason."
doc_sync: none
---

# T0-SECRET-PLACEHOLDER-READ

## Deliverable
Issue 649. Every entry of the `secrets-guard` pattern list reads on after a placeholder match, and the `ghp_` and `github_pat_` forms become two entries. Against main a decision changes only from allow to deny, for a text in which an entry now reads a token that a placeholder match hid. No text main denies is allowed. The reason of a text main denies changes only when an earlier entry, or an earlier text of the event, now reads such a token.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/secret-token-patterns.test.ts tests/surface/hooks.test.ts tests/surface/stdin-script.test.ts tests/surface/protect-git.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
Every entry of the `secrets-guard` pattern list now reads on after a placeholder match. The `ghp_` form and the `github_pat_` form are two list entries.

### Why / Intent
Issue 649 reports that a token which starts inside a placeholder match was allowed. Only the two newer entries read on after such a match.

### How / Behaviour
After a match that holds a placeholder word, the entry searches again from just after the last placeholder word. The guard finds that word in the match itself, not in its lower case, so U+0130 cannot move the index. A decision changes only from allow to deny. A text that holds tokens of several entries can get the reason of an earlier entry.

### System impact
The change is in `secretsGuard` in `src/hooks/index.ts`. The hook dispatcher, `bin/aidlc-hook.js` and `aidlc hook` call it through `decideGuard`.

### Security
The guard denies more tokens than before. No text that main denies is allowed: a comparison over 71656 texts found none. Those texts include U+0130 and astral characters.

### Tests and review
The test file gains 94 tests and replaces one test with two; it now holds 108. RED at 161fd2ef on 14 tests. R3 decision 1 found an index error with U+0130; RED at 9be649c7 on 2 tests. Ten guard changes were swept; eight failed tests and two are equivalent.

### Risk
Low. Text that holds a real token after a placeholder is now refused, which is the intent. The scan of one million characters takes under 50 ms.

### Ownership
Card T0-SECRET-PLACEHOLDER-READ, issue 649, left by card T0-SECRET-TOKEN-PATTERNS.

### Docs
One paragraph of `docs/OPERATIONS.md` (Hooks section) changes in three statements. A changelog fragment records the change.

## Attempt evidence

Windows 11, Node 22.23.1, git 2.56.1.windows.1, base origin/main 38d5a9c8 (its `src/` equals 9085a64b). Attempt 1: RED commit 161fd2ef, GREEN commit a969e842, candidate c719da59. Attempt 2 (repair of R3 decision 1, finding F1): RED commit 9be649c7, repair commit 08143f57. The tables give the results at 08143f57 unless they name another commit.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | 44 `T0-SECRET-PLACEHOLDER-READ acceptance 1` tests, one per head and token pair, each through the four positions of `assertDenied`. At 161fd2ef on main sources the six pairs named `allowed on main` failed (expected `deny`, got no output) and the other 38 passed | pass |
| 2 | six `acceptance 2` tests, (a) to (f). At 161fd2ef (a) to (e) failed on `deny` (allowed) and (f) failed with actual `AWS access key id`, expected `Anthropic API key` | pass |
| 3 | `acceptance 3 (a)` test, 7 `acceptance 3 (b)` tests (4 heads alone, the Anthropic text with `xxxx`, AKIA with `EXAMPLE`, the `${` assignment), 9 `acceptance 3 (c)` tests, 11 `acceptance 3 (d)` tests; all 28 passed at 161fd2ef on main sources too | pass |
| 4 | 8 `acceptance 4` tests, 200000 characters within 1 s, then one million within 5 s; passed on main sources too. On the candidate each test took 7 to 40 ms for both steps; the existing `sk-proj-` one-million test is unchanged. F1 (g) and F1 (h) below bound two more texts the same way | pass |
| 5 | two `acceptance 5` tests at the place of the old test, each failed at 161fd2ef on `deny`. The `-U0` diff below removes lines 115 to 117 only and keeps line 118 (`});`) as the close of the second new test; `git diff origin/main...HEAD --stat -- tests/` lists this test file alone (215 insertions, 3 deletions) | pass |
| 6 | guard sweep tables below | pass |
| 7 | `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` shows one hunk, `@@ -413 +413 @@`, the paragraph `Which GitHub and OpenAI token forms`; `changelog.d/T0-SECRET-PLACEHOLDER-READ.md` holds one line, checked by `tests/surface/changelog-fragments.test.ts`. The repair changes neither: their statements hold for it | pass |
| 8 | `npm run typecheck` exit 0 at 08143f57; `npm run check:tree` runs in the DoD of the attempt record | pass |

The other DoD test files (`hooks`, `stdin-script`, `protect-git`, `ps-guard-wire`, `changelog-fragments`) are unchanged and at a969e842 gave 72 tests, 68 passed, 0 failed, 4 skipped (platform skips of T0-HOOK-CONFIG-CLOSED-3 on Windows). The card test file gives 108 tests, 108 passed at 08143f57.

R3 decision 1, finding F1 (U+0130 moves the index the scan resumes from). Reproduction, each case its own test, the character written as an escape:

| Test | main 38d5a9c8 | c719da59 | 08143f57 |
| --- | --- | --- | --- |
| F1 (a) the reviewer's text: a placeholder assignment with 40 U+0130 and `xxxx` in its value, a space, a second assignment of 14 characters | denied | allowed (RED) | denied |
| F1 (b) nested: the second assignment inside the first value, after 40 U+0130 and `xxxx` | allowed (the form of issue 649) | allowed (RED) | denied |

Main does not deny F1 (b): there the keyword stands inside a placeholder match, which main passes over, so it is a case of R1, not of R3.

Class members. A script over every code point from U+0080 to U+10FFFF (surrogates left out) found: `toLowerCase` changes the UTF-16 length of one code point, U+0130 (1 to 2 units); `toUpperCase` changes it for 102 code points, none of them astral, and the guard never upper-cases; U+0130 and U+212A are the non-ASCII code points whose lower case holds an ASCII letter, and neither letter (`i`, `k`) is in a placeholder word. Which entries can hold a non-ASCII character, checked class by class with the same flags: the classes of the Anthropic, `sk-`, `sk-proj-`, AWS, `ghp_`, `github_pat_`, `gh[ousr]_` and Slack entries take none; the private-key entry is a fixed ASCII text; the inline-assignment keyword, under flag `i` without `u`, takes none; its value class `[^'"\s]` takes 63341 BMP code points and both halves of every astral character. So the inline-assignment entry is the only entry where F1 applies. After the repair no case mapping is made, so no member of either list can move the index. An astral character is two UTF-16 units; the regular expressions have no `u` flag and `lastIndex` counts units, so the index stays one into the original text (F1 (d)).

Input forms and their tests:

| Form | Test |
| --- | --- |
| ASCII placeholder word | `acceptance 2 (e)`, `acceptance 3 (c)` inline-assignment row |
| mixed case word (`XxXx`) | F1 (e); AWS `XXXX` in `acceptance 2 (a)` |
| U+0130 before the word | F1 (a), F1 (b) |
| U+0130 after the word | F1 (c) |
| astral character before the word | F1 (d) |
| no placeholder word | F1 (f) |
| long run of U+0130, time bound | F1 (g) |
| one long match, its word at the start, time bound | F1 (h) |

The two newer entries that read on in main call the same function; the tests `a new-form placeholder does not hide ...` pin their reading and pass.

`git diff origin/main...HEAD -U0 -- tests/surface/secret-token-patterns.test.ts`, removed lines and hunk headers:

```
@@ -115,3 +115,6 @@ test('acceptance 3: a new-form placeholder does not hide a new-form token that s
-test('acceptance 3: the entries main has keep its placeholder reading: a token inside one of their placeholder matches is allowed, as on main [R3]', () => {
-  assertAllowed('sk-' + 'ant-xxxx-' + 'sk-' + 'ant-' + alnum(24));
-  assertAllowed('xo' + 'xb-xxxx-' + 'xo' + 'xp-' + alnum(12));
@@ -144,0 +148,209 @@ test('acceptance 3: a text with an AWS key id and then an sk-proj- key is denied
```

Guard sweep of attempt 1 (each change made alone on candidate a969e842 by a script outside the worktree, the test file run with a 240 s bound, the candidate copied back and compared byte for byte):

| Guard change | Run | Failing tests |
| --- | --- | --- |
| reading of R1 removed (the plain `continue` of main) | whole file | 12 of 100: `acceptance 1` for five RED pairs (all but the `github_pat_` head with the `ghp_` token), both `acceptance 5` tests, `acceptance 2` (a), (b), (e), (f), and the existing test `a new-form placeholder does not hide a new-form token that starts inside it` |
| main's one GitHub entry in place of the two | whole file | 2 of 100: `acceptance 2 (d)`, `acceptance 3 (a)` |
| first placeholder word in place of the last (`Math.min` of `indexOf`) | `--test-name-pattern "acceptance 4: repeated"` | 3 of 8: Anthropic (4206 ms), `github_pat_` (3540 ms), Slack (5922 ms) at 200000 characters |
| read from the match start plus one | `--test-name-pattern "acceptance 4: repeated"` | 3 of 8: Anthropic (2721 ms), `github_pat_` (1954 ms), Slack (3410 ms) at 200000 characters |
| `+ 1` after the word start changed to `+ 0` | whole file | none, 100 of 100 passed. equivalent: no pattern of the list starts with a placeholder word (`example`, `placeholder`, `xxxx`, `<your`, `${` against `sk`, `rk`, `AKIA`, `ghp_`, `github_pat_`, `gh`, `-----BEGIN`, `xox` and the inline keywords), so a search from the word start finds the same next match as a search one character later, and the word starts after the match start, so the search still moves on |

Guard sweep of attempt 2, on 08143f57, the same way. A run that can loop without end runs the named tests in one process (`node --test-name-pattern <pattern> <file>`, no runner child) under `timeout`; exit 124 is the bound reached. No `node` process of these runs was left.

| Guard change | Run | Failing tests |
| --- | --- | --- |
| reading of R1 removed | whole file | 16 of 108: the 12 of attempt 1 and F1 (b), (c), (d), (e) |
| main's one GitHub entry | whole file | 2 of 108: `acceptance 2 (d)`, `acceptance 3 (a)` |
| lower case put back (the function of c719da59) | whole file | 2 of 108: F1 (a), F1 (b) |
| lower case removed only, `lastIndexOf` of each word kept (the check the repair directive asks for) | `acceptance 2 (a)`, F1 (e), F1 (b), each alone, 30 s bound | `acceptance 2 (a)` and F1 (e) reach the bound (exit 124): an upper-case or mixed-case word is not found, the function returns -1 and the scan reads the same match again without end; F1 (b) passes. So removing the lower-casing alone does not repair the function |
| flag `i` dropped from the word search | `acceptance 2 (a)`, F1 (e), each alone, 30 s bound | both reach the bound (exit 124), for the same reason |
| flag `y` replaced by `g` (search forward from each index) | F1 (h), 240 s bound | F1 (h) fails: 200000 characters took 7241 ms. The `acceptance 4` tests and F1 (g) pass, since their words lie near the end of each match |
| first placeholder word in place of the last (loop from the start) | `acceptance 4: repeated`, F1 (g), F1 (h) | 3 of 10: Anthropic (4815 ms), `github_pat_` (3635 ms), Slack (7037 ms) at 200000 characters |
| read from the match start plus one | same pattern | 3 of 10: Anthropic (4798 ms), `github_pat_` (3251 ms), Slack (7030 ms) at 200000 characters |
| `+ 1` changed to `+ 0` | whole file | none, 108 of 108. equivalent, for the reason of attempt 1 |
| loop bound `i >= 0` changed to `i > 0` | whole file | none, 108 of 108. equivalent: every match starts with the prefix or keyword of its entry, and none of them starts with a placeholder word, so no word starts at index 0 of a match |

The word search and the placeholder test share one pattern (`PLACEHOLDER`, and `PLACEHOLDER_AT` built from its source), so a match that the test calls a placeholder always holds a word the search finds, and the function does not return -1 for it.

Hygiene runs:

| Run | Commit and tools | Result |
| --- | --- | --- |
| main versus candidate: a script outside the worktree imports `secretsGuard` from an extract of `src/` of origin/main 38d5a9c8 and from the worktree; ordered pairs and triples of the 20 segments joined by nothing and by single spaces, and four-segment texts joined by nothing whose first is a `ghp_` head, in the Bash `command` position | worktree at a969e842, Windows 11, Node 22.23.1 | 32800 texts, 26446 denied on main, 0 of them allowed on the candidate, 962 newly denied, 174 ms for both guards |
| the same set at the repair | worktree at 08143f57, same tools | 32800 texts, 26446 denied on main, 0 allowed on the candidate, 962 newly denied, 544 ms |
| the set with six segments more: an assignment keyword, `=` and a double quote followed by 40 U+0130 and `xxxx` with and without a closing quote, by `xxxx` and 40 U+0130, and by 20 astral characters (U+1F600) and `xxxx`; 12 U+0130; 6 astral characters | worktree at 08143f57, same tools | 26 segments, 71656 texts, 52162 denied on main, 0 allowed on the candidate, 2006 newly denied, 1046 ms. The same set against an extract of c719da59: 163 texts denied on main and allowed there, so the set detects F1 |
| the card test file on Linux | a969e842 read from the Windows worktree under WSL Ubuntu 24.04.2 (kernel 6.6.87.2), Node 24.3.0 at `~/.nvm/versions/node/v24.3.0/bin/node`, git 2.43.0; these are not the CI versions | 100 tests, 100 passed, exit 0, 1280 ms |
| the card test file on Linux at the repair | 08143f57, same WSL tools | 108 tests, 108 passed, exit 0, 7971 ms |

Budget: the diff is 24 added and 15 removed lines in `src/hooks/index.ts`, 1 line each in the docs and the changelog; the 215 added test lines are the tests the acceptance items and the R3 repair ask for.

# Faults that the worker's own checks missed

Reviews found each gap on two or more cards, after the worker's checks had passed.
Before RED, choose your inputs with this list.
Before the first review, compare the first column with your diff.
For an entry that fits, do the step. Record the command and its result.
For an entry that seems to fit but does not apply, record why.
Turn an input that shows a fault into a test. Then repair the code.
"Cards" counts the cards with the gap. "Source" names one of them, with its finding, in the project that wrote this list.

| Your diff | Try this | Right result | Cards | Source |
|---|---|---|---|---|
| reads commands, options, code, Markdown or JSON as text | Use the real parser, or name the forms you support and refuse the rest. Then try quotes, an escaped quote, a separator in quotes, and each short, joined, cut or two-line form | As in the real parser, or refused | 11 | T0-GIT-OFFLINE-DEFAULT F2 |
| changes a test after its first failing run | Compare the test with the commit of that run. For each input, case or assertion that is gone, put its fault back and run the tests | A test still fails for each one | 9 | T0-GH-ACCOUNT-HTTP F1 |
| states a rule in a doc or changelog, or the card asks for evidence | Read the card line by line. For each line, point at the words in your text or at the recorded output. Count each listed number again, and run each listed check again | No line is without words or output | 7 | T0-PR-SUMMARY-FENCES F2 |
| has a test that starts git or another program | Run the test file with `GIT_DIR` set to the path of a plain file. Run it again with a `HOME` whose `.gitconfig` git cannot parse. Do the same for each variable the program reads | The test still passes | 6 | T0-CARD-ID-COMMENT-BRANCH F4 |
| reads, trims or compares a value | Text: absent, empty, only a tab, a line that ends in CR LF. Number: absent, negative, too large. Time: a wrong type | Each one is treated as the card says for a missing or wrong value | 6 | T0-HOOK-LATE-CALL F2 |
| refuses, drops or reports something new | List inputs that are close to the refused ones but valid. Run the old and the new version on the list | Only the results that the card names differ | 5 | T0-GUARD-GIT-KNOWN F1 |
| has a limit, cuts text, or collects output or arguments | An input of 100,000 parts. One at the limit, one above it. A cut inside a record, a word and an emoji | No crash, and nothing is lost without a message | 5 | T0-GUARD-GIT-FIND-EVAL F2 |
| searches for a name or an id in text | A longer name that starts with it (`id_2` and `id_20`). The name inside other text | Only the exact name matches | 4 | T0-HOOK-LATE-CALL F1 |
| has a test that checks a message or a part of a file | In the code, change what the test does not read: the exit code, the severity, a line added after the checked one, the place in the file. Then restore it | The test fails | 4 | T0-GUARD-GIT-KNOWN F3 |
| adds a finding, an error or a field | Search for each early return before it, and for each command or form that prints the same thing. Give an input with a second error | It appears on each way | 4 | T0-FM-COMMENT-CUT-QUOTE F4 |

## Keep this list short
- Add an entry when a second card has the same gap and no automatic check can find it. Name both cards in the change.
- Remove an entry when an automatic check replaces it, or when it found nothing in 30 cards.
- Keep at most 10 entries. The entry with the fewest cards leaves first.

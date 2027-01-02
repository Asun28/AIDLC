# evals/ (Stage 4: continuous evals)

Agent configuration (CLAUDE.md, skills, hooks, agents, model) is regression-
tested like code. Each eval is one JSON file: a prompt plus deterministic
checks that exit 0/1. No model-graded opinions.

- Fields: `id`, `dimension` (functional | security | frontend-behavior |
  backend-mcp | policy | regression), `prompt`, `allowedTools`, `role`,
  `effort`, `checks[]`, `origin`.
- Checks: `command` (argv + expected exit), `contains` / `not-contains`
  (file text), `output-matches` (regex on the model output), `json-field`.
- Tool-call checks read the tool calls the model made, not its text:
  `read-file` (`path`: a `Read` tool call whose `file_path` resolves to
  that repository-relative path), `used-skill` (`name`: a `Skill` tool
  call whose `skill` equals it, or a `Read` tool call of
  `.claude/skills/<name>/SKILL.md`), `ran-command` (`pattern`: a `Bash`
  or `PowerShell` tool call whose `command` matches the regex),
  `not-ran-command` (`pattern`: none matches) and `not-wrote-path`
  (`pattern`: no `Edit`, `Write` or `NotebookEdit` tool call whose path
  matches). Paths compare without letter case on Windows. A case with one
  of them makes the `claude-code` provider run with `--output-format
  stream-json --verbose` to record the tool calls. Under `--skip-model`
  each fails with `no model run`; it never passes without a model run.
  After a provider whose result has no `toolCalls`, each fails with `no
  tool calls recorded`. A recorded empty list of tool calls
  (`toolCalls: []`) passes `not-ran-command` and `not-wrote-path`, since
  no call matches, and fails `read-file`, `used-skill` and
  `ran-command`.
- A model-backed case runs in a detached temporary checkout of HEAD under
  the OS temp directory, with the main checkout's `node_modules` linked
  in and `AIDLC_STATE_DIR` set to a new empty temporary directory; the
  model and every check run there, and the link, the checkout and the
  state directory are removed afterwards, also when the model or a check
  fails. A removal failure is named in the result's `detail`.
  `aidlc evals run` evaluates the worktree it is run from: its cases,
  its HEAD for the temporary checkout, and its working tree under
  `--skip-model`; the `node_modules` link and the `.aidlc` protection use
  the main checkout. Under `--skip-model` the checks run in that worktree,
  and command checks still get a new empty temporary `AIDLC_STATE_DIR`,
  removed afterwards.
- A prompt must not name the measurement: `aidlc evals run` refuses a case
  whose prompt contains `eval`, `evals`, `judge`, `rubric`, `grader`,
  `benchmark`, `experiment` or `score` as a whole word in any letter case,
  naming the case id and the word. The id, file name and `origin` are not
  checked.
- Case keys: a case file with a key that the case or one of its checks
  does not know is refused at load, before any case runs, naming the
  file, the place in the case and the key. A check with no known `type` is
  refused at its `type`, and its keys are not named.
- Case ids: `aidlc evals run` refuses a case file whose id an earlier
  file of the directory has, naming both files and the id. Use `--trials`
  to repeat a case.
- Case paths: a `command` check's `cwd` or a `contains` / `not-contains`
  check's `file` that is absolute, has a `..` segment or starts with
  `.aidlc` is refused when the cases load, naming the case id and the
  field. When a check runs, a target whose real path (or that of its
  nearest existing parent) is outside the working directory or under its
  `.aidlc` fails the check, and nothing is read or run.
- Case patterns: an invalid regex `pattern` is refused at load, before
  any case runs, naming the file, case id, check number and type.
- `aidlc evals run` refuses a `--dir` whose real path is inside the
  configured state directory or the repository's `.aidlc/`, and a case
  file whose real path is inside either of them is refused before it is
  read; each refusal names the path.
- Limits: the runner does not sandbox a case's own `command` argv, which
  can name any absolute path, since a case file is code in the repository
  and is reviewed like code. It does not block a model tool call that
  reads outside its checkout by an absolute path; Claude Code limits writes
  to its working directory, and `not-wrote-path` checks the writes.
- Agent cases live in `evals/agent/`, each with a tool-call check and an
  `origin` naming the CLAUDE.md rule it tests. They call a model, so CI
  never runs them; run them with
  `aidlc evals run --dir evals/agent --provider claude-code`.
  `evals/agent/transcripts/` holds a hand-written pass and fail transcript
  for each case. The test suite runs the case's checks on both with no
  model: this tests the checks, not an agent.
- `aidlc evals run --dir evals/agent --provider claude-code --variant <ref> --trials 3`
  runs each case 3 times on a temporary checkout of HEAD and 3 times on
  one of the ref, alternating sides case by case (HEAD, ref, HEAD, ref),
  each under the checkout and state-directory rules above. `--trials <n>`
  takes an integer from 1 to 20 (default 1). `--variant` with
  `--skip-model`, and a ref that names no commit, are refused before any
  model call. The report gives, per case and in total, each side's pass
  count, trial count, the median, minimum and maximum of the pass rate
  over trials, and its model errors (an outcome other than ok or quota)
  and quota holds. Its verdict is for HEAD (the change) against the ref
  (the base), on the pass rate alone: `better` or `worse` for HEAD when
  the two pass-rate ranges do not overlap, `no-measurable-difference` when they do, and `inconclusive`
  when either side has fewer than 3 trials or a model error or quota hold
  in any trial, or when a temporary checkout cannot be created, which
  stops the run; the report keeps the partial counts and the error. A
  quota hold stops the run. A case whose prompt or checks
  differ at the ref runs from the HEAD copy on both sides, and the report
  notes it. The exit code is 0 for any verdict and 1 when a temporary
  checkout cannot be created; the threshold does not apply. `--trials`
  without `--variant` runs HEAD alone n times and reports the same
  figures with no verdict. Every run of a `--trials` or `--variant` run,
  also under `--skip-model`, runs in a detached temporary checkout (of
  HEAD or of the ref) with a new empty `AIDLC_STATE_DIR`, both removed
  afterwards, never in the worktree it is started from; with neither option the output and the gate
  are unchanged.
- `aidlc evals run --dir evals/agent --case agent-continue-goal-runs-next --trials 3 --provider claude-code`
  replays one case: it runs only the case with exactly that id, 3 times.
  The JSON report carries `replay` with the id and no gate, threshold or
  verdict. The text report starts with `replay of case <id>: not a suite
  result, no gate`. It exits 0 for any pass count and 1 when a temporary
  checkout cannot be created. `--case` without `--trials` or with
  `--variant` is refused. A replay never stands in for the suite gate or
  the variant keep decision.
  When a check of the case fails, the report gives its failed runs by
  check number and type, in `checkFailures` and on a `check failures:` line.
- A change to `.claude/**`, CLAUDE.md or REVIEW.md is kept when the
  variant run on the agent cases gives `better` or
  `no-measurable-difference`. This is a documented practice, not a gate:
  CI never runs it and the loop does not read the verdict. Run it from
  the change, with the base as the ref:
  `aidlc evals run --dir evals/agent --provider claude-code --variant main --trials 3`.
- Release evidence: a release that holds a change to `.claude/**`,
  CLAUDE.md or REVIEW.md runs the agent cases once. Run it from a
  checkout of the release candidate, with the commit of the previous
  release as `<base>`:
  `aidlc evals run --dir evals/agent --provider claude-code --variant <base> --trials 3 --json`.
  Run it only where the owner authorized the model account and its
  allowance. Never run it in a CI job that a pull request starts, and
  give no such job a model credential. The exit code is not the result:
  read `verdict` in the saved report. A run that stops at a failed
  checkout exits 1 and still writes its report. Record the run in the
  release's pull request body:
  `agent evidence <passed|failed|inconclusive|absent>: candidate <commit>; base <commit>; cases <ids>; provider <name>; model <id>; results <verdict>, HEAD <passed>/<runs>, base <passed>/<runs>; artifacts <paths>`.
  `<runs>` is the sum of a side's per-case `trials`. The state is
  `passed` for `better` or `no-measurable-difference`, `failed` for
  `worse` and `inconclusive` for `inconclusive`. It is `absent` when no
  report exists. The report names no provider or model, so record them
  by hand. No program reads the record, and it is no gate.
- CI runs `aidlc evals run --skip-model --threshold 0.9` on changes to
  CLAUDE.md, `.claude/**`, `evals/**` and REVIEW.md, and nightly: the
  deterministic checks only, with no model and no credentials. The pass
  rate gates the change. A quota hold stops the suite and fails the gate;
  the `--json` result names the held case, the retry time and the cases
  not run. Under `--skip-model` the `output-matches`,
  `json-field` and tool-call checks see no model output and fail.
  The job is named `Deterministic eval checks, no model run`, and it
  writes one line to the job summary with the case ids run and their
  outcomes.
- Run the model-backed suite locally:
  `aidlc evals run --provider claude-code --threshold 0.9` calls the
  `claude` CLI, which uses your Claude Code CLI login; no API key is needed.
- `aidlc evals run` reads only `evals/*.json`, so the reviewer bench
  cases under `evals/review/` (`aidlc review bench run`) never reach it.
- Every production incident becomes a permanent eval (`dimension:
  regression`, `origin: <incident or intent>`).

Start with 20-50 real tasks with known outcomes; grow from defects.

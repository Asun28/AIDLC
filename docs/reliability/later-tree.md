# Later check TREE: CI failures on the original twenty test files after an R3 pass

Result: of the first 100 runs that hold the change of PR 750, no run is shown to be affected, and one failure cannot be assigned. The count is 0 at the lowest and 1 at the highest.

The mark is at most 1 affected run, and both bounds meet it. So the keep rule asks for no owner decision. This record changes no rule and no register row.

## 1. Method

- Read on 2027-01-01 from 11:06Z, at main commit `f08280f2`: 1182 card runs, all valid under the `CardRun` schema, the goal journals, git and GitHub.
- A run is one goal and card pair. It is a member when it started after the merge of PR 750 (2026-12-02T01:42:12Z) and a commit that R3 decided on has the merge commit `b1fe7ab8f` as an ancestor. Members are the first 100 by start time.
- The members were selected twice. The first list was written at 11:06:57Z, before any CI result was read, but after a listing of the run records that showed R3 outcomes and run states.
- So a separate script repeated the selection. It took only the goal and card ids, the start time and the commits sent to R3 from each record, and the ancestry from git. It wrote its list at 11:18:14Z, before the outcomes were joined.
- Both lists hold the same 100 runs in the same order, and the same 4 exclusions. All CI results were then read again and joined to the members, and every count stayed the same.
- The twenty files are those of the `check:tree` script at `b1fe7ab8f`, equal to the list in `specs/tasks/T0-TYPECHECK-TREE.md`. Files added later do not count.
- A run is affected when a test of one of the twenty files fails in CI on a commit that R3 passed before that failure. A run counts once. A pass by ruling is not an R3 pass.
- CI means every workflow run of a pull request on a commit that R3 reviewed: 308 workflow runs with 1014 jobs. None was rerun. A CI run is assigned by its commit, not by its branch name.

## 2. Counts

| Measure | Count | Evidence |
|---|---|---|
| Runs started, up to the start of T100 | 104 | `startedAt` of the run records; journal `CARD_DISPATCHED` |
| Members | 100 | the same, with `git merge-base --is-ancestor` on all 141 reviewed commits |
| Members that reached R3 | 100 | `review.invocations` of the run record; journal `REVIEW_DECIDED`. The member rule requires it |
| Members that reached CI | 99 | GitHub workflow runs and check runs by commit. T057 did not |
| Members that ended | 100 | 98 merged; T002 and T057 stopped for review |
| Unfinished members | 0 | each of the 86 goals is terminal |
| Members with a CI failure after an R3 pass | 3 | T002, T018, T063: section 3 |
| Affected members, lowest | 0 | the job logs of T002 and T063 |
| Affected members, highest | 1 | T018, if its missing log held a failure on one of the twenty files |
| Baseline | 8 of 215 | `docs/reliability/lesson-classes.md`, Class 1 in the CI record, rows 1 and 2 |

## 3. The three failures

Times are UTC. Each failure is on the commit that R3 had passed.

| Run | First R3 pass | CI failure | What failed | On the twenty |
|---|---|---|---|---|
| T002 | 12-02 08:26:51 | 12-02 08:46:05 | `tests/surface/cli-cwd-paths.test.ts`, one test | no |
| T018 | 12-05 07:20:38 | 12-05 07:57:27 | one job passed its time limit of 30 minutes and was cancelled | unknown |
| T063 | 12-06 13:03:59 | 12-06 13:12:42 | `tests/surface/removed-surface.test.ts`, one test | no |

- T002 and T063: the logs of two workflows, on Ubuntu and Windows, name the same single failing test. One of the two workflows has a typecheck step; that step ran the `check:tree` list with 0 failures.
- T018: GitHub holds no log and no step list for the cancelled job, so the test that ran at the limit is unknown. That job runs the whole suite, and so the twenty files too.
- T018, evidence for 0: on the same commit the other workflow ran the whole suite on Ubuntu and Windows and passed. A later commit with the same files passed both workflows. This does not show what the cancelled job did, so the highest count stays 1.

## 4. Members

The ids are anonymous and follow the start time. Start times are UTC, as month-day and time. A date holds until the next date in the row.

| Runs | Start times in order |
|---|---|
| T001 to T010 | 12-02 07:47:27, 07:56:41, 08:07:33, 08:09:48, 08:17:36, 08:18:39, 08:56:48, 09:02:04, 09:21:05, 09:59:38 |
| T011 to T020 | 12-02 10:02:40, 10:50:45, 11:05:35, 11:22:23, 20:32:47, 12-05 06:35:44, 06:35:51, 07:11:03, 07:11:11, 08:17:16 |
| T021 to T030 | 12-05 08:46:24, 09:06:56, 09:29:13, 09:48:18, 10:47:13, 11:56:29, 12:23:08, 13:04:16, 21:28:29, 21:38:09 |
| T031 to T040 | 12-05 22:08:04, 22:17:17, 22:38:28, 22:52:32, 22:52:38, 23:00:04, 12-06 01:47:26, 01:48:49, 01:49:10, 02:16:13 |
| T041 to T050 | 12-06 02:38:13, 02:38:31, 03:04:03, 04:01:30, 04:02:11, 04:28:08, 04:30:39, 04:34:18, 05:06:51, 05:20:17 |
| T051 to T060 | 12-06 06:12:50, 06:12:50, 06:13:08, 09:39:23, 10:15:53, 10:16:04, 11:04:08, 11:04:14, 11:31:18, 11:56:24 |
| T061 to T070 | 12-06 12:09:12, 12:23:59, 12:49:11, 13:08:52, 13:10:13, 13:42:35, 14:09:45, 14:09:53, 14:54:05, 14:59:41 |
| T071 to T080 | 12-06 14:59:57, 15:46:02, 15:49:09, 16:28:30, 17:39:33, 18:27:42, 18:27:56, 19:26:01, 19:44:58, 19:58:44 |
| T081 to T090 | 12-06 20:46:08, 21:47:26, 21:54:29, 21:54:32, 22:08:32, 22:27:42, 22:30:28, 22:30:32, 22:43:36, 22:59:41 |
| T091 to T100 | 12-06 23:42:10, 12-07 01:05:50, 01:15:21, 01:55:59, 07:07:13, 07:49:00, 07:59:37, 08:54:46, 09:21:52, 09:22:14 |

- 100 runs of 100 cards in 86 goals. All 141 reviewed commits hold the change. The journal alone gives the same 100 runs.
- Excluded: 4 runs that started before T100 and never reached R3, so they have no reviewed candidate. They started on 12-06 at 13:42:34 and 23:06:23, and on 12-07 at 00:21:56 and 09:21:34.
- Three of the 4 still hold the state `BUILD`, but all four goals are stopped, so none of them can join the cohort later.
- T057 has the card of a later run that merged. The CI of that later run is not counted for T057.

## 5. Second check and limits

- The journals name a failed or timed-out CI for the same three members and for no other. The check runs on GitHub, read by commit, show the same failures. Of the 141 reviewed commits, 101 had CI, and 2 are not on GitHub.
- CI on main after the merge is not part of the count. Each push workflow of the 98 merge commits passed. The macOS job, which may fail without effect, failed on 46 of them, each time on one test of `tests/scenarios/context-pack.test.ts`. That file is not one of the twenty, so this wider reading gives the same bounds.
- Missing input: the log of the cancelled job of T018. No other log of a failed job is missing.
- The counts do not prove that the chain caused the change from the baseline. They do not show how often the list stopped a fault before R3.
- The run records are local and not public. A reader of this repository can check the twenty files and the baseline, but cannot repeat the run counts.

---
id: T0-PROMPT-STUDY-RECORD
title: "docs/reliability/prompt-study.md records the first R3 decision of card runs by card cohort around four text changes, with intervals, confounders and what still blocks"
status: merged
branch: T0-PROMPT-STUDY-RECORD
worktree: D:\wt\AIDLC\T0-PROMPT-STUDY-RECORD
allow_paths:
  - docs/reliability/prompt-study.md
  - specs/tasks/T0-PROMPT-STUDY-RECORD.md
dod_command: npm run typecheck && node --test tests/surface/prose.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/reliability/prompt-study.md` shall open with a section `Method` that states (a) the main commit, (b) the read interval, (c) the count of run records read and (d) each boundary with its commit and committer time.
  - R2. Section `Method` shall define (a) the first R3 decision, (b) the period, (c) the addition time of a card, (d) a cohort, (e) both intervals, (f) the label, (g) a finding of that decision and (h) a prose finding.
  - R3. Section `Method` shall state the count of (a) run records that could not be read, (b) runs whose card has no addition time and (c) cards with more than one run.
  - R4. The record shall hold one table with one row per cohort, each giving (a) the runs, (b) the passes, (c) the pass share and (d) its 95% interval.
  - R5. Each row of that table shall also give (a) the passes and runs of T0, (b) those of T1, (c) the runs with a prose finding and (d) the findings per blocked run.
  - R6. For each boundary and each of the pass share and the prose share, the record shall state (a) the difference, (b) its interval and (c) its label.
  - R7. The record shall hold a section `Confounders` that gives, for the period, (a) the runs and passes per review policy hash, (b) the commits to `src/review/pre-review.ts` and (c) the count of cards with no `budget`.
  - R8. Section `Confounders` shall also give (a) the T0 share of each cohort, (b) the median `budget` of each cohort and (c) the `model` and `effort` lines of the implementer agent at the period start and at each change.
  - R9. A section `What remains` shall give, for the last cohort, (a) the blocked runs, (b) their findings per dimension, (c) those with no dimension, (d) each `class` on two or more findings and (e) the findings with no `class`.
  - R10. The record shall end with a section `What the counts support` that states (a) each difference labelled `differs`, (b) that the intervals are nominal, (c) that the cuts are exploratory and (d) that no row shows a cause.
  - R11. That last section shall also state (a) that a pass share cannot tell a better candidate from an easier pass, (b) that independent artifact checks measure candidate correctness and (c) that fixed labelled cases measure reviewer false blocks and misses.
acceptance:
  - 1. Doc text (reviewer-verified against the diff): section `Method` states R1 (a) to (d), defines R2 (a) to (h) as section Rules gives them, and states R3 (a) to (c). [R1] [R2] [R3]
  - 2. Doc text (reviewer-verified against the diff): the cohort table has five rows with R4 (a) to (d) and R5 (a) to (d), and each of the four boundaries has R6 (a) to (c) for both shares. [R4] [R5] [R6]
  - 3. Attempt evidence: the computing source, its command and output, the main commit, the read interval, the count of run records read, the SHA-256 of the sorted run identifiers and the run identifiers of the blocked runs of each cohort; each count and interval of the record equals that output. [R1] [R3] [R4] [R5] [R6] [R7] [R8] [R9]
  - 4. Doc text (reviewer-verified against the diff): sections `Confounders`, `What remains` and `What the counts support` hold R7 (a) to (c), R8 (a) to (c), R9 (a) to (e), R10 (a) to (d) and R11 (a) to (c). [R7] [R8] [R9] [R10] [R11]
  - 5. The diff touches only the files of `allow_paths` (reviewer-verified against the diff). [allow_paths]
  - 6. The DoD command exits 0 with no test line changed. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: false
sweep: "Main c7b7276d. Boundaries, each the squash commit on main with its committer time in UTC: T1-CARD-WRITER-LESSONS (98001cab) 2026-11-23T06:40:32Z; T0-CARD-CAP-150 (6ff11395) 2026-11-28T23:18:54Z; T0-CARD-WRITING-RULES (2d77f851) 2026-12-01T12:43:00Z; T0-PROMPT-QUALITY-BAR (d4e7f771) 2026-12-06T04:23:55Z. Stored records: an invocation carries `decision`, `outcome`, `requestedAt`, `candidateSha`, `policyHash` and, when set, `secondPass`, `ruled` and `baseSync`; a finding carries `stage`, `round`, `candidateSha`, `reason`, `reraised` and, when set, `class` (`src/core/types.ts`, `ReviewFinding`). Exploratory count by the coordinator, read 2026-12-08T20:56:14Z, input only: 752 run records, 542 runs of 541 cards; passes 130 of 247, 25 of 50, 54 of 88, 44 of 62 and 83 of 95; runs with a prose finding 19, 10, 1, 0 and 2; 601 findings on 206 blocked first decisions, 2 of them re-raises; no finding on a passing first decision. Form to follow: `docs/reliability/rule-retirement.md`."
forbid: [network, credentials]
non_goals:
  - "acting on a result: each change of a prompt, a rule or a card template is its own card"
  - "a controlled comparison, an experimental model call or a new review to add evidence"
  - "a claim that a change caused a difference"
  - "a script or a data file under the repository: the computing source is in the attempt evidence"
  - "a link from docs/OPERATIONS.md: intent/ambition-study.md names the record"
hygiene: "From intent/ambition-study.md, Decisions (owner, 2026-12-09). Registered after the two planners agreed (Claude and Codex, rounds 4 to 6). Read the state records of the main checkout (`AIDLC_STATE_DIR` unset, from the worktree they are under the main checkout's .aidlc/), read-only. Write the computing script outside the worktree, run the file and paste its source into the attempt evidence. Take every time from the local git history, never from gh (lesson of 2026-12-08, T0-SUNSET-RULES-RECORD). A doc statement is met only by text in the section its requirement names (lesson of 2026-12-08, T0-EFFORT-BASELINE). No changelog fragment: the card changes no behaviour. tdd false: a document."
---

# T0-PROMPT-STUDY-RECORD

From `intent/ambition-study.md`, Decisions (owner, 2026-12-09).

## Deliverable
One descriptive record shows how the first R3 decision differs between five card cohorts cut at four text changes, with nominal intervals, the confounders and the findings that still block.

## Rules
A run is one card-run record, named by its goal id and its card id.

1. Freeze. Take one main commit and one read interval: the times at which the read of the state records starts and ends. Use only the git history reachable from that commit.
2. First R3 decision. Of a run's invocations with `decision` 1 and outcome pass or block that are not `secondPass`, `ruled` or `baseSync`, the earliest by `requestedAt`. The period holds the runs whose first R3 decision is at or after 2026-11-02T00:00:00Z. A blocked run is a run whose first R3 decision is a block. The pass share of a cohort is its runs whose first R3 decision is a pass, over its runs.
3. Cohorts. The addition time of a card is the committer time of the earliest commit that added `specs/tasks/<id>.md` (`git log <main commit> --diff-filter=A --format=%cI --name-only -- specs/tasks/`). The four boundaries are the committer times of the squash commits of T1-CARD-WRITER-LESSONS, T0-CARD-CAP-150, T0-CARD-WRITING-RULES and T0-PROMPT-QUALITY-BAR. A cohort holds the runs whose card's addition time is at or after its lower boundary and before its upper boundary. The first cohort has no lower boundary and the last has no upper boundary, which gives five. A run whose card has no addition time is in no cohort. The cuts are exploratory: the planners chose them after a first look at the shares.
4. Interval of a share. The Wilson score interval at 95%, from unrounded proportions.
5. Difference at a boundary. Compare only the two cohorts next to the boundary. With `p`, `l` and `u` the share and its Wilson bounds of the cohort after (a) and the cohort before (b), the difference is `pa - pb`. Its interval runs from `(pa - pb) - sqrt((pa - la)^2 + (ub - pb)^2)` to `(pa - pb) + sqrt((ua - pa)^2 + (pb - lb)^2)`. Both intervals are nominal: unadjusted, for runs taken as independent, with no correction for the choice of the cuts or for a card with more than one run.
6. Label. `differs` when the interval of the difference does not hold 0, otherwise `not resolved`. Neither label shows the effect of a change.
7. Findings of the first R3 decision. A finding belongs to that decision when the formal stage raised or re-raised it with `round` 1 on the `candidateSha` of that decision. Count it once, with the reason of that raise or re-raise. Its file is `findingLocation` of that reason and its dimension is `findingDimension` of that reason (`src/core/review-policy.ts`). Its class is its `class` field. A prose finding has a file that ends in `.md` and is not under `specs/tasks/`. The prose share of a cohort is its runs with a prose finding, over its runs.
8. Confounders. The commits of R7 (b) are those reachable from the main commit and committed at or after 2026-11-02. The tier of a card is the first segment of its id. Its `budget` is read from its card file at the main commit. The implementer agent is `.claude/agents/implementer.md`. A change is a commit in the period that changes its `model` or `effort` line, given with its committer time. An alias in the `model` line fixes no model version, so the record gives the line as written.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prose.test.ts
```
- Expected exit code: 0
- Assertion: the typecheck and the prose test pass with no test line changed.

The DoD is a regression check only. No test reads `docs/reliability/prompt-study.md`. The R3 review verifies the record and its counts against the attempt evidence.

## PR summary

### What
The change adds `docs/reliability/prompt-study.md`. It counts the first R3 decision of 544 card runs in five card cohorts.

### Why / Intent
The owner asked for this record in `intent/ambition-study.md`, Decisions of 2026-12-09. A controlled comparison was not done: it is a non-goal of the card.

### How / Behaviour
A script outside the repository reads the run records and the local git history. Its source, command and output are in the card's Attempt evidence.

### System impact
The change adds one document. No code, command or stored state changes.
CLI/API/state compatibility: Not applicable: no command, option or record changes.
Performance and resource lifetime: Not applicable: no code runs.
Concurrency and locking: Not applicable: no code runs.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: The record holds card ids, goal ids, commit hashes and counts only.
Dependency changes: Not applicable: no package changes.

### Tests and review
No test reads the record. The R3 review checks each count against the attempt evidence.
Failure cases: Not applicable: a document.
Evidence and verification limits: The DoD passed on the worktree with Node on Windows. The full suite runs in CI.

### Risk
Low: the change adds one document.
Failure and detection: A wrong count shows as a mismatch with the script output in the card.
Rollback and state recovery: Revert the commit. No state remains.

### Ownership
Card T0-PROMPT-STUDY-RECORD, goal g-20261208211241-6cbcef.

### Docs
The change adds `docs/reliability/prompt-study.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | Section `Method` of the record, against the output below | stated |
| 2 | Tables `Cohorts` and `Differences at the boundaries`, against the output below | 5 rows, 4 boundaries x 2 shares |
| 3 | Source, command and output below | main 72422987, 755 records, sha256 and blocked run ids listed |
| 4 | Sections `Confounders`, `What remains`, `What the counts support` | stated |
| 5 | `git diff --name-only origin/main` | the two allow_paths files only |
| 6 | `npm run typecheck && node --test tests/surface/prose.test.ts` | exit 0, tests 21, pass 21, fail 0 |

Guard sweep: not applicable, the change adds no guard (a document, `tdd: false`).

Command, run in the main checkout `D:\Projects\AIDLC`:
`node <scratch>/study.ts D:/Projects/AIDLC D:/Projects/AIDLC/.aidlc 72422987`, exit 0.
Each cohort's "blocked" line gives the run identifiers of its blocked runs.

Source (`study.ts`):

```ts
// T0-PROMPT-STUDY-RECORD computation. Usage: node study.ts <repo> <stateDir> <mainCommit>
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const [repo, stateDir, main] = process.argv.slice(2) as [string, string, string];
const rp = await import(pathToFileURL(join(repo, 'src/core/review-policy.ts')).href);
const git = (...a: string[]) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const PERIOD = '2026-11-02T00:00:00Z', tP = Date.parse(PERIOD);
const BOUND_CARDS = ['T1-CARD-WRITER-LESSONS', 'T0-CARD-CAP-150', 'T0-CARD-WRITING-RULES', 'T0-PROMPT-QUALITY-BAR'];

const mainSha = git('rev-parse', main).trim();
const bounds = BOUND_CARDS.map((c) => {
  const [sha, t] = git('log', mainSha, '--format=%H %cI', '--fixed-strings', `--grep=feat: [${c}]`).trim().split('\n').at(-1)!.split(' ');
  return { card: c, sha: sha!, time: new Date(t!).toISOString(), ms: Date.parse(t!) };
});

// addition times
const added = new Map<string, number>();
let cur = 0;
for (const line of git('log', mainSha, '--diff-filter=A', '--format=%cI', '--name-only', '--', 'specs/tasks/').split('\n')) {
  if (/^\d{4}-/.test(line)) cur = Date.parse(line);
  else { const m = /^specs\/tasks\/(.+)\.md$/.exec(line.trim()); if (m) { const p = added.get(m[1]!); if (p === undefined || cur < p) added.set(m[1]!, cur); } }
}

// read records
const readStart = new Date().toISOString();
const files: string[] = [];
for (const g of readdirSync(join(stateDir, 'cards'))) {
  const d = join(stateDir, 'cards', g);
  try { for (const f of readdirSync(d)) if (f.endsWith('.json')) files.push(join(d, f)); } catch { /* not a dir */ }
}
const recs: any[] = []; let unreadable = 0;
for (const f of files) { try { recs.push(JSON.parse(readFileSync(f, 'utf8'))); } catch { unreadable++; } }
const readEnd = new Date().toISOString();

type Run = { id: string; card: string; pass: boolean; inv: any; findings: { reason: string; file?: string; dim?: string; cls?: string }[]; policy: string; cohort: number };
const runs: Run[] = [];
for (const r of recs) {
  const inv = (r.review?.invocations ?? []).filter((i: any) => i.decision === 1 && (i.outcome === 'pass' || i.outcome === 'block') && !i.secondPass && !i.ruled && !i.baseSync)
    .sort((a: any, b: any) => Date.parse(a.requestedAt) - Date.parse(b.requestedAt))[0];
  if (!inv || Date.parse(inv.requestedAt) < tP) continue;
  const fs: Run['findings'] = [];
  for (const f of r.findings ?? []) {
    const raises = [{ stage: f.stage, round: f.round, candidateSha: f.candidateSha, reason: f.reason }, ...(f.reraised ?? [])];
    const hit = raises.find((x: any) => x.stage === 'formal' && x.round === 1 && x.candidateSha === inv.candidateSha);
    if (hit) fs.push({ reason: hit.reason, file: rp.findingLocation(hit.reason), dim: rp.findingDimension(hit.reason), cls: f.class });
  }
  const t = added.get(r.cardId);
  const cohort = t === undefined ? -1 : bounds.filter((b) => t >= b.ms).length;
  runs.push({ id: `${r.goalId}/${r.cardId}`, card: r.cardId, pass: inv.outcome === 'pass', inv, findings: fs, policy: inv.policyHash ?? '(none)', cohort });
}
const isProse = (f: Run['findings'][number]) => !!f.file && f.file.endsWith('.md') && !f.file.startsWith('specs/tasks/');

const wilson = (k: number, n: number) => { const z = 1.959963984540054, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d; return { p, l: c - h, u: c + h }; };
const pct = (x: number) => (100 * x).toFixed(1);
const ids = runs.map((r) => r.id).sort();
const perCard = new Map<string, number>(); for (const r of runs) perCard.set(r.card, (perCard.get(r.card) ?? 0) + 1);

console.log(`main ${mainSha}\nread ${readStart} .. ${readEnd}\nrecords ${files.length} unreadable ${unreadable}`);
console.log(`period runs ${runs.length}, no addition time ${runs.filter((r) => r.cohort < 0).length}, cards with >1 run ${[...perCard.values()].filter((n) => n > 1).length}`);
console.log(`sha256(sorted run ids) ${createHash('sha256').update(ids.join('\n')).digest('hex')}`);
for (const b of bounds) console.log(`boundary ${b.card} ${b.sha.slice(0, 8)} ${b.time}`);

const budget = (card: string) => { try { const m = /^budget:\s*(\d+)/m.exec(git('show', `${mainSha}:specs/tasks/${card}.md`)); return m ? Number(m[1]) : undefined; } catch { return undefined; } };
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), n = s.length; return n === 0 ? NaN : n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2; };
const stats: { pass: ReturnType<typeof wilson>; prose: ReturnType<typeof wilson> }[] = [];
console.log('\ncohort | runs | passes | pass% [95%] | T0 p/n | T1 p/n | prose runs | prose% [95%] | findings/blocked | T0 share | median budget | no budget');
for (let c = 0; c < 5; c++) {
  const rs = runs.filter((r) => r.cohort === c), n = rs.length, k = rs.filter((r) => r.pass).length;
  const t0 = rs.filter((r) => r.card.startsWith('T0-')), t1 = rs.filter((r) => r.card.startsWith('T1-'));
  const pr = rs.filter((r) => r.findings.some(isProse)).length, bl = rs.filter((r) => !r.pass);
  const w = wilson(k, n), wp = wilson(pr, n); stats.push({ pass: w, prose: wp });
  const buds = rs.map((r) => budget(r.card)); const bv = buds.filter((x): x is number => x !== undefined);
  const nf = bl.reduce((s, r) => s + r.findings.length, 0);
  console.log(`C${c + 1} | ${n} | ${k} | ${pct(w.p)} [${pct(w.l)}, ${pct(w.u)}] | ${t0.filter((r) => r.pass).length}/${t0.length} | ${t1.filter((r) => r.pass).length}/${t1.length} | ${pr} | ${pct(wp.p)} [${pct(wp.l)}, ${pct(wp.u)}] | ${(nf / bl.length).toFixed(2)} (${nf}/${bl.length}) | ${pct(t0.length / n)} | ${median(bv)} | ${buds.length - bv.length}`);
  console.log(`  blocked C${c + 1}: ${bl.map((r) => r.id).sort().join(' ')}`);
}
console.log('\nboundary | share | diff [95%] | label');
const diff = (a: ReturnType<typeof wilson>, b: ReturnType<typeof wilson>) => { const d = a.p - b.p, lo = d - Math.sqrt((a.p - a.l) ** 2 + (b.u - b.p) ** 2), hi = d + Math.sqrt((a.u - a.p) ** 2 + (b.p - b.l) ** 2); return `${pct(d)} [${pct(lo)}, ${pct(hi)}] | ${lo > 0 || hi < 0 ? 'differs' : 'not resolved'}`; };
bounds.forEach((b, i) => { console.log(`${b.card} | pass | ${diff(stats[i + 1]!.pass, stats[i]!.pass)}`); console.log(`${b.card} | prose | ${diff(stats[i + 1]!.prose, stats[i]!.prose)}`); });

console.log('\nConfounders');
const pol = new Map<string, { n: number; k: number }>(); for (const r of runs) { const e = pol.get(r.policy) ?? { n: 0, k: 0 }; e.n++; if (r.pass) e.k++; pol.set(r.policy, e); }
for (const [h, e] of pol) console.log(`policy ${h === '(none)' ? h : h.slice(0, 12)}: runs ${e.n} passes ${e.k}`);
console.log(`pre-review.ts commits since period: ${git('log', mainSha, `--since=${PERIOD}`, '--format=%h %cI', '--', 'src/review/pre-review.ts').trim().split('\n').filter(Boolean).join('; ') || 'none'}`);
const noBudget = [...perCard.keys()].filter((c) => budget(c) === undefined).length;
console.log(`period cards with no budget: ${noBudget} of ${perCard.size}`);
const impl = '.claude/agents/implementer.md';
const lines = (rev: string) => { try { const t = git('show', `${rev}:${impl}`); return [/^model:.*$/m.exec(t)?.[0] ?? '(no model line)', /^effort:.*$/m.exec(t)?.[0] ?? '(no effort line)'].join(', '); } catch { return '(file absent)'; } };
const startRev = git('rev-list', '-1', `--before=${PERIOD}`, mainSha).trim();
console.log(`implementer at period start (${startRev.slice(0, 8)}): ${lines(startRev)}`);
let prev = lines(startRev);
for (const l of git('log', mainSha, '--reverse', `--since=${PERIOD}`, '--format=%H %cI', '--', impl).trim().split('\n').filter(Boolean)) {
  const [sha, t] = l.split(' '); const now = lines(sha!);
  if (now !== prev) console.log(`implementer change ${sha!.slice(0, 8)} ${new Date(t!).toISOString()}: ${now}`);
  prev = now;
}

console.log('\nWhat remains (last cohort)');
const last = runs.filter((r) => r.cohort === 4 && !r.pass), lf = last.flatMap((r) => r.findings);
console.log(`blocked runs ${last.length}: ${last.map((r) => r.id).join(' ')}`);
const byDim = new Map<string, number>(); for (const f of lf) if (f.dim !== undefined) byDim.set(f.dim, (byDim.get(f.dim) ?? 0) + 1);
console.log(`findings ${lf.length}; per dimension: ${[...byDim].sort((a, b) => Number(a[0]) - Number(b[0])).map(([d, n]) => `${d}:${n}`).join(' ')}; no dimension ${lf.filter((f) => f.dim === undefined).length}`);
const byCls = new Map<string, number>(); for (const f of lf) if (f.cls) byCls.set(f.cls, (byCls.get(f.cls) ?? 0) + 1);
console.log(`classes on >=2: ${[...byCls].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c}:${n}`).join(' ') || 'none'}; no class ${lf.filter((f) => !f.cls).length}`);
console.log(`\nall findings ${runs.reduce((s, r) => s + r.findings.length, 0)} on ${runs.filter((r) => !r.pass).length} blocked; findings on passing first decisions ${runs.filter((r) => r.pass).reduce((s, r) => s + r.findings.length, 0)}`);
```

Output:

```text
main 72422987c025384a260bac7952505c662d685d03
read 2026-12-08T21:14:58.033Z .. 2026-12-08T21:14:58.447Z
records 755 unreadable 0
period runs 544, no addition time 0, cards with >1 run 1
sha256(sorted run ids) 2c5cee2ead0af3e8995286588e0629a7e9ac4cde3a4bbf085c1b9fdc99b3b70d
boundary T1-CARD-WRITER-LESSONS 98001cab 2026-11-23T06:40:32.000Z
boundary T0-CARD-CAP-150 6ff11395 2026-11-28T23:18:54.000Z
boundary T0-CARD-WRITING-RULES 2d77f851 2026-12-01T12:43:00.000Z
boundary T0-PROMPT-QUALITY-BAR d4e7f771 2026-12-06T04:23:55.000Z

cohort | runs | passes | pass% [95%] | T0 p/n | T1 p/n | prose runs | prose% [95%] | findings/blocked | T0 share | median budget | no budget
C1 | 247 | 130 | 52.6 [46.4, 58.8] | 91/145 | 39/102 | 19 | 7.7 [5.0, 11.7] | 3.37 (394/117) | 58.7 | 250 | 0
  blocked C1: g-20261023072913-94f64f/T1-REVIEW-BENCH-2 g-20261023072913-94f64f/T1-REVIEW-BENCH-EXPORT g-20261104204311-d59d18/T0-SHIP-THROW-SLOT g-20261104211601-cd026e/T1-INIT-BASE-CI g-20261104211601-cd026e/T1-INIT-HOOK-PATH g-20261104215322-b50be7/T1-VERIFY-MUTANT-GEN-2 g-20261104215322-b50be7/T1-VERIFY-MUTANT-GEN-3 g-20261104222914-91327d/T0-REVIEW-RELEASE g-20261106045034-cc1c92/T1-REVIEW-BENCH-EXPORT-2 g-20261106075741-8e7334/T1-VERIFY-MUTANTS g-20261106075741-8e7334/T1-VERIFY-MUTANTS-2 g-20261106075741-8e7334/T1-VERIFY-MUTANTS-PROMPT g-20261106093956-436335/T0-CLAUDE-MD-TRIM g-20261106103457-852897/T0-REVIEW-CANDIDATE-PINS g-20261106212752-37c2ac/T0-REVIEW-IMPACT-BAR g-20261107011826-781c35/T0-CLOSE-CLEANUP g-20261107011826-781c35/T0-CLOSE-CLEANUP-2 g-20261107020406-150740/T0-SIDE-WRITE-FAULTS g-20261107043610-54c1d9/T0-CANDIDATE-WITHDRAW g-20261107060116-b5fb7a/T0-CARD-SHORT g-20261107061823-2586c6/T0-CLOSE-EVIDENCE-CHECK g-20261107061914-d4ca11/T0-INTAKE-TARGET g-20261107065129-555fc3/T1-LESSON-MATCH g-20261107065129-555fc3/T1-R3-SECOND-PASS g-20261107074017-63a6a9/T0-WORKTREE-RECLAIM g-20261107093616-f62edf/T0-NARRATION-QUOTE g-20261107095106-c08940/T1-BENCH-TRIALS g-20261107095106-c08940/T1-BENCH-TRIALS-2 g-20261107095106-c08940/T1-EVAL-TRANSCRIPT g-20261107095106-c08940/T1-EVAL-TRANSCRIPT-2 g-20261107095106-c08940/T1-EVAL-VARIANT g-20261107095106-c08940/T1-FINDING-REPRO g-20261109100741-7f55f2/T1-BOUND-STATS g-20261109102435-0217aa/T0-CARD-TERMINAL-GOAL g-20261109191838-133231/T1-BOARD-WATCH g-20261109193021-164f53/T0-CARD-SIZE g-20261109202722-e00509/T0-CARD-LEASE-HEARTBEAT g-20261110040130-9f38f7/T0-PREPARE-WORKTREE g-20261110040130-9f38f7/T0-PREPARE-WORKTREE-2 g-20261110042335-f69024/T0-SCAN-SETUP-STEP g-20261110081857-67a4dc/T1-OUTCOME-GITHUB g-20261110081857-67a4dc/T1-OUTCOME-GITHUB-2 g-20261110081857-67a4dc/T1-OUTCOME-HISTORY g-20261110081857-67a4dc/T1-OUTCOME-INGEST g-20261110081857-67a4dc/T1-OUTCOME-USAGE g-20261110081857-67a4dc/T1-OUTCOME-USAGE-2 g-20261110225505-5d218d/T0-SCAN-SETUP-STEP-2 g-20261111015137-446b96/T0-AUDIT-FIXES g-20261111062828-cb47de/T0-CLI-CWD-FILE-ARGS g-20261111064242-843f21/T0-TEST-TEMP-CLEANUP g-20261111073728-3443ce/T0-STAGING-LEASE-RELEASE g-20261111073839-0b0f9d/T0-JOURNAL-APPEND-LOCK g-20261111084406-f68b73/T0-INCIDENT-INTENT-LEDGER g-20261111225813-6e22d6/T0-CI-PERMISSIONS g-20261111225838-9fdc22/T0-EXEC-TEST-LOAD g-20261112034634-24880e/T0-TEST-TEMP-SWEEP g-20261113025816-440b16/T1-REVIEW-RULE g-20261113025816-440b16/T1-REVIEW-RULE-2 g-20261113025816-440b16/T1-REVIEW-RULE-GOAL-2 g-20261113025816-440b16/T1-REVIEW-RULE-SHIP g-20261113100349-503bb9/T0-DOCTOR-STRAY-PROCESSES-2 g-20261113185946-680930/T0-BENCH-DRAFTS-IGNORE g-20261113215928-e57db5/T1-OUTCOME-ADJUDICATE g-20261113215928-e57db5/T1-OUTCOME-LABELS-2 g-20261113215928-e57db5/T1-OUTCOME-REPLAY-2 g-20261115104816-5f13c9/T1-ARMS-REPORT g-20261115104816-5f13c9/T1-BENCH-ROUNDS g-20261115104816-5f13c9/T1-FINDING-IDENTITY g-20261115104816-5f13c9/T1-REPLAY-CLEAN g-20261115104816-5f13c9/T1-REVIEW-FOLLOWUP-ISSUE g-20261115104816-5f13c9/T1-REVIEW-SEVERITY-2 g-20261115104945-066f06/T0-CI-STEP-NAMED g-20261115105933-77ed2a/T0-R3-POOL-WAIT g-20261116225337-4c5ef2/T1-DOD-GATE-FIXTURES g-20261117014757-b5f9af/T1-CHANGELOG-FRAGMENTS g-20261117014957-7b2a8b/T0-SHIP-SAGA-LEG g-20261117020126-c6d7ce/T0-DOD-SCAFFOLD-SHELL g-20261117033629-6602f0/T0-DEAD-PID-TESTS g-20261117035854-7fa545/T0-ENV-CASE g-20261117042001-dbdfb7/T0-STRAY-LISTING-LOAD g-20261117122219-9e5a9e/T0-STORE-READ-ENOENT g-20261118075533-e3c60b/T0-STORE-LIST-ENOENT g-20261118090038-9544d2/T0-ADOPT-EXTERNAL-MERGE g-20261118090038-9544d2/T0-ADOPT-EXTERNAL-MERGE-2 g-20261119001220-37ba38/T0-FOREIGN-DISPATCH-NO-WRITE-2 g-20261119001738-590bf1/T1-BENCH-FORMAL-COMMAND g-20261119001738-590bf1/T1-PANEL-ARMS-REPORT g-20261119094833-503fda/T1-TEST-AUDIT-LIST g-20261119094833-503fda/T1-TEST-AUDIT-LIST-2 g-20261119094833-503fda/T1-TEST-CLI-INPROC g-20261119094833-503fda/T1-TEST-CLI-INPROC-2 g-20261119094833-503fda/T1-TEST-INPROC-A-2 g-20261119094833-503fda/T1-TEST-INPROC-B-2 g-20261119094901-665f7c/T0-TAKEOVER-DONE-GOAL g-20261120075912-cd54e0/T0-CLI-LIMIT-HOLD g-20261120095648-9d38c5/T0-CLI-LIMIT-RESET g-20261120225147-65ce6e/T1-TEST-INPROC-REST g-20261121014625-b80fdf/T0-TAKEOVER-DONE-RACE g-20261122004857-e1df8b/T1-CARD-AMEND g-20261122004857-e1df8b/T1-CARD-CONTRACT g-20261122004857-e1df8b/T1-CARD-CONTRACT-2 g-20261122004857-e1df8b/T1-CONTINUE-CI g-20261122004857-e1df8b/T1-CONTINUE-COMMAND g-20261122004857-e1df8b/T1-CONTINUE-GOAL g-20261122004857-e1df8b/T1-CONTINUE-REVIEW g-20261122004857-e1df8b/T1-CONTINUE-REVIEW-2 g-20261122101415-ccc3c3/T0-CONTRACT-GATE g-20261122203400-dd91e3/T0-CONTRACT-GATE-2 g-20261122224455-a895cb/T0-VERIFY-SYNC-CMD g-20261123000304-314ee6/T0-AMEND-CONTINUE-TEST g-20261123001531-36c439/T0-CARD-PHASE-DOC g-20261123004949-8953c6/T0-PR-SUMMARY g-20261124192405-e27ab0/T1-GIT-MIN-VERSION g-20261206023751-36681f/T1-OUTCOME-HISTORY g-20261206042721-0ee688/T1-INIT-HOOK-LOCAL g-20261207070643-27dfdb/T1-SHIP-SCAN g-20261207085403-450191/T1-SHIP-PUBLISH
C2 | 50 | 25 | 50.0 [36.6, 63.4] | 23/45 | 2/5 | 10 | 20.0 [11.2, 33.0] | 3.36 (84/25) | 90.0 | 165 | 0
  blocked C2: g-20261123090044-3aa462/T0-VERIFY-SKILL-REFS g-20261123100508-50a5a4/T0-PREPARE-START-CMD g-20261123104327-35cdb9/T0-PR-SUMMARY-REUSED g-20261123104444-889a3b/T0-RETAIN-STALE-CANDIDATE g-20261123105430-4fb518/T0-INIT-CLI-PATH g-20261123110401-ee27ac/T0-ADVISORY-WITHDRAW g-20261123112344-7b34e2/T0-DOD-VENV g-20261124092245-0787a2/T0-LAYER-ORDER-TEST g-20261124115505-87554d/T0-UI-VERIFY-SKILL g-20261124185942-1f202e/T0-SMALL-ISSUES-463-428-ZOD g-20261124190213-934e93/T1-ARMS-REPORT-2 g-20261125083440-1e43ca/T1-GOAL-UPDATE g-20261125212336-aca664/T1-GOAL-OWED g-20261126024914-66c2c4/T0-HOOK-FAIL-CLOSED g-20261126093702-bc48fc/T0-HOOK-LOAD-FAIL-CLOSED g-20261126094113-d949b7/T0-PROTECT-GIT g-20261126094430-0bf5ac/T0-CARD-STATE-OWED g-20261126181641-7fed46/T0-SHIP-FAILURE-TEXT g-20261126220154-622f5b/T0-CARD-STATE-STORED g-20261126223648-5f8c3d/T0-README-PLAIN g-20261126224132-960bee/T0-STOP-JOURNAL g-20261126224233-d7c717/T0-REVIEW-DIFF-DELETE g-20261127005504-2e3191/T0-CLAUDE-MD-DUPES g-20261127012029-3698d9/T0-BOARD-SUPERSEDED g-20261128070916-410c62/T0-LESSON-ACTIVE-VIEW
C3 | 88 | 54 | 61.4 [50.9, 70.9] | 49/72 | 5/16 | 1 | 1.1 [0.2, 6.2] | 1.94 (66/34) | 81.8 | 140 | 0
  blocked C3: g-20261129020653-f15db2/T0-HOOK-ENTRY-FAIL-CLOSED g-20261129065022-7f0027/T0-HOOK-STDIN-EOF g-20261129070432-df9395/T0-SECRET-TOKEN-PATTERNS g-20261129071206-f6599e/T0-CONTINUE-ACT-CHECKS g-20261129072443-0073f4/T0-REPLACES-LINK g-20261129074844-395cb3/T0-CLOSE-LEFTOVER-DIR g-20261129074901-270f74/T0-SHIP-AUTH-EXIT-CODE g-20261129091016-a4b51b/T1-WEB-CACHE g-20261129091016-a4b51b/T1-WEB-CARD-SKILLS g-20261129091016-a4b51b/T1-WEB-DEVTOOLS-ALLOW-URL g-20261129091016-a4b51b/T1-WEB-DEVTOOLS-CHECKS g-20261129091016-a4b51b/T1-WEB-DEVTOOLS-CLI g-20261129091016-a4b51b/T1-WEB-DEVTOOLS-GUARD g-20261129091016-a4b51b/T1-WEB-DEVTOOLS-RUN g-20261129091016-a4b51b/T1-WEB-DEVTOOLS-START g-20261129091016-a4b51b/T1-WEB-DEVTOOLS-STOP g-20261129091016-a4b51b/T1-WEB-GUIDANCE-CMD g-20261129091016-a4b51b/T1-WEB-VERSION g-20261129104746-370491/T0-SECRET-PLACEHOLDER-READ g-20261129105357-59664d/T0-RECLAIM-LEFTOVER-DIR g-20261129113933-ee67ee/T0-RECLAIM-ROOT-FOLDERS g-20261129115353-95efe8/T0-HOOK-EXIT-AFTER-LOOKUP g-20261130095020-4738f1/T0-NOTEBOOK-EDIT-GUARDS g-20261130095818-90e701/T0-ADOPT-MERGE-STOPPED-GOAL g-20261130203936-ffa65d/T0-CWD-REFUSAL-TEXT g-20261201043823-7e6276/T0-LOCK-REFUSAL-FAST g-20261201044000-284d79/T0-HOOK-GIT-ONCE g-20261201090059-3a7923/T0-REVIEW-POOL-LIMIT g-20261201093012-95e380/T0-CHILDENV-BENCHENV g-20261201122741-0421df/T0-CARDS-IMPACT-CORE g-20261201130020-e2d953/T0-CARDS-VALIDATE-WORKTREE g-20261201202610-83deff/T0-REVIEW-R3-AREAS g-20261201212828-d4382c/T0-CARDS-IMPACT-CLI g-20261202075626-d65592/T0-CARD-DRIFT-REPORT
C4 | 62 | 44 | 71.0 [58.7, 80.8] | 38/48 | 6/14 | 0 | 0.0 [0.0, 5.8] | 1.83 (33/18) | 77.4 | 110 | 0
  blocked C4: g-20261201141859-88c6a6/T0-CHILDENV-HOOK-REST-2 g-20261201150011-20a1a0/T0-CONTEXT-PACK-ONE-PROCESS g-20261201224116-eb2dea/T0-TYPES-ENUM-ONCE-2 g-20261202104959-63f360/T0-LEDGER-OPEN-SETS-GUARD g-20261205053424-58ed4d/T1-ORCH-AGREE g-20261205053424-58ed4d/T1-ORCH-AGREE-2 g-20261205053424-58ed4d/T1-ORCH-CLAIM-CLI g-20261205053424-58ed4d/T1-ORCH-CLI g-20261205053424-58ed4d/T1-ORCH-LANES g-20261205053424-58ed4d/T1-ORCH-LEDGER g-20261205053424-58ed4d/T1-ORCH-LEDGER-LIFE g-20261205053424-58ed4d/T1-ORCH-SELECT g-20261205213438-4cc106/T0-LABELS-GPT-62-SOL g-20261205220717-fde90d/T0-SWEEP3-METHODS g-20261206014814-7e594e/T0-CONVENTION-CHECKS g-20261206021529-a5b122/T0-DONE-GOAL-TERMINAL g-20261206101523-7b0c96/T0-REVIEW-EVIDENCE-IDS g-20261206110324-2c256d/T0-RELEASE-DEADLINE-EXTEND
C5 | 97 | 85 | 87.6 [79.6, 92.8] | 82/93 | 3/4 | 2 | 2.1 [0.6, 7.2] | 2.00 (24/12) | 95.9 | 110 | 0
  blocked C5: g-20261206061214-6479a4/T0-SHIP-CI-RESUME g-20261206130818-14ad24/T0-SHIP-CI-WAIT-GUARDS g-20261206145857-df7062/T0-EXPORT-IMPORTERS g-20261207193133-70931d/T0-CLI-PROTOCOLS-TAKEOVER g-20261207211208-c8c193/T0-PLAN-CASING-MACOS g-20261208055953-f994a6/T0-INTAKE-ROUTE-FACTS g-20261208064722-a11ae3/T0-EFFORT-BASELINE g-20261208072749-6e8f19/T0-EXTEND-DURABLE-INTENT g-20261208112222-b007c2/T0-SUNSET-RULES-RECORD g-20261208121555-69f120/T0-SHIP-CI-WAIT-ON g-20261208181655-79d0c7/T1-TEXT-INVENTORY-FRAME g-20261208201608-60f3e5/T0-TEXT-INVENTORY-FRAGMENTS

boundary | share | diff [95%] | label
T1-CARD-WRITER-LESSONS | pass | -2.6 [-17.3, 12.1] | not resolved
T1-CARD-WRITER-LESSONS | prose | 12.3 [2.7, 25.6] | differs
T0-CARD-CAP-150 | pass | 11.4 [-5.6, 27.7] | not resolved
T0-CARD-CAP-150 | prose | -18.9 [-31.9, -8.8] | differs
T0-CARD-WRITING-RULES | pass | 9.6 [-5.9, 23.9] | not resolved
T0-CARD-WRITING-RULES | prose | -1.1 [-6.2, 4.8] | not resolved
T0-PROMPT-QUALITY-BAR | pass | 16.7 [4.0, 30.0] | differs
T0-PROMPT-QUALITY-BAR | prose | 2.1 [-4.0, 7.2] | not resolved

Confounders
policy adea844a095b: runs 28 passes 13
policy d1fe884d8871: runs 15 passes 8
policy e5aa06ae30da: runs 107 passes 61
policy aa7f80bac1a3: runs 106 passes 53
policy f40f8e50145f: runs 115 passes 67
policy e835dbefc515: runs 173 passes 136
pre-review.ts commits since period: 579df956 2026-12-08T13:02:01+13:00; 4a0f54ea 2026-12-08T09:25:13+13:00; 38843593 2026-12-07T12:02:53+13:00; d0163ce5 2026-12-02T21:37:13+13:00; b3ef39b5 2026-12-02T13:39:47+13:00; 5677da92 2026-12-01T23:40:52+13:00; 41776047 2026-12-01T18:11:09+13:00; 84274c97 2026-11-29T20:33:32+13:00; 872a1c4c 2026-11-27T12:12:11+13:00; 50008e4d 2026-11-24T16:50:14+13:00; 7c8cc8a3 2026-11-21T11:03:30+13:00; 1418c7b9 2026-11-16T15:33:32+13:00; 821e47e8 2026-11-16T14:40:11+13:00; da4aab93 2026-11-16T10:13:14+13:00; eca57b46 2026-11-11T16:11:07+13:00; a2d28ec4 2026-11-10T13:49:42+13:00; 333635fb 2026-11-09T12:42:15+13:00; b6f256c0 2026-11-07T21:21:01+13:00; 78a4ce94 2026-11-07T11:48:31+13:00; b1ec023b 2026-11-07T03:58:41+13:00
period cards with no budget: 0 of 543
implementer at period start (2c953253): model: inherit, effort: medium
implementer change 2a282e31 2026-11-17T03:10:55.000Z: model: opus, effort: medium

What remains (last cohort)
blocked runs 12: g-20261206061214-6479a4/T0-SHIP-CI-RESUME g-20261206130818-14ad24/T0-SHIP-CI-WAIT-GUARDS g-20261206145857-df7062/T0-EXPORT-IMPORTERS g-20261207193133-70931d/T0-CLI-PROTOCOLS-TAKEOVER g-20261207211208-c8c193/T0-PLAN-CASING-MACOS g-20261208055953-f994a6/T0-INTAKE-ROUTE-FACTS g-20261208064722-a11ae3/T0-EFFORT-BASELINE g-20261208072749-6e8f19/T0-EXTEND-DURABLE-INTENT g-20261208112222-b007c2/T0-SUNSET-RULES-RECORD g-20261208121555-69f120/T0-SHIP-CI-WAIT-ON g-20261208181655-79d0c7/T1-TEXT-INVENTORY-FRAME g-20261208201608-60f3e5/T0-TEXT-INVENTORY-FRAGMENTS
findings 24; per dimension: 2:1 6:3 9:4 10:1 13:6 14:9; no dimension 0
classes on >=2: incorrect-instruction-reach:2; no class 0

all findings 601 on 206 blocked; findings on passing first decisions 0
```

import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { classifyEars, parseSpec, type Spec } from '../../src/artifacts/spec.ts';
import { renderSpec } from './_artifacts.ts';

test('classifyEars accepts each of the five patterns', () => {
  const cases: Array<[string, string]> = [
    ['R1. The system shall store the submitted record.', 'Ubiquitous'],
    ['R2. WHEN a user submits the form, the system shall store the record.', 'Event-Driven'],
    ['R3. WHILE the session is locked, the system shall reject edits.', 'State-Driven'],
    ['R4. IF the token is expired, THEN the system shall reject the request.', 'Unwanted'],
    ['R5. WHERE audit logging is enabled, the system shall emit an audit event.', 'Optional'],
  ];
  for (const [line, pattern] of cases) {
    const c = classifyEars(line);
    assert.equal(c.pattern, pattern, line);
    assert.deepEqual(c.problems, [], `${line}: ${c.problems.join('; ')}`);
  }
});

test('classifyEars flags two shalls, banned words and unsourced numbers', () => {
  assert.ok(classifyEars('R6. The system shall log and shall notify.').problems.some((p) => p.includes('exactly one "shall", found 2')));
  assert.ok(classifyEars('R7. The system shall respond quickly.').problems.some((p) => p.startsWith('vague wording')));
  assert.ok(classifyEars('R8. The system shall respond within 200 ms.').problems.some((p) => p.includes('numeric limit without')));
  assert.deepEqual(classifyEars('R9. The system shall respond within [TBD: timeout, ms].').problems, []);
  assert.ok(classifyEars('R10. Something happens.').problems.some((p) => p.includes('does not match an EARS pattern')));
});

const spec: Spec = {
  slug: 'claims-status',
  title: 'Claims status',
  intentRef: 'intent/claims-status.md',
  status: 'draft',
  createdAt: '2026-09-11T00:00:00.000Z',
  skillsApplied: ['secure-api-review'],
  requirements: ['R1. The system shall store the submitted record.', 'R2. WHEN a user submits the form, the system shall store the record.'],
  design: 'One endpoint behind existing auth.',
  interfaces: 'GET /claims/{id}/status',
  dataModel: 'none',
  flaggedConcerns: [{ policy: 'security', concern: 'PII in logs', owner: 'sec-team' }],
  nonGoals: ['no new PII'],
  acceptance: ['record is stored. [R1]', 'form submission stores the record. [R2]'],
};

test('renderSpec re-parses cleanly', () => {
  const text = renderSpec(spec);
  const parsed = parseSpec(text);
  assert.equal(parsed.ok, true, parsed.problems.join('; '));
  assert.deepEqual(parsed.requirements.map((r) => r.id), ['R1', 'R2']);
  assert.equal(parsed.requirements[0]?.pattern, 'Ubiquitous');
  assert.ok(text.includes('**security**: PII in logs (owner: sec-team)'));
});

test('parseSpec reports a dangling citation and open markers', () => {
  const dangling = parseSpec(renderSpec({ ...spec, acceptance: ['record is stored. [R9]'] }));
  assert.equal(dangling.ok, false);
  assert.ok(dangling.problems.some((p) => p.includes('acceptance cites R9')));
  const todo = parseSpec(renderSpec({ ...spec, design: 'TODO decide the cache' }));
  assert.ok(todo.problems.some((p) => p.includes('unresolved TBD/TODO')));
  const stripped = renderSpec({ ...spec, acceptance: [] })
    .replace(/- R\d+\. .*\n/g, '')
    .replace(/- 1\. <fact that means done>.*\n/, '');
  const noReq = parseSpec(stripped);
  assert.ok(noReq.problems.some((p) => p.includes('no EARS requirements')), noReq.problems.join('; '));
  assert.ok(noReq.problems.some((p) => p.includes('no acceptance items')));
});

// BUG: renderSpec's template placeholders (`R1. The <system> shall <observable response>.` and
// `1. <fact that means done>. [R1]`) satisfy parseSpec, so an untouched template spec validates ok.
// Angle-bracket placeholders should be reported like the card parser's [CARD-PLACEHOLDER].
test('an untouched template spec does not validate', () => {
  const parsed = parseSpec(renderSpec({ ...spec, requirements: [], acceptance: [] }));
  assert.equal(parsed.ok, false);
});

test('parseSpec surfaces per-requirement EARS problems', () => {
  const parsed = parseSpec(renderSpec({ ...spec, requirements: ['R1. The system shall respond quickly.'], acceptance: ['fast. [R1]'] }));
  assert.equal(parsed.ok, false);
  assert.ok(parsed.problems.some((p) => p.startsWith('R1: vague wording')));
  assert.equal(parseSpec('no front matter').ok, false);
});

test('T0-SPEC-PERCENT-EVIDENCE acceptance 1', () => {
  const flagged = (line: string) => classifyEars(line).problems.some((p) => p.startsWith('numeric limit without'));
  for (const n of ['99.9', '99', '99 ']) for (const tail of ['.', ' of requests.', ',', ';', ')', '\t', '', 'x']) assert.equal(flagged(`R1. The service shall complete ${n}%${tail}`), true, `${n}%${tail}`);
  for (const unit of ['ms', 's', 'seconds', 'minutes', 'rps', 'qps']) {
    assert.equal(flagged(`R1. The service shall respond within 5 ${unit}.`), true, unit);
    assert.equal(flagged(`R1. The service shall keep 5 ${unit}x.`), false, `${unit}x`);
  }
  assert.deepEqual(classifyEars('R1. The service shall maintain availability of 99.9% [SOURCE: SLA].').problems, []);
  assert.deepEqual(classifyEars('R1. The service shall complete 99.9% [TBD: which window?] of requests.').problems, []);
  const parsed = parseSpec(renderSpec({ ...spec, requirements: ['R1. The service shall maintain availability of 99.9%.'], acceptance: ['available. [R1]'] }));
  assert.deepEqual(parsed.problems, ['R1: numeric limit without [SOURCE:…] evidence or [TBD: closed question]']);
});

const store = 'R1. The service shall store each order.';
const specOf = (requirements: string[], acceptance: string[]) => parseSpec(renderSpec({ ...spec, requirements, acceptance }));

test('T0-SPEC-UNIQUE-IDS acceptance 1', () => {
  const reject = 'R1. The service shall reject each order.';
  const contradictory = specOf([store, reject], ['The order is stored. [R1]']);
  assert.equal(contradictory.ok, false);
  assert.deepEqual(contradictory.problems, ['requirement R1 is declared more than once']);
  assert.deepEqual(contradictory.requirements.map((r) => r.line), [store, reject]);
  const identical = specOf([store, store, store], ['The order is stored. [R1]']);
  assert.deepEqual(identical.problems, ['requirement R1 is declared more than once']);
  assert.deepEqual(identical.requirements.map((r) => r.line), [store, store, store]);
  const vague = specOf([store, 'R1. The service shall reject each order quickly.', 'R2. The service shall list each order.', 'R2. The service shall list each order.'], ['The order is stored. [R1] [R2]']);
  assert.deepEqual(vague.problems, ['requirement R1 is declared more than once', 'requirement R2 is declared more than once', 'R1: vague wording: quickly']);
  assert.deepEqual(vague.requirements.map((r) => r.problems), [[], ['vague wording: quickly'], [], []]);
});

test('T0-SPEC-UNIQUE-IDS acceptance 2', () => {
  assert.deepEqual(specOf([store, 'R2. The service shall list each order.'], ['The order is stored. [R1]', 'The order is listed. [R2]']).problems, []);
  assert.deepEqual(specOf([store], ['The order is stored. [R1]', 'The stored order is kept. [R1]']).problems, []);
});

test('T0-SPEC-UNIQUE-IDS non-goals: R01 and R1 are two ids, and an uncited requirement passes', () => {
  for (const second of ['R01. The service shall list each order.', 'R2. The service shall list each order.']) {
    const parsed = specOf([store, second], ['The order is stored. [R1]']);
    assert.equal(parsed.ok, true, second);
    assert.deepEqual(parsed.problems, [], second);
  }
});

test('T0-SPEC-ACCEPTANCE-CITATIONS acceptance 1', () => {
  const uncited = (n: number) => `acceptance item ${n} cites no requirement; cite one as [R<n>]`;
  const problemsOf = (section: string) => parseSpec(renderSpec({ ...spec, requirements: [store, 'R2. The service shall list each order.'], acceptance: ['x'] }).replace('- 1. x', section)).problems;
  const cases: Array<[string, string[]]> = [
    ['- 1. The order is stored. [R1]', []],
    ['- 1. The order is stored. [R9]', ['acceptance cites R9 which is not declared']],
    ['- 1. The order is stored.', [uncited(1)]],
    ['- 1. The order is stored. [R1] [R9]', ['acceptance cites R9 which is not declared']],
    ['- 3. The order is stored and listed. [R1] [R2]\n- 7. The order is kept.\n- 9. The order is listed. [R2]', [uncited(2)]],
    ['- 1. The order is stored\n  and kept. [R1]', []],
    ['- 1. The order is stored\nand kept. [R1]', []],
    ['- 1. The order is stored within\n2.5 seconds. [R1]', []],
    ['- 1. The order is stored\nafter step 4 - then kept. [R1]', []],
    ['The order is stored\nand kept. [R1]\n  \t\nThe order is listed.', [uncited(2)]],
    ['- 1. The order is stored. [R1]\n\n  The order is kept.', [uncited(2)]],
    ['1) The order is stored. [R1]\n2. The order is kept.\n3) The order is listed.', [uncited(2), uncited(3)]],
    ['+ The order is stored. [R1]\n* The order is kept.\n+ The order is listed.', [uncited(2), uncited(3)]],
    ['- 1. The order is stored. [R1]\n  - The order is kept.', [uncited(2)]],
    ['- 1. The order meets R1 (R1).', [uncited(1)]],
    ['- 1. The order is stored and listed. [R1, R2]', [uncited(1)]],
  ];
  for (const [section, want] of cases) assert.deepEqual(problemsOf(section), want, section);
});

test('T0-SPEC-REQUIREMENT-SYNTAX acceptance 1', () => {
  const undeclared = (id: string) => `requirement ${id} is not declared: write "${id}." before its text`;
  const problemsOf = (lines: string) => specOf([`${store}\n${lines}`], ['The order is stored. [R1]']).problems;
  const cases: Array<[string, string[]]> = [
    ['- R2: The service should respond quickly.', [undeclared('R2')]],
    ['- R2. The service should respond quickly.', ['R2: expected exactly one "shall", found 0', 'R2: vague wording: should', 'R2: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)']],
    ['- R2. The service shall list each order.', []],
    ['R2: The service should respond quickly.', [undeclared('R2')]],
    ['  - R2: The service should respond quickly.', [undeclared('R2')]],
    ['- R12 : The service should respond quickly.', [undeclared('R12')]],
    ['  R2: is kept apart from R1.', []],
    ['Each requirement is one line.\n- See R2: below.\n- R2 and R3 share one store.', []],
    ['- R6, R7. Dropped on 2026-11-08.\n- R8 \u2013 R9. Dropped.\n- R10-R12. Dropped.', []],
    ['- R2: Requests must be stored.', [undeclared('R2')]],
    ['\n \t\n- R2. The service shall list each order.', []],
  ];
  for (const [lines, want] of cases) assert.deepEqual(problemsOf(lines), want, lines);
  for (const mark of [';', ',', ')', '-', '\u2013', '\u2014']) assert.deepEqual(problemsOf(`- R2${mark} The service shall list each order.`), [undeclared('R2')], mark);
  const first = renderSpec({ ...spec, requirements: [store], acceptance: ['The order is stored. [R1]'] }).replace(`- ${store}`, `  R2: The service should respond quickly.\n- ${store}`);
  assert.deepEqual(parseSpec(first).problems, [undeclared('R2')], 'indented first line');
});

test('T0-SPEC-REQUIREMENT-SYNTAX acceptance 2', () => {
  const forms = ['The system shall store the record.', 'WHEN a user submits the form, the system shall store the record.', 'WHILE the session is locked, the system shall reject edits.', 'IF the token is expired, THEN the system shall reject the request.', 'WHERE audit logging is enabled, the system shall emit an audit event.'];
  const parsed = specOf(forms.map((f, i) => `R${i + 1}. ${f}`), ['The record is stored. [R1]']);
  assert.deepEqual(parsed.problems, []);
  assert.deepEqual(parsed.requirements.map((r) => r.pattern), ['Ubiquitous', 'Event-Driven', 'State-Driven', 'Unwanted', 'Optional']);
});

test('T0-SPEC-DESIGN-CONTENT acceptance 1', () => {
  const placeholder = ['section "## design" is empty or still a placeholder'];
  const installed = readFileSync(new URL('../../templates/specs/_TEMPLATE.md', import.meta.url), 'utf8')
    .replace(/- R1\. [\s\S]*?\n\n/, `- ${store}\n\n`)
    .replace('- 1. <fact that means done>. [R1]', '- 1. The order is stored. [R1]');
  const problemsOf = (design?: string) => parseSpec(installed.replace(/(## Design\n).*\n/, design === undefined ? '' : `$1${design}\n`)).problems;
  assert.deepEqual(parseSpec(installed).problems, placeholder, 'installed prompt');
  const cases: Array<[string | undefined, string[]]> = [
    ['', placeholder],
    [' \t\n  ', placeholder],
    [undefined, ['missing section "## design"']],
    ['One endpoint behind existing auth.', []],
    ['A `Map<string, Order>` holds each order <by id>.', []],
    [`${installed.match(/## Design\n(.*)\n/)![1]}\nOne table holds each order.`, []],
  ];
  for (const [design, want] of cases) assert.deepEqual(problemsOf(design), want, String(JSON.stringify(design)));
});

test('T0-SPEC-OPEN-MARKERS acceptance 1', () => {
  const open = ['unresolved TBD/TODO marker without a closed question'];
  const problemsOf = (design: string) => parseSpec(renderSpec({ ...spec, requirements: [store], acceptance: ['The order is stored. [R1]'], design })).problems;
  const cases: Array<[string, string[]]> = [
    ['TODO choose the queue', open],
    ['TODO: choose the queue', open],
    ['FIXME: retry', open],
    ['todo: choose the queue', []],
    ['TBD: choose the queue', open],
    ['[TBD: choose queue', open],
    ['[TBD: which queue?] TODO: retries', open],
    ['[TBD: which queue?]', []],
    ['[TBD: \t ]', open],
    ['[TBD: choose\nqueue]', open],
    ['[TBD: choose\rqueue]', open],
    ['[TBD: choose\u2028queue]', open],
    ['[TBD: choose\u2029queue]', open],
    ['[TBD: choose queue [TBD: which store?]', open],
    ['retries[TBD: which queue?]TODO', open],
    ['[TBD: which queue?][TBD: which store?] for the orders', []],
  ];
  for (const [design, want] of cases) assert.deepEqual(problemsOf(design), want, design);
});

test('T0-SPEC-REQUIREMENT-LIST-FORMS acceptance 1', () => {
  const list = 'R2. The service shall list each order.';
  const undeclared = (id: string) => `requirement ${id} is not declared: write "${id}." before its text`;
  const parsedOf = (lines: string, cites = '[R1]') => specOf([`${store}\n${lines}`], [`The order is stored. ${cites}`]);
  const cases: Array<[string, string[], string[]]> = [
    [`* ${list}`, ['R1', 'R2'], []],
    [`+ ${list}`, ['R1', 'R2'], []],
    [`1. ${list}`, ['R1', 'R2'], []],
    [`10) ${list}`, ['R1', 'R2'], []],
    [`  * ${list}\n   2. R3. The service shall delete each order.`, ['R1', 'R2', 'R3'], []],
    ['+ R2. The service should respond quickly.', ['R1', 'R2'], ['R2: expected exactly one "shall", found 0', 'R2: vague wording: should', 'R2: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)']],
    ['* R1. The service shall list each order.', ['R1', 'R1'], ['requirement R1 is declared more than once']],
    [`- ${list}\n* R3. The service shall delete each order.\n2) R4: The service shall keep each order.`, ['R1', 'R2', 'R3'], [undeclared('R4')]],
    ['* R6, R7. Dropped.\n2. R8-R9. Dropped.\n+ See R2: below.', ['R1'], []],
    [list, ['R1', 'R2'], []],
    ['  R2: is kept apart from R1.', ['R1'], []],
    ['-R2. The service shall list each order.\n*R3: The service shall keep each order.', ['R1', 'R2'], [undeclared('R3')]],
  ];
  for (const [lines, ids, want] of cases) {
    const parsed = parsedOf(lines);
    assert.deepEqual([parsed.requirements.map((r) => r.id), parsed.problems], [ids, want], lines);
  }
  for (const mark of ['*', '+', '1.', '1)', '  +']) assert.deepEqual(parsedOf(`${mark} R2: The service shall list each order.`).problems, [undeclared('R2')], mark);
  assert.deepEqual(parsedOf(`1) ${list}`, '[R1] [R2]').problems, [], 'cited');
});

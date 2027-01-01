// The TAP report of `node --test` without the passed tests: the failed, skipped and todo tests, and the totals.
// To see every test of one file: `node --test --test-reporter=tap <file>`.
import { tap } from 'node:test/reporters';
import type { TestEvent } from 'node:test/reporters';

// `test:start` prints the `# Subtest` line before the result is known, so it goes for every test.
const quiet = (e: TestEvent) => e.type === 'test:start' || (e.type === 'test:pass' && e.data.skip === undefined && e.data.todo === undefined);

export default async function* quietTap(source: AsyncIterable<TestEvent>): AsyncGenerator<string> {
  yield* tap((async function* () {
    for await (const event of source) if (!quiet(event)) yield event;
  })());
}

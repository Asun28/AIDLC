import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AGENT_DIRS = ['.claude/agents', 'templates/claude/agents'];

const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');

/** The `tools:` lines of the frontmatter of an agent file. */
function toolsLines(rel: string): string[] {
  const text = read(rel);
  const front = text.slice(0, text.indexOf('\n---', 4));
  return front.match(/^tools: .*$/gm) ?? [];
}

/** The four git grants of card T0-AGENT-GIT-READONLY, section Tools, in their order. */
const GIT_GRANTS = [
  'Bash(git status *)',
  'Bash(git log --no-ext-diff --no-textconv *)',
  'Bash(git show --no-ext-diff --no-textconv *)',
  'Bash(git diff --no-ext-diff --no-textconv *)',
];

const INVESTIGATOR_TOOLS = `tools: Read, Grep, Glob, ${GIT_GRANTS.join(', ')}, Bash(gh run view *), Bash(gh run list *), Bash(gh pr view *)`;
const RELEASE_SPECIALIST_TOOLS = 'tools: Read, Bash(aidlc *), Bash(npx --no-install aidlc *)';

describe('T0-AGENT-GIT-READONLY: agent git grants', () => {
  test('T0-AGENT-GIT-READONLY acceptance 1: each investigator copy holds the tools line of section Tools [R1]', () => {
    for (const dir of AGENT_DIRS) {
      assert.deepEqual(toolsLines(`${dir}/investigator.md`), [INVESTIGATOR_TOOLS], `${dir}/investigator.md`);
    }
  });

  test('T0-AGENT-GIT-READONLY acceptance 2: each release-specialist copy holds the tools line of section Tools [R2]', () => {
    for (const dir of AGENT_DIRS) {
      assert.deepEqual(toolsLines(`${dir}/release-specialist.md`), [RELEASE_SPECIALIST_TOOLS], `${dir}/release-specialist.md`);
    }
  });

  test('T0-AGENT-GIT-READONLY acceptance 3: the only Bash(git entries of the agent files are the four grants, in both investigator copies [R3]', () => {
    const found: Record<string, string[]> = {};
    for (const dir of AGENT_DIRS) {
      for (const name of readdirSync(path.join(root, dir)).filter((n) => n.endsWith('.md')).sort()) {
        const entries = read(`${dir}/${name}`).match(/Bash\(git[^)]*\)/g);
        if (entries) found[`${dir}/${name}`] = entries;
      }
    }
    assert.deepEqual(found, { '.claude/agents/investigator.md': GIT_GRANTS, 'templates/claude/agents/investigator.md': GIT_GRANTS });
  });
});

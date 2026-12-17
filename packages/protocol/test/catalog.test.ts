import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Action, TOOL_CATALOG, ToolDescriptor } from '../src/index.ts';

const doc = readFileSync(new URL('../../../docs/TOOLS.md', import.meta.url), 'utf8');

/** Backticked names in the first column of the table under a "### heading". */
function documented(heading: string): string[] {
  const section = doc.split(`\n### ${heading}\n`)[1]!.split(/\n##+ /)[0]!;
  return section
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .flatMap((line) => [...line.split('|')[1]!.matchAll(/`([^`]+)`/g)].map((m) => m[1]!));
}

describe('tool catalog', () => {
  it.each([
    ['Read', 'read'],
    ['Change', 'change'],
    ['Always asks', 'always_asks'],
    ['Off by default', 'off_by_default'],
  ])('matches the %s table in TOOLS.md', (heading, risk) => {
    const named = TOOL_CATALOG.filter((t) => t.risk === risk).map((t) => t.name);
    expect(named.sort()).toEqual(documented(heading).sort());
  });

  it('has valid, unique entries', () => {
    for (const tool of TOOL_CATALOG) expect(ToolDescriptor.safeParse(tool).success).toBe(true);
    expect(new Set(TOOL_CATALOG.map((t) => t.name)).size).toBe(TOOL_CATALOG.length);
  });

  it('accepts the action example in TOOLS.md', () => {
    const example = /```json\n([\s\S]*?)```/.exec(doc)![1]!;
    expect(Action.safeParse(JSON.parse(example)).success).toBe(true);
  });
});

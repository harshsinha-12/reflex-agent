import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildFiles } from '../scripts/generate.ts';

describe('generated files', () => {
  it.each(Object.entries(buildFiles()))('%s is up to date', (path, text) => {
    const committed = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    expect(committed, 'run: npm run generate --workspace @reflex/protocol').toBe(text);
  });
});

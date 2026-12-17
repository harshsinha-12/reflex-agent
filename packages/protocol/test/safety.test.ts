import { describe, expect, it } from 'vitest';
import { buildSchema } from '../scripts/generate.ts';
import { IPCMessage, redact } from '../src/index.ts';

describe('secrets', () => {
  it('redacts every field the schema marks sensitive', () => {
    const marked = Object.values(buildSchema()).flatMap((def) => {
      const type = def.properties?.type?.const;
      return Object.entries(def.properties ?? {})
        .filter(([, prop]) => prop.sensitive)
        .map(([field]) => ({ type: String(type), field }));
    });
    expect(marked.length).toBeGreaterThan(0);

    for (const { type, field } of marked) {
      const msg = { v: 1, id: 'm1', type, [field]: 'test-secret' } as unknown as IPCMessage;
      expect(redact(msg)[field], `${type}.${field}`).toBe('[redacted]');
    }
  });
});

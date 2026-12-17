import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildSchema } from '../scripts/generate.ts';
import * as protocol from '../src/index.ts';

const root = fileURLToPath(new URL('../fixtures/', import.meta.url));
const schemas = {
  Action: protocol.Action,
  Outcome: protocol.Outcome,
  Observation: protocol.Observation,
  ToolDescriptor: protocol.ToolDescriptor,
  IPCMessage: protocol.IPCMessage,
};

const fixtures = (folder: 'valid' | 'invalid') =>
  readdirSync(root + folder).flatMap((type) =>
    readdirSync(`${root}${folder}/${type}`).map((file) => ({
      name: `${type}/${file}`,
      schema: schemas[type as keyof typeof schemas],
      json: JSON.parse(readFileSync(`${root}${folder}/${type}/${file}`, 'utf8')) as unknown,
    })),
  );

describe('fixtures', () => {
  it.each(fixtures('valid'))('accepts $name unchanged', ({ schema, json }) => {
    expect(schema.parse(json)).toEqual(json);
  });

  it.each(fixtures('invalid'))('rejects $name', ({ schema, json }) => {
    expect(schema.safeParse(json).success).toBe(false);
  });

  it('has a valid fixture for every message type', () => {
    const defs = buildSchema();
    const declared = defs.IPCMessage!.oneOf!.map(
      (v) => defs[v.$ref!.split('/').pop()!]!.properties!.type!.const,
    );
    const covered = fixtures('valid')
      .filter((f) => f.name.startsWith('IPCMessage/'))
      .map((f) => (f.json as { type: string }).type);

    expect(covered.sort()).toEqual(declared.sort());
  });
});

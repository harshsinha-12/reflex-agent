// Writes schema/protocol.schema.json from the zod schemas, then Swift Codable types from that
// JSON Schema. Run `npm run generate --workspace @reflex/protocol`. A test fails if the committed
// files are stale.
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'zod';
import { Action } from '../src/action.ts';
import { IPCMessage } from '../src/ipc.ts';
import { Observation } from '../src/observation.ts';
import { ToolDescriptor } from '../src/tools.ts';

type Schema = {
  $ref?: string;
  type?: string;
  const?: string | number;
  enum?: string[];
  items?: Schema;
  oneOf?: Schema[];
  anyOf?: Schema[];
  properties?: Record<string, Schema>;
  required?: string[];
  additionalProperties?: unknown;
  sensitive?: boolean;
};

// Names that would shadow a Swift or SwiftUI module or type in the app.
const SWIFT_NAMES: Record<string, string> = {
  Observation: 'WorldObservation',
  Predicate: 'ActionPredicate',
};
const SWIFT_KEYWORDS = new Set(['default', 'case', 'switch', 'repeat', 'protocol', 'operator']);

const swiftName = (name: string) => SWIFT_NAMES[name] ?? name;
const upperFirst = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const lowerFirst = (s: string) =>
  s.replace(/^[A-Z]+(?=[A-Z][a-z]|$)|^[A-Z]/, (head) => head.toLowerCase());
const caseName = (value: string) => {
  const name = value
    .split(/[._]/)
    .map((part, i) => (i ? upperFirst(part) : part))
    .join('');
  return SWIFT_KEYWORDS.has(name) ? `\`${name}\`` : name;
};

export function buildSchema(): Record<string, Schema> {
  const root = z.strictObject({
    action: Action,
    observation: Observation,
    tool: ToolDescriptor,
    message: IPCMessage,
  });
  return (z.toJSONSchema(root) as unknown as { $defs: Record<string, Schema> }).$defs;
}

function enumDecl(name: string, values: string[], indent = ''): string {
  const cases = values.map((v) => `${indent}  case ${caseName(v)} = "${v}"`).join('\n');
  return `${indent}public enum ${name}: String, Codable, Sendable, CaseIterable {\n${cases}\n${indent}}`;
}

function structDecl(name: string, schema: Schema): string {
  const required = new Set(schema.required ?? []);
  const nested: string[] = [];

  const typeOf = (prop: Schema, key: string): string => {
    if (prop.$ref) return swiftName(prop.$ref.split('/').pop()!);
    if (prop.enum) {
      nested.push(enumDecl(upperFirst(key), prop.enum, '  '));
      return upperFirst(key);
    }
    if (prop.type === 'string') return 'String';
    if (prop.type === 'integer') return 'Int';
    if (prop.type === 'number') return typeof prop.const === 'number' ? 'Int' : 'Double';
    if (prop.type === 'boolean') return 'Bool';
    if (prop.type === 'array') return `[${typeOf(prop.items!, key)}]`;
    if (prop.type === 'object' && !prop.properties) return '[String: JSONValue]';
    if (Object.keys(prop).length === 0) return 'JSONValue';
    throw new Error(`Unsupported schema at ${name}.${key}: ${JSON.stringify(prop)}`);
  };

  const fields = Object.entries(schema.properties ?? {}).map(([key, prop]) => ({
    key,
    type: typeOf(prop, key),
    optional: !required.has(key),
    fixed: prop.const,
    sensitive: prop.sensitive === true,
  }));
  const sensitive = fields.some((f) => f.sensitive);
  const fixed = fields.filter((f) => f.fixed !== undefined);
  const free = fields.filter((f) => f.fixed === undefined);
  const literal = (v: string | number) => (typeof v === 'string' ? `"${v}"` : String(v));
  const mark = (optional: boolean) => (optional ? '?' : '');

  const conforms = ['Codable', 'Equatable', 'Sendable'];
  if (sensitive) conforms.push('CustomStringConvertible', 'CustomDebugStringConvertible');

  const body: string[] = [];
  body.push(...nested);
  if (fields.length) {
    body.push(fields.map((f) => `  public let ${f.key}: ${f.type}${mark(f.optional)}`).join('\n'));
  }

  const params = free
    .map((f) => `${f.key}: ${f.type}${mark(f.optional)}${f.optional ? ' = nil' : ''}`)
    .join(', ');
  const assigns = [
    ...fixed.map((f) => `    self.${f.key} = ${literal(f.fixed!)}`),
    ...free.map((f) => `    self.${f.key} = ${f.key}`),
  ].join('\n');
  body.push(`  public init(${params}) {\n${assigns}\n  }`);

  if (fixed.length) {
    body.push(
      `  enum CodingKeys: String, CodingKey {\n    case ${fields.map((f) => f.key).join(', ')}\n  }`,
    );
    const decodes = fields
      .map((f) =>
        f.optional
          ? `    ${f.key} = try c.decodeIfPresent(${f.type}.self, forKey: .${f.key})`
          : `    ${f.key} = try c.decode(${f.type}.self, forKey: .${f.key})`,
      )
      .join('\n');
    const checks = fixed
      .map(
        (f) =>
          `    guard ${f.key} == ${literal(f.fixed!)} else {\n      throw DecodingError.dataCorruptedError(\n        forKey: .${f.key}, in: c, debugDescription: "unexpected ${f.key}")\n    }`,
      )
      .join('\n');
    body.push(
      `  public init(from decoder: any Decoder) throws {\n    let c = try decoder.container(keyedBy: CodingKeys.self)\n${decodes}\n${checks}\n  }`,
    );
  }

  if (sensitive) {
    const shown = fields
      .map((f) => `${f.key}: ${f.sensitive ? '[redacted]' : `\\(String(describing: ${f.key}))`}`)
      .join(', ');
    body.push(`  public var description: String {\n    "${name}(${shown})"\n  }`);
    body.push('  public var debugDescription: String { description }');
  }

  return `public struct ${name}: ${conforms.join(', ')} {\n${body.join('\n\n')}\n}`;
}

function unionDecl(name: string, variants: Schema[], defs: Record<string, Schema>): string {
  const cases = variants.map((v) => {
    const ref = v.$ref!.split('/').pop()!;
    return {
      type: swiftName(ref),
      name: lowerFirst(ref),
      tag: defs[ref]!.properties!.type!.const!,
    };
  });
  return `public enum ${name}: Codable, Equatable, Sendable {
${cases.map((c) => `  case ${c.name}(${c.type})`).join('\n')}

  private enum Tag: String, CodingKey {
    case type
  }

  public init(from decoder: any Decoder) throws {
    let c = try decoder.container(keyedBy: Tag.self)
    switch try c.decode(String.self, forKey: .type) {
${cases.map((c) => `    case "${c.tag}": self = .${c.name}(try ${c.type}(from: decoder))`).join('\n')}
    default:
      throw DecodingError.dataCorruptedError(
        forKey: .type, in: c, debugDescription: "unknown ${name} type")
    }
  }

  public func encode(to encoder: any Encoder) throws {
    switch self {
${cases.map((c) => `    case .${c.name}(let value): try value.encode(to: encoder)`).join('\n')}
    }
  }
}`;
}

export function buildSwift(defs: Record<string, Schema>): string {
  const decls = Object.entries(defs).map(([id, schema]) => {
    const name = swiftName(id);
    const variants = schema.oneOf ?? schema.anyOf;
    if (variants) return unionDecl(name, variants, defs);
    if (schema.enum) return enumDecl(name, schema.enum);
    return structDecl(name, schema);
  });
  return `// Generated by packages/protocol/scripts/generate.ts. Do not edit.\n\n${decls.join('\n\n')}\n`;
}

/** Every generated file, keyed by its path inside the package. */
export function buildFiles(): Record<string, string> {
  const defs = buildSchema();
  const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', $defs: defs };
  return {
    'schema/protocol.schema.json': `${JSON.stringify(schema, null, 2)}\n`,
    'swift/Sources/ReflexProtocol/Generated.swift': buildSwift(defs),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const [path, text] of Object.entries(buildFiles())) {
    writeFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), text);
    console.log('wrote', path);
  }
}

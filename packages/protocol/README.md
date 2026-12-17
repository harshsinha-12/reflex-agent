# @reflex/protocol

The shapes the Swift host and the TypeScript runtime agree on: actions, outcomes, observations, predicates, tool risk levels and IPC messages.

```mermaid
flowchart LR
  zod["src/*.ts (zod)"] -->|generate| schema["schema/protocol.schema.json"]
  schema -->|generate| swift["swift/.../Generated.swift"]
  fixtures["fixtures/valid and invalid"] --> ts[TypeScript tests]
  fixtures --> st[Swift tests]
  zod --> ts
  swift --> st
```

The zod schemas are the only source of truth. Edit them, then run:

```bash
npm run generate --workspace @reflex/protocol
npm test
swift test --package-path packages/protocol/swift
```

With only the Command Line Tools installed (no Xcode), the Swift test macros need a plugin path:

```bash
swift test --package-path packages/protocol/swift \
  -Xswiftc -plugin-path \
  -Xswiftc /Library/Developer/CommandLineTools/usr/lib/swift/host/plugins/testing
```

## Rules built into the types

- `approval.decision` accepts only `click` or `key`. There is no voice or model method.
- A predicate is one of a fixed set of shapes, never code.
- `secret.set` and `realtime.token` carry secrets. Use `redact()` before logging in TypeScript. The Swift types redact themselves when printed.

## What each side checks

|                                     | TypeScript | Swift   |
| ----------------------------------- | ---------- | ------- |
| Shape, enums, message type, version | Yes        | Yes     |
| Unknown extra fields                | Rejected   | Ignored |
| Value limits (non-empty, positive)  | Yes        | No      |

The runtime validates everything it receives from the host with zod. The host must not rely on Swift decoding to enforce value limits.

## Messages

Messages are one JSON object per line. The set covers the host skeleton, tools, approvals, typed input and voice. Settings and spend messages are added with the gateway screens (S3.6 and S3.7).

In Swift, `Observation` is named `WorldObservation` and `Predicate` is `ActionPredicate`, so they don't shadow Apple's `Observation` module and Foundation's `Predicate`.

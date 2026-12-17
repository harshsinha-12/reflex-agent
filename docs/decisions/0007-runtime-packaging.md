# 0007. TypeScript runtime packaging

**Date:** 2026-12-17. **Status:** Proposed.

## Context

The Swift host needs to start and supervise the TypeScript runtime over a local Unix socket. The gateway needs streaming HTTPS and cancellation, and skills need persistent SQLite. The [S0.5 spike](../../spikes/runtime-packaging/README.md) compared Bun, Node SEA and a bare JavaScriptCore context on one Apple M1 Mac.

## Decision

Bundle an arm64 `bun build --compile` helper for the first Swift host. Launch and supervise it as a separate process over the Unix socket. Sign it with Hardened Runtime and `com.apple.security.cs.allow-jit`.

## Consequences

- Bun was the smaller of the two standalone helpers and had the lower median first-pong time and idle RSS in the spike. It passed streaming HTTPS, in-flight cancellation, timers and SQLite/FTS5.
- Without `allow-jit`, the Bun binary still runs and passes those probes under Hardened Runtime, but a numeric loop was about 50 times slower. The entitlement is required, so it does not separate Bun from Node. Release tests should fail if it is missing.
- Node SEA passed those capability tests and required `com.apple.security.cs.allow-jit` under Hardened Runtime for the tested build. JavaScriptCore's in-process bridge was fast, and the bare context exposed none of the tested host APIs for HTTP, cancellation, timers or SQLite. Adopting it would require implementing those bindings and revisiting runtime process isolation.
- Revisit the choice if production gateway dependencies fail on the compiled Bun helper, if representative agent workloads change the footprint or latency comparison, or if Developer ID signing, notarization or minimum macOS support blocks distribution. Test those once the first host and gateway are available.

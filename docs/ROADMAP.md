# Reflex / Implementation roadmap

![Roadmap](assets/roadmap.svg)

Phases are ordered by dependency, not fixed calendar commitments. Every phase needs an acceptance gate. Begin with a single Mac and synthetic fixtures, not real email or production accounts.

The step-by-step build order is in [the implementation plan](plans/implementation.md).

## P0: Native desktop core

- [ ] Create signed/local-dev Swift app with menu-bar controls, permission onboarding and activation/stop shortcuts.
- [ ] Capture selected window with ScreenCaptureKit and expose frame metadata.
- [ ] Build AX snapshot and event listener, app launcher, typed action registry, bounded input fallback.
- [ ] Add click/highlight overlay with Retina/multi-monitor coordinate tests.
- [ ] Add JSON IPC protocol and a mock executor.

**Gate:** open a test app, locate a button semantically, execute it and assert resulting state; cancellation stops queued actions. No model required.

## P1: Real-time interaction

- [ ] Implement audio streaming, VAD, transcript events and barge-in.
- [ ] Build the [model gateway](GATEWAY.md) with OpenAI and OpenAI-compatible adapters.
- [ ] Add the realtime voice delegate; typed commands work without it. On-device speech recognition is parked.
- [ ] Wire a small set of allowlisted tools; show active task and pending approvals.
- [ ] Test reconnection, duplicate tool calls and provider cancellation.

**Gate:** voice can open a test app and perform a scoped action. Stop works during model generation and execution; measure latency.

## P2: Hybrid execution

- [ ] Add versioned world state, dirty-region selection and event-driven waits.
- [ ] Add three-tier router with explicit escalation rules.
- [ ] Implement guarded action DAG, locks, bounded parallel reads and safe preparation.
- [ ] Add browser adapter with isolated profile and native file operations on fixtures.
- [ ] Implement policy gate, verification, retry budgets, injection tests and audit events.

**Gate:** same 20 deterministic fixtures succeed with hybrid and baseline paths; report matched latency, success and cost. No speculative effects on the live desktop.

## P3: Procedural memory

- [ ] Store scoped trace metadata in SQLite with retention/deletion.
- [ ] Compile verified traces to typed skills with parameters and pre/postconditions.
- [ ] Review skill proposals and handle drift, cancellation and invalidation.
- [ ] Compare first execution and replay under unchanged and changed environments.

**Gate:** a reviewed skill replays correctly and refuses stale state or changed scope; failure triggers safe replan.

## P4: Evaluation and release

- [ ] Expand to 50+ versioned fixture tasks across Finder, browser, editor, terminal and documents.
- [ ] Add randomized repeats, latency breakdown, model/cost accounting and ablations.
- [ ] Run safety tests, memory retention checks, and long-session resource profiling.
- [ ] Publish raw redacted traces, methodology, limitations and demo.
- [ ] Choose license, dependency policy, release packaging and signing.

**Gate:** publish reproducible measured results. Do not claim superiority over Skydive without matched direct tests.

## Proposed repository layout

```text
apps/
  macos/                  SwiftUI host, capture, accessibility, overlay
  web/                    Landing, sign-in and account pages
  cloud/                  Sign-in, usage, Pro gateway and session tokens
packages/
  protocol/               Shared action and observation schemas
  runtime/                Event loop and routing
  gateway/                Provider adapters, key intake, metering and caps
  agents/                 Agent definitions and prompts
  voice/                  Realtime session and voice tools
  world-state/            Versioned observations and scene graph
  executor/               Registry, scheduler, locks, verification
  safety/                 Capabilities, approvals, cancellation
  skills/                 SQLite, compilation, guarded replay
  browser/                Scoped browser tools
evals/
  fixtures/               Synthetic task environments
  harness/                Reproducible runner and graders
  reports/                Measured results and redacted traces
docs/
  assets/                 Versioned SVG illustrations
```

Only `apps/web` contains code today. The rest is planned.

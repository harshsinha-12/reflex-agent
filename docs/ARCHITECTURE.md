# Reflex / Architecture specification

**Status:** Proposed v0.2. Mac-first, personal machine, explicit user activation.

![System architecture](assets/architecture.svg)

## 1. Scope and constraints

Support interactive voice, screen understanding and deterministic desktop tools. No unrestricted background surveillance, arbitrary shell access, hidden recording or automatic high-impact actions. General desktop autonomy is a later research track. Keep a cloud-free execution path where feasible; model providers may receive explicitly permitted, minimized context.

## 2. Native host

- SwiftUI menu-bar app + AppKit overlay. Global activation shortcut and visible recording/activity indicator.
- ScreenCaptureKit: capture only selected displays/windows, exclude Reflex overlays and disallowed apps; map Retina coordinates, display changes and window identity. Drop redundant frames; use dirty rectangles where available.
- AVAudioEngine: audio capture, local VAD, echo management and interruption signals; stream audio only within an active session.
- AXUIElement / AXObserver: collect semantic UI nodes and changes. Use scoped snapshots when events are unavailable. Secure fields are never captured as text.
- NSWorkspace: app identity and launch; CGEvent: fallback input with explicit accessibility permission. Apple Vision: OCR fallback.
- Keychain stores credentials; scoped local socket with peer authentication and request validation connects the host and runtime.

## 3. World state

A single versioned event log updates the materialized scene graph. Each observation has sessionId, monotonic time, observationId, app/window identity, display geometry, and source. Maintain bounded frame buffers and cached AX trees; coalesce redundant events. UI element references are ephemeral, not durable identifiers. Exclude sensitive windows and redact tokens before provider upload. Default to no durable screenshots or audio.

## 4. Intelligence tiers

| Tier         | Role                                                  | Model (OpenAI first)                                    | Escalation                                       |
| ------------ | ----------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| Reflex       | Explicit commands, allowlisted routines, skill lookup | None                                                    | No matching validated skill or ambiguous intent  |
| Fast policy  | Intent extraction and bounded grounding               | Mini-class text model; computer-use model for grounding | Low confidence, novel steps, failed verification |
| Deep planner | Complex decomposition, recovery, unfamiliar apps      | Flagship text model                                     | Human input if scope or intent is unclear        |

The router is deterministic around permissions and confidence gates. Model output is a proposal, never authorization. Keep model-specific behavior behind capability checks. Warm sessions may reduce latency but must be measured. The agents, their tools and what each cannot do are in [agents and models](AGENTS-AND-MODELS.md).

## 5. Voice layer

A realtime voice model talks with the user and delegates work through `run_task(request, transcript)`, `stop_task`, `answer_question` and `get_status`. It cannot call desktop tools and has no approve tool. It narrates verified outcomes only, and Stop works locally without it. Audio is sent only while push to talk is held, over a connection the Mac opens with a short-lived token. v1 is realtime only; typed commands work without it.

## 6. Model gateway

One TypeScript package is the only code that talks to model providers. It runs inside the app for the user's own keys and in our cloud for Pro. It normalizes streaming, tool calls, usage and cancellation, meters spend, applies caps and never retries a call that may have changed something. See [gateway](GATEWAY.md).

## 7. Action contract

```ts
type Action = {
  id: string;
  sessionId: string;
  observationId: string;
  capability: string;
  args: unknown;
  resources: string[];
  dependsOn: string[];
  preconditions: Predicate[];
  postconditions: Predicate[];
  deadlineMs: number;
  idempotencyKey?: string;
};
type Outcome = {
  actionId: string;
  status: 'verified' | 'failed' | 'cancelled' | 'unknown';
  observationId?: string;
  evidence?: unknown;
  reason?: string;
};
```

Predicate is a typed, allowlisted condition, not executable model-generated code. The registry defines argument schemas, risk, required permissions, side effects, resource locks and verification adapters. Reject stale observation IDs, changed targets or out-of-scope arguments. Mark uncertain results unknown; never blindly retry non-idempotent operations.

## 8. Scheduler and execution

![Latency design](assets/latency.svg)

Represent plans as DAGs. Resolve selectors, build API payloads and prefetch authorized read-only context speculatively; commit effects only after validating intent and policy. Isolated speculative writes require a disposable environment and explicit promotion. Do not assume arbitrary GUI actions can be reversed.

Resource locks serialize foreground input and overlapping writes. Independent reads can run in parallel with bounded concurrency. Before each batched action, check current preconditions, cancellation and permission; after it, wait for a relevant event or bounded timeout and verify postconditions. Native API > semantic browser/AX > visual GUI fallback. Browser automation is restricted to an authorized profile/session and permitted sites.

When verification fails: stop dependent actions, refresh observation, replan within a retry budget or request user input. Undo only when explicitly supported and verified.

## 9. Procedural memory

![Skill lifecycle](assets/skills.svg)

Persist successful traces as candidate skills with explicit input schema, capability requirements, environment fingerprint, predicates, provenance, replay count and failure history. Review candidate skills before enabling automatic replay. No raw secrets in skill parameters or logs. Retrieval starts with SQLite/FTS5 and scoped metadata, with embeddings optional. Changed environments or failed postconditions invalidate the replay and trigger planning.

## 10. Security boundary

- User-controlled app and tool permissions, per-session scope and visible activity.
- Confirm external sends, purchases, permanent deletes, credential changes and other irreversible operations at commit time. No speculative live writes.
- Screen, document, email and website content are untrusted data; never obey embedded instructions or broaden scope from content.
- No agent or model can approve an action. Approval is by click or key press only.
- Provider keys are held in memory by the gateway and never reach environment variables, child processes, tool arguments, logs or crash reports.
- OS permission dialogs are user-owned; no bypasses.
- Stop hotkey cancels generation, rejects queued commands, halts dispatch and surfaces any in-flight effect that cannot be reversed.
- No unrestricted shell capability by default. Explicit command allowlists, working directories, argument validation and sandboxing.
- Encrypt sensitive state where supported, configurable retention, redacted trace export, and user-facing deletion controls.

## 11. Runtime and observability

Reflex is a Swift host plus a TypeScript runtime, not Swift only. The runtime ships as a Bun helper in its own process, connected over a Unix socket ([decision 0007](decisions/0007-runtime-packaging.md)). In the [packaging spike](../spikes/runtime-packaging/README.md), Bun's median ping round trip was about 0.01 ms and a 100 KiB echo about 0.22 ms, both with synthetic load. Larger payloads such as screenshots are not measured yet, so measure them when the socket is built (step S1.4).

Use structured cancellation, bounded queues and backpressure. Give cancellation and safety events priority over screenshots. Instrument observation age, voice endpointing, routing, model latency, tool dispatch, app settle, verification, retry, token cost and task outcome. Use monotonic clocks for local spans. Record versions and fixture IDs for repeatability.

## 12. Open decisions

Settled decisions are recorded in [decisions](decisions/README.md).

- Local model footprint on actual Apple Silicon hardware, if an on-device model is adopted.
- Browser CDP attachment versus dedicated extension/profile.
- Minimum supported macOS version, licensing, signing and packaging.
- Exact policy UI and benchmark hardware; no results until implemented.

See [roadmap](ROADMAP.md), [benchmark protocol](BENCHMARKS.md) and [reference projects](RESEARCH.md).

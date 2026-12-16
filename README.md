<p align="center">
  <img src="docs/assets/hero.svg" alt="Reflex: think it. Done. A local-first, real-time computer-use agent for macOS." width="100%" />
</p>

<p align="center">
  A research-driven, model-agnostic computer-use agent for macOS.
</p>

<p align="center">
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/AGENTS-AND-MODELS.md">Agents and models</a> ·
  <a href="docs/GATEWAY.md">Gateway</a> ·
  <a href="docs/TOOLS.md">Tools</a> ·
  <a href="docs/ROADMAP.md">Roadmap</a> ·
  <a href="docs/BENCHMARKS.md">Benchmarks</a> ·
  <a href="docs/RESEARCH.md">Research</a>
</p>

> **Status:** Design / pre-implementation. The diagrams describe the intended system, not shipped functionality. No speed or accuracy claims have been measured yet.

## Why Reflex?

Inspired by OpenAI's Skydive, Reflex explores whether a specialized personal desktop agent can outperform general-purpose computer-use agents on supported workflows by eliminating unnecessary model calls, network round trips and GUI interactions.

Instead of teaching an AI to click faster, teach it when it does not need to click at all.

| Design principle        | Intended advantage                                                        |
| ----------------------- | ------------------------------------------------------------------------- |
| Native-first execution  | Use OS APIs and typed tools before pixel-level interaction.               |
| Continuous perception   | Maintain a fresh desktop state from screen, audio and OS events.          |
| Adaptive intelligence   | Route simple tasks to local rules or fast models; escalate complex tasks. |
| Speculative preparation | Resolve targets and prepare safe operations while reasoning continues.    |
| Procedural memory       | Compile verified workflows into reusable, guarded skills.                 |
| Human control           | Immediate cancellation, explicit authorization and auditable outcomes.    |

## Architecture

<img src="docs/assets/architecture.svg" alt="Continuous input flows into world state, adaptive intelligence, scheduler, safety, execution, verification and skill memory" width="100%" />

Reflex is a local-first macOS agent with a native Swift host and a proposed TypeScript runtime. The screen, microphone and OS events update a versioned world state independently of model reasoning. A deterministic policy gate mediates all side effects. Execution returns verified state changes to the agent.

Read the [architecture specification](docs/ARCHITECTURE.md) for interfaces, scheduling, memory and failure modes.

## Agents and models

<img src="docs/assets/agents.svg" alt="Agents propose steps; a policy gate, your approval, an executor and a checker decide what happens" width="100%" />

Models propose. Ordinary code decides and acts. A realtime voice model hands work to a planner, readers look without changing anything, and risky steps wait for your click or key press. Read [agents and models](docs/AGENTS-AND-MODELS.md), the [gateway](docs/GATEWAY.md) that talks to providers and the [tool catalog](docs/TOOLS.md).

## Speed is a systems problem

<img src="docs/assets/latency.svg" alt="Conceptual sequential GUI execution compared with planning once and batching guarded native actions" width="100%" />

The goal is to reduce the number of decisions on the critical path, not to trade safety or correctness for speed. Reflex will prefer native APIs, then semantic browser or accessibility actions, then visual grounding when required. Independent read-only operations can run concurrently. Shared desktop writes are serialized.

## A personal agent that improves with use

<img src="docs/assets/skills.svg" alt="Verified workflows are compiled, validated, executed and checked again" width="100%" />

A successfully completed task can become a parameterized skill. On subsequent requests, the executor checks the current environment, permissions and preconditions before replay; failed verification invalidates the skill and triggers replanning.

## Example workflows (planned)

- Open an IDE, inspect a repository and explain a failing test.
- Find research papers across browser tabs and prepare a sourced summary.
- Organize selected local files after previewing the proposed changes.
- Navigate applications by voice and highlight relevant UI elements.
- Delegate coding tasks to a permitted CLI agent and inspect the resulting diff.

## Proposed stack

| Layer                | Candidate                                                      |
| -------------------- | -------------------------------------------------------------- |
| Native host          | SwiftUI / AppKit, ScreenCaptureKit, AVAudioEngine              |
| Desktop tools        | AXUIElement, CGEvent, Apple Vision, NSWorkspace                |
| Browser              | Playwright / CDP, opt-in browser profile                       |
| Runtime              | TypeScript, Bun or Node, typed IPC                             |
| Voice / intelligence | OpenAI Realtime and text models first, through our own gateway |
| Local inference      | Not in v1; MLX and on-device speech recognition are parked     |
| Memory               | SQLite / FTS5; Keychain for secrets                            |
| Evaluation           | Reproducible local fixtures, traces, OSWorld-compatible track  |

## Development roadmap

<img src="docs/assets/roadmap.svg" alt="Five development stages: desktop core, live interaction, hybrid runtime, skill compiler and evaluation" width="100%" />

See [implementation roadmap](docs/ROADMAP.md) for milestones, acceptance tests and repository layout.

## Performance objectives

| Metric                         | Initial research target          |
| ------------------------------ | -------------------------------- |
| Local action dispatch P50      | < 50 ms                          |
| User interruption P95          | < 100 ms                         |
| Voice-to-first-safe-action P50 | < 500 ms on supported commands   |
| Repeated workflow speedup      | 5 to 10× vs a matched baseline   |
| Routine task success           | > 95% on a fixed supported suite |
| Unauthorized actions           | 0 in the defined safety suite    |

These are **unvalidated targets**, not benchmark results or verified comparisons against Skydive. The [evaluation protocol](docs/BENCHMARKS.md) defines how to measure them.

## Getting started

The repo is an npm workspace (Node 22.12 or newer). Today it runs the web prototype only:

```bash
npm install
npm run dev     # http://localhost:3000
npm run check   # typecheck, lint, format, tests and contrast
```

There is no runnable agent yet. Start with the architecture and roadmap, then implement the native desktop core. Contributions and design discussion are welcome; a software license and distribution policy still need to be selected.

Built by [Harsh Sinha](https://github.com/harshsinha-12).

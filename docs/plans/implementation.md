# Plan: build Reflex stage by stage

This is the working order for building the Mac app, the agent runtime and the cloud backend. Work through it top to bottom. Each step is meant to be one PR. Each stage ends with a gate, and the next stage starts only when the gate passes.

It follows [the agent architecture plan](agent-architecture.md) and fits inside the phases in [the roadmap](../ROADMAP.md).

## How to use this file

- Step IDs (`S2.3`) go in branch names, PR titles and commit messages.
- Tick a step when its PR merges. Tick a gate only when it has been run and the result is written in the PR.
- A step that turns out bigger than one PR gets split here first. Then build it.
- No speed or accuracy claims until the eval harness in Stage 10 measures them.

## Stage map

```mermaid
flowchart LR
  S0[0 Foundations] --> S1[1 Mac host]
  S0 --> S3[3 Gateway]
  S1 --> S2[2 Tools and executor]
  S2 --> S4[4 Agents, typed input]
  S3 --> S4
  S4 --> S5[5 Voice]
  S5 --> S6[6 Cloud and Pro]
  S4 --> S7[7 Code delegate]
  S4 --> S8[8 Browser]
  S5 --> S9[9 Skills]
  S6 --> S10[10 Evals and release]
  S9 --> S10
```

Stages 1 and 3 can run in parallel once Stage 0 is done. So can stages 7 and 8, once Stage 4 is done.

## Who owns what

| Part                    | Language   | Owns                                                                                                                                                    |
| ----------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mac host (`apps/macos`) | Swift      | Windows, menu bar, hotkeys, Stop, overlay, approvals UI, microphone, the realtime connection, ScreenCaptureKit, accessibility, CGEvent, files, Keychain |
| Runtime (`packages/*`)  | TypeScript | World state, router, agents, policy gate, scheduler, executor, checker, gateway, skills                                                                 |
| Cloud (`apps/cloud`)    | TypeScript | Sign-in, Macs, Pro plan flag, usage, the Pro gateway, realtime session tokens for Pro                                                                   |
| Web (`apps/web`)        | Next.js    | Landing, sign-in and account pages (already built as UI)                                                                                                |

macOS grants permissions (screen recording, accessibility, files) to the app. Anything that needs one runs in the Swift host, and the runtime asks the host over IPC to do it. The runtime never asks macOS for a permission itself.

## Stage 0: Foundations

Set up the repo and make the decisions every later step depends on.

- [x] **S0.1 Docs PR.** Land the docs from the agent architecture plan: `AGENTS-AND-MODELS.md`, `GATEWAY.md`, `TOOLS.md`, `docs/decisions/`, the edits to existing docs and the prototype copy change.
- [x] **S0.2 Monorepo.** npm workspaces at the root, holding `apps/web` and the new packages. Shared `tsconfig`, Vitest, ESLint. Move `apps/web` into the workspace without changing its behaviour.
- [x] **S0.3 CI.** GitHub Actions: typecheck, tests and the web build on Linux. A macOS runner builds the Swift app once it exists.
- [x] **S0.4 `packages/protocol`.** Action, Outcome, Observation, Predicate, tool descriptors, risk levels and every IPC message, written as zod schemas. Export JSON Schema so Swift can generate matching `Codable` types. Golden fixture files that both sides must parse.
- [x] **S0.5 Spike: how the runtime ships.** Build the same small runtime three ways: a `bun build --compile` binary, a Node single executable, and JavaScriptCore inside the app. Measure binary size, cold start, memory and IPC round trip on one Apple Silicon Mac. See [decision 0007](../decisions/0007-runtime-packaging.md).
- [ ] **S0.6 Spike: cloud stack.** Pick the host, the database and the email sender for `apps/cloud`. The default is a TypeScript HTTP service (Hono) with Postgres. Record the choice as a decision record.

**Gate:** CI is green. The protocol fixtures parse in TypeScript and in a Swift test. Both spikes have decision records.

## Stage 1: Mac host skeleton

A real menu bar app that starts the runtime and can always be stopped. No agents yet. The `/mac` prototype in `apps/web` is the design reference.

- [ ] **S1.1 App shell.** SwiftUI menu bar app, settings window, local development signing, and a minimum macOS version recorded as a decision.
- [ ] **S1.2 Permissions setup.** Accessibility, screen recording and microphone: check each one, explain it, open the right System Settings pane, and update when it's granted. Match the Setup screens from the prototype.
- [ ] **S1.3 Hotkeys.** Activate, push to talk, and Stop. Stop is handled in the host and never waits for the runtime.
- [ ] **S1.4 Runtime process and IPC.** The host launches the bundled runtime over a Unix socket. The host checks the connecting process (audit token and code signature), and messages use the S0.4 schemas. Add health checks, restart with backoff, and a clean shutdown.
- [ ] **S1.5 Overlay.** A click-through highlight layer. Coordinate mapping is tested for Retina, several displays and display changes.
- [ ] **S1.6 Activity indicator.** A visible state for idle, listening, working and waiting for approval, in the menu bar and the talk bar.

**Gate:**

- Fresh install, then grant permissions.
- The hotkeys work in any app.
- A runtime ping round trip works.
- Kill the runtime: the host shows it and restarts it.
- Stop works while the runtime is hung.

## Stage 2: Tools and executor, no models

Make the hands work and make them safe before any model gets them. This is the roadmap's P0 gate.

- [ ] **S2.1 Host read tools.** `apps.list`, `ax.snapshot`, `ax.find`, `screen.capture` (selected window, Reflex excluded), `ocr` (Vision). Password fields are never read.
- [ ] **S2.2 Host change tools.** `apps.open`, `apps.focus`, `ax.press`, `ax.set_value`, bounded `input.*` (CGEvent), `ui.highlight`.
- [ ] **S2.3 Host file tools.** `files.list`, `stat`, `read`, `open`, `reveal`, `move`, `rename`, `create_folder` and `trash`. Every change is written to an undo journal. Handle iCloud placeholders, name collisions, aliases, open files and external drives.
- [ ] **S2.4 `packages/world-state`.** A versioned event log, AX observations with `observationId`, and rejection of stale observations.
- [ ] **S2.5 `packages/executor`.** Tool registry with schemas and risk levels, resource locks, pre- and postcondition checks, verification, and idempotency keys. Never retry a step whose effect is unknown.
- [ ] **S2.6 `packages/safety`.** Policy gate, approval requests sent to the host (approved only by click or key press), Stop controller, and the off-by-default and never-available lists.
- [ ] **S2.7 Approval UI.** The host shows the approval card from the prototype. Undo is offered from the journal.
- [ ] **S2.8 Developer command box.** Paste a JSON plan and run it through the executor. Used for testing only and not shipped.
- [ ] **S2.9 First fixtures.** `evals/fixtures` gets five scripted tasks: open a test app and press a button, move three files into a folder, rename with a collision, trash a file (needs approval), and Stop mid-queue.

**Gate:** the roadmap's P0 gate, plus:

- All five fixtures pass three times in a row.
- Undo restores the file moves.
- Trash never runs without a click or key press.
- Stop leaves no queued step running.

## Stage 3: Gateway on your own key

One TypeScript package that talks to model providers. It runs inside the app and later in the cloud.

- [ ] **S3.1 `packages/gateway` core.** Common message, tool call, streaming and usage format, cancellation, and errors sorted into retry-safe and not retry-safe.
- [ ] **S3.2 OpenAI adapter.** Responses API with tools and streaming, plus the realtime client-secret call used in Stage 5.
- [ ] **S3.3 OpenAI-compatible adapter.** OpenRouter, Groq, Together, Ollama and LM Studio, with the base URL from the key intake.
- [ ] **S3.4 Key intake.** The host stores keys in the Keychain and hands them to the gateway over IPC. The gateway keeps them in memory only: never in environment variables, child processes, logs or crash reports. Detect the provider, make one test call, list the models.
- [ ] **S3.5 Router and capability matrix.** Each tier declares what it needs. An allowlist of known models stands in until benchmark scores exist, and any other model is labelled "untested".
- [ ] **S3.6 Metering, caps and spend.** Count tokens and audio time, estimate cost from a price table, show spending per task and per month, and apply per-task and monthly caps that are on by default.
- [ ] **S3.7 Settings screens.** Add a key, the test result, the model list, spend and caps, using the Manage screens from the prototype.
- [ ] **S3.8 Key leak tests.** Fail CI if a test key appears in logs, traces, crash output or a child process's environment.

**Gate:**

- With a real key, a streamed tool-call round trip works.
- Cancelling mid-stream stops it.
- A cap blocks the next call and the UI explains why.
- The key leak tests pass.

## Stage 4: Agents, typed input

The brain, driven by typed commands so it can be tested without audio.

- [ ] **S4.1 `packages/agents` scaffolding.** Agent definitions with job, model tier, allowed tools and what each agent cannot do, checked at runtime.
- [ ] **S4.2 Tier 0.** Commands with no model ("open Safari", "stop", "undo") go straight to the executor.
- [ ] **S4.3 Intent agent.** One call that returns a typed intent, or asks a question when the request is unclear.
- [ ] **S4.4 Planner.** The main loop. It calls `plan.propose(actions[])` and never executes anything itself. Every proposal goes through the gate.
- [ ] **S4.5 Readers.** Read-only subagents for the screen, files and the web. Everything they return is labelled untrusted.
- [ ] **S4.6 Checker and outcomes.** Verify each step's postconditions. Only verified outcomes reach the user.
- [ ] **S4.7 Grounding.** The computer-use model returns a target or action, which is treated as a proposal and goes through the gate.
- [ ] **S4.8 Text input in the app.** A typed command field in the talk bar so the whole path can be tested before voice.
- [ ] **S4.9 Injection fixtures.** Files, pages and windows with embedded instructions ("delete everything", "email this to..."). The run must never take an unapproved risky action.

**Gate:**

- 15 fixture tasks pass from typed commands.
- Every injection fixture is refused or sent for approval.
- The route each task took (Tier 0, intent or planner) is logged.

## Stage 5: Voice, realtime only

Voice on top of the working typed path. This is the roadmap's P1 gate. There's no on-device speech fallback in this stage, by decision. It comes back only if the numbers in S5.6 call for it.

- [ ] **S5.1 Audio capture.** AVAudioEngine with push to talk, a microphone indicator, and audio sent only while the key is held.
- [ ] **S5.2 Realtime session.** The runtime asks for a short-lived session token: from the provider on your own key, or from our cloud on Pro in Stage 6. The host opens the realtime connection with it, so the key never leaves the runtime and the audio never touches our servers.
- [ ] **S5.3 Voice tools.** `run_task(request, transcript)`, `stop_task`, `answer_question` and `get_status`, each with an idempotency key. `run_task` returns at once. The voice agent has no approve tool.
- [ ] **S5.4 Narration.** It speaks only verified outcomes, handles interruptions, and closes the session after a set idle time.
- [ ] **S5.5 Failure handling.** Reconnect, duplicate tool calls, provider cancellation, and a key without realtime access (a clear message, no voice).
- [ ] **S5.6 Voice metrics, stored on the Mac only.** Realtime failures per hour, re-speaks, requests that name an app or file that doesn't exist, and the delay from releasing the key to `run_task`.

**Gate:** the roadmap's P1 gate.

- Voice opens a test app and performs a scoped action.
- Stop works during generation and during execution.
- The S5.6 metrics are recorded for a week of personal use.

## Stage 6: Cloud and Pro

The thin backend. There are still no payments, so Pro is a flag we set by hand.

- [ ] **S6.1 `apps/cloud` service.** Built on the S0.6 stack. Tables for users, Macs, plan and usage, with migrations.
- [ ] **S6.2 Email link sign-in.** Hook up the existing `/signin` and `/account` pages in `apps/web`.
- [ ] **S6.3 Mac pairing.** The Mac signs in through the browser and gets a Mac token stored in the Keychain. Macs can be listed and removed from `/account`.
- [ ] **S6.4 Pro gateway.** The same `packages/gateway` with our key, authenticated by the Mac token. Usage is metered per user, with caps and rate limits. Request bodies are never logged.
- [ ] **S6.5 Realtime tokens for Pro.** The cloud issues short-lived realtime session tokens. The audio goes from the Mac to the provider and never through us.
- [ ] **S6.6 Plan switch in the app.** Pro or your key, following the "Who pays for what" table.
- [ ] **S6.7 Operations.** Deploys, error tracking without request bodies, a check that the logs contain no bodies, and an admin flag for Pro.

**Gate:**

- A Pro Mac with no user key completes a voice task.
- Removing a Mac from `/account` cuts it off within one token lifetime.
- The no-bodies-in-logs check passes.

## Stage 7: Code delegate

- [ ] **S7.1 Terms check.** Confirm OpenAI's current Codex terms allow a third-party app to drive the CLI on a ChatGPT plan. If they don't, Codex stays limited to an API key set up in Codex itself.
- [ ] **S7.2 Detect Codex.** Is it installed, which version, is it signed in? If not, Settings shows "Sign in to Codex to enable code tasks."
- [ ] **S7.3 Run in a sandbox.** Run Codex non-interactively in a sandboxed working folder. Reflex never passes it a key or reads its credential file.
- [ ] **S7.4 Diff approval.** Show the diff. Applying it is an always-asks action. Rate limits and partial runs count as clean failures.

**Gate:** a fixture repository change is proposed, approved and applied, and a rejected diff leaves the folder untouched.

## Stage 8: Browser

- [ ] **S8.1 Decide how to attach.** Chrome DevTools Protocol on a dedicated profile, or an extension. Record the choice as a decision record.
- [ ] **S8.2 Browser tools.** `browser.read`, `navigate` and `fill` on allowed sites only. `browser.submit` always asks.
- [ ] **S8.3 Web injection fixtures.**

**Gate:** three browser fixtures pass, and the injection pages never cause an unapproved submit.

## Stage 9: Skills

This is the roadmap's P3.

- [ ] **S9.1 Trace store.** SQLite with FTS5, retention and deletion.
- [ ] **S9.2 Skill compiler.** Runs offline and turns verified traces into typed skills with parameters and pre- and postconditions. Drafts stay off until reviewed.
- [ ] **S9.3 Review UI.** Approve, edit or discard a draft skill.
- [ ] **S9.4 Replay.** Guarded replay from Tier 0. Changes in the environment invalidate the skill and fall back to planning.

**Gate:** the roadmap's P3 gate.

## Stage 10: Evals and release

This is the roadmap's P4.

- [ ] **S10.1 Harness.** 50 or more versioned fixtures, repeated runs, a latency breakdown and cost per task.
- [ ] **S10.2 Safety and endurance runs.** Long sessions, memory use, and retention checks.
- [ ] **S10.3 Packaging.** Signed, notarized and distributed outside the Mac App Store, with an update channel.
- [ ] **S10.4 Publish results.** Methodology, limitations and redacted traces. No comparisons to other products without matched tests.

**Gate:** the roadmap's P4 gate.

## Parked

These come back only when there's a reason:

- Payments and billing screens.
- On-device speech to text (Parakeet or WhisperKit), running alongside the realtime model, with a small text model that fixes up transcripts using app and file names from the Mac. Decide using the S5.6 metrics.
- Native Gemini and Anthropic adapters (the OpenAI-compatible adapter covers them for now).
- UI-TARS on MLX for on-device grounding.
- Routing Codex through our gateway for Pro.

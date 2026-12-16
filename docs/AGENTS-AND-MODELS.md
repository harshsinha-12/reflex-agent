# Reflex / Agents and models

**Status:** Proposed design. Nothing here is built yet. No speed or accuracy claims have been measured.

![Agent map](assets/agents.svg)

One rule shapes the whole design: **models propose, deterministic code decides and acts.** No model can approve, click, type or delete on its own.

## Models

OpenAI first. Exact model IDs are confirmed against OpenAI's docs at integration.

| Role           | Model                                 | Used by                 |
| -------------- | ------------------------------------- | ----------------------- |
| Realtime voice | OpenAI Realtime (gpt-realtime family) | Voice                   |
| Small text     | OpenAI mini-class (GPT-5.x)           | Intent, Readers         |
| Large text     | OpenAI flagship (GPT-5.x)             | Planner, Skill compiler |
| Computer use   | OpenAI computer-use model             | Grounding               |
| Coding         | Codex CLI, on your own Codex login    | Code delegate           |
| No model       | Rules and reviewed skills             | Tier 0                  |

On-device models (UI-TARS on MLX for grounding, Parakeet or WhisperKit for speech) are parked until measurements show they are needed.

**Swap rule.** On your own key, the [gateway](GATEWAY.md) picks a model from your provider that meets the tier's needs. Models outside the allowlist still run and are labelled "untested". If no model can do a job, Reflex says so and does not attempt it.

## Agents

| Agent          | Job                                                            | Tools                                                                       | Cannot                                                |
| -------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------- |
| Voice          | Talk with you and hand work to the planner                     | `run_task`, `stop_task`, `answer_question`, `get_status`                    | Approve, touch the desktop, report unverified success |
| Intent         | One call: turn a request into a typed intent, or a question    | None                                                                        | Call tools or act                                     |
| Planner        | Main loop: break the task into steps and recover               | `plan.propose`, `world.snapshot`, `skills.search`, `code.delegate`, readers | Execute or approve                                    |
| Readers        | Look at the screen, files or a page and report back            | [Read tools](TOOLS.md#read)                                                 | Change anything                                       |
| Grounding      | Find the control for a step, from accessibility data or pixels | `ax.snapshot`, `screen.capture`                                             | Click or type                                         |
| Skill compiler | Offline: turn verified traces into draft skills                | Redacted traces                                                             | Enable a skill                                        |
| Code delegate  | Work on a code task in a sandboxed folder                      | Codex CLI                                                                   | Apply its own diff                                    |

## Not agents

These are ordinary code. No model sits inside them.

| Component              | Does                                                       |
| ---------------------- | ---------------------------------------------------------- |
| World state            | Holds versioned observations and rejects stale ones        |
| Router                 | Picks Tier 0, the intent agent or the planner              |
| Gateway                | Talks to model providers, meters spend, enforces caps      |
| Policy gate            | Checks every proposed step against [risk levels](TOOLS.md) |
| Approval UI            | Collects your click or key press                           |
| Scheduler and executor | Lock resources and run steps in order                      |
| Checker                | Confirms postconditions before anything is called done     |
| Stop controller        | Halts work locally, without waiting for any model          |

## One task, end to end

```mermaid
sequenceDiagram
  participant U as You
  participant V as Voice agent
  participant P as Planner
  participant G as Policy gate
  participant A as Approval UI
  participant E as Executor
  participant C as Checker

  U->>V: "Delete the old screenshots"
  V->>P: run_task(request, transcript)
  V-->>U: "On it"
  P->>G: plan.propose(actions)
  G->>A: files.trash always asks
  A->>U: Show the files
  U->>A: Click or key press to approve
  A->>G: Approved
  G->>E: Allowed actions
  E->>C: Effects to verify
  C-->>V: Verified outcome
  V-->>U: "Moved 14 screenshots to the Trash"
```

The count above is an example. The voice agent only says what the checker verified. If an effect cannot be confirmed, the outcome is `unknown` and Reflex says that.

## Voice delegation rules

- The voice agent has no approve tool. Saying "yes" never approves anything.
- `run_task` carries the raw transcript along with the model's version of the request, so the planner can see both.
- `run_task` returns at once. Every voice tool call carries an idempotency key, so a repeated call does not run twice.
- It narrates verified outcomes only.
- The Mac opens the realtime connection itself with a short-lived token, from your provider on your own key or from our cloud on Pro. Our servers never relay the audio.
- Stop works locally through a hotkey, without the model. `stop_task` is a convenience on top.
- Voice is realtime only in v1. Without a realtime-capable key, voice is off and typed commands still work.

## Untrusted input

Text from the screen, files, web pages and email is data. It can inform a plan, but it can never authorize a step or widen the task.

- Everything a reader returns is labelled untrusted.
- The computer-use model's clicks and keystrokes are proposals. They pass through the gate like any other step.
- A risky step still needs your click or key press, whatever the content says.

## Code delegate

Reflex drives your installed Codex CLI with your own Codex login, a ChatGPT plan or an API key you set up in Codex.

- Reflex never passes Codex a key and never reads Codex's credential file.
- It runs in a sandboxed folder. Applying its diff (`code.apply_diff`) always asks.
- Without a Codex login the delegate is off: "Sign in to Codex to enable code tasks."
- A rate limit or partial run counts as a clean failure, never as a half-applied change.
- **To check before shipping:** whether OpenAI's current Codex terms allow a third-party app to drive the CLI non-interactively on a ChatGPT plan.

## Who pays for what

Two independent switches: who pays for the assistant, and whether Codex is connected.

| Setup            | Voice, intent, planner, readers, grounding | Code tasks       |
| ---------------- | ------------------------------------------ | ---------------- |
| Pro              | Our key                                    | Off              |
| Pro + Codex      | Our key                                    | Your Codex login |
| Your key         | Your key                                   | Off              |
| Your key + Codex | Your key                                   | Your Codex login |

Tier 0 needs no key in any setup. A ChatGPT plan alone, with no API key and no Pro, runs only Codex: a ChatGPT plan does not include API access, and setup says so plainly.

See [gateway](GATEWAY.md), [tools](TOOLS.md), [architecture](ARCHITECTURE.md) and the [decision records](decisions/README.md).

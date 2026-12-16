# Reflex / Model gateway

**Status:** Proposed design. Nothing here is built yet.

The gateway is the only code that talks to a model provider. Agents ask it for a capability and a tier. It picks the model, makes the call and counts the cost.

## One package, two places

```mermaid
flowchart LR
  subgraph Mac["Your Mac"]
    K[(Keychain)] --> H[Swift host]
    H -->|IPC, held in memory| GW[packages/gateway]
    A[Agents] --> GW
  end
  subgraph Cloud["Reflex cloud (Pro only)"]
    CG[packages/gateway with our key]
  end
  GW -->|your key| P[Model provider]
  A -->|Pro| CG
  CG --> P
```

- **Your key:** the gateway runs inside the app. The key stays in your Mac's Keychain and your requests never touch our servers.
- **Pro:** the same package runs in our cloud with our key, authenticated by your Mac.

## Components

| Component         | Does                                                        |
| ----------------- | ----------------------------------------------------------- |
| Key intake        | Detects the provider, makes one test call, lists the models |
| Provider registry | Holds each provider's base URL, adapter and auth style      |
| Capability matrix | Records what each model can do                              |
| Common format     | One shape for messages, tool calls, streaming and usage     |
| Router policy     | Picks a model that meets the tier's minimum bar             |
| Fallback          | Retries only calls that are safe to repeat                  |
| Cancellation      | Aborts a stream the moment Stop is pressed                  |
| Metering          | Counts tokens and audio time, estimates cost, applies caps  |

## Capability matrix

```ts
type Capability =
  'tools' | 'streaming' | 'structured_output' | 'vision' | 'computer_use' | 'realtime';

type ModelInfo = {
  provider: string;
  model: string;
  capabilities: Capability[];
  status: 'allowlisted' | 'untested';
};

type TierRequirement = {
  tier: 'intent' | 'planner' | 'reader' | 'grounding' | 'voice' | 'compiler';
  needs: Capability[];
};
```

The final schema is written in `packages/protocol`.

## Router policy

- Each tier declares what it needs and has a minimum bar.
- Until benchmark scores exist, the bar is an **allowlist** of known models. Other models still run and are labelled "untested" in Settings.
- Later, Settings shows quality labels based on harness scores.
- If nothing meets a tier's needs, the gateway says which capability is missing. It does not quietly pick a weaker model.

## Fallback

- Never retry a call that may have changed something. A timeout after a tool call was issued is `unknown`, not a failure to repeat.
- Retry only errors known to be safe, such as a connection that was never established, with a small budget.
- Fall back to another model only if it meets the same tier's needs.

## Metering and caps

- Spending is shown per task and per month.
- Per-task and monthly caps are **on by default** and editable. A blocked call says which cap stopped it.
- Cost is an estimate from a price table. Your provider's bill is the truth.
- Realtime audio is billed by time. Audio is sent only while push to talk is held, and the session closes after a set idle time.

## Privacy

- No request bodies are logged, on your Mac or in our cloud. Password fields are stripped before anything leaves.
- Keys are held in memory only. They never go into environment variables, child processes, tool arguments, logs, traces or crash reports. Tests fail the build if a key appears in any of them.
- Settings names the provider each request goes to and links to its data policy. "Never stored on our servers" does not describe what your provider keeps.
- For Pro we check eligibility for zero data retention. We do not assume it.

## Realtime sessions

The host opens the realtime connection with a short-lived token, so audio never passes through our servers.

| Setup    | Who issues the token                               |
| -------- | -------------------------------------------------- |
| Your key | The provider, requested by the gateway on your Mac |
| Pro      | Our cloud. It never relays the audio               |

Voice is realtime only in v1. A key without realtime access (for example Groq or OpenRouter) means no voice, and typed commands still work. The app says so plainly.

## Adapters

| Order | Adapter           | Covers                                                                      |
| ----- | ----------------- | --------------------------------------------------------------------------- |
| 1     | OpenAI            | Responses API and Realtime                                                  |
| 2     | OpenAI-compatible | OpenRouter, Groq, Together, Ollama, LM Studio, Gemini's compatible endpoint |
| Later | Gemini native     |                                                                             |
| Later | Anthropic native  |                                                                             |

## Build or buy

We do not embed a Python proxy in a Mac app. The Vercel AI SDK and the Portkey gateway are candidates to evaluate behind our own interface, so either can be swapped out. OpenRouter keys are accepted as they are.

Codex is not part of the gateway. It runs on your own Codex login: see [agents and models](AGENTS-AND-MODELS.md#code-delegate).

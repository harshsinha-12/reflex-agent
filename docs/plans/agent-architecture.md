# Plan: write the agent, model, gateway and tools design into the repo

## Context

The backend design was settled in discussion:

- OpenAI-first models.
- A realtime voice model that delegates to a text planner.
- One planner loop with read-only subagents.
- Deterministic gate, executor and checker.
- A typed tool catalog with risk levels.
- A universal router and gateway that accepts any user key.

None of this is in the repo yet. `docs/ARCHITECTURE.md` still says "Gemini Live or OpenAI Realtime" and lists provider selection as an open decision.

Goal: one reviewable PR that records these decisions so the P0 and P1 work builds against them, then merge it. This plan lands first in its own PR. The docs PR follows once the plan is approved.

**Decisions to record (agreed on 16 December 2026):**

- **Models:** OpenAI-first. Exact model IDs are confirmed against OpenAI's docs at integration, because sources disagreed on names.
- **User keys:** stay on each Mac in the Keychain. The gateway runs inside the app for your own keys. The cloud gateway serves Pro only. Free requests never pass through our servers, which matches the current site copy.
- **Voice:** realtime only in v1. On-device speech to text (Parakeet, WhisperKit as backup) and a fix-up text model are parked until voice metrics show they are needed.
- **No agent can approve.** Approvals happen only by click or key press. Stop works locally.

## Review findings

A self-review of the first draft found these gaps. Each one now has a home in the files below.

| Gap                                                                                                                                 | Change                                                                                                                                                                                                           | Lands in                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Keys leave the Keychain into the TypeScript runtime with no rules for handling them                                                 | Keys are held in memory only by the gateway. They never go into environment variables, child processes, tool arguments, logs, traces or crash reports. Redaction is tested.                                      | `GATEWAY.md` privacy, `ARCHITECTURE.md` security               |
| Codex CLI needs credentials. Our key can never go to a user's Mac, and handing it a Keychain key would break the child-process rule | Reflex drives the user's installed Codex CLI with the user's own Codex login (a ChatGPT plan or Codex's own API key). Reflex never passes it a key (answer 1)                                                    | `AGENTS-AND-MODELS.md`, `GATEWAY.md`                           |
| No spending limit when users bring their own keys; realtime audio is billed by the minute                                           | Spending is shown, and local per-task and monthly caps are on by default and editable. The realtime session closes after a set idle time, and audio is sent only while push to talk is held.                     | `GATEWAY.md` metering                                          |
| "Never stored on our servers" says nothing about the model provider                                                                 | Settings names the provider that receives screen text and audio, and links to its data policy. For Pro, we check eligibility for zero data retention and do not assume it.                                       | `GATEWAY.md` privacy                                           |
| Prompt injection from screen text, web pages, file contents and emails                                                              | Everything a reader agent returns is labelled untrusted data. It can inform a plan but never authorize a step. Every proposal still passes the policy gate, and anything risky still needs a click or key press. | `AGENTS-AND-MODELS.md`, `TOOLS.md`, `ARCHITECTURE.md` security |
| The computer-use model returns actions, not only targets                                                                            | Its clicks and keystrokes are treated as proposals. They go through the gate like any other step, and it never touches the keyboard or mouse directly.                                                           | `AGENTS-AND-MODELS.md` grounding                               |
| The "minimum bar per tier" depends on harness scores that do not exist yet                                                          | Use an allowlist of known models per tier until the benchmark harness produces scores. Unlisted models work but are labelled "untested".                                                                         | `GATEWAY.md` router                                            |
| Unclear how a realtime session starts                                                                                               | With your own key, the Mac connects straight to the provider. On Pro, the cloud issues a short-lived session token and never relays the audio.                                                                   | `GATEWAY.md`, `AGENTS-AND-MODELS.md` voice                     |
| How the TypeScript runtime ships inside a Swift app is not decided                                                                  | Recorded as an open decision (a bundled Node or Bun binary, or JavaScriptCore). Not decided here.                                                                                                                | `ARCHITECTURE.md` open decisions                               |
| Two verification steps depend on the network or on lazy rendering                                                                   | Made the Mermaid CLI and GitHub render checks best effort, each with a fallback                                                                                                                                  | Verification below                                             |

## Answers from review

1. **Code delegate:** uses your own Codex login, on any plan. Reflex never passes Codex a key and never reads Codex's credential file. Pro does not pay for Codex in v1. Routing Codex through our gateway with a short-lived, metered token is a possible later step.
2. **Spend caps for your own keys:** per-task and monthly caps, on by default, with spending shown per task and per month.
3. **Where decisions live:** one record per decision in `docs/decisions/`.
4. **PR flow:** this plan PR first. The docs PR follows after approval.

See [the implementation plan](implementation.md) for the build order.

## Who pays for what

There are two plans and one optional connection, which makes two independent switches:

- **Assistant:** Reflex Pro (our key, through the cloud gateway) or your key (from the Keychain, through the gateway on the Mac).
- **Code tasks:** Codex connected (your installed Codex CLI with your own login) or off.

| Setup            | Voice, intent, planner, readers, grounding | Code tasks       |
| ---------------- | ------------------------------------------ | ---------------- |
| Pro              | Our key                                    | Off              |
| Pro + Codex      | Our key                                    | Your Codex login |
| Your key         | Your key                                   | Off              |
| Your key + Codex | Your key                                   | Your Codex login |

Tier 0 needs no key in any setup.

Edge cases the docs must cover:

- **A key without realtime access** (for example Groq or OpenRouter): voice is unavailable in v1, and typed commands still work. The app says so plainly.
- **No Codex login:** the code delegate is off. Settings shows "Sign in to Codex to enable code tasks."
- **A ChatGPT plan only, with no API key and no Pro:** only Codex works, because a ChatGPT plan does not include API access. Setup says plainly that the assistant needs an API key or Pro.
- **Codex rate limits** on ChatGPT plans: the checker treats "rate limited" as a clean failure, never as a half-applied change.
- **To check before shipping:** whether OpenAI's current Codex terms allow a third-party app to drive the CLI non-interactively on a ChatGPT plan.

## Branch and PR

- **Branch:** `orchestrator/reflex-design/agent-architecture`, from `origin/main`.
- **Five staged commits**, listed under "Files" below.
- **PR into `main`**, claimed by this session, then merged with `--match-head-commit` once the checks under Verification pass.

## Files

### New: `docs/AGENTS-AND-MODELS.md` (commit 1)

- **Model roster:** OpenAI Realtime, GPT-5.x mini-class, GPT-5.x flagship, OpenAI computer-use, Codex CLI, optional UI-TARS on MLX, and "no model" for Tier 0.
- **Swap rule:** the router replaces each model for users on their own keys.
- **Seven agents,** each with job, model, tools, and what it cannot do:
  - Voice
  - Intent
  - Planner
  - Readers
  - Grounding
  - Skill compiler
  - Code delegate
- **Deterministic components** (not agents): world state, router, policy gate, approval UI, scheduler, executor, checker, stop controller, gateway.
- **Voice delegation rules:**
  - The voice agent has no approve tool.
  - `run_task` carries the raw transcript.
  - It narrates only verified outcomes.
  - Stop works locally.
  - Tool calls carry an idempotency key, and `run_task` returns at once.
- **Trust labels:** everything a reader agent returns is untrusted data. The computer-use model's actions are proposals that pass through the gate.
- **Code delegate:** drives your installed Codex CLI with your own Codex login, on any plan. Reflex never passes it a key. It runs in a sandboxed folder, and applying its diff needs approval.
- **Who pays for what:** the two-switch table from this plan.
- **Diagram:** a Mermaid sequence for one task (voice, router, planner, gate, approval, executor, checker, narration).
- **Visual:** `docs/assets/agents.svg`, a new agent map in the brand's light style (cream `#F3F1EC`, ink `#15140F`, orange `#E4572E`). The existing SVGs are dark. Restyling them is out of scope; I'll mention it in the PR.

### New: `docs/GATEWAY.md` (commit 2)

- **Two deployments of one package:**
  - Inside the Mac app, with your own keys from the Keychain.
  - In the cloud, for Pro with our OpenAI key.
  - Includes a diagram.
- **Components:**
  - Key intake: detect the provider, make one test call, list the models.
  - Provider registry.
  - Capability matrix, as a TypeScript type.
  - Common message, tool call and usage format.
  - Router policy: each tier declares what it needs and has a minimum bar. Until harness scores exist, the bar is an allowlist of known models. Other models run but are labelled "untested".
  - Fallback rules: never retry a call that may have changed something.
  - Cancellation.
  - Metering: spending is shown per task and per month, with local per-task and monthly caps that are on by default and editable. The realtime session closes when idle.
  - Privacy:
    - No request bodies are logged, and password fields are stripped.
    - Keys never go into environment variables, child processes, tool arguments, logs or crash reports.
    - Settings names the provider each request goes to and links to its data policy.
- **Realtime sessions:** with your own key, the Mac connects straight to the provider. On Pro, the cloud issues a short-lived session token and never relays audio.
- **Adapter order:**
  1. OpenAI (Responses API and Realtime)
  2. OpenAI-compatible (covers OpenRouter, Groq, Together, Ollama, LM Studio, and Gemini's compatible endpoint)
  3. Gemini native
  4. Anthropic native
- **No realtime key:** without a realtime-capable key, voice is off and typed commands still work. On-device speech to text is parked.
- **Build vs buy:** no embedded Python proxy. Evaluate the Vercel AI SDK or Portkey behind our own interface. Accept OpenRouter keys.
- **Model quality labels in Settings,** based on harness scores.

### New: `docs/TOOLS.md` (commit 3)

- **The execution ladder:** native API, then accessibility, then keyboard and mouse, then vision.
- **Worked examples:**
  - "Open my Invoices folder"
  - "Organize my desktop"
  - "Delete the old screenshots"
  - A UI-only task, Night Shift
- **Action example:** written to match the existing `Action` type in `docs/ARCHITECTURE.md` §5 (`capability`, `args`, `resources`, `dependsOn`, `preconditions`, `postconditions`, `deadlineMs`, `idempotencyKey`).
- **Tool catalog by risk:** read, change, always asks, off by default, never available. Each tool lists which agents or components may call it.
- **Untrusted input:** results from read tools such as `screen.capture`, `ocr`, `files.read` and `browser.read` are labelled as data. Instructions found inside them are never followed without the gate and, where needed, approval.
- **macOS notes:**
  - The Desktop, Documents and Downloads permission prompts.
  - Shipping as a notarized app outside the Mac App Store.
  - The undo journal.
  - Edge cases: iCloud placeholders, name collisions, aliases, open files, `.DS_Store`, external drives.

### Edits (commit 4)

- **`docs/ARCHITECTURE.md`:**
  - Add a "Voice layer" section.
  - Update "Intelligence tiers" with the model per tier and a link to the new doc.
  - Add a short "Model gateway" section linking `GATEWAY.md`.
  - Add these rules to the security section:
    - No agent can approve.
    - Content read from the screen, files or the web is untrusted.
    - Keys never reach child processes.
  - In open decisions:
    - Remove "provider selection" and link to `docs/decisions/` instead.
    - Add how the TypeScript runtime ships inside the Swift app.
- **New: `docs/decisions/`**, one short record per decision. Each has a date, the context, the decision and its consequences. Files:
  - `README.md`: the format and an index.
  - `0001-openai-first-models.md`
  - `0002-user-keys-stay-on-the-mac.md`
  - `0003-realtime-voice-delegates.md`
  - `0004-no-agent-can-approve.md`
  - `0005-code-delegate-uses-your-codex-login.md`
  - `0006-spend-caps-on-by-default.md`
  - Renumber the sections.
- **`docs/ROADMAP.md`:**
  - P1 adds the gateway (OpenAI and OpenAI-compatible adapters), and the realtime delegate. Local speech recognition is listed as parked.
  - The repository layout gains `packages/gateway`, `packages/voice` and `packages/agents`.
  - Replace the em dashes in the phase headings with a colon.
- **`docs/RESEARCH.md`:** add candidates to evaluate: WhisperKit, speech-swift (Parakeet), Codex CLI, the Vercel AI SDK, the Portkey gateway, OpenRouter.
- **`README.md`:**
  - Link the three new docs in the top nav.
  - Add an "Agents and models" section with `agents.svg`.
  - Update the "Proposed stack" rows for voice and intelligence, and local inference.
  - Change "5–10×" to "5 to 10×".

### Prototype copy (commit 5)

Make OpenAI the default provider in the Mac prototype, so it matches the docs:

- `apps/web/components/mac/Setup.tsx`: provider order OpenAI, Gemini, with OpenAI as the default.
- `apps/web/components/mac/Manage.tsx`: "OpenAI, with your key"; "OpenAI did not accept it."

Out of scope: the Figma file, which still says Gemini in two places. I'll note it in the PR.

## Verification

1. **Dashes:** no em dashes in any changed file, checked with `perl` for `\xe2\x80\x94`.
2. **Links:** every relative link and image in the changed Markdown files resolves, checked with a small script.
3. **Mermaid:** every block parses with `@mermaid-js/mermaid-cli` pointed at the local Chrome. This is best effort because installing it needs the network. If it can't run, step 8 is the check.
4. **SVG:** render `agents.svg` in headless Chrome, screenshot it, and check it by eye.
5. **Consistency:**
   - The `Action` JSON in `TOOLS.md` uses only fields from the §5 type.
   - Agent and tool names match across the three docs. I'll check with grep.
6. **Web:**
   - `npm run typecheck` and `npm run build` in `apps/web`.
   - The headless Chrome checks for `/mac` and `/system` against `next start`.
7. **Privacy scan:** no local paths, emails, keys or Figma links in the diff.
8. **After push:** open the rendered `AGENTS-AND-MODELS.md` on GitHub in headless Chrome and take a screenshot once the Mermaid diagram has loaded. GitHub renders Mermaid lazily, so if headless capture fails, check it by eye in a normal browser and say so in the PR. Then merge and confirm `main` equals the tested head.
9. **Review rules:** check each item in the review findings table against the doc it is meant to land in.

# Plan: write the agent, model, gateway and tools design into the repo

## Context

Over the last few messages we settled the backend design in chat:
- OpenAI-first models.
- A realtime voice model that delegates to a text planner.
- One planner loop with read-only subagents.
- Deterministic gate, executor and checker.
- A typed tool catalog with risk levels.
- A universal router and gateway that accepts any user key.

None of this is in the repo yet. `docs/ARCHITECTURE.md` still says "Gemini Live or OpenAI Realtime" and lists provider selection as an open decision.

Goal: one reviewable PR that records these decisions so the P0 and P1 work builds against them, then merge it.

**Decisions to record (agreed on 16 December 2026):**
- **Models:** OpenAI-first. Exact model IDs are confirmed against OpenAI's docs at integration, because sources disagreed on names.
- **User keys:** stay on each Mac in the Keychain. The gateway runs inside the app for your own keys. The cloud gateway serves Pro only. Free requests never pass through our servers, which matches the current site copy.
- **Voice:** realtime delegate first. On-device speech recognition (Parakeet, WhisperKit as backup) is the fallback and the fast path.
- **No agent can approve.** Approvals happen only by click or key press. Stop works locally.

## Branch and PR

- **Branch:** `orchestrator/reflex-design/agent-architecture`, from `origin/main`.
- **Five staged commits**, listed under "Files" below.
- **PR into `main`**, claimed by this session, then merged with `--match-head-commit` once the checks under Verification pass.

## Files

### New: `docs/AGENTS-AND-MODELS.md` (commit 1)
- **Model roster:** OpenAI Realtime, GPT-5.x mini-class, GPT-5.x flagship, OpenAI computer-use, Codex CLI, Parakeet or WhisperKit, optional UI-TARS on MLX, and "no model" for Tier 0.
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
  - Router policy: each tier declares what it needs, with a minimum bar per tier.
  - Fallback rules: never retry a call that may have changed something.
  - Cancellation, metering, and privacy (no logged request bodies, password fields stripped).
- **Adapter order:**
  1. OpenAI (Responses API and Realtime)
  2. OpenAI-compatible (covers OpenRouter, Groq, Together, Ollama, LM Studio, and Gemini's compatible endpoint)
  3. Gemini native
  4. Anthropic native
- **Realtime fallback:** without a realtime-capable key, the app falls back to local speech recognition.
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
  - Add "no agent can approve" to the security section.
  - In open decisions, remove "provider selection" and record the decisions above.
  - Renumber the sections.
- **`docs/ROADMAP.md`:**
  - P1 adds the gateway (OpenAI and OpenAI-compatible adapters), the realtime delegate, and the local speech-recognition fallback.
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
3. **Mermaid:** every block parses, using `@mermaid-js/mermaid-cli` pointed at the local Chrome.
4. **SVG:** render `agents.svg` in headless Chrome, screenshot it, and check it by eye.
5. **Consistency:**
   - The `Action` JSON in `TOOLS.md` uses only fields from the §5 type.
   - Agent and tool names match across the three docs. I'll check with grep.
6. **Web:**
   - `npm run typecheck` and `npm run build` in `apps/web`.
   - The headless Chrome checks for `/mac` and `/system` against `next start`.
7. **Privacy scan:** no local paths, emails, keys or Figma links in the diff.
8. **After push:** open the PR page in headless Chrome and screenshot the rendered `AGENTS-AND-MODELS.md` to confirm the diagram and SVG render on GitHub. Then merge and confirm `main` equals the tested head.

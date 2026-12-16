# Reflex / Research and implementation references

These are candidate references, not adopted dependencies or validated performance claims. Review licenses, maintenance, platform compatibility, model weights and reproducibility before integration.

| Reference                                                                                          | Investigation                                          |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [Apple ScreenCaptureKit](https://developer.apple.com/documentation/screencapturekit)               | Native capture, frame metadata and window filtering    |
| [Apple Accessibility](https://developer.apple.com/documentation/applicationservices/accessibility) | Semantic desktop UI inspection and actions             |
| [Peekaboo](https://github.com/openclaw/Peekaboo)                                                   | macOS desktop tool design                              |
| [Microsoft Hybrid Computer Use](https://github.com/microsoft/Hybrid-Computer-Use)                  | Semantic/visual actions, batching and state validation |
| [Agent S](https://github.com/simular-ai/Agent-S)                                                   | Planning, grounding and recovery                       |
| [OmniParser](https://github.com/microsoft/OmniParser)                                              | Visual UI parsing                                      |
| [UI-TARS](https://github.com/bytedance/UI-TARS)                                                    | GUI grounding and action models                        |
| [MLX](https://github.com/ml-explore/mlx)                                                           | Apple Silicon inference                                |
| [Playwright](https://github.com/microsoft/playwright)                                              | Scoped browser automation                              |
| [OSWorld](https://github.com/xlang-ai/OSWorld)                                                     | Reproducible desktop evaluation                        |
| [Gemini Live API](https://ai.google.dev/gemini-api/docs/live)                                      | Streaming multimodal provider candidate                |
| [OpenAI Realtime API](https://platform.openai.com/docs/guides/realtime)                            | Voice provider, chosen first                           |
| [Codex CLI](https://github.com/openai/codex)                                                       | Code delegate on the user's own login                  |
| [Vercel AI SDK](https://github.com/vercel/ai)                                                      | Provider layer behind the gateway interface            |
| [Portkey gateway](https://github.com/Portkey-AI/gateway)                                           | Routing and fallback design                            |
| [OpenRouter](https://openrouter.ai)                                                                | One key for many models                                |
| [WhisperKit](https://github.com/argmaxinc/argmax-oss-swift)                                        | On-device speech to text, parked                       |
| [speech-swift](https://github.com/soniqo/speech-swift)                                             | On-device Parakeet and other speech models, parked     |

## Research hypotheses

- Native and semantic execution reduces expensive visual inference calls.
- Event-driven world state and selective visual updates reduce stale observations and context overhead.
- Guarded action batches reduce round trips without increasing failure or unauthorized effects.
- Verified skill compilation reduces repeated planning while preserving correctness under drift.
- Isolated speculative preparation can overlap with reasoning without mutating the user's live desktop.

Prioritize measurements over architecture novelty. Before citing any paper or competitor benchmark, verify the original publication, task protocol and exact reported numbers. Skydive is an inspiration, not an assumed accessible API or an implementation specification.

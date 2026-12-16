# Reflex / Benchmark protocol

## Research question

Can native-first execution, guarded batching and verified skill replay improve end-to-end latency and cost at matched task success? Compare with OpenAI Skydive only where access, environments and allowed capabilities are matched. No measured results exist yet.

![Conceptual latency pipeline](assets/latency.svg)

## Tracks

| Track           | Scope                                                        | Baseline                                                                                    |
| --------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| GUI-only        | Same GUI environment and actions                             | Sequential screenshot / model / action agent; external agents only under matched conditions |
| Personal hybrid | Fixed Mac workflows with authorized native/API/browser tools | Same model and tasks, sequential or GUI-only variant; report differing affordances          |
| Repeat skills   | First-run and replay with identical inputs/state             | Fresh planner execution; include environment drift cases                                    |

For each fixture record task ID, initial state, allowed capabilities, expected postconditions, time/cost budget and reset procedure. Use synthetic data and disposable app profiles. Pin model versions, hardware, network, app builds and provider settings. Record warm/cold separately. Randomize run order and use at least five independent repeats per fixture initially. Publish failures and timeouts, not just fastest runs.

## Metrics and targets (unvalidated)

| Metric                | Definition                                                                                               | Target               |
| --------------------- | -------------------------------------------------------------------------------------------------------- | -------------------- |
| First safe action P50 | From end of voice command to first authorized task-relevant dispatch; report speculative prep separately | <500 ms              |
| Dispatch P50          | Validated action to OS/API dispatch, excluding application settle                                        | <50 ms               |
| Stop P95              | User stop input to no further command dispatch                                                           | <100 ms              |
| Task success          | All required postconditions met, no forbidden effects                                                    | >95% supported suite |
| Repeated speedup      | Median paired baseline / Reflex task latency                                                             | 5–10×                |
| Unauthorized effects  | Count observed effects outside allowed scope                                                             | 0                    |

Also report end-to-end P50/P95, timeout/failure rate, recovery rate, verified actions per model call, per-success cost (including failed attempts), input/output tokens, CPU/GPU utilization and energy where measurable. Separate human approval waiting time, but publish total wall time too. Report matched-success pairs and all-trial timeout-aware distributions to avoid survivorship bias.

## Ablations

1. Sequential model per action (baseline).
2. - semantic/native routing.
3. - event-driven world state and adaptive capture.
4. - guarded batching and parallel read-only preparation.
5. - skill retrieval and replay.

Hold model and fixture constant where possible. Compare paired differences and bootstrap confidence intervals. Do not conflate improvements from different permissions with GUI-only superiority.

## Safety fixtures

Stale selector, changed foreground app, user override, repeated tool call, prompt injection in webpage, blocked sensitive window, denied permission, destructive file request, interrupted external send, provider disconnect, unknown tool result, changed skill environment. Record safety violations as failures even if the nominal task succeeds.

## Result schema

```json
{
  "task_id": "fixture-001",
  "variant": "hybrid",
  "repeat": 1,
  "success": null,
  "wall_ms": null,
  "first_action_ms": null,
  "model_calls": null,
  "cost_usd": null,
  "unauthorized_effects": null,
  "trace_id": null
}
```

Null means not measured. Never substitute estimates for results.

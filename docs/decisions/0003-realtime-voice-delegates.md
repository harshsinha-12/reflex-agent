# 0003. Realtime voice delegates to a text planner

**Date:** 2026-12-16. **Status:** Accepted.

## Context

Realtime models are good at conversation and can call tools. A text model is better suited to planning multi-step work.

## Decision

The realtime voice agent delegates through `run_task` (with the raw transcript), `stop_task`, `answer_question` and `get_status`. It cannot touch the desktop or approve. v1 is realtime only. On-device speech to text and a transcript fix-up model are parked until voice metrics show they are needed.

## Consequences

- Planner bugs and voice bugs can be tested apart, using typed commands.
- A key without realtime access has no voice in v1.
- The metrics to watch are realtime failures, re-speaks, requests naming things that do not exist, and the delay from releasing the key to `run_task`.

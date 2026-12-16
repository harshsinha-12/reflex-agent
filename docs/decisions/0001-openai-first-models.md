# 0001. OpenAI-first models

**Date:** 2026-12-16. **Status:** Accepted.

## Context

The design needed a concrete model roster. Users may also bring keys from other providers.

## Decision

Build with OpenAI models first. A gateway behind our own interface supports OpenAI-compatible providers next, and native Gemini and Anthropic adapters later. Exact model IDs are confirmed against OpenAI's docs at integration.

## Consequences

- One provider to test well at the start.
- Other providers may lack realtime or computer-use models, so some features are unavailable on those keys, and the app says so.

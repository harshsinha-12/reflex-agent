# 0004. No agent can approve

**Date:** 2026-12-16. **Status:** Accepted.

## Context

Content on screen, in files or on web pages can contain instructions, and speech can be misheard.

## Decision

Approval happens only by click or key press. No model has an approve tool. Stop works locally.

## Consequences

- Hands-free flows pause at risky steps.
- A prompt injection cannot approve its own action.

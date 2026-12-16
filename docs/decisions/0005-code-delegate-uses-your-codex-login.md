# 0005. The code delegate uses your Codex login

**Date:** 2026-12-16. **Status:** Accepted.

## Context

Codex CLI is a separate program with its own login. Our key cannot go on a user's Mac, and handing Codex a Keychain key would break the rule that keys never reach child processes.

## Decision

Reflex drives your installed Codex CLI with your own Codex login, on any plan. It never passes Codex a key and never reads its credential file. Pro does not pay for Codex in v1.

## Consequences

- Code tasks need Codex installed and signed in.
- Coding usage does not count against our model costs.
- Still to check: whether OpenAI's Codex terms allow a third-party app to drive the CLI on a ChatGPT plan.
- Routing Codex through our gateway with a short-lived, metered token is a possible later step.

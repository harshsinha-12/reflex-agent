# 0006. Spend caps are on by default

**Date:** 2026-12-16. **Status:** Accepted.

## Context

On your own key, a runaway task or a long voice session can cost real money.

## Decision

Spending is shown per task and per month. Per-task and monthly caps are on by default and editable. The realtime session closes when idle.

## Consequences

- A blocked call must say which cap stopped it.
- Figures are estimates from a price table. The provider's bill is the truth.

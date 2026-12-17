import { z } from 'zod';

/** A non-empty identifier. */
export const Id = z.string().min(1);

/** The outcome states from the action contract. */
export const OutcomeStatus = z
  .enum(['verified', 'failed', 'cancelled', 'unknown'])
  .meta({ id: 'OutcomeStatus' });

/**
 * How much care a tool needs. `never` marks a capability the gate must always refuse; no tool in
 * the catalog has it.
 */
export const RiskLevel = z
  .enum(['read', 'change', 'always_asks', 'off_by_default', 'never'])
  .meta({ id: 'RiskLevel' });

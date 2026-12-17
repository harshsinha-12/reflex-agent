import { z } from 'zod';
import { Id, OutcomeStatus } from './common.ts';
import { Predicate } from './predicate.ts';

/** One proposed step. A proposal is never authorization: the policy gate decides. */
export const Action = z
  .strictObject({
    id: Id,
    sessionId: Id,
    observationId: Id,
    capability: z.string().min(1),
    /** Validated per capability by the tool registry, not here. */
    args: z.record(z.string(), z.unknown()),
    resources: z.array(z.string()),
    dependsOn: z.array(Id),
    preconditions: z.array(Predicate),
    postconditions: z.array(Predicate),
    deadlineMs: z.int().positive(),
    idempotencyKey: z.string().min(1).optional(),
  })
  .meta({ id: 'Action' });

export const Outcome = z
  .strictObject({
    actionId: Id,
    status: OutcomeStatus,
    observationId: Id.optional(),
    evidence: z.unknown().optional(),
    reason: z.string().optional(),
  })
  .meta({ id: 'Outcome' });

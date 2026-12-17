import type { z } from 'zod';
import { Action as ActionSchema, Outcome as OutcomeSchema } from './action.ts';
import { IPCMessage as IPCMessageSchema } from './ipc.ts';
import { Observation as ObservationSchema } from './observation.ts';
import { Predicate as PredicateSchema } from './predicate.ts';
import { ToolDescriptor as ToolDescriptorSchema } from './tools.ts';

export { OutcomeStatus, RiskLevel } from './common.ts';
export { ActivityState, PROTOCOL_VERSION, VoiceTool, redact } from './ipc.ts';
export { ObservationSource } from './observation.ts';
export { TOOL_CATALOG } from './tools.ts';
export {
  ActionSchema as Action,
  IPCMessageSchema as IPCMessage,
  ObservationSchema as Observation,
  OutcomeSchema as Outcome,
  PredicateSchema as Predicate,
  ToolDescriptorSchema as ToolDescriptor,
};

export type Action = z.infer<typeof ActionSchema>;
export type IPCMessage = z.infer<typeof IPCMessageSchema>;
export type Observation = z.infer<typeof ObservationSchema>;
export type Outcome = z.infer<typeof OutcomeSchema>;
export type Predicate = z.infer<typeof PredicateSchema>;
export type ToolDescriptor = z.infer<typeof ToolDescriptorSchema>;

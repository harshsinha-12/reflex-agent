import { z } from 'zod';
import { Action, Outcome } from './action.ts';
import { Id, RiskLevel } from './common.ts';
import { Observation } from './observation.ts';

/*
 * Messages between the Swift host and the TypeScript runtime, one JSON object per line.
 * The comment on each says who sends it.
 */
export const PROTOCOL_VERSION = 1;

const envelope = { v: z.literal(PROTOCOL_VERSION), id: Id };

const message = <Type extends string, Shape extends z.ZodRawShape>(
  name: string,
  type: Type,
  shape: Shape,
) => z.strictObject({ ...envelope, type: z.literal(type), ...shape }).meta({ id: name });

export const ActivityState = z
  .enum(['idle', 'listening', 'working', 'waiting_approval'])
  .meta({ id: 'ActivityState' });

export const VoiceTool = z
  .enum(['run_task', 'stop_task', 'answer_question', 'get_status'])
  .meta({ id: 'VoiceTool' });

export const IPCMessage = z
  .discriminatedUnion('type', [
    // Host: first message. Runtime: its reply.
    message('HostHello', 'host.hello', { appVersion: z.string() }),
    message('RuntimeHello', 'runtime.hello', { replyTo: Id, runtimeVersion: z.string() }),
    // Host.
    message('HealthPing', 'health.ping', {}),
    // Runtime.
    message('HealthPong', 'health.pong', { replyTo: Id }),
    // Host.
    message('Shutdown', 'shutdown', {}),
    // Runtime: asks the host to run a step that needs a macOS permission.
    message('ToolCall', 'tool.call', { action: Action }),
    // Host.
    message('ToolResult', 'tool.result', { replyTo: Id, outcome: Outcome }),
    // Host.
    message('ObservationEvent', 'observation.event', { observation: Observation }),
    // Runtime.
    message('ApprovalRequest', 'approval.request', {
      approvalId: Id,
      actionIds: z.array(Id).min(1),
      title: z.string().min(1),
      items: z.array(z.string()),
      risk: RiskLevel,
    }),
    // Host only, from a click or a key press. There is deliberately no voice or model method.
    message('ApprovalDecision', 'approval.decision', {
      approvalId: Id,
      decision: z.enum(['approve', 'deny']),
      method: z.enum(['click', 'key']),
    }),
    // Host.
    message('TaskStop', 'task.stop', {
      sessionId: Id.optional(),
      source: z.enum(['hotkey', 'button', 'voice']),
    }),
    // Host: a typed command.
    message('UserText', 'user.text', { sessionId: Id, text: z.string().min(1) }),
    // Runtime.
    message('Question', 'question.ask', {
      questionId: Id,
      text: z.string().min(1),
      choices: z.array(z.string()).optional(),
    }),
    // Host.
    message('QuestionAnswer', 'question.answer', { questionId: Id, answer: z.string() }),
    // Runtime.
    message('ActivityChanged', 'activity.changed', { state: ActivityState }),
    // Runtime: results the checker has finished with.
    message('TaskReport', 'task.report', {
      sessionId: Id,
      outcomes: z.array(Outcome),
      summary: z.string(),
    }),
    // Host: hands a key from the Keychain to the gateway. Never log this message.
    message('SecretSet', 'secret.set', {
      provider: z.string().min(1),
      key: z.string().min(1).meta({ sensitive: true }),
    }),
    // Host.
    message('SecretClear', 'secret.clear', { provider: z.string().min(1) }),
    // Host: asks for a short-lived realtime token.
    message('RealtimeRequest', 'realtime.request', { sessionId: Id }),
    // Runtime. Never log this message.
    message('RealtimeToken', 'realtime.token', {
      replyTo: Id,
      token: z.string().min(1).meta({ sensitive: true }),
      expiresAt: z.string().min(1),
    }),
    // Host: a tool call from the realtime voice model.
    message('VoiceCall', 'voice.call', {
      sessionId: Id,
      tool: VoiceTool,
      args: z.record(z.string(), z.unknown()),
      idempotencyKey: z.string().min(1),
    }),
    // Runtime.
    message('VoiceResult', 'voice.result', {
      replyTo: Id,
      result: z.record(z.string(), z.unknown()),
    }),
    // Either side.
    message('ErrorMessage', 'error', {
      replyTo: Id.optional(),
      code: z.string().min(1),
      message: z.string(),
    }),
  ])
  .meta({ id: 'IPCMessage' });

const SENSITIVE_FIELDS: Record<string, readonly string[]> = {
  'secret.set': ['key'],
  'realtime.token': ['token'],
};

/** A copy that is safe to log: secrets are replaced, everything else is kept. */
export function redact(msg: z.infer<typeof IPCMessage>): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...msg };
  for (const field of SENSITIVE_FIELDS[msg.type] ?? []) copy[field] = '[redacted]';
  return copy;
}

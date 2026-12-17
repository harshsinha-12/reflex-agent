import { z } from 'zod';

/*
 * Typed, allowlisted conditions. A model can only choose one of these shapes and fill in its
 * fields; a predicate is never executable code.
 */
const FileExists = z
  .strictObject({ type: z.literal('file.exists'), path: z.string().min(1) })
  .meta({ id: 'FileExists' });
const FileAbsent = z
  .strictObject({ type: z.literal('file.absent'), path: z.string().min(1) })
  .meta({ id: 'FileAbsent' });
const AppRunning = z
  .strictObject({ type: z.literal('app.running'), bundleId: z.string().min(1) })
  .meta({ id: 'AppRunning' });
const AppFrontmost = z
  .strictObject({ type: z.literal('app.frontmost'), bundleId: z.string().min(1) })
  .meta({ id: 'AppFrontmost' });
const ElementExists = z
  .strictObject({ type: z.literal('element.exists'), role: z.string().min(1), label: z.string() })
  .meta({ id: 'ElementExists' });
const ElementValue = z
  .strictObject({
    type: z.literal('element.value'),
    role: z.string().min(1),
    label: z.string(),
    value: z.string(),
  })
  .meta({ id: 'ElementValue' });

export const Predicate = z
  .discriminatedUnion('type', [
    FileExists,
    FileAbsent,
    AppRunning,
    AppFrontmost,
    ElementExists,
    ElementValue,
  ])
  .meta({ id: 'Predicate' });

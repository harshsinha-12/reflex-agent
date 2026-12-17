import { z } from 'zod';
import { Id } from './common.ts';

const AppRef = z
  .strictObject({ bundleId: z.string().min(1), name: z.string(), pid: z.int().optional() })
  .meta({ id: 'AppRef' });

const WindowRef = z
  .strictObject({ id: z.int(), title: z.string().optional() })
  .meta({ id: 'WindowRef' });

const Rect = z
  .strictObject({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })
  .meta({ id: 'Rect' });

const DisplayRef = z
  .strictObject({ id: z.int(), scale: z.number().positive(), frame: Rect })
  .meta({ id: 'DisplayRef' });

export const ObservationSource = z
  .enum(['accessibility', 'screen', 'ocr', 'files', 'browser', 'workspace'])
  .meta({ id: 'ObservationSource' });

/** One versioned fact about the desktop. Secure fields are never captured as text. */
export const Observation = z
  .strictObject({
    observationId: Id,
    sessionId: Id,
    monotonicMs: z.number().nonnegative(),
    source: ObservationSource,
    app: AppRef.optional(),
    window: WindowRef.optional(),
    display: DisplayRef.optional(),
    data: z.unknown().optional(),
  })
  .meta({ id: 'Observation' });

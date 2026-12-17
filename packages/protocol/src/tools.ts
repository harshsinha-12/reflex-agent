import { z } from 'zod';
import { RiskLevel } from './common.ts';

export const ToolDescriptor = z
  .strictObject({ name: z.string().min(1), risk: RiskLevel })
  .meta({ id: 'ToolDescriptor' });

type Risk = z.infer<typeof RiskLevel>;

const names: Partial<Record<Risk, readonly string[]>> = {
  read: [
    'apps.list',
    'ax.snapshot',
    'ax.find',
    'screen.capture',
    'ocr',
    'files.list',
    'files.stat',
    'files.read',
    'browser.read',
    'world.snapshot',
    'skills.search',
  ],
  change: [
    'apps.open',
    'apps.focus',
    'files.open',
    'files.reveal',
    'files.move',
    'files.rename',
    'files.create_folder',
    'ax.press',
    'ax.set_value',
    'input.click',
    'input.type',
    'input.key',
    'input.scroll',
    'browser.navigate',
    'browser.fill',
    'ui.highlight',
    'code.delegate',
  ],
  always_asks: [
    'files.trash',
    'mail.send',
    'calendar.create',
    'browser.submit',
    'shell.run',
    'code.apply_diff',
  ],
  off_by_default: ['files.delete_permanently', 'trash.empty'],
};

/** The named tools from docs/TOOLS.md. A test keeps the two in step. */
export const TOOL_CATALOG: readonly z.infer<typeof ToolDescriptor>[] = Object.entries(
  names,
).flatMap(([risk, tools]) => tools.map((name) => ({ name, risk: risk as Risk })));

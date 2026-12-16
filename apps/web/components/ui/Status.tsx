/* The outcome states from the action contract (verified, failed, cancelled, unknown), plus the two live ones. */
export const STATUS = {
  running: 'Working',
  waiting: 'Needs you',
  verified: 'Verified',
  failed: 'Failed',
  cancelled: 'Stopped',
  unknown: "Couldn't confirm",
} as const;

export type StatusKind = keyof typeof STATUS;

/* Each state has its own shape, so colour is never the only signal. */
const GLYPHS: Record<StatusKind, React.ReactNode> = {
  running: <path d="M8 2a6 6 0 1 1-6 6" />,
  waiting: (
    <>
      <circle cx="8" cy="8" r="6" />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
    </>
  ),
  verified: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="m5.3 8.2 1.9 1.9 3.6-4" />
    </>
  ),
  failed: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="m5.8 5.8 4.4 4.4m0-4.4-4.4 4.4" />
    </>
  ),
  cancelled: (
    <>
      <circle cx="8" cy="8" r="6" />
      <rect x="5.8" y="5.8" width="4.4" height="4.4" rx=".6" fill="currentColor" />
    </>
  ),
  unknown: (
    <>
      <circle cx="8" cy="8" r="6" strokeDasharray="2.6 2.1" />
      <path d="M6.6 6.5a1.5 1.5 0 1 1 2 1.4c-.4.2-.6.5-.6.9m0 2v.1" />
    </>
  ),
};

export function Status({ kind, label }: { kind: StatusKind; label?: string }) {
  return (
    <span className="outcome" data-state={kind}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {GLYPHS[kind]}
      </svg>
      {label ?? STATUS[kind]}
    </span>
  );
}

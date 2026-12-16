import type { ReactNode } from 'react';
import type { Go } from './screens';

type Props = { children: ReactNode; state: string; live: boolean; open: boolean; go: Go };

/* The menu bar is how you know whether Reflex is listening or working. */
export function Desktop({ children, state, live, open, go }: Props) {
  return (
    <div className="m-desktop">
      <div className="m-menubar">
        <span className="m-front">Finder</span>
        <span className="m-fill" />
        <button
          type="button"
          className="m-item"
          data-live={live || undefined}
          aria-expanded={open}
          onClick={() => go(open ? 'talk' : 'menu')}
        >
          <i aria-hidden="true" />
          Reflex: {state}
        </button>
        <span>9:41</span>
      </div>
      <svg className="m-hills" viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
        <path className="far" d="M0 110 C 130 40 230 70 340 100 S 600 40 800 80 V200 H0Z" />
        <path className="near" d="M0 160 C 160 110 300 150 450 165 S 680 110 800 130 V200 H0Z" />
      </svg>
      <div className="m-surface">{children}</div>
    </div>
  );
}

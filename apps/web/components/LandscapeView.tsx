'use client';

import { useEffect, useRef } from 'react';
import { paintView } from '@/lib/sky';

export function LandscapeView({ footer = false }: { footer?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const view = ref.current!;
    let painted = innerWidth;
    let timer = 0;
    paintView(view, footer);
    // Phones resize on every scroll as the toolbar slides, so only a width change repaints.
    const resize = () => {
      if (innerWidth === painted) return;
      painted = innerWidth;
      clearTimeout(timer);
      timer = window.setTimeout(() => paintView(view, footer), 200);
    };
    addEventListener('resize', resize);
    return () => {
      removeEventListener('resize', resize);
      clearTimeout(timer);
    };
  }, [footer]);

  return (
    <div ref={ref} className={footer ? 'view footview' : 'view'} aria-hidden="true">
      <canvas className="clouds day" />
      <canvas className="clouds night" />
      <i className="orb" />
      <canvas className="land day" />
      <canvas className="land night" />
    </div>
  );
}

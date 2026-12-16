'use client';

import { useEffect, useRef } from 'react';
import { runStage } from '@/lib/lamp-stage';
import { paintGrain } from '@/lib/sky';

/* Page-wide effects: the evening glow that follows the pointer, the paper grain and the lamps' loop. */
export function PageStage() {
  const glow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    paintGrain();
    return runStage(glow.current!);
  }, []);
  return <div ref={glow} className="pageglow" aria-hidden="true" />;
}

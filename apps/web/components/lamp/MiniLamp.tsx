'use client';

import { useEffect, useRef } from 'react';
import { Lamp } from '@/lib/lamp';
import { register, toggleLamp } from '@/lib/lamp-stage';
import { useTheme } from '@/lib/theme';

export function MiniLamp() {
  const svg = useRef<SVGSVGElement>(null);
  const dark = useTheme() === 'dark';

  useEffect(() => {
    const lamp = new Lamp(svg.current!, { mini: true });
    lamp.update(0);
    return register('mini', lamp);
  }, []);

  return (
    <button
      type="button"
      className="mini-lamp"
      id="miniLampBtn"
      role="switch"
      aria-checked={dark}
      aria-label="Lamp-lit dark mode"
      onClick={() => toggleLamp('mini')}
    >
      <svg ref={svg} id="miniLamp" viewBox="56 98 214 314" aria-hidden="true" focusable="false" />
    </button>
  );
}

'use client';

import { useEffect, useRef } from 'react';
import { Lamp } from '@/lib/lamp';
import { register, setFootVisible, settleFoot, stirFoot, toggleLamp } from '@/lib/lamp-stage';
import { useTheme } from '@/lib/theme';

export function FootLamp() {
  const sleeper = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const dark = useTheme() === 'dark';

  useEffect(() => {
    const lamp = new Lamp(svg.current!);
    const unregister = register('foot', lamp);
    lamp.doze();
    lamp.snap();
    lamp.update(0);
    const observer = new IntersectionObserver(([entry]) => {
      setFootVisible(entry.isIntersecting && getComputedStyle(entry.target).display !== 'none');
    });
    observer.observe(sleeper.current!);
    return () => {
      observer.disconnect();
      unregister();
    };
  }, []);

  return (
    <div ref={sleeper} className="sleeper">
      <button
        type="button"
        className="lamp-btn"
        id="footLampBtn"
        role="switch"
        aria-checked={dark}
        aria-label="Lamp-lit dark mode. Wake the sleeping lamp"
        onClick={() => toggleLamp('foot')}
        onPointerEnter={stirFoot}
        onFocus={stirFoot}
        onPointerLeave={settleFoot}
        onBlur={settleFoot}
      />
      <svg ref={svg} id="footLamp" viewBox="0 0 320 420" aria-hidden="true" focusable="false" />
    </div>
  );
}

'use client';

import { useEffect, useRef } from 'react';
import { Lamp } from '@/lib/lamp';
import { register, setHeroVisible, toggleLamp } from '@/lib/lamp-stage';
import { useTheme } from '@/lib/theme';

export function HeroLamp() {
  const spot = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const dark = useTheme() === 'dark';

  useEffect(() => {
    const lamp = new Lamp(svg.current!);
    const unregister = register('hero', lamp, hint.current);
    const abort = new AbortController();
    const { signal } = abort;
    const mood = (next: 'happy' | 'open') => () => {
      if (!lamp.busy && !lamp.dozing) lamp.setMood(next);
    };
    button.current!.addEventListener('pointerenter', mood('happy'), { signal });
    button.current!.addEventListener('pointerleave', mood('open'), { signal });

    /* Drag the pull chain. A downward tug, or a plain tap, flips the light. */
    const grab = lamp.grab!;
    grab.addEventListener(
      'pointerdown',
      (e) => {
        e.preventDefault();
        grab.setPointerCapture(e.pointerId);
        const p = lamp.toSvg(e.clientX, e.clientY);
        if (p) lamp.drag = { x: p.x, y: p.y, startX: p.x, startY: p.y };
      },
      { signal },
    );
    grab.addEventListener(
      'pointermove',
      (e) => {
        const p = lamp.drag && lamp.toSvg(e.clientX, e.clientY);
        if (!lamp.drag || !p) return;
        const a = lamp.anchor();
        const dx = p.x - a.x,
          dy = p.y - a.y,
          k = Math.min(1, 104 / (Math.hypot(dx, dy) || 1));
        lamp.drag.x = a.x + dx * k;
        lamp.drag.y = a.y + dy * k;
      },
      { signal },
    );
    grab.addEventListener(
      'pointerup',
      () => {
        const d = lamp.drag;
        if (!d) return;
        lamp.drag = null;
        if (Math.hypot(d.x - d.startX, d.y - d.startY) < 5 || d.y - d.startY > 18)
          toggleLamp('hero');
      },
      { signal },
    );
    grab.addEventListener(
      'pointercancel',
      () => {
        lamp.drag = null;
      },
      { signal },
    );

    const observer = new IntersectionObserver(
      ([entry]) => setHeroVisible(entry.intersectionRatio > 0.35),
      { threshold: [0, 0.35, 0.6], rootMargin: '-68px 0px 0px 0px' },
    );
    observer.observe(spot.current!);
    lamp.intro();

    return () => {
      abort.abort();
      observer.disconnect();
      unregister();
    };
  }, []);

  return (
    <div ref={spot} className="lamp-spot">
      <button
        ref={button}
        type="button"
        className="lamp-btn"
        id="heroLampBtn"
        role="switch"
        aria-checked={dark}
        aria-label="Lamp-lit dark mode. Flex the desk lamp"
        onClick={() => toggleLamp('hero')}
      />
      <svg ref={svg} id="heroLamp" viewBox="0 0 320 420" aria-hidden="true" focusable="false" />
      <span ref={hint} className="pull-hint" id="pullHint" aria-hidden="true">
        pull me
      </span>
    </div>
  );
}

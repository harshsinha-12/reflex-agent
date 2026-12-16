'use client';

import { useEffect, useRef } from 'react';
import { node } from '@/lib/lamp';
import { lookAt } from '@/lib/lamp-stage';
import { reducedMotion } from '@/lib/motion';
import { getTheme } from '@/lib/theme';

/* Click the sky: a paper plane by day, a shooting star by night. The lamp watches it go. */
export function SkyToy() {
  const svg = useRef<SVGSVGElement>(null);
  const plane = useRef<SVGGElement>(null);
  const flight = useRef(0);

  useEffect(
    () => () => {
      cancelAnimationFrame(flight.current);
      lookAt(null);
    },
    [],
  );

  const fly = () => {
    if (flight.current || reducedMotion()) return;
    const { width: w, height: h } = svg.current!.getBoundingClientRect();
    const night = getTheme() === 'dark';
    const mover: SVGElement = night
      ? node(
          'path',
          { d: 'M0 0l64-30', stroke: '#FFF3D6', 'stroke-width': 3, 'stroke-linecap': 'round' },
          svg.current!,
        )
      : plane.current!;
    const path = night
      ? [
          [w * 0.9, 90],
          [w * 0.7, h * 0.16],
          [w * 0.5, h * 0.32],
        ]
      : [
          [-30, h * 0.56],
          [w * 0.42, -h * 0.08],
          [w + 40, h * 0.42],
        ];
    const duration = night ? 1100 : 3200;
    const start = performance.now();
    const at = (t: number, i: number) =>
      (1 - t) ** 2 * path[0][i] + 2 * (1 - t) * t * path[1][i] + t ** 2 * path[2][i];
    lookAt(() => {
      const box = mover.getBoundingClientRect();
      return { x: box.x, y: box.y };
    });

    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const ahead = Math.min(1, t + 0.02);
      const angle = (Math.atan2(at(ahead, 1) - at(t, 1), at(ahead, 0) - at(t, 0)) * 180) / Math.PI;
      mover.setAttribute(
        'transform',
        `translate(${at(t, 0).toFixed(1)} ${at(t, 1).toFixed(1)})` +
          (night ? '' : ` rotate(${angle.toFixed(1)})`),
      );
      mover.style.opacity = t < 1 ? '1' : '0';
      if (t < 1) {
        flight.current = requestAnimationFrame(step);
        return;
      }
      if (night) mover.remove();
      lookAt(null);
      flight.current = 0;
    };
    flight.current = requestAnimationFrame(step);
  };

  return (
    <>
      <svg ref={svg} className="fly" id="flySvg" aria-hidden="true" focusable="false">
        <g ref={plane} className="flyer" id="flyer">
          <path d="M-22 0 20-13 4 13-2 4Z" />
          <path d="M-2 4 20-13-8 1Z" className="fold" />
        </g>
      </svg>
      <button
        type="button"
        className="skybtn"
        id="windowBtn"
        aria-label="Sky. Fly a paper plane"
        onClick={fly}
      />
    </>
  );
}

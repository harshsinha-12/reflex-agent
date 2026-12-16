/* The page has three switches for one theme: the hero lamp, a mini lamp in the nav and a sleeping one
   in the footer. This module owns what they share, including the single animation loop. */
import type { Lamp } from './lamp';
import { reducedMotion } from './motion';
import { playChain, playLamp } from './sounds';
import { getTheme, setTheme, type Theme } from './theme';

type Kind = 'hero' | 'mini' | 'foot';
type Point = { x: number; y: number };

const lamps: Partial<Record<Kind, Lamp>> = {};
const visibilityListeners = new Set<() => void>();
let heroVisible = true;
let footVisible = false;
let switching = false;
let napTimer = 0;
let pullHint: Element | null = null;
let watch: (() => Point) | null = null;

export function register(kind: Kind, lamp: Lamp, hint: Element | null = null) {
  lamps[kind] = lamp;
  if (kind === 'hero') pullHint = hint;
  return () => {
    if (lamps[kind] === lamp) delete lamps[kind];
    lamp.destroy();
  };
}

export const heroVisibility = {
  subscribe(notify: () => void) {
    visibilityListeners.add(notify);
    return () => {
      visibilityListeners.delete(notify);
    };
  },
  get: () => heroVisible,
};
export function setHeroVisible(next: boolean) {
  heroVisible = next;
  visibilityListeners.forEach((notify) => notify());
}
export const setFootVisible = (next: boolean) => {
  footVisible = next;
};

/* The footer lamp naps until you bother it. */
export function stirFoot() {
  clearTimeout(napTimer);
  napTimer = 1;
  lamps.foot?.wake();
}
export function settleFoot() {
  clearTimeout(napTimer);
  napTimer = window.setTimeout(() => {
    napTimer = 0;
  }, 3500);
}

/* Something worth looking at, which overrides the pointer for a moment. */
export const lookAt = (target: (() => Point) | null) => {
  watch = target;
};

export function react(kind: 'done' | 'wide' | 'open') {
  const lamp = heroVisible ? lamps.hero : lamps.mini;
  if (!lamp) return;
  if (kind === 'done') lamp.cheer();
  else if (!lamp.busy && !lamp.dozing) lamp.setMood(kind);
}

function reveal(next: Theme, origin: Point) {
  if (reducedMotion() || !document.startViewTransition) return setTheme(next);
  const transition = document.startViewTransition(() => setTheme(next));
  transition.ready
    .then(() => {
      const r = Math.hypot(
        Math.max(origin.x, innerWidth - origin.x),
        Math.max(origin.y, innerHeight - origin.y),
      );
      document.documentElement.animate(
        {
          clipPath: [
            `circle(40px at ${origin.x}px ${origin.y}px)`,
            `circle(${r}px at ${origin.x}px ${origin.y}px)`,
          ],
        },
        {
          duration: 720,
          easing: 'cubic-bezier(.3,.55,.2,1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    .catch(() => {});
}

export function toggleLamp(chosen?: Kind) {
  if (switching) return;
  const next: Theme = getTheme() === 'light' ? 'dark' : 'light';
  const on = next === 'dark';
  pullHint?.classList.add('gone');
  playChain();
  if (reducedMotion()) {
    playLamp(on);
    return setTheme(next);
  }
  const actor = lamps[chosen ?? (heroVisible ? 'hero' : 'mini')];
  if (!actor) {
    playLamp(on);
    return setTheme(next);
  }
  switching = true;
  actor[on ? 'hopOn' : 'hopOff'](
    () => {
      playLamp(on);
      reveal(next, actor.lightOrigin());
    },
    () => {
      switching = false;
    },
  );
}

/* Pointer tracking, parallax, the evening glow, dozing and every lamp's frame. */
export function runStage(glow: HTMLElement) {
  const abort = new AbortController();
  const { signal } = abort;
  const root = document.documentElement;
  let pointer: Point | null = null;
  let lastInput = performance.now();
  const light = { x: innerWidth * 0.6, y: innerHeight * 0.5 };

  const noticed = () => {
    lastInput = performance.now();
    lamps.hero?.wake();
  };
  addEventListener(
    'pointermove',
    (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      if (!reducedMotion())
        root.style.setProperty('--px', ((e.clientX / innerWidth - 0.5) * 2).toFixed(3));
      noticed();
    },
    { passive: true, signal },
  );
  addEventListener(
    'pointerdown',
    (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      noticed();
    },
    { passive: true, signal },
  );
  addEventListener('keydown', noticed, { signal });
  addEventListener(
    'scroll',
    () => {
      lastInput = performance.now();
    },
    { passive: true, signal },
  );
  document.addEventListener(
    'pointerleave',
    () => {
      pointer = null;
    },
    { signal },
  );

  const heroTarget = (hero: Lamp) => {
    const at = watch ? watch() : pointer;
    if (!at) return null;
    const box = document.getElementById('heroLampBtn')?.getBoundingClientRect();
    if (!watch && box && at.x > box.left && at.x < box.right && at.y > box.top && at.y < box.bottom)
      return null;
    return hero.toSvg(at.x, at.y);
  };

  let previous = performance.now();
  let request = requestAnimationFrame(function frame(now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
    previous = now;
    const { hero, mini, foot } = lamps;
    if (heroVisible && hero) {
      hero.look = heroTarget(hero);
      hero.update(dt);
      pullHint?.classList.toggle('away', hero.dozing || hero.s.tilt.x < 16 || hero.s.tilt.x > 58);
      if (now - lastInput > 18000) hero.doze();
    } else if (mini) {
      mini.look = pointer ? mini.toSvg(pointer.x, pointer.y) : null;
      mini.update(dt);
    }
    if (footVisible && foot) {
      foot.update(dt);
      if (!foot.busy && !foot.dozing && !napTimer) foot.doze();
    }
    if (getTheme() === 'dark') {
      const home =
        heroVisible && hero ? hero.lightOrigin() : { x: innerWidth * 0.5, y: innerHeight * 0.4 };
      const aim = reducedMotion() || !pointer ? home : pointer;
      const ease = 1 - Math.pow(0.002, dt);
      light.x += (aim.x - light.x) * ease;
      light.y += (aim.y - light.y) * ease;
      glow.style.setProperty('--lx', light.x.toFixed(0) + 'px');
      glow.style.setProperty('--ly', light.y.toFixed(0) + 'px');
    }
    request = requestAnimationFrame(frame);
  });

  return () => {
    abort.abort();
    cancelAnimationFrame(request);
  };
}

/* Flex: an original gooseneck desk lamp. Dome shade, two eyes, a bead pull chain.
   Springs drive neck, head and squash (follow-through); timelines add anticipation; a verlet chain trails. */
import { reducedMotion } from './motion';

const SVGNS = 'http://www.w3.org/2000/svg';

export function node<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  parent?: Element,
) {
  const element = document.createElementNS(SVGNS, tag);
  for (const key in attrs) element.setAttribute(key, String(attrs[key]));
  parent?.appendChild(element);
  return element;
}

class Spring {
  x: number;
  t: number;
  v = 0;
  constructor(
    value: number,
    private k: number,
    private d: number,
  ) {
    this.x = value;
    this.t = value;
  }
  step(dt: number) {
    this.v += (-this.k * (this.x - this.t) - this.d * this.v) * dt;
    this.x += this.v * dt;
  }
  snap() {
    this.x = this.t;
    this.v = 0;
  }
}

export type Mood = 'open' | 'wide' | 'happy' | 'closed' | 'effort';
type Point = { x: number; y: number };
type Pose = { jx: number; jy: number; tilt: number; sy: number };
type Bead = Point & { px: number; py: number };

const REST: Pose = { jx: 140, jy: 176, tilt: 36, sy: 1 };
let lampCount = 0;

export class Lamp {
  readonly s = {
    jx: new Spring(REST.jx, 150, 13),
    jy: new Spring(REST.jy, 190, 13),
    tilt: new Spring(REST.tilt, 130, 11.5),
    sy: new Spring(1, 430, 17),
    ex: new Spring(0, 220, 26),
    ey: new Spring(0, 220, 26),
  };
  busy = false;
  dozing = false;
  look: Point | null = null;
  drag: (Point & { startX: number; startY: number }) | null = null;
  grab: SVGCircleElement | null = null;

  private readonly svg: SVGSVGElement;
  private readonly mini: boolean;
  private pose: Pose = { ...REST };
  private timers: number[] = [];
  private jumpAt: { start: number; duration: number; height: number } | null = null;
  private lift = 0;
  private time = 0;
  private blinkAt = 2.2;
  private mood: Mood = 'open';
  private chain: Bead[] = [];

  private shadow!: SVGEllipseElement;
  private pool: SVGEllipseElement | null = null;
  private cone: SVGPathElement | null = null;
  private coneFade!: SVGLinearGradientElement;
  private root!: SVGGElement;
  private neck!: SVGPathElement;
  private rings!: SVGPathElement;
  private head!: SVGGElement;
  private face!: SVGGElement;
  private openEyes!: SVGGElement;
  private eyes: SVGEllipseElement[] = [];
  private glints: SVGCircleElement[] = [];
  private happy!: SVGPathElement;
  private closed!: SVGPathElement;
  private effort!: SVGPathElement;
  private chainLine!: SVGPolylineElement;
  private beads: SVGCircleElement[] = [];
  private dust: SVGCircleElement[] = [];
  private zzz: SVGGElement | null = null;

  constructor(svg: SVGSVGElement, { mini = false } = {}) {
    this.svg = svg;
    this.mini = mini;
    this.build('flex' + ++lampCount);
    this.initChain();
    this.render();
  }

  destroy() {
    this.clearTimers();
    this.svg.replaceChildren();
  }

  private build(id: string) {
    const svg = this.svg;
    const defs = node('defs', {}, svg);
    const shade = node('linearGradient', { id: id + 'shade', x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    node('stop', { offset: 0, style: 'stop-color:var(--shade-1)' }, shade);
    node('stop', { offset: 1, style: 'stop-color:var(--shade-2)' }, shade);
    this.coneFade = node(
      'linearGradient',
      { id: id + 'cone', gradientUnits: 'userSpaceOnUse' },
      defs,
    );
    node('stop', { offset: 0, 'stop-color': '#FFCB78', 'stop-opacity': '.5' }, this.coneFade);
    node('stop', { offset: 1, 'stop-color': '#FFCB78', 'stop-opacity': '.04' }, this.coneFade);
    const soft = node('radialGradient', { id: id + 'soft' }, defs);
    node('stop', { offset: 0, 'stop-color': '#FFD48A', 'stop-opacity': '.75' }, soft);
    node('stop', { offset: 1, 'stop-color': '#FFD48A', 'stop-opacity': '0' }, soft);

    this.shadow = node('ellipse', { class: 'l-shadow', cx: 160, cy: 399, rx: 74, ry: 7 }, svg);
    if (!this.mini) {
      this.pool = node(
        'ellipse',
        { class: 'l-pool', cx: 40, cy: 396, rx: 130, ry: 20, fill: `url(#${id}soft)` },
        svg,
      );
      this.cone = node('path', { class: 'l-cone', fill: `url(#${id}cone)` }, svg);
    }

    this.root = node('g', {}, svg);
    node('path', { class: 'l-metal', d: 'M96 398C96 376 116 365 160 365s64 11 64 33Z' }, this.root);
    node('path', { class: 'l-sheen', d: 'M112 385c6-8 18-12 34-13' }, this.root);
    node(
      'rect',
      {
        class: 'l-switch',
        x: 184,
        y: 377,
        width: 17,
        height: 9,
        rx: 4.5,
        transform: 'rotate(17 192 381)',
      },
      this.root,
    );
    this.neck = node('path', { class: 'l-neck' }, this.root);
    this.rings = node('path', { class: 'l-rings' }, this.root);
    node('rect', { class: 'l-metal', x: 147, y: 359, width: 26, height: 13, rx: 5 }, this.root);

    this.head = node('g', {}, this.root);
    if (!this.mini)
      node('circle', { class: 'l-halo', cx: 0, cy: 80, r: 62, fill: `url(#${id}soft)` }, this.head);
    node('circle', { class: 'l-metal', cx: 0, cy: -3, r: 10 }, this.head);
    node(
      'path',
      {
        d: 'M-17 1C-10-8 10-8 17 1C51 8 71 38 73 72H-73C-71 38-51 8-17 1Z',
        fill: `url(#${id}shade)`,
      },
      this.head,
    );
    node('ellipse', { class: 'l-inside', cx: 0, cy: 72, rx: 71, ry: 12 }, this.head);
    node('circle', { class: 'l-bulb', cx: 0, cy: 80, r: 15 }, this.head);
    node('path', { class: 'l-rim', d: 'M-72 72C-58 90 58 90 72 72' }, this.head);
    node('path', { class: 'l-sheen', d: 'M-48 40c5-14 15-24 28-29' }, this.head);
    node('ellipse', { class: 'l-cheek', cx: -39, cy: 58, rx: 10, ry: 6 }, this.head);
    node('ellipse', { class: 'l-cheek', cx: 39, cy: 58, rx: 10, ry: 6 }, this.head);

    this.face = node('g', {}, this.head);
    this.openEyes = node('g', {}, this.face);
    this.eyes = [-19, 19].map((x) =>
      node('ellipse', { class: 'l-eye', cx: x, cy: 44, rx: 7, ry: 9.5 }, this.openEyes),
    );
    this.glints = [-16.4, 21.6].map((x) =>
      node('circle', { class: 'l-glint', cx: x, cy: 40.5, r: 2.5 }, this.openEyes),
    );
    this.happy = node(
      'path',
      { class: 'l-line', d: 'M-28 48q9-13 18 0M10 48q9-13 18 0' },
      this.face,
    );
    this.closed = node(
      'path',
      { class: 'l-line', d: 'M-28 43q9 9 18 0M10 43q9 9 18 0' },
      this.face,
    );
    this.effort = node(
      'path',
      { class: 'l-line', d: 'M-28 39l17 6-17 5M28 39l-17 6 17 5' },
      this.face,
    );

    this.chainLine = node('polyline', { class: 'l-chain' }, svg);
    this.beads = Array.from({ length: 7 }, (_, i) =>
      node('circle', { class: 'l-bead', r: i === 6 ? 7.5 : 2.6 }, svg),
    );
    if (!this.mini) {
      this.grab = node('circle', { class: 'l-grab', r: 24 }, svg);
      this.dust = Array.from({ length: 6 }, () => node('circle', { class: 'l-dust', r: 6 }, svg));
      this.zzz = node('g', { class: 'l-zzz' }, svg);
      for (const [x, y] of [
        [60, 120],
        [40, 92],
        [26, 70],
      ])
        node('text', { x, y }, this.zzz).textContent = 'z';
    }
    this.setMood('open');
  }

  setMood(mood: Mood) {
    this.mood = mood;
    const show = (element: SVGElement, on: boolean) => {
      element.style.display = on ? '' : 'none';
    };
    show(this.openEyes, mood === 'open' || mood === 'wide');
    show(this.happy, mood === 'happy');
    show(this.closed, mood === 'closed');
    show(this.effort, mood === 'effort');
    this.eyes.forEach((eye) => eye.setAttribute('ry', mood === 'wide' ? '11.5' : '9.5'));
    this.glints.forEach((glint) => {
      glint.style.display = '';
    });
  }

  private setPose(pose: Partial<Pose>) {
    Object.assign(this.pose, pose);
    for (const key of Object.keys(pose) as (keyof Pose)[]) this.s[key].t = pose[key]!;
  }

  private after(ms: number, fn: () => void) {
    this.timers.push(window.setTimeout(fn, ms));
  }
  private clearTimers() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
  private jump(duration: number, height: number) {
    this.jumpAt = { start: this.time, duration: duration / 1000, height };
  }

  private land(impact: number) {
    this.s.sy.v = -impact;
    this.setPose({ sy: 1 });
    this.dust.forEach((speck, i) => {
      const side = i % 2 ? 1 : -1,
        k = Math.floor(i / 2);
      speck.animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 0.8 },
          {
            transform: `translate(${side * (28 + k * 22)}px,${-8 - k * 7}px) scale(.2)`,
            opacity: 0,
          },
        ],
        { duration: 460 + k * 60, easing: 'cubic-bezier(.2,.7,.3,1)' },
      );
      speck.setAttribute('cx', String(160 + side * 58));
      speck.setAttribute('cy', '394');
    });
  }

  /* Lamp on: crouch (anticipation), leap (stretch), land (squash), wobble (follow-through). */
  hopOn(onSwitch: () => void, done: () => void) {
    this.begin();
    this.setMood('effort');
    this.setPose({ jx: 162, jy: 226, tilt: 8, sy: 0.76 });
    this.after(260, () => {
      this.setMood('wide');
      this.jump(440, this.mini ? 46 : 78);
      this.setPose({ jx: 134, jy: 142, tilt: 62, sy: 1.22 });
    });
    this.after(700, () => {
      this.setMood('effort');
      this.land(5.2);
      this.setPose({ jx: 146, jy: 204, tilt: 48 });
      onSwitch();
    });
    this.after(880, () => {
      this.setMood('happy');
      this.setPose({ ...REST });
    });
    this.after(1650, () => this.finish(done));
  }

  /* Lamp off: a big stretch and yawn, then a small hop to flick the switch. */
  hopOff(onSwitch: () => void, done: () => void) {
    this.begin();
    this.setMood('closed');
    this.setPose({ jx: 176, jy: 132, tilt: -26, sy: 1.12 });
    this.after(520, () => {
      this.setMood('effort');
      this.setPose({ jx: 150, jy: 222, tilt: 28, sy: 0.82 });
    });
    this.after(720, () => {
      this.jump(300, this.mini ? 26 : 34);
      this.setPose({ jx: 140, jy: 156, tilt: 44, sy: 1.14 });
    });
    this.after(1020, () => {
      this.land(3.4);
      this.setPose({ ...REST });
      this.setMood('wide');
      onSwitch();
    });
    this.after(1340, () => this.setMood('closed'));
    this.after(1460, () => this.setMood('wide'));
    this.after(1800, () => this.finish(done));
  }

  cheer() {
    if (this.busy || reducedMotion()) return;
    this.begin();
    this.setMood('happy');
    this.setPose({ jy: 206, sy: 0.84 });
    this.after(150, () => {
      this.jump(330, 30);
      this.setPose({ jy: 156, sy: 1.14 });
    });
    this.after(480, () => {
      this.land(3.2);
      this.setPose({ ...REST });
    });
    this.after(1100, () => this.finish());
  }

  intro() {
    if (reducedMotion()) return;
    this.begin();
    this.setMood('closed');
    this.setPose({ jx: 118, jy: 250, tilt: 78, sy: 0.94 });
    this.snap();
    this.after(650, () => {
      this.setMood('closed');
      this.setPose({ jx: 164, jy: 138, tilt: -14, sy: 1.08 });
    });
    this.after(1250, () => {
      this.setMood('wide');
      this.setPose({ ...REST });
    });
    this.after(1700, () => this.setMood('closed'));
    this.after(1820, () => this.setMood('open'));
    this.after(2000, () => this.finish());
  }

  snap() {
    Object.values(this.s).forEach((spring) => spring.snap());
  }

  private begin() {
    this.clearTimers();
    this.busy = true;
    this.wake(true);
  }

  private finish(done?: () => void) {
    this.busy = false;
    this.setMood('open');
    this.setPose({ ...REST });
    done?.();
  }

  doze() {
    if (this.busy || this.dozing || reducedMotion()) return;
    this.dozing = true;
    this.setMood('closed');
    this.setPose({ jx: 120, jy: 236, tilt: 72 });
    this.zzz?.classList.add('on');
  }

  wake(quiet = false) {
    if (!this.dozing) return;
    this.dozing = false;
    this.zzz?.classList.remove('on');
    if (quiet) return;
    this.setMood('wide');
    this.setPose({ ...REST, sy: 1 });
    this.s.sy.v = 2.6;
    this.after(600, () => this.setMood('open'));
  }

  toSvg(clientX: number, clientY: number): Point | null {
    const matrix = this.svg.getScreenCTM();
    return matrix ? new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse()) : null;
  }

  /* Bulb position in viewport pixels, used as the origin of the light. */
  lightOrigin(): Point {
    const bulb = this.toWorld(0, 80);
    const matrix = this.svg.getScreenCTM();
    return matrix
      ? new DOMPoint(bulb.x, bulb.y).matrixTransform(matrix)
      : { x: innerWidth / 2, y: innerHeight / 2 };
  }

  private toWorld(x: number, y: number): Point {
    const r = (this.s.tilt.x * Math.PI) / 180;
    const hx = this.s.jx.x + x * Math.cos(r) - y * Math.sin(r);
    const hy = this.s.jy.x + x * Math.sin(r) + y * Math.cos(r);
    const sy = this.s.sy.x,
      sx = 1 + (1 - sy) * 0.6;
    return { x: 160 + (hx - 160) * sx, y: 398 + this.lift + (hy - 398) * sy };
  }

  /* The chain rides a swivel on the rim, so it always hangs from the low side and never across the face. */
  anchor(): Point {
    const side = Math.max(-1, Math.min(1, this.s.tilt.x / 22));
    return this.toWorld(62 * side, 76 + (1 - Math.abs(side)) * 9);
  }

  private initChain() {
    const a = this.anchor();
    this.chain = Array.from({ length: 7 }, (_, i) => ({
      x: a.x,
      y: a.y + i * 9,
      px: a.x,
      py: a.y + i * 9,
    }));
  }

  private stepChain(dt: number) {
    const c = this.chain,
      a = this.anchor(),
      segment = 9;
    c[0].x = a.x;
    c[0].y = a.y;
    for (let i = 1; i < c.length; i++) {
      const p = c[i],
        vx = (p.x - p.px) * 0.975,
        vy = (p.y - p.py) * 0.975;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + 1500 * dt * dt;
    }
    if (this.drag) {
      const end = c[c.length - 1];
      end.x = this.drag.x;
      end.y = this.drag.y;
    }
    for (let pass = 0; pass < 14; pass++) {
      for (let i = 0; i < c.length - 1; i++) {
        const p = c[i],
          q = c[i + 1];
        const dx = q.x - p.x,
          dy = q.y - p.y,
          d = Math.hypot(dx, dy) || 1;
        const k = (d - segment) / d;
        const pinned = Boolean(this.drag) && i + 1 === c.length - 1;
        const wp = pinned ? (i === 0 ? 0 : 1) : i === 0 ? 0 : 0.5;
        const wq = i === 0 ? 1 : 0.5;
        p.x += dx * k * wp;
        p.y += dy * k * wp;
        if (!pinned) {
          q.x -= dx * k * wq;
          q.y -= dy * k * wq;
        }
      }
    }
  }

  private think() {
    if (this.busy || reducedMotion()) return;
    if (this.dozing) {
      this.s.jy.t = this.pose.jy + Math.sin(this.time * 1.4) * 5;
      return;
    }
    let { jx, jy, tilt } = REST;
    let ex = 0,
      ey = 0;
    if (this.look) {
      const dx = this.look.x - this.s.jx.x,
        dy = this.look.y - this.s.jy.x;
      tilt = Math.max(-78, Math.min(96, (Math.atan2(-dx, dy) * 180) / Math.PI));
      jx += Math.max(-20, Math.min(22, dx * 0.045));
      jy += Math.max(-22, Math.min(18, dy * 0.045));
      const r = (tilt * Math.PI) / 180,
        length = Math.hypot(dx, dy) || 1;
      const ux = dx / length,
        uy = dy / length;
      ex = (ux * Math.cos(r) + uy * Math.sin(r)) * 3.4;
      ey = (-ux * Math.sin(r) + uy * Math.cos(r)) * 2;
    }
    if (this.drag) {
      tilt += Math.max(-10, Math.min(14, (this.drag.y - this.drag.startY) * 0.25));
      jy += Math.max(0, (this.drag.y - this.drag.startY) * 0.35);
    }
    jy += Math.sin(this.time * 1.7) * 2.4;
    tilt += Math.sin(this.time * 0.9) * 1.2;
    this.s.jx.t = jx;
    this.s.jy.t = jy;
    this.s.tilt.t = tilt;
    this.s.ex.t = ex;
    this.s.ey.t = ey;

    if (this.time > this.blinkAt && this.mood === 'open') {
      this.eyes.forEach((eye) => eye.setAttribute('ry', '1.2'));
      this.glints.forEach((glint) => {
        glint.style.display = 'none';
      });
      window.setTimeout(() => {
        if (this.mood === 'open') this.setMood('open');
      }, 130);
      this.blinkAt = this.time + 2.4 + Math.random() * 3.6;
    }
  }

  update(dt: number) {
    this.time += dt;
    this.think();
    if (reducedMotion()) this.snap();
    else {
      const n = Math.max(1, Math.ceil(dt * 240));
      for (let i = 0; i < n; i++) Object.values(this.s).forEach((spring) => spring.step(dt / n));
    }
    this.lift = 0;
    if (this.jumpAt) {
      const p = (this.time - this.jumpAt.start) / this.jumpAt.duration;
      if (p >= 1) this.jumpAt = null;
      else this.lift = -this.jumpAt.height * 4 * p * (1 - p);
    }
    if (reducedMotion()) this.initChain();
    else this.stepChain(dt);
    this.render();
  }

  private render() {
    const { jx, jy, tilt, sy, ex, ey } = this.s;
    const scaleY = sy.x,
      scaleX = 1 + (1 - scaleY) * 0.6;
    this.root.setAttribute(
      'transform',
      `translate(160 ${398 + this.lift}) scale(${scaleX.toFixed(3)} ${scaleY.toFixed(3)}) translate(-160 -398)`,
    );
    const r = (tilt.x * Math.PI) / 180,
      mx = -Math.sin(r),
      my = Math.cos(r);
    const d = `M160 362C160 ${(362 - (362 - jy.x) * 0.56).toFixed(1)} ${(jx.x - mx * 66).toFixed(1)} ${(jy.x - my * 66).toFixed(1)} ${jx.x.toFixed(1)} ${jy.x.toFixed(1)}`;
    this.neck.setAttribute('d', d);
    this.rings.setAttribute('d', d);
    this.head.setAttribute(
      'transform',
      `translate(${jx.x.toFixed(1)} ${jy.x.toFixed(1)}) rotate(${tilt.x.toFixed(2)})`,
    );
    this.face.setAttribute('transform', `translate(${ex.x.toFixed(2)} ${ey.x.toFixed(2)})`);
    const air = 1 + this.lift / 220;
    this.shadow.setAttribute('rx', (74 * scaleX * air).toFixed(1));
    this.shadow.style.opacity = String(air);

    if (this.cone && this.pool) {
      const a = this.toWorld(-66, 76),
        b = this.toWorld(66, 76);
      const aim = Math.atan2(my, mx),
        spread = 0.36;
      const onDesk = (p: Point, angle: number) => {
        const dx = Math.cos(angle),
          dy = Math.sin(angle);
        const t = dy > 0.12 ? Math.min(520, (398 - p.y) / dy) : 420;
        return { x: p.x + dx * t, y: p.y + dy * t };
      };
      const ea = onDesk(a, aim + spread),
        eb = onDesk(b, aim - spread);
      this.cone.setAttribute('d', `M${a.x} ${a.y}L${ea.x} ${ea.y}L${eb.x} ${eb.y}L${b.x} ${b.y}Z`);
      this.coneFade.setAttribute('x1', String((a.x + b.x) / 2));
      this.coneFade.setAttribute('y1', String((a.y + b.y) / 2));
      this.coneFade.setAttribute('x2', String((ea.x + eb.x) / 2));
      this.coneFade.setAttribute('y2', String((ea.y + eb.y) / 2));
      this.pool.style.visibility = ea.y > 390 && eb.y > 390 ? '' : 'hidden';
      this.pool.setAttribute('cx', ((ea.x + eb.x) / 2).toFixed(1));
      this.pool.setAttribute(
        'rx',
        Math.max(60, Math.min(270, Math.abs(ea.x - eb.x) * 0.62)).toFixed(1),
      );
    }

    this.chainLine.setAttribute(
      'points',
      this.chain.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    );
    this.beads.forEach((bead, i) => {
      bead.setAttribute('cx', this.chain[i].x.toFixed(1));
      bead.setAttribute('cy', this.chain[i].y.toFixed(1));
    });
    this.grab?.setAttribute('cx', String(this.chain[6].x));
    this.grab?.setAttribute('cy', String(this.chain[6].y));
  }
}

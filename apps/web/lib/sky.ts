/* The view behind the page: an original landscape painted in code, plus the paper grain.
   Both times of day are painted once, so the lamp only has to cross-fade them. */

function seeded(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

function makeNoise(seed: number) {
  const grid = Float32Array.from({ length: 65536 }, seeded(seed));
  const ease = (t: number) => t * t * (3 - 2 * t);
  const g = (x: number, y: number) => grid[((y & 255) << 8) | (x & 255)];
  const at = (x: number, y: number) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      u = ease(x - xi),
      v = ease(y - yi);
    const top = g(xi, yi) + (g(xi + 1, yi) - g(xi, yi)) * u;
    const bottom = g(xi, yi + 1) + (g(xi + 1, yi + 1) - g(xi, yi + 1)) * u;
    return top + (bottom - top) * v;
  };
  return (x: number, y: number, octaves = 5) => {
    let sum = 0,
      amp = 0.5,
      total = 0;
    for (let o = 0; o < octaves; o++) {
      sum += at(x, y) * amp;
      total += amp;
      x = x * 2.03 + 11.7;
      y = y * 2.01 + 5.3;
      amp *= 0.52;
    }
    return sum / total;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Look = {
  cloud: [number, number, number];
  cloudAlpha: number;
  ridges: [string, string][];
  wall: string;
  roof: string;
  pane: string;
  tree: string;
};

const LOOKS: Record<'day' | 'night', Look> = {
  day: {
    cloud: [255, 253, 248],
    cloudAlpha: 0.95,
    ridges: [
      ['#A9C0D3', '#E9E6DC'],
      ['#93AEB4', '#E6E3D5'],
      ['#85A28F', '#E4E0CD'],
      ['#76936F', '#E8E2D2'],
    ],
    wall: '#FBF7EF',
    roof: '#D96A45',
    pane: '#7C979C',
    tree: 'rgba(78, 108, 80, .62)',
  },
  night: {
    cloud: [150, 100, 130],
    cloudAlpha: 0.6,
    ridges: [
      ['#69496A', '#A2655F'],
      ['#4F3955', '#7C5055'],
      ['#392B42', '#553A42'],
      ['#2A2030', '#2D2120'],
    ],
    wall: '#2B2030',
    roof: '#1D1622',
    pane: '#FFD27A',
    tree: 'rgba(28, 20, 32, .8)',
  },
};

/* Soft cloud banks. Small canvas on purpose: scaling it up is what makes it hazy. */
function paintClouds(canvas: HTMLCanvasElement, look: Look, seed: number) {
  const w = 420;
  const h = Math.max(120, Math.round((w * canvas.clientHeight) / Math.max(1, canvas.clientWidth)));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = ctx.createImageData(w, h);
  const noise = makeNoise(seed);
  for (let y = 0; y < h; y++) {
    const band = smooth(0.02, 0.24, y / h) * (1 - smooth(0.6, 0.96, y / h));
    for (let x = 0; x < w; x++) {
      const warp = noise(x / 80, y / 44, 3);
      const n = noise(x / 74 + warp * 1.6, y / 30 + warp * 0.7);
      image.data.set(
        [...look.cloud, 255 * look.cloudAlpha * band * smooth(0.5, 0.74, n)],
        (y * w + x) * 4,
      );
    }
  }
  ctx.putImageData(image, 0, 0);
}

/* Four ridges with mist between them, a few trees and a handful of houses. */
function paintLand(
  canvas: HTMLCanvasElement,
  look: Look,
  seed: number,
  heights: [number, number][],
  stars: boolean,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!w || !h || !ctx) return;
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  const noise = makeNoise(seed),
    rand = seeded(seed + 7);

  if (stars) {
    ctx.fillStyle = '#FFF1D2';
    for (let i = 0; i < w / 11; i++) {
      const y = rand() * h * 0.52;
      ctx.globalAlpha = (0.25 + rand() * 0.65) * (1 - y / (h * 0.6));
      ctx.beginPath();
      ctx.arc(rand() * w, y, 0.5 + rand() * 1.1, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  heights.forEach(([level, swing], i) => {
    const ridge = (x: number) =>
      h * level - (noise(x / (230 - i * 22) + i * 13.1, i * 7.7, 4) - 0.5) * 2.4 * h * swing;
    const fill = ctx.createLinearGradient(0, h * (level - swing), 0, h * (level + 0.14));
    fill.addColorStop(0, look.ridges[i][0]);
    fill.addColorStop(1, look.ridges[i][1]);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 3; x += 3) ctx.lineTo(x, ridge(x));
    ctx.lineTo(w, h);
    ctx.fill();

    if (i < 2) return;
    ctx.fillStyle = look.tree;
    for (let c = 0; c < w / 110; c++) {
      const centre = rand() * w;
      for (let t = 0; t < 5; t++) {
        const x = centre + rand() * 34 - 17,
          r = 2.5 + rand() * 4;
        ctx.beginPath();
        ctx.ellipse(x, ridge(x) - r * 0.6, r * 0.62, r * 1.15, 0, 0, 7);
        ctx.fill();
      }
    }
    if (i !== 2) return;
    [0.11, 0.17, 0.84, 0.9].forEach((at, n) => {
      for (let k = 0; k < 2; k++) {
        const x = w * at + k * 19 + rand() * 8,
          base = ridge(x + 7) + 9;
        const bw = 12 + rand() * 6,
          bh = 9 + rand() * 6;
        ctx.fillStyle = look.wall;
        ctx.fillRect(x, base - bh, bw, bh);
        ctx.fillStyle = look.roof;
        ctx.beginPath();
        ctx.moveTo(x - 2, base - bh);
        ctx.lineTo(x + bw / 2, base - bh - 8);
        ctx.lineTo(x + bw + 2, base - bh);
        ctx.fill();
        ctx.fillStyle = look.pane;
        ctx.shadowColor = look.pane;
        ctx.shadowBlur = stars ? 9 : 0;
        if ((n + k) % 3 !== 2) ctx.fillRect(x + bw / 2 - 2, base - bh + 3, 4, 4);
        ctx.shadowBlur = 0;
      }
    });
  });
}

export function paintView(view: HTMLElement, footer: boolean) {
  const heights: [number, number][] = footer
    ? [
        [0.6, 0.09],
        [0.69, 0.07],
        [0.78, 0.055],
        [0.88, 0.04],
      ]
    : [
        [0.67, 0.1],
        [0.74, 0.075],
        [0.81, 0.055],
        [0.88, 0.04],
      ];
  const seed = footer ? 61 : 23;
  for (const time of ['day', 'night'] as const) {
    const clouds = view.querySelector<HTMLCanvasElement>(`.clouds.${time}`);
    const land = view.querySelector<HTMLCanvasElement>(`.land.${time}`);
    if (clouds) paintClouds(clouds, LOOKS[time], seed + (time === 'day' ? 2 : 5));
    if (land) paintLand(land, LOOKS[time], seed, heights, time === 'night');
  }
}

export function paintGrain() {
  const size = 180,
    canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = ctx.createImageData(size, size),
    rand = seeded(99);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = rand() + rand() - 1;
    image.data.set(n > 0 ? [255, 255, 255, n * 24] : [96, 76, 44, -n * 20], i);
  }
  ctx.putImageData(image, 0, 0);
  document.documentElement.style.setProperty('--grain', `url(${canvas.toDataURL()})`);
}

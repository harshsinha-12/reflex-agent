// Checks the colour pairs in styles/tokens.css against WCAG AA in both themes.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const block = (selector) =>
  Object.fromEntries(
    [
      ...css
        .split(`${selector} {`)[1]
        .split('\n}')[0]
        .matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6});/g),
    ].map((m) => [m[1], m[2]]),
  );
const light = block(':root');
const themes = { light, dark: { ...light, ...block(':root[data-theme="dark"]') } };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (top, under, share) => top.map((v, i) => v * share + under[i] * (1 - share));
const luminance = (colour) =>
  colour
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const failures = [];
let checked = 0;

for (const [theme, token] of Object.entries(themes)) {
  const colour = (name) => rgb(token[name]);
  const check = (label, fg, bg, min) => {
    checked++;
    const got = ratio(fg, bg);
    if (got < min) failures.push(`${theme}: ${label} is ${got.toFixed(2)}:1, needs ${min}:1`);
  };

  // Text
  for (const fg of ['ink', 'ink-2', 'ink-3', 'orange-deep', 'ok', 'warn', 'bad']) {
    for (const bg of ['paper', 'surface']) check(`${fg} on ${bg}`, colour(fg), colour(bg), 4.5);
  }
  check('paper on ink', colour('paper'), colour('ink'), 4.5);
  check('on-orange on orange', colour('on-orange'), colour('orange'), 4.5);
  // Status pills: the tone on a 10% tint of itself
  for (const tone of ['ink-2', 'orange-deep', 'ok', 'warn', 'bad']) {
    check(`${tone} status pill`, colour(tone), mix(colour(tone), colour('surface'), 0.1), 4.5);
  }
  // Notices: body text on an 8% tint
  for (const tone of ['ink-3', 'warn', 'bad']) {
    check(
      `text on ${tone} notice`,
      colour('ink-2'),
      mix(colour(tone), colour('surface'), 0.08),
      4.5,
    );
  }
  // Controls and focus rings
  check('switch track on surface', colour('ink-3'), colour('surface'), 3);
  for (const bg of ['paper', 'surface'])
    check(`focus ring on ${bg}`, colour('orange'), colour(bg), 3);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`All ${checked} colour pairs pass in both themes.`);

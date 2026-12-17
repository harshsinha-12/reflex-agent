// Plain JavaScript work, the kind the runtime does itself: numbers, then objects and strings.
const t0 = performance.now();
let sum = 0;
for (let i = 0; i < 100_000_000; i++) sum = (sum + ((i * 31) ^ (i >>> 3))) | 0;
const t1 = performance.now();
const nodes = Array.from({ length: 2000 }, (_, i) => ({
  role: i % 7 ? 'AXButton' : 'AXWindow',
  label: `item ${i}`,
}));
let hits = 0;
for (let round = 0; round < 500; round++) {
  for (const node of nodes) if (node.role === 'AXWindow' && node.label.endsWith('7')) hits++;
}
const t2 = performance.now();
console.log(
  `numeric_ms=${(t1 - t0).toFixed(0)} objects_ms=${(t2 - t1).toFixed(0)} check=${sum},${hits}`,
);

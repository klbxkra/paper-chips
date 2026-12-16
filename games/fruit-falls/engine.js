import { randomInt } from '../../shared/rng.js';

export const SYMBOLS = ['kalamansi', 'mango', 'bell', 'bar', 'seven', 'parol'];
export const PAYS = [2, 4, 8, 26, 50, 100]; // six through eleven or more
const pick = rng => SYMBOLS[randomInt(SYMBOLS.length, rng)];

export function evaluate(grid) {
  const all = grid.flat();
  const counts = new Map();
  for (const s of all) counts.set(s, (counts.get(s) || 0) + 1);
  let multiple = 0;
  for (const n of counts.values()) if (n >= 6) multiple += PAYS[Math.min(n, 11) - 6];
  const hits = [];
  all.forEach((s, i) => { if (counts.get(s) >= 6) hits.push(i); });
  return { grid, hits, multiple };
}

export function tumble({ grid, hits }, rng) {
  return grid.map((col, x) => {
    const kept = col.filter((s, y) => !hits.includes(4 * x + y));
    return [...Array.from({ length: 4 - kept.length }, () => pick(rng)), ...kept];
  });
}

export function spin(rng) {
  let grid = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => pick(rng)));
  const frames = [];
  let multiple = 0;
  for (;;) {
    const frame = evaluate(grid);
    frames.push(frame);
    multiple += frame.multiple;
    if (!frame.hits.length) break;
    grid = tumble(frame, rng);
  }
  return { frames, multiple };
}

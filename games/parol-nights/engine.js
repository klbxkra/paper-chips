import { randomInt } from '../../shared/rng.js';

export const REEL = [
  'parol', 'mango', 'bell', 'kalamansi', 'bar', 'mango', 'seven', 'kalamansi', 'bell', 'mango',
  'bar', 'kalamansi', 'bell', 'mango', 'seven', 'kalamansi', 'bar', 'bell', 'mango', 'kalamansi',
];
export const PAYS = {
  parol: [30, 150, 1000], seven: [15, 75, 250], bar: [8, 25, 100],
  bell: [5, 15, 50], mango: [3, 8, 24], kalamansi: [2, 6, 20],
};
export const FREE = 5;

export function evaluate(stops) {
  const grid = stops.map(s => [0, 1, 2].map(i => REEL[(s + i) % REEL.length]));
  const hits = [];
  let multiple = 0;
  for (let y = 0; y < 3; y++) {
    const symbol = grid[0][y];
    let count = 1;
    while (count < grid.length && grid[count][y] === symbol) count++;
    if (count < 3) continue;
    multiple += PAYS[symbol][count - 3];
    for (let x = 0; x < count; x++) hits.push(x * 3 + y);
  }
  return { grid, hits, multiple, bonus: grid.filter(col => col.includes('parol')).length >= 3 };
}

export function spin(rng) {
  const roll = () => evaluate(Array.from({ length: 5 }, () => randomInt(REEL.length, rng)));
  const frames = [roll()];
  if (frames[0].bonus) for (let i = 0; i < FREE; i++) frames.push(roll());
  return { frames, multiple: frames.reduce((n, f) => n + f.multiple, 0) };
}

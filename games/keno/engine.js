import { shuffle } from '../../shared/rng.js';

// Total return in tenths of the stake. Each row ends at a perfect match.
export const PRIZES = [
  [], [37], [9, 97], [30, 367], [10, 60, 1478], [40, 200, 5387],
  [20, 100, 500, 17459], [10, 50, 200, 1500, 84610],
  [10, 30, 100, 600, 4000, 176020],
  [20, 80, 320, 1800, 15000, 1347000],
  [10, 50, 200, 1000, 6000, 50000, 1602800],
];
export const draw = (count = 20, rng) => shuffle(Array.from({ length: 80 }, (_, i) => i + 1), rng).slice(0, count);
export function prize(count, hits) {
  const row = PRIZES[count];
  return row[row.length - 1 - count + hits] || 0;
}
export function play(picks, bet, balls = draw()) {
  if (picks.length < 1 || picks.length > 10 || new Set(picks).size !== picks.length ||
      !picks.every(n => Number.isInteger(n) && n >= 1 && n <= 80)) throw new Error('Bad ticket');
  const hits = picks.filter(n => balls.includes(n)).length;
  return { balls, hits, payout: bet * prize(picks.length, hits) / 10 };
}

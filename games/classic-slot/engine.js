/**
 * PERYA 7s — rules (no screen code)
 *
 * Three identical reels with 24 equally likely stops each. Each reel stops on its own
 * random draw, and the symbols shown above and below the line are the real neighbours
 * on the reel. One bet, one line: the middle row.
 *
 * Pays (total chips back, as a multiple of the bet): see PAYS. Any two kalamansi pay 2×.
 * Every paying result returns more than the bet, so there are no "wins" that lose chips.
 */
import { randomInt, secureRandom } from '../../shared/rng.js';

// 1 seven, 2 bars, 3 parol, 4 bells, 6 mangoes, 8 kalamansi
export const REEL = Object.freeze([
  'seven', 'kalamansi', 'mango', 'bell', 'kalamansi', 'parol', 'mango', 'kalamansi',
  'bar', 'mango', 'kalamansi', 'bell', 'parol', 'kalamansi', 'mango', 'bell',
  'kalamansi', 'bar', 'mango', 'kalamansi', 'parol', 'bell', 'kalamansi', 'mango',
]);

export const PAYS = Object.freeze({ seven: 777, bar: 80, parol: 30, bell: 15, mango: 8, kalamansi: 4 });
export const TWO_KALAMANSI = 2;

export const symbolAt = (stop) => REEL[((stop % REEL.length) + REEL.length) % REEL.length];

/** @returns {{ multiple: number, hits: boolean[], symbol: string|null }} */
export function evaluate(stops) {
  const line = stops.map(symbolAt);
  if (line[0] === line[1] && line[1] === line[2]) {
    return { multiple: PAYS[line[0]], hits: [true, true, true], symbol: line[0] };
  }
  const hits = line.map((s) => s === 'kalamansi');
  if (hits.filter(Boolean).length === 2) return { multiple: TWO_KALAMANSI, hits, symbol: 'kalamansi' };
  return { multiple: 0, hits: [false, false, false], symbol: null };
}

export const randomStops = (rng = secureRandom) => [0, 1, 2].map(() => randomInt(REEL.length, rng));

export function spin(bet, rng = secureRandom) {
  const stops = randomStops(rng);
  const result = evaluate(stops);
  return { stops, ...result, payout: bet * result.multiple };
}

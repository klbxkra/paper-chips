/**
 * COLOR GAME — rules (no screen code)
 *
 * Three six-colour dice. A bet on a colour gets its stake back plus the stake again for
 * every die showing that colour; with no match the stake is lost.
 */
import { randomInt, secureRandom } from '../../shared/rng.js';

export const COLORS = Object.freeze(['red', 'blue', 'yellow', 'green', 'white', 'pink']);

export const roll = (rng = secureRandom) => [0, 1, 2].map(() => COLORS[randomInt(COLORS.length, rng)]);

/** @param {Record<string, number>} bets chips on each colour */
export function settle(bets, dice) {
  let payout = 0;
  let staked = 0;
  const matches = {};
  for (const color of COLORS) {
    const bet = bets[color] || 0;
    matches[color] = dice.filter((d) => d === color).length;
    staked += bet;
    if (bet && matches[color]) payout += bet * (1 + matches[color]);
  }
  return { payout, staked, matches };
}

/**
 * The long-run return of every game, worked out from the real rules:
 *   node tools/check-odds.mjs [blackjack hands, default 5000000]
 * Blackjack and Orchard Gold use seeded simulations. Other games use exact calculations.
 */
import { pathToFileURL } from 'node:url';
import { evaluate, REEL } from '../games/classic-slot/engine.js';
import { COLORS, settle } from '../games/color-game/engine.js';
import { act, deal, legalActions, payoutOf, stakeOf, total } from '../games/blackjack/engine.js';
import { rankOf } from '../shared/cards.js';
import { seededRandom } from '../shared/rng.js';
import { pokerReturn } from './poker-odds.mjs';
import { baccaratReturns, bingoReturn, fruitReturn, kenoReturn, luckyReturn, parolReturn, rouletteReturns } from './quick-odds.mjs';

export function slotReturn() {
  const n = REEL.length;
  let back = 0;
  let hits = 0;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) {
    const { multiple } = evaluate([a, b, c]);
    back += multiple;
    if (multiple) hits += 1;
  }
  return { pct: (100 * back) / n ** 3, hitPct: (100 * hits) / n ** 3 };
}

export function colorReturn() {
  let back = 0;
  for (const a of COLORS) for (const b of COLORS) for (const c of COLORS) back += settle({ red: 1 }, [a, b, c]).payout;
  return { pct: (100 * back) / 216 };
}

/** Basic strategy: 6 decks, dealer stands on all 17s, double after split. */
export function basicStrategy(state) {
  const can = new Set(legalActions(state));
  const { cards } = state.hands[state.active];
  const up = Math.min(10, rankOf(state.dealer[0])); // 1 = ace
  const d = up === 1 ? 11 : up;
  const { sum, soft } = total(cards);
  const dbl = (otherwise) => (can.has('double') ? 'double' : otherwise);
  if (can.has('split')) {
    const r = Math.min(10, rankOf(cards[0]));
    const split = { 1: true, 2: d <= 7, 3: d <= 7, 4: d === 5 || d === 6, 5: false, 6: d <= 6, 7: d <= 7, 8: true, 9: d <= 9 && d !== 7, 10: false }[r];
    if (split) return 'split';
  }
  if (soft) {
    if (sum >= 19) return 'stand';
    if (sum === 18) return d >= 3 && d <= 6 ? dbl('stand') : d >= 9 ? 'hit' : 'stand';
    const from = sum === 17 ? 3 : sum >= 15 ? 4 : 5;
    return d >= from && d <= 6 ? dbl('hit') : 'hit';
  }
  if (sum >= 17) return 'stand';
  if (sum >= 13) return d <= 6 ? 'stand' : 'hit';
  if (sum === 12) return d >= 4 && d <= 6 ? 'stand' : 'hit';
  if (sum === 11) return d <= 10 ? dbl('hit') : 'hit';
  if (sum === 10) return d <= 9 ? dbl('hit') : 'hit';
  if (sum === 9) return d >= 3 && d <= 6 ? dbl('hit') : 'hit';
  return 'hit';
}

export function blackjackReturn(hands, seed = 1, choose = basicStrategy) {
  const rng = seededRandom(seed);
  let net = 0;
  let squares = 0;
  const full = Array.from({ length: 312 }, (_, i) => i % 52);
  for (let i = 0; i < hands; i++) {
    // Only the end of the shoe is ever dealt, so shuffling 40 cards is enough
    for (let k = 311; k > 271; k--) {
      const j = Math.floor(rng() * (k + 1));
      [full[k], full[j]] = [full[j], full[k]];
    }
    let s = deal(2, rng, full.slice(272));
    while (s.phase === 'player') s = act(s, choose(s));
    const gain = (payoutOf(s) - stakeOf(s)) / 2;
    net += gain;
    squares += gain * gain;
  }
  // Measured against the first bet, the usual way blackjack odds are quoted
  return { pct: 100 + (100 * net) / hands, error: (196 * Math.sqrt(squares / hands)) / Math.sqrt(hands) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const slot = slotReturn();
  console.log(`Ruby Sevens    ${slot.pct.toFixed(2)}% (wins ${slot.hitPct.toFixed(1)}% of spins)`);
  console.log(`Color Game  ${colorReturn().pct.toFixed(2)}%`);
  const bj = blackjackReturn(Number(process.argv[2]) || 5_000_000);
  console.log(`Blackjack   ${bj.pct.toFixed(2)}% ± ${bj.error.toFixed(2)} with basic strategy`);
  console.log(`Star Lanterns  ${parolReturn().toFixed(2)}%`);
  const fruit = fruitReturn(2_000_000);
  console.log(`Orchard Gold   ${fruit.pct.toFixed(2)}% ± ${fruit.error.toFixed(2)}`);
  for (const [side, value] of Object.entries(baccaratReturns())) console.log(`Baccarat ${side}  ${value.toFixed(2)}%`);
  console.log(`Roulette      ${rouletteReturns()[0].toFixed(2)}%`);
  console.log(`Video Poker   ${pokerReturn().toFixed(2)}% with best play`);
  console.log(`Lucky 9       ${luckyReturn().toFixed(2)}% with best play`);
  console.log(`Bingo         ${bingoReturn().toFixed(2)}% with auto-daub`);
  console.log('Keno 1–10    ', Array.from({ length: 10 }, (_, i) => kenoReturn(i + 1).toFixed(2) + '%').join(' '));
}

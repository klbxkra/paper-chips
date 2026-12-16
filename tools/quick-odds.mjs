import { deal, payout } from '../games/baccarat/engine.js';
import { deal as lucky, resolve, mayDraw } from '../games/lucky-9/engine.js';
import { WHEEL, GROUPS, multiple } from '../games/roulette/engine.js';
import { prize } from '../games/keno/engine.js';
import { PLAYERS, PRIZE } from '../games/bingo/engine.js';
import { FREE, PAYS, REEL } from '../games/parol-nights/engine.js';
import { spin } from '../games/fruit-falls/engine.js';
import { seededRandom } from '../shared/rng.js';
import { point } from '../shared/nine.js';

// Count ordered six-card prefixes by point value, without replacement. Unused
// cards simply contribute their probability to the shorter deals.
function prefixes(decks, visit) {
  const counts = Array(10).fill(4 * decks);
  counts[0] *= 4;
  const cards = [];
  function next(i, weight) {
    if (i === 6) return visit(cards, weight);
    for (let v = 0; v < 10; v++) {
      if (!counts[v]) continue;
      cards[i] = v === 0 ? 9 : v - 1;
      const p = counts[v]-- / (52 * decks - i);
      next(i + 1, weight * p);
      counts[v]++;
    }
  }
  next(0, 1);
}

export function baccaratReturns() {
  const chances = { player: 0, banker: 0, tie: 0 };
  prefixes(8, (cards, p) => { chances[deal(cards).result] += p; });
  return Object.fromEntries(Object.keys(chances).map(side => [side,
    Object.entries(chances).reduce((sum, [result, p]) => sum + 5 * p * payout(side, result, 20), 0)]));
}

export function luckyReturn() {
  let fixed = 0;
  const choices = new Map();
  prefixes(1, (cards, p) => {
    const h = lucky(cards);
    const stand = resolve(h, false).multiple * p;
    if (!mayDraw(h)) { fixed += stand; return; }
    // The player knows the two exposed points and that neither side has a natural.
    const key = point(cards[0]) * 10 + point(cards[2]);
    if (!choices.has(key)) choices.set(key, [0, 0]);
    const sums = choices.get(key);
    sums[0] += stand;
    sums[1] += resolve(h, true).multiple * p;
  });
  for (const sums of choices.values()) fixed += Math.max(...sums);
  return 100 * fixed;
}

function choose(n, k) {
  let c = 1;
  for (let i = 1; i <= k; i++) c *= (n + 1 - i) / i;
  return c;
}
export function kenoReturn(n) {
  let sum = 0;
  for (let h = 0; h <= n; h++) sum += choose(20, h) * choose(60, n - h) * prize(n, h);
  return 10 * sum / choose(80, n);
}

export const rouletteReturns = () => [...GROUPS, ...WHEEL].map(bet =>
  100 * WHEEL.reduce((sum, n) => sum + multiple(bet, n), 0) / WHEEL.length);

// With automatic marks, identical card distributions and random tie priority,
// exactly one of the five exchangeable players wins.
export const bingoReturn = () => 100 * PRIZE / PLAYERS;

export function parolReturn() {
  let line = 0;
  for (const [symbol, [a, b, c]] of Object.entries(PAYS)) {
    const p = REEL.filter(s => s === symbol).length / REEL.length;
    line += p ** 3 * ((1 - p) * (a + p * b) + p ** 2 * c);
  }
  const q = 3 / REEL.length; // one lantern, three visible stops
  const bonus = 10 * q ** 3 * (1 - q) ** 2 + 5 * q ** 4 * (1 - q) + q ** 5;
  return 300 * line * (1 + FREE * bonus);
}

export function fruitReturn(rounds) {
  const rng = seededRandom(741);
  let sum = 0, squares = 0;
  for (let i = 0; i < rounds; i++) {
    const x = spin(rng).multiple;
    sum += x;
    squares += x * x;
  }
  const mean = sum / rounds;
  return { pct: mean * 100, error: 196 * Math.sqrt((squares / rounds - mean ** 2) / rounds) };
}

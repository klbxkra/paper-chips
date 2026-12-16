import { PAY, rank } from '../games/video-poker/engine.js';

// Exact optimal return. For each subset of up to five cards, total the payouts
// of all final hands containing it. A five-bit subset transform then excludes
// discards, giving the value of every hold on each possible initial deal.
export function pokerReturn() {
  const choose = Array.from({ length: 53 }, () => [1, 0, 0, 0, 0, 0]);
  for (let n = 1; n <= 52; n++) for (let k = 1; k <= 5; k++) {
    choose[n][k] = choose[n - 1][k - 1] + choose[n - 1][k];
  }
  const totals = choose[52].map(n => new Float64Array(n));
  const size = new Int32Array(32);
  const high = new Int32Array(32);
  const rest = new Int32Array(32);
  const ids = new Int32Array(32);
  const values = new Float64Array(32);
  for (let m = 1; m < 32; m++) {
    high[m] = 31 - Math.clz32(m);
    rest[m] = m ^ (1 << high[m]);
    size[m] = 1 + size[rest[m]];
  }
  let expected = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let a = 0; a < 48; a++)
    for (let b = a + 1; b < 49; b++)
    for (let c = b + 1; c < 50; c++)
    for (let d = c + 1; d < 51; d++)
    for (let e = d + 1; e < 52; e++) {
      const cards = [a, b, c, d, e];
      const pay = pass ? 0 : PAY[rank(cards)];
      if (!pass && !pay) continue;
      for (let m = 1; m < 32; m++) {
        // Combinatorial index of a sorted subset, dense within each size.
        ids[m] = ids[rest[m]] + choose[cards[high[m]]][size[m]];
      }
      if (!pass) {
        for (let m = 0; m < 32; m++) totals[size[m]][ids[m]] += pay;
        continue;
      }
      for (let m = 0; m < 32; m++) values[m] = totals[size[m]][ids[m]];
      for (let bit = 1; bit < 32; bit *= 2) {
        for (let m = 0; m < 32; m++) if (!(m & bit)) values[m] -= values[m | bit];
      }
      let best = 0;
      for (let m = 0; m < 32; m++) best = Math.max(best, values[m] / choose[47][5 - size[m]]);
      expected += best;
    }
  }
  return 100 * expected / choose[52][5];
}

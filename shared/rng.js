/**
 * TAMBAYAN CASINO — Random draws
 *
 * Every game draws from `secureRandom`, the phone's cryptographic generator. Nothing
 * here (or in any game) looks at the balance, the bet size or past results.
 * `seededRandom` gives repeatable draws for tests only.
 */

const buffer = new Uint32Array(2);

/** A uniform number in [0, 1) with 53 random bits. */
export function secureRandom() {
  globalThis.crypto.getRandomValues(buffer);
  return ((buffer[0] >>> 5) * 67108864 + (buffer[1] >>> 6)) / 9007199254740992;
}

/** Uniform whole number from 0 to n - 1. */
export function randomInt(n, rng = secureRandom) {
  return Math.floor(rng() * n);
}

/** Fisher–Yates shuffle, in place. */
export function shuffle(list, rng = secureRandom) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Repeatable generator for tests (mulberry32). */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

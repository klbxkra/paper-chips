import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameInfo } from '../shared/games.js';
import { randomInt, secureRandom, seededRandom, shuffle } from '../shared/rng.js';
import { blackjackReturn, colorReturn, slotReturn } from '../tools/check-odds.mjs';

test('the returns shown to players are the real ones', () => {
  assert.equal(gameInfo('classic-slot').returnPct, Number(slotReturn().pct.toFixed(1)));
  assert.equal(gameInfo('color-game').returnPct, Number(colorReturn().pct.toFixed(1)));
  const bj = blackjackReturn(400_000);
  assert.ok(Math.abs(bj.pct - gameInfo('blackjack').returnPct) < bj.error + 0.1, `${bj.pct} ± ${bj.error}`);
});

test('secureRandom is in range and evenly spread', () => {
  const counts = Array(24).fill(0);
  for (let i = 0; i < 240_000; i++) {
    const x = secureRandom();
    assert.ok(x >= 0 && x < 1);
    counts[randomInt(24)] += 1;
  }
  // Each is expected about 10,000 times; 6 standard deviations is about 590
  for (const c of counts) assert.ok(Math.abs(c - 10_000) < 600, String(counts));
});

test('shuffle keeps every card and moves them evenly', () => {
  const rng = seededRandom(5);
  const firsts = Array(6).fill(0);
  for (let i = 0; i < 60_000; i++) {
    const list = shuffle([0, 1, 2, 3, 4, 5], rng);
    firsts[list[0]] += 1;
    if (i === 0) assert.deepEqual([...list].sort(), [0, 1, 2, 3, 4, 5]);
  }
  for (const c of firsts) assert.ok(Math.abs(c - 10_000) < 600);
});

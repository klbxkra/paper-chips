import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draw, play } from '../games/keno/engine.js';

test('keno draws 20 unique balls and validates tickets', () => {
  const balls = draw();
  assert.equal(new Set(balls).size, 20);
  assert.ok(balls.every(n => n >= 1 && n <= 80));
  for (const bad of [[], [0], [1, 1], [81], draw(11)]) assert.throws(() => play(bad, 10));
});

test('ticket payouts include partial returns and are whole chips', () => {
  const balls = Array.from({ length: 20 }, (_, i) => i + 1);
  assert.equal(play([1, 40], 10, balls).payout, 9);
  assert.equal(play([40], 10, balls).payout, 0);
  for (let n = 1; n <= 10; n++) {
    for (let h = 0; h <= n; h++) {
      const picks = Array.from({ length: n }, (_, i) => i < h ? i + 1 : i + 30);
      const result = play(picks, 10, balls);
      assert.equal(result.hits, h);
      assert.ok(Number.isInteger(result.payout));
    }
  }
});

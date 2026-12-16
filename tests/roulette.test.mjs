import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WHEEL, color, multiple, spin } from '../games/roulette/engine.js';

test('European wheel has one zero, 18 reds and 18 blacks', () => {
  assert.deepEqual([...WHEEL].sort((a, b) => a - b), Array.from({ length: 37 }, (_, i) => i));
  assert.equal(color(0), 'green');
  assert.equal(color(32), 'red');
  assert.equal(color(17), 'black');
  assert.equal(WHEEL.filter(n => color(n) === 'red').length, 18);
  assert.equal(spin(() => 0), 0);
  assert.equal(spin(() => .999), 26);
});

test('zero loses every outside bet, boundary values pay correctly', () => {
  for (const bet of ['even', 'low', 'black', '1–12']) assert.equal(multiple(bet, 0), 0);
  assert.equal(multiple(0, 0), 36);
  assert.equal(multiple('low', 18), 2);
  assert.equal(multiple('high', 19), 2);
  assert.equal(multiple('13–24', 24), 3);
  assert.equal(multiple('13–24', 25), 0);
});

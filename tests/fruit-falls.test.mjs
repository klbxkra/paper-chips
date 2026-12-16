import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, spin, tumble } from '../games/fruit-falls/engine.js';

test('six anywhere and two simultaneous groups clear before gravity', () => {
  const grid = [['a','b','c','a'], ['a','d','a','b'], ['b','b','e','a'], ['f','b','b','a']];
  const frame = evaluate(grid);
  assert.equal(frame.multiple, 4);
  assert.equal(frame.hits.length, 12);
  const next = tumble(frame, () => 0);
  assert.deepEqual(next.map(col => col.at(-1)), ['c','d','e','f']);
  assert.equal(grid[0][3], 'a');
  assert.equal(evaluate(next).multiple, 100);
});

test('tumbling stops at the first empty result and credits every drop', () => {
  const result = spin();
  assert.equal(result.frames.at(-1).hits.length, 0);
  assert.equal(result.multiple, result.frames.reduce((n, f) => n + f.multiple, 0));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REEL, evaluate, spin, FREE } from '../games/parol-nights/engine.js';

test('five independent reels wrap at the top and pay the longest left match per row', () => {
  const frame = evaluate([19,19,19,19,19]);
  assert.deepEqual(frame.grid[0], ['kalamansi', 'parol', 'mango']);
  assert.equal(frame.multiple, 20 + 1000 + 24);
  assert.equal(frame.hits.length, 15);
  assert.equal(evaluate([1,0,0,0,0]).multiple, 0);
  assert.equal(REEL.filter(s => s === 'parol').length, 1);
});

test('scattered parols grant exactly five extra spins, even on repeated triggers', () => {
  assert.equal(evaluate([0,19,18,4,9]).bonus, true);
  assert.equal(evaluate([0,19,17,4,9]).bonus, false);
  const result = spin(() => 0);
  assert.equal(result.frames.length, FREE + 1);
  assert.equal(result.multiple, result.frames[0].multiple * 6);
});

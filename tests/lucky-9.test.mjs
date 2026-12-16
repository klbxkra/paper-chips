import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deal, mayDraw, resolve, valid } from '../games/lucky-9/engine.js';

test('naturals stop both sides, nonzero ties push, zero tie goes to banker', () => {
  const natural = deal([8, 1, 9, 2, 5, 3]);
  assert.equal(mayDraw(natural), false);
  assert.throws(() => resolve(natural, true));
  assert.equal(resolve(natural, false).banker.length, 2);
  assert.equal(resolve(deal([6, 5, 9, 0, 11, 12]), false).multiple, 1);
  assert.equal(resolve(deal([9, 10, 11, 12, 22, 23]), true).multiple, 0);
});

test('draw and stand use the right next card and only valid decisions resume', () => {
  const hand = deal([3, 0, 9, 1, 4, 2]);
  assert.ok(valid(JSON.parse(JSON.stringify(hand))));
  assert.equal(resolve(hand, true).multiple, 2);
  assert.deepEqual(resolve(hand, true).banker, [0, 1, 2]);
  assert.deepEqual(resolve(hand, false).banker, [0, 1, 4]);
  assert.equal(resolve(hand, false).multiple, 0);
  assert.equal(valid({ ...hand, next: [4, 4] }), false);
  assert.equal(valid(null), false);
});

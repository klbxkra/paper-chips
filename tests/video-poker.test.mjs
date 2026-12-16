import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deal, draw, rank, valid, PAY } from '../games/video-poker/engine.js';

test('9/6 Jacks or Better including both ace straights and the pair cutoff', () => {
  const hands = [
    [9, 22, 2, 3, 6], [10, 23, 2, 3, 6], [2, 15, 3, 16, 0],
    [2, 15, 28, 3, 0], [0, 1, 2, 3, 17], [0, 1, 2, 3, 6],
    [2, 15, 28, 3, 16], [2, 15, 28, 41, 3], [0, 1, 2, 3, 4], [0, 9, 10, 11, 12],
  ];
  assert.deepEqual(hands.map(cards => PAY[rank(cards)]), [0, 1, 2, 3, 4, 6, 9, 25, 50, 800]);
  assert.equal(rank([13, 9, 10, 11, 12]), 4);
  assert.equal(rank([0, 13, 25, 3, 7]), 1);
  assert.equal(rank([11, 12, 0, 1, 15]), 0);
});

test('held cards stay put and the draw never recycles discards', () => {
  const hand = deal();
  hand.held = [true, false, true, false, false];
  assert.ok(valid(hand));
  assert.deepEqual(draw(hand).cards, [0, 5, 2, 6, 7].map(i => hand.cards[i]));
  assert.ok(!valid({ ...hand, cards: Array(10).fill(0) }));
  assert.ok(!valid({ ...hand, held: [true] }));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bankerDraws, deal, payout } from '../games/baccarat/engine.js';

test('banker third-card table including player stands and third-card zero', () => {
  const rows = ['0123456789', '0123456789', '0123456789', '012345679', '234567', '4567', '67', '', '', ''];
  rows.forEach((row, b) => {
    assert.equal(bankerDraws(b), b <= 5);
    for (let n = 0; n < 10; n++) assert.equal(bankerDraws(b, n), row.includes(String(n)));
  });
});

test('natural wins immediately, and a standing player leaves card five for banker', () => {
  const natural = deal([7, 0, 10, 1, 3, 6]);
  assert.deepEqual(natural, { player: [7, 10], banker: [0, 1], result: 'player' });
  const hand = deal([5, 1, 10, 0, 4, 6]);
  assert.deepEqual(hand.banker, [1, 0, 4]);
  assert.equal(hand.result, 'banker');
  assert.equal(payout('banker', 'banker', 20), 39);
  assert.equal(payout('player', 'banker', 20), 0);
  assert.equal(payout('player', 'tie', 20), 20);
  assert.equal(payout('banker', 'tie', 20), 20);
  assert.equal(payout('tie', 'tie', 20), 180);
});

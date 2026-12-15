import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLORS, roll, settle } from '../games/color-game/engine.js';

test('pays 1, 2 or 3 to 1 plus the stake', () => {
  assert.equal(settle({ red: 100 }, ['blue', 'blue', 'pink']).payout, 0);
  assert.equal(settle({ red: 100 }, ['red', 'blue', 'pink']).payout, 200);
  assert.equal(settle({ red: 100 }, ['red', 'blue', 'red']).payout, 300);
  assert.equal(settle({ red: 100 }, ['red', 'red', 'red']).payout, 400);
});

test('several colours are settled separately', () => {
  const r = settle({ red: 100, blue: 50, green: 10 }, ['red', 'blue', 'blue']);
  assert.equal(r.staked, 160);
  assert.equal(r.payout, 200 + 150);
  assert.equal(r.matches.blue, 2);
});

test('rolls three known colours', () => {
  for (let i = 0; i < 200; i++) {
    const dice = roll();
    assert.equal(dice.length, 3);
    assert.ok(dice.every((d) => COLORS.includes(d)));
  }
});

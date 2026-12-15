import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWallet, START_CHIPS } from '../shared/wallet.js';
import { railFor } from '../shared/bets.js';

function fresh(initial) {
  const data = new Map();
  if (initial) data.set('wallet', JSON.stringify(initial));
  return createWallet({
    get: (k) => (data.has(k) ? JSON.parse(data.get(k)) : null),
    set: (k, v) => data.set(k, JSON.stringify(v)),
  });
}

test('bets leave the balance, payouts come back, stats add up', () => {
  const w = fresh();
  w.bet('x', 100);
  w.bet('x', 100);
  assert.equal(w.balance, START_CHIPS - 200);
  assert.equal(w.openBet('x'), 200);
  w.settle('x', 400);
  assert.equal(w.balance, START_CHIPS + 200);
  assert.deepEqual(w.snapshot().games.x, { rounds: 1, wagered: 200, returned: 400, biggest: 400 });
});

test('the balance can never go below zero', () => {
  const w = fresh();
  assert.throws(() => w.bet('x', START_CHIPS + 1));
  for (const bad of [0, -5, 1.5, NaN, '10']) assert.throws(() => w.bet('x', bad));
  assert.equal(w.balance, START_CHIPS);
  assert.throws(() => w.settle('x', 500), /No bet/);
});

test('free chips: only when low, never in the middle of a hand, no limit', () => {
  const w = fresh();
  assert.equal(w.refill(), false);
  w.bet('x', START_CHIPS);
  assert.equal(w.canRefill(), false, 'chips are still on the table');
  w.settle('x', 0);
  for (let i = 0; i < 5; i++) {
    assert.equal(w.refill(), true);
    assert.equal(w.balance, START_CHIPS);
    w.bet('x', START_CHIPS);
    w.settle('x', 0);
  }
  assert.equal(w.snapshot().refills, 5);
});

test('real money kept is the net loss, never below zero, not counting open bets', () => {
  const w = fresh();
  assert.equal(w.moneyKept(), 0);
  w.bet('x', 3000);
  assert.equal(w.moneyKept(), 0);
  w.settle('x', 1000);
  assert.equal(w.moneyKept(), 2000);
  w.bet('x', 8000);
  w.settle('x', 0);
  w.refill();
  assert.equal(w.moneyKept(), START_CHIPS);
  w.bet('x', 1000);
  w.settle('x', 777000);
  assert.equal(w.moneyKept(), 0);
});

test('a bet whose hand is gone is given back', () => {
  const w = fresh();
  w.bet('x', 500);
  w.refundOpen('x');
  assert.equal(w.balance, START_CHIPS);
  assert.equal(w.snapshot().games.x, undefined);
});

test('damaged data does not break the wallet', () => {
  assert.equal(fresh({ balance: 'lots' }).balance, START_CHIPS);
  const w = fresh({ balance: -50, given: 10000, games: { x: null }, open: { x: -3 } });
  assert.equal(w.balance, 0);
  assert.equal(w.canRefill(), true);
});

test('bigger chips appear as the balance grows', () => {
  assert.equal(railFor(0)[0], 10);
  assert.equal(railFor(49999)[4], 1000);
  assert.equal(railFor(50000)[4], 10000);
  assert.equal(railFor(1e12)[4], 1000000);
});

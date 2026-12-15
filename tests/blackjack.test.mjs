import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, deal, extraBet, isValidState, legalActions, payoutOf, results, stakeOf, total } from '../games/blackjack/engine.js';

// Card by rank (suit does not matter here)
const c = (rank) => ({ A: 0, J: 10, Q: 11, K: 12 })[rank] ?? Number(rank) - 1;
/** Deal order: player, dealer (up), player, dealer (hole), then draws. */
const start = (text, bet = 100) => deal(bet, undefined, [...Array(50).fill(1), ...text.split(' ').map(c).reverse()]);

test('totals count aces as 11 only while that fits', () => {
  const t = (s) => total(s.split(' ').map(c));
  assert.deepEqual(t('A 6'), { sum: 17, soft: true });
  assert.deepEqual(t('A 6 10'), { sum: 17, soft: false });
  assert.deepEqual(t('A A 9'), { sum: 21, soft: true });
  assert.deepEqual(t('K Q 5'), { sum: 25, soft: false });
});

test('blackjack pays 3 to 2, ties with a dealer blackjack', () => {
  const win = start('A 9 K 7');
  assert.equal(win.phase, 'done');
  assert.equal(payoutOf(win), 250);
  assert.equal(win.dealer.length, 2, 'the dealer does not draw');
  assert.equal(payoutOf(start('A K K A')), 100);
});

test('a dealer blackjack ends the hand at once', () => {
  const s = start('10 A 10 K');
  assert.equal(s.phase, 'done');
  assert.deepEqual(results(s), [{ result: 'lose', payout: 0 }]);
});

test('stand, win, lose and tie', () => {
  assert.equal(payoutOf(act(start('10 10 10 9'), 'stand')), 200);
  assert.equal(payoutOf(act(start('10 10 8 9'), 'stand')), 0);
  assert.equal(payoutOf(act(start('10 10 9 9'), 'stand')), 100);
});

test('the dealer draws to 17 and stands on soft 17', () => {
  const drew = act(start('10 6 8 10 5'), 'stand');
  assert.equal(total(drew.dealer).sum, 21);
  const soft = act(start('10 A 8 6 5'), 'stand');
  assert.equal(soft.dealer.length, 2);
  assert.equal(payoutOf(soft), 200);
});

test('going over 21 loses and the dealer does not draw', () => {
  const s = act(start('10 6 6 10 K'), 'hit');
  assert.equal(s.phase, 'done');
  assert.equal(s.dealer.length, 2);
  assert.deepEqual(results(s), [{ result: 'bust', payout: 0 }]);
});

test('reaching 21 stands by itself', () => {
  assert.equal(act(start('5 10 6 8 K'), 'hit').phase, 'done');
});

test('double takes one card on twice the bet', () => {
  const s = start('5 6 6 10 K 9');
  assert.equal(extraBet(s, 'double'), 100);
  const d = act(s, 'double');
  assert.equal(stakeOf(d), 200);
  assert.equal(d.hands[0].cards.length, 3);
  assert.equal(payoutOf(d), 400);
  assert.ok(!legalActions(act(start('2 6 3 10 2'), 'hit')).includes('double'));
});

test('split plays two hands, each with its own bet', () => {
  let s = act(start('8 6 8 10 3 10 10 K'), 'split');
  assert.equal(stakeOf(s), 200);
  assert.deepEqual(s.hands.map((h) => total(h.cards).sum), [11, 18]);
  assert.ok(!legalActions(s).includes('split'));
  s = act(s, 'double');
  assert.equal(s.active, 1);
  s = act(s, 'stand');
  assert.equal(s.phase, 'done');
  assert.equal(stakeOf(s), 300);
  assert.equal(payoutOf(s), 400 + 200, 'dealer 16 + K goes over');
});

test('split aces get one card each and 21 is not a blackjack', () => {
  const s = act(start('A 9 A 10 K 5'), 'split');
  assert.equal(s.phase, 'done');
  assert.deepEqual(results(s).map((r) => r.payout), [200, 0]);
});

test('actions never change the state they are given', () => {
  const s = start('8 6 8 10 3 10');
  const before = JSON.stringify(s);
  for (const a of legalActions(s)) act(s, a);
  assert.equal(JSON.stringify(s), before);
});

test('actions that are not allowed throw', () => {
  assert.throws(() => act(start('10 6 8 10'), 'split'));
  assert.throws(() => act(start('A 9 K 7'), 'hit'));
});

test('a saved hand survives a round trip, a damaged one is refused', () => {
  const s = act(start('2 6 3 10 2'), 'hit');
  assert.ok(isValidState(JSON.parse(JSON.stringify(s))));
  assert.ok(!isValidState(null));
  assert.ok(!isValidState({ ...s, dealer: [99, 1] }));
  assert.ok(!isValidState({ ...s, active: 4 }));
});

test('every full hand uses cards from six real decks', () => {
  const s = deal(10);
  const all = [...s.shoe, ...s.dealer, ...s.hands[0].cards];
  assert.equal(all.length, 312);
  for (let id = 0; id < 52; id++) assert.equal(all.filter((x) => x === id).length, 6);
});

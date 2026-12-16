import { shuffledDecks } from '../../shared/cards.js';

export const HANDS = ['none', 'jacks', 'two', 'three', 'straight', 'flush', 'full', 'four', 'straightFlush', 'royal'];
export const PAY = [0, 1, 2, 3, 4, 6, 9, 25, 50, 800];

// Bit sets for ranks appearing at least once, twice, three and four times.
export function rank(cards) {
  let seen = 0, pairs = 0, trips = 0, quads = 0;
  const suit = Math.floor(cards[0] / 13);
  let flush = true;
  for (const c of cards) {
    const bit = 1 << (c % 13);
    quads |= trips & bit;
    trips |= pairs & bit;
    pairs |= seen & bit;
    seen |= bit;
    if (Math.floor(c / 13) !== suit) flush = false;
  }
  if (quads) return 7;
  const two = pairs & (pairs - 1);
  if (trips) return two ? 6 : 3;
  if (pairs) return two ? 2 : Number(!!(pairs & 0x1c01));
  const royal = seen === 0x1e01;
  const straight = royal || seen === (seen & -seen) * 31;
  if (flush) return royal ? 9 : straight ? 8 : 5;
  return straight ? 4 : 0;
}

export const deal = rng => ({ cards: shuffledDecks(1, rng).slice(0, 10), held: Array(5).fill(false) });
export function valid(hand) {
  return Array.isArray(hand?.cards) && hand.cards.length === 10 && new Set(hand.cards).size === 10
    && hand.cards.every(c => Number.isInteger(c) && c >= 0 && c < 52)
    && Array.isArray(hand.held) && hand.held.length === 5 && hand.held.every(v => typeof v === 'boolean');
}

export function draw({ cards, held }) {
  let next = 5;
  const final = cards.slice(0, 5).map((c, i) => held[i] ? c : cards[next++]);
  const index = rank(final);
  return { cards: final, index, multiple: PAY[index] };
}

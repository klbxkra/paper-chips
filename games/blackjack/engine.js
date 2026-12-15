/**
 * BLACKJACK — rules (no screen code)
 *
 * Six decks, freshly shuffled for every hand. Dealer stands on every 17. Blackjack pays
 * 3 to 2. Double on any first two cards (also after a split). Split once, two cards of
 * the same value; split aces get one card each, and 21 after a split is not a blackjack.
 * The dealer checks for blackjack straight away, so extra bets are never lost to one.
 * No insurance and no surrender.
 *
 * The state is plain data, so it can be saved and picked up again. Functions return a new
 * state and never change the one they are given.
 */
import { rankOf, shuffledDecks } from '../../shared/cards.js';
import { secureRandom } from '../../shared/rng.js';

export const DECKS = 6;

const points = (card) => {
  const rank = rankOf(card);
  return rank === 1 ? 11 : Math.min(10, rank);
};

/** Best total, counting aces as 11 while that fits. `soft` = an ace still counts as 11. */
export function total(cards) {
  let sum = cards.reduce((n, c) => n + points(c), 0);
  let aces = cards.filter((c) => rankOf(c) === 1).length;
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return { sum, soft: aces > 0 };
}

const isTwoCard21 = (cards) => cards.length === 2 && total(cards).sum === 21;

/** @param {number[]} [shoe] cards are dealt from the end (tests pass their own) */
export function deal(bet, rng = secureRandom, shoe = shuffledDecks(DECKS, rng)) {
  const cards = shoe.slice();
  const draw = () => cards.pop();
  const hand = { cards: [], bet, done: false, doubled: false };
  const dealer = [];
  hand.cards.push(draw());
  dealer.push(draw());
  hand.cards.push(draw());
  dealer.push(draw());
  const state = { phase: 'player', shoe: cards, dealer, hands: [hand], active: 0, split: false };
  if (isTwoCard21(hand.cards) || isTwoCard21(dealer)) {
    hand.done = true;
    state.phase = 'done';
  }
  return state;
}

/** What the player may do now. */
export function legalActions(state) {
  if (state.phase !== 'player') return [];
  const hand = state.hands[state.active];
  const actions = ['hit', 'stand'];
  if (hand.cards.length === 2) {
    actions.push('double');
    if (!state.split && points(hand.cards[0]) === points(hand.cards[1])) actions.push('split');
  }
  return actions;
}

/** Chips an action adds to the table. */
export const extraBet = (state, action) =>
  (action === 'double' || action === 'split' ? state.hands[state.active].bet : 0);

export function act(state, action) {
  if (!legalActions(state).includes(action)) throw new Error(`Not allowed now: ${action}`);
  const next = structuredCopy(state);
  const hand = next.hands[next.active];
  const draw = (h) => h.cards.push(next.shoe.pop());

  if (action === 'hit') {
    draw(hand);
  } else if (action === 'stand') {
    hand.done = true;
  } else if (action === 'double') {
    hand.bet *= 2;
    hand.doubled = true;
    draw(hand);
    hand.done = true;
  } else {
    const aces = rankOf(hand.cards[0]) === 1;
    const second = { cards: [hand.cards.pop()], bet: hand.bet, done: false, doubled: false };
    next.hands.push(second);
    next.split = true;
    draw(hand);
    draw(second);
    hand.done = aces;
    second.done = aces;
  }

  // 21 or more needs no decision
  for (const h of next.hands) if (total(h.cards).sum >= 21) h.done = true;
  while (next.active < next.hands.length && next.hands[next.active].done) next.active += 1;
  if (next.active === next.hands.length) {
    if (next.hands.some((h) => total(h.cards).sum <= 21)) {
      while (total(next.dealer).sum < 17) next.dealer.push(next.shoe.pop());
    }
    next.phase = 'done';
  }
  return next;
}

const structuredCopy = (state) => ({
  ...state,
  shoe: state.shoe.slice(),
  dealer: state.dealer.slice(),
  hands: state.hands.map((h) => ({ ...h, cards: h.cards.slice() })),
});

/** For a finished state: each hand's result and the chips it returns (stake included). */
export function results(state) {
  const dealer = total(state.dealer).sum;
  const dealerBlackjack = isTwoCard21(state.dealer);
  return state.hands.map((h) => {
    const sum = total(h.cards).sum;
    const blackjack = !state.split && isTwoCard21(h.cards);
    if (blackjack && !dealerBlackjack) return { result: 'blackjack', payout: Math.floor(h.bet * 2.5) };
    if (sum > 21) return { result: 'bust', payout: 0 };
    if (dealerBlackjack && !blackjack) return { result: 'lose', payout: 0 };
    if (dealer > 21 || sum > dealer) return { result: 'win', payout: h.bet * 2 };
    if (sum === dealer) return { result: 'push', payout: h.bet };
    return { result: 'lose', payout: 0 };
  });
}

export const payoutOf = (state) => results(state).reduce((n, r) => n + r.payout, 0);
export const stakeOf = (state) => state.hands.reduce((n, h) => n + h.bet, 0);

/** Is this saved state usable? */
export function isValidState(s) {
  const cards = (list) => Array.isArray(list) && list.every((c) => Number.isInteger(c) && c >= 0 && c < 52);
  return Boolean(s && s.phase === 'player' && cards(s.shoe) && s.shoe.length > 40 && cards(s.dealer) && s.dealer.length === 2
    && Array.isArray(s.hands) && s.hands.length >= 1 && s.hands.length <= 2
    && s.hands.every((h) => cards(h.cards) && h.cards.length && Number.isInteger(h.bet) && h.bet > 0)
    && Number.isInteger(s.active) && s.hands[s.active] && !s.hands[s.active].done);
}

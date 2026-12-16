import { shuffledDecks } from '../../shared/cards.js';
import { natural, score, winner } from '../../shared/nine.js';

// Paper Chips house rules. Either natural ends the deal. Only a zero tie loses.
export function deal(cards = shuffledDecks(1)) {
  const player = [cards[0], cards[2]];
  const banker = [cards[1], cards[3]];
  return { player, banker, next: cards.slice(4, 6) };
}

export const mayDraw = ({ player, banker }) => !natural(player, banker) && score(player) <= 5;

export function resolve(hand, draw) {
  const { player, banker, next } = hand;
  if (draw && !mayDraw(hand)) throw new Error('Cannot draw');
  const p = draw ? [...player, next[0]] : player;
  const b = !natural(player, banker) && score(banker) <= 5 ? [...banker, next[Number(draw)]] : banker;
  const result = score(p) === 0 && score(b) === 0 ? 'banker' : winner(score(p), score(b));
  return { player: p, banker: b, result, multiple: { player: 2, tie: 1, banker: 0 }[result] };
}

export function valid(hand) {
  if (![hand?.player, hand?.banker, hand?.next].every(a => Array.isArray(a) && a.length === 2)) return false;
  const cards = [...hand.player, ...hand.banker, ...hand.next];
  return cards.every(c => Number.isInteger(c) && c >= 0 && c < 52) && new Set(cards).size === 6 && mayDraw(hand);
}

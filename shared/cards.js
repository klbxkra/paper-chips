/**
 * PAPER CHIPS — Playing cards
 *
 * A card is a number 0..51: suit = floor(id / 13) (0 ♠, 1 ♥, 2 ♦, 3 ♣) and
 * rank = id % 13 + 1 (1 = Ace … 13 = King). Games with several decks repeat the numbers.
 */
import { shuffle } from './rng.js';

const SUIT_PATHS = [
  'M50 4C38 24 8 38 8 62c0 24 28 28 38 12-1 10-4 17-12 22h32c-8-5-11-12-12-22 10 16 38 12 38-12C92 38 62 24 50 4Z',
  'M50 94C30 72 6 56 6 32 6 8 40 2 50 26 60 2 94 8 94 32c0 24-24 40-44 62Z',
  'M50 3C60 22 72 37 88 50 72 63 60 78 50 97 40 78 28 63 12 50 28 37 40 22 50 3Z',
  'M50 4a21 21 0 0 1 17 34 21 21 0 1 1-12 34c1 11 4 18 12 24H33c8-6 11-13 12-24a21 21 0 1 1-12-34A21 21 0 0 1 50 4Z',
];
const pip = (suit) => `<svg class="pip" viewBox="0 0 100 100" aria-hidden="true"><path d="${SUIT_PATHS[suit]}"/></svg>`;
export const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUIT_NAMES = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANK_NAMES = { 1: 'ace', 11: 'jack', 12: 'queen', 13: 'king' };

export const suitOf = (id) => Math.floor(id / 13);
export const rankOf = (id) => (id % 13) + 1;
export const cardName = (id) => `${RANK_NAMES[rankOf(id)] || rankOf(id)} of ${SUIT_NAMES[suitOf(id)]}`;

export function shuffledDecks(decks, rng) {
  const cards = [];
  for (let d = 0; d < decks; d++) for (let i = 0; i < 52; i++) cards.push(i);
  return shuffle(cards, rng);
}

/** A card element. Pass null for a face-down card. Size comes from --card-w. */
export function cardEl(id) {
  const el = document.createElement('div');
  el.className = 'card';
  el.setAttribute('role', 'img');
  turnCard(el, id);
  return el;
}

// Locations on a 100 × 140 card. The lower pips face the opposite player.
const pairAt = y => [[37, y], [63, y]];
const four = [...pairAt(25), ...pairAt(115)];
const six = [...four, ...pairAt(70)];
const eight = [...four, ...pairAt(55), ...pairAt(85)];
const PIPS = [
  [], [[50, 70]], [[50, 25], [50, 115]], [[50, 25], [50, 70], [50, 115]],
  four, [...four, [50, 70]], six, [...six, [50, 47]],
  [...six, [50, 47], [50, 93]], [...eight, [50, 70]],
  [...eight, [50, 40], [50, 100]],
];

function face(rank, suit) {
  const court = { 11: 'jack', 12: 'queen', 13: 'king' }[rank];
  if (court) {
    const portrait = `<i class="card-court court-${court}-${suit}"></i>`;
    return `<i class="portrait">${portrait}${portrait}</i>`;
  }
  const size = rank === 1 ? .52 : rank < 4 ? .27 : .199;
  const shapes = PIPS[rank].map(([x, y]) =>
    `<path transform="translate(${x} ${y}) scale(${y > 70 ? -size : size}) translate(-50 -50)" d="${SUIT_PATHS[suit]}"/>`);
  return `<svg class="face" viewBox="0 0 100 140" aria-hidden="true">${shapes.join('')}</svg>`;
}

/** Show `id` (or the back, for null) on an existing card element. */
export function turnCard(el, id) {
  el.dataset.card = id === null ? 'back' : String(id);
  if (id === null) {
    el.className = 'card is-back';
    el.setAttribute('aria-label', 'face-down card');
    el.innerHTML = '';
    return;
  }
  el.className = `card suit-${suitOf(id)} rank-${rankOf(id)}`;
  el.setAttribute('aria-label', cardName(id));
  const suit = suitOf(id);
  const rank = rankOf(id);
  const corner = `<span class="card-corner"><b>${RANKS[rank]}</b>${pip(suit)}</span>`;
  el.innerHTML = corner + face(rank, suit) + corner;
}

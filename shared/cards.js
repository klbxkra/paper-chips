/**
 * TAMBAYAN CASINO — Playing cards
 *
 * A card is a number 0..51: suit = floor(id / 13) (0 ♠, 1 ♥, 2 ♦, 3 ♣) and
 * rank = id % 13 + 1 (1 = Ace … 13 = King). Games with several decks repeat the numbers.
 */
import { shuffle } from './rng.js';

// U+FE0E keeps phones from drawing suits as emoji
export const SUITS = ['♠\uFE0E', '♥\uFE0E', '♦\uFE0E', '♣\uFE0E'];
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

/** Show `id` (or the back, for null) on an existing card element. */
export function turnCard(el, id) {
  el.dataset.card = id === null ? 'back' : String(id);
  if (id === null) {
    el.className = 'card is-back';
    el.setAttribute('aria-label', 'face-down card');
    el.innerHTML = '';
    return;
  }
  el.className = `card suit-${suitOf(id)}`;
  el.setAttribute('aria-label', cardName(id));
  el.innerHTML = `<span class="card-corner"><b>${RANKS[rankOf(id)]}</b><i>${SUITS[suitOf(id)]}</i></span><span class="card-pip">${SUITS[suitOf(id)]}</span>`;
}

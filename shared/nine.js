import { rankOf } from './cards.js';

export const point = (card) => Math.min(10, rankOf(card)) % 10;
export const score = (cards) => cards.reduce((n, c) => n + point(c), 0) % 10;
export const natural = (player, banker) => score(player) >= 8 || score(banker) >= 8;
export const winner = (p, b) => p === b ? 'tie' : p > b ? 'player' : 'banker';

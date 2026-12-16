/**
 * PAPER CHIPS — List of games
 *
 * The menu, the Stats page and the help pages all read from here. `returnPct` is the
 * long-run return shown to players: tests/odds.test.mjs recalculates it and fails if
 * it is wrong. `bestPlay` marks games where it depends on playing well.
 */
export const GAMES = Object.freeze([
  { id: 'classic-slot', returnPct: 94.8 },
  { id: 'color-game', returnPct: 92.1 },
  { id: 'blackjack', returnPct: 99.5, bestPlay: true },
  { id: 'parol-nights', returnPct: 94.7 },
  { id: 'fruit-falls', returnPct: 95 },
  { id: 'baccarat', returnPct: 98.9, basis: 'banker' },
  { id: 'roulette', returnPct: 97.3 },
  { id: 'video-poker', returnPct: 99.5, bestPlay: true },
  { id: 'lucky-9', returnPct: 99.5, bestPlay: true },
  { id: 'bingo', returnPct: 92, basis: 'auto' },
  { id: 'keno', returnPct: 92.5 },
]);

export const gameInfo = (id) => GAMES.find((g) => g.id === id);
export const nameKey = (id) => `game.${id}`;

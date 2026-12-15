/**
 * TAMBAYAN CASINO — List of games
 *
 * The menu, the Stats page and the help pages all read from here. `returnPct` is the
 * long-run return shown to players: tests/odds.test.mjs recalculates it and fails if
 * it is wrong. `bestPlay` marks games where it depends on playing well.
 */
export const GAMES = Object.freeze([
  { id: 'classic-slot', returnPct: 94.8 },
  { id: 'color-game', returnPct: 92.1 },
  { id: 'blackjack', returnPct: 99.5, bestPlay: true },
]);

export const gameInfo = (id) => GAMES.find((g) => g.id === id);
export const nameKey = (id) => `game.${id}`;

import { shuffle } from '../../shared/rng.js';

export const PRIZE = 4.6;
export const PLAYERS = 5;
const range = n => Array.from({ length: n }, (_, i) => i);
const five = range(5);
export const LINES = [
  ...five.map(y => five.map(x => y * 5 + x)),
  ...five.map(x => five.map(y => y * 5 + x)),
  five.map(i => i * 6), five.map(i => 4 + i * 4),
];

export function ticket(rng) {
  const columns = five.map(x => shuffle(range(15).map(i => x * 15 + i + 1), rng));
  return range(25).map(i => i === 12 ? 0 : columns[i % 5][Math.floor(i / 5)]);
}

export function start(rng) {
  return {
    tickets: range(PLAYERS).map(() => ticket(rng)),
    balls: shuffle(range(75).map(i => i + 1), rng),
    priority: shuffle(range(PLAYERS), rng),
    called: 0, marked: [0],
  };
}

export const line = (card, marks) => LINES.find(indices => indices.every(i => marks.has(card[i])));

export function winner(state) {
  const called = new Set([0, ...state.balls.slice(0, state.called)]);
  return state.priority.find(i => line(state.tickets[i], i ? called : new Set(state.marked)));
}

export function daub(state, number) {
  const called = new Set(state.balls.slice(0, state.called));
  const marked = state.tickets[0].filter(n => state.marked.includes(n) ||
    (called.has(n) && (number === undefined || n === number)));
  return { ...state, marked };
}

export function valid(s) {
  const list = (a, length, min) => Array.isArray(a) && a.length === length &&
    new Set(a).size === length && a.every(n => Number.isInteger(n) && n >= min && n < min + length);
  return list(s?.balls, 75, 1) && list(s.priority, PLAYERS, 0)
    && Number.isInteger(s.called) && s.called >= 0 && s.called <= 75
    && Array.isArray(s.tickets) && s.tickets.length === PLAYERS
    && s.tickets.every(a => Array.isArray(a) && a.length === 25 && new Set(a).size === 25
      && a.every((n, i) => i === 12 ? n === 0 : Number.isInteger(n) && Math.floor((n - 1) / 15) === i % 5))
    && Array.isArray(s.marked) && s.marked.includes(0) && new Set(s.marked).size === s.marked.length
    && s.marked.every(n => n === 0 || (s.tickets[0].includes(n) && s.balls.slice(0, s.called).includes(n)));
}

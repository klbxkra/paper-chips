import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start, daub, valid, winner, line, LINES } from '../games/bingo/engine.js';

test('tickets use their column ranges, a free center and all twelve winning lines', () => {
  const state = start();
  assert.ok(valid(JSON.parse(JSON.stringify(state))));
  assert.ok(!valid({ ...state, called: 76 }));
  assert.ok(!valid({ ...state, balls: Array(75).fill(1) }));
  const card = state.tickets[0];
  assert.equal(card[12], 0);
  assert.equal(LINES.length, 12);
  for (const indices of LINES) assert.deepEqual(line(card, new Set(indices.map(i => card[i]))), indices);
});

test('a missed mark matters, and simultaneous wins follow the random tie order', () => {
  const state = start();
  const card = state.tickets[0];
  state.tickets = Array(5).fill(card);
  state.priority = [0, 4, 1, 2, 3];
  state.balls = card.slice(0, 5);
  state.called = 5;
  assert.equal(winner(state), 4);
  assert.equal(winner(daub(state)), 0);
  assert.deepEqual(daub(state, card[9]).marked, [0]);
  state.priority.reverse();
  assert.equal(winner(daub(state)), 3);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, PAYS, REEL, spin, symbolAt } from '../games/classic-slot/engine.js';
import { seededRandom } from '../shared/rng.js';

const at = (s) => REEL.indexOf(s);

test('three of a kind pays its listed amount', () => {
  for (const [s, pays] of Object.entries(PAYS)) {
    assert.deepEqual(evaluate([at(s), at(s), at(s)]), { multiple: pays, hits: [true, true, true], symbol: s });
  }
});

test('exactly two kalamansi pay 2x in any position, other pairs pay nothing', () => {
  const k = at('kalamansi');
  const b = at('bell');
  assert.deepEqual(evaluate([k, k, b]).hits, [true, true, false]);
  assert.deepEqual(evaluate([k, b, k]).hits, [true, false, true]);
  assert.equal(evaluate([b, k, k]).multiple, 2);
  assert.equal(evaluate([b, b, k]).multiple, 0);
});

test('every paying spin returns more than the bet', () => {
  const rng = seededRandom(3);
  for (let i = 0; i < 20_000; i++) {
    const r = spin(50, rng);
    assert.equal(r.payout, 50 * r.multiple);
    assert.ok(r.payout === 0 || r.payout > 50);
    assert.ok(r.stops.every((s) => s >= 0 && s < REEL.length));
  }
});

test('the reel wraps around both ways', () => {
  assert.equal(symbolAt(-1), REEL.at(-1));
  assert.equal(symbolAt(REEL.length * 3 + 2), REEL[2]);
});

import { randomInt } from '../../shared/rng.js';

// European wheel, clockwise from the single zero.
export const WHEEL = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
export const color = n => !n ? 'green' : WHEEL.indexOf(n) % 2 ? 'red' : 'black';
export const spin = rng => WHEEL[randomInt(37, rng)];
export const GROUPS = ['red', 'black', 'even', 'odd', 'low', 'high', '1–12', '13–24', '25–36'];

export function multiple(bet, n) {
  if (typeof bet === 'number') return bet === n ? 36 : 0;
  if (!n) return 0;
  if (bet === color(n) || bet === (n % 2 ? 'odd' : 'even') || bet === (n <= 18 ? 'low' : 'high')) return 2;
  return bet === GROUPS[6 + Math.floor((n - 1) / 12)] ? 3 : 0;
}

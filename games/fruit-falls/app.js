import { machine } from '../../shared/reels.js';
import { PAYS, spin, SYMBOLS } from './engine.js';
import { STRINGS } from './strings.js';

machine({
  id: 'fruit-falls', strings: STRINGS, spin, falls: true,
  initial: [0, 2, 5, 1].map(x => [0, 1, 3, 5].map(y => SYMBOLS[(x + y) % 6])),
  paytable(root) {
    root.innerHTML = PAYS.map((p, i) =>
      `<div><span>${6 + i}${i === 5 ? '+' : ''}</span><b>${p}×</b></div>`).join('');
  },
});

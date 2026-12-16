import { SYMBOL_NAMES } from '../classic-slot/symbols.js';
import { getLang } from '../../shared/i18n.js';
import { machine } from '../../shared/reels.js';
import { evaluate, PAYS, spin } from './engine.js';
import { STRINGS } from './strings.js';

machine({
  id: 'parol-nights', strings: STRINGS, spin, initial: evaluate([19, 4, 9, 13, 18]).grid,
  paytable() {
    const names = SYMBOL_NAMES[getLang()];
    return '<div><b>★</b><b>3</b><b>4</b><b>5</b></div>' +
      Object.entries(PAYS).map(([symbol, pays]) =>
        `<div><img src="../classic-slot/art/${symbol}.webp" alt="${names[symbol]}">
        ${pays.map(p => `<span>${p}×</span>`).join('')}</div>`).join('');
  },
});

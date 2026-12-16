import { symbolEl } from '../../shared/reel-art.js';
import { machine } from '../../shared/reels.js';
import { evaluate, PAYS, REEL, spin } from './engine.js';
import { STRINGS } from './strings.js';

machine({
  id: 'parol-nights', strings: STRINGS, spin, reel: REEL, pays: PAYS, initial: evaluate([19, 4, 9, 13, 18]).grid,
  paytable(root) {
    root.innerHTML = '<div><b>★</b><b>3</b><b>4</b><b>5</b></div>';
    for (const [symbol, pays] of Object.entries(PAYS)) {
      const row = document.createElement('div');
      row.innerHTML = pays.map(p => `<span>${p}×</span>`).join('');
      row.prepend(symbolEl('parol-nights', symbol));
      root.append(row);
    }
  },
});

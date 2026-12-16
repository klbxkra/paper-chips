import { getLang } from './i18n.js';

// Map each engine's existing six symbol IDs onto its own part of the sheet.
// Order matters for the lantern pay table and the bonus trigger.
const ART = {
  'parol-nights': { parol: 0, seven: 1, bar: 2, bell: 3, mango: 4, kalamansi: 5 },
  'fruit-falls': { mango: 6, kalamansi: 7, seven: 8, bar: 9, bell: 10, parol: 11 },
};
const NAMES = {
  en: ['star lantern', 'sun', 'lamp', 'amethyst', 'sapphire', 'emerald',
    'mango', 'calamansi', 'cherries', 'watermelon', 'grapes', 'pineapple'],
  tl: ['parol', 'araw', 'lampara', 'amatista', 'sapiro', 'esmeralda',
    'mangga', 'kalamansi', 'seresa', 'pakwan', 'ubas', 'pinya'],
};

export function symbolEl(id, symbol, lang = getLang()) {
  const index = ART[id][symbol];
  const icon = document.createElement('i');
  icon.className = 'reel-icon';
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', NAMES[lang][index]);
  icon.style.backgroundPosition = `${index % 4 * 100 / 3}% ${Math.floor(index / 4) * 50}%`;
  return icon;
}

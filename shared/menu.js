/** PAPER CHIPS — Menu screen */
import { audio } from './audio.js';
import { wheelEl } from './wheel.js';
import { cardEl } from './cards.js';
import { GAMES, nameKey } from './games.js';
import { LANGS, getLang, setLang, t } from './i18n.js';
import { openSettings } from './settings.js';
import { createWalletBar, startPage } from './shell.js';
import { wallet } from './wallet.js';

startPage({ showUpdates: true });
document.getElementById('wallet').append(createWalletBar().el);

function artwork(id) {
  const cards = { baccarat: [12, 21], 'video-poker': [10, 23, 36], 'lucky-9': [3, 17] }[id];
  const balls = { bingo: ['B7', 'O72', 'G55'], keno: [12, 80, 23] }[id];
  if (['classic-slot', 'fruit-falls', 'parol-nights'].includes(id)) return '<div class="top-glass" aria-hidden="true"></div>';
  let art;
  if (cards) art = cards.map(c => cardEl(c).outerHTML).join('');
  else if (balls) art = balls.map(n => `<i>${n}</i>`).join('');
  else if (id === 'roulette') art = '<div class="wheel-holder"></div>';
  else return `<img src="./shared/art/menu-${id}.webp" width="300" height="300" alt="">`;
  return `<div class="poster-art" aria-hidden="true">${art}</div>`;
}

document.getElementById('games').innerHTML = GAMES.map(({ id }) => `
  <a class="poster poster-${id}" href="./games/${id}/index.html">
    ${artwork(id)}
    <span><b>${t(nameKey(id))}</b><small data-game="${id}">${t(`about.${id}`)}</small></span>
  </a>`).join('');

document.querySelector('.wheel-holder').append(wheelEl());

// Make it easy to find the hand that is still holding chips on the table.
window.addEventListener('pageshow', () => {
  for (const label of document.querySelectorAll('[data-game]')) {
    const id = label.dataset.game;
    const open = wallet.openBet(id) > 0;
    label.textContent = t(open ? 'menu.resume' : `about.${id}`);
    label.closest('.poster').classList.toggle('resume', open);
  }
});

const lang = document.getElementById('lang');
lang.setAttribute('aria-label', t('set.language'));
lang.innerHTML = LANGS.map((l) => `<button type="button" data-lang="${l.id}" aria-pressed="${l.id === getLang()}">${l.label}</button>`).join('');
lang.addEventListener('click', (e) => {
  const id = e.target.closest('[data-lang]')?.dataset.lang;
  if (id) setLang(id);
});

document.getElementById('settings').addEventListener('click', () => {
  audio.play('uiClick');
  openSettings();
});

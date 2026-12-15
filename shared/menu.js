/** PAPER CHIPS — Menu screen */
import { audio } from './audio.js';
import { GAMES, nameKey } from './games.js';
import { LANGS, getLang, setLang, t } from './i18n.js';
import { openSettings } from './settings.js';
import { createWalletBar, startPage } from './shell.js';

startPage({ showUpdates: true });
document.getElementById('wallet').append(createWalletBar().el);

document.getElementById('games').innerHTML = GAMES.map(({ id }) => `
  <a class="poster poster-${id}" href="./games/${id}/index.html">
    <img src="./shared/art/menu-${id}.webp" width="300" height="300" alt="">
    <span><b>${t(nameKey(id))}</b><small>${t(`about.${id}`)}</small></span>
  </a>`).join('');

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

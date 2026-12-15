/** TAMBAYAN CASINO — Menu screen */
import { audio } from './audio.js';
import { GAMES, nameKey } from './games.js';
import { LANGS, getLang, setLang, t } from './i18n.js';
import { openSettings } from './settings.js';
import { createWalletBar, startPage } from './shell.js';

startPage({ showUpdates: true });
document.getElementById('wallet').append(createWalletBar().el);

// Small poster pictures, one per game
const ART = {
  'classic-slot': `<rect x="6" y="22" width="108" height="76" rx="12" fill="#ffb81c"/>
    ${[16, 47, 78].map((x) => `<rect x="${x}" y="34" width="26" height="52" rx="4" fill="#fff4d9"/><path d="M${x + 5} 46h17v6c-5 5-7 10-7.5 18h-8c1-8 4-12 8-16h-5v4h-4.500z" fill="#d8342b"/>`).join('')}`,
  'color-game': `<rect x="10" y="34" width="46" height="46" rx="9" fill="#d8232a" stroke="#fffdf6" stroke-width="4"/><path d="M33 70c-9-7-12-11-12-15a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 4-3 8-12 15z" fill="#fff"/>
    <rect x="64" y="26" width="46" height="46" rx="9" fill="#ffd21f" stroke="#fffdf6" stroke-width="4"/><circle cx="87" cy="49" r="12" fill="#1c1a2b"/>
    <rect x="40" y="66" width="46" height="46" rx="9" fill="#1f5fd0" stroke="#fffdf6" stroke-width="4"/><path d="M63 77l13 23H50z" fill="#fff"/>`,
  blackjack: `<g transform="rotate(-10 48 62)"><rect x="18" y="22" width="52" height="76" rx="7" fill="#fffdf6"/><path d="M32 60l8-26h8l8 26h-7l-1.5-5h-7L39 60zM42.5 49h4L44.5 42z" fill="#16161f"/><path d="M44 66c9 8 13 11 13 16a6 6 0 0 1-11 3l3 8H39l3-8a6 6 0 0 1-11-3c0-5 4-8 13-16z" fill="#16161f"/></g>
    <g transform="rotate(10 80 62)"><rect x="56" y="22" width="52" height="76" rx="7" fill="#fffdf6"/><path d="M78 34h8v19a10 10 0 0 1-19 3l6-3c2 3 5 2 5-1z" fill="#c8102e"/><path d="M82 93c-10-8-14-12-14-18a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 6-4 10-14 18z" fill="#c8102e"/></g>`,
};

document.getElementById('games').innerHTML = GAMES.map(({ id }) => `
  <a class="poster poster-${id}" href="./games/${id}/index.html">
    <svg viewBox="0 0 120 120" aria-hidden="true">${ART[id]}</svg>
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

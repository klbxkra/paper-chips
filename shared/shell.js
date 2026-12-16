/**
 * PAPER CHIPS — The frame around every game
 *
 *   const game = startGame({ id: 'blackjack', strings: STRINGS });
 *   game.stage      put the table / reels here; CSS gets --stage-w and --stage-h in px
 *   game.controls   put the bet and action buttons here
 *   game.say(text, tone)   the line between them; tone: '' | 'win' | 'big'
 *   game.bar        the chip balance: bar.hold(n) freezes it during an animation,
 *                   bar.release() shows the true balance again
 *   game.allow(bet) resolves true if the bet can go ahead (offers free chips when the
 *                   balance is too low, and asks first when the bet is everything)
 *
 * The game's strings must include `help` (HTML for the How to play dialog);
 * `onHelp(root)` can fill in parts of it, such as a pay table.
 */
import { audio } from './audio.js';
import { initDeviceProfile } from './device.js';
import { isDialogOpen, openDialog } from './dialog.js';
import { gameInfo, nameKey } from './games.js';
import { addStrings, applyText, chips, t } from './i18n.js';
import { openSettings } from './settings.js';
import { storage } from './storage.js';
import { showToast } from './toast.js';
import { initUpdates } from './update.js';
import { MIN_BET, START_CHIPS, wallet } from './wallet.js';

const MENU_URL = new URL('../index.html', import.meta.url).href;

/** Milliseconds for a pause or animation: short when the player asked for less movement. */
export function motion(ms) {
  const less = storage.getSettings().reduceMotion
    || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  return less ? Math.min(ms, 120) : ms;
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, motion(ms)));

export function takeFreeChips() {
  if (!wallet.refill()) return false;
  audio.play('refill');
  showToast(t('wallet.added', { n: chips(START_CHIPS) }), { duration: 2400 });
  return true;
}

async function offerFreeChips() {
  const yes = await openDialog({
    title: t('wallet.outTitle'),
    body: `<p>${t('wallet.out', { n: chips(START_CHIPS) })}</p>`,
    buttons: [{ label: t('wallet.take'), value: true, kind: 'main' }],
  });
  if (yes) takeFreeChips();
}

/** The strip with the chip balance, the "play chips only" note and the free-chips button. */
export function createWalletBar() {
  const el = document.createElement('section');
  el.className = 'wallet-bar';
  el.setAttribute('aria-label', t('wallet.label'));
  el.innerHTML = `
    <div class="wallet-sum"><span class="coin" aria-hidden="true"></span><strong></strong></div>
    <span class="wallet-note">${t('wallet.play')}</span>
    <button type="button" class="btn btn-main wallet-free" hidden>${t('wallet.free')}</button>`;
  const sum = el.querySelector('strong');
  const free = el.querySelector('.wallet-free');
  let held = null;

  const render = () => {
    sum.textContent = chips(held ?? wallet.balance);
    const offer = held === null && wallet.canRefill();
    free.hidden = !offer;
    el.classList.toggle('has-refill', offer);
  };
  free.addEventListener('click', takeFreeChips);
  window.addEventListener('tambayan:wallet', render);
  window.addEventListener('pageshow', render);
  render();
  return {
    el,
    hold(n) {
      held = n;
      render();
    },
    release() {
      held = null;
      render();
    },
  };
}

function helpBody(info) {
  return `${t('game.help')}
    <h3>${t('help.odds')}</h3>
    <p>${t(info.basis ? `help.${info.basis}` : info.bestPlay ? 'help.returnBest' : 'help.return', { n: `<b>${info.returnPct}</b>` })}</p>
    <p>${t('help.fair')}</p>`;
}

/** Page basics shared by the menu, Stats and games. */
export function startPage({ showUpdates = false } = {}) {
  storage.applySettings();
  applyText();
  initDeviceProfile();
  initUpdates({ showPrompt: showUpdates });
}

export function startGame({ id, strings, onHelp }) {
  const info = gameInfo(id);
  // Each game's `help` stays under its own key so it can't replace the shared label
  const { help: helpEn, ...en } = strings.en;
  const { help: helpTl, ...tl } = strings.tl;
  addStrings({ en: { ...en, 'game.help': helpEn }, tl: { ...tl, 'game.help': helpTl } });

  const title = t(nameKey(id));
  document.title = `${title} | ${t('app.name')}`;
  document.body.classList.add('in-game', `game-${id}`);

  const header = document.createElement('header');
  header.className = 'shell-header';
  header.innerHTML = `
    <a class="head-btn" href="${MENU_URL}"><span aria-hidden="true">‹</span> ${t('menu')}</a>
    <h1>${title}</h1>
    <button type="button" class="head-btn" data-act="settings" aria-label="${t('settings')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg></button>
    <button type="button" class="head-btn" data-act="help" aria-label="${t('help')}"><span aria-hidden="true">?</span></button>`;

  const bar = createWalletBar();
  const table = document.createElement('main');
  table.className = 'table';
  table.innerHTML = `
    <section class="stage"></section>
    <p class="say" role="status" aria-live="polite"></p>
    <section class="controls"></section>`;
  document.body.prepend(header, bar.el, table);

  const stage = table.querySelector('.stage');
  const say = table.querySelector('.say');

  const showHelp = () => openDialog({
    title,
    body: helpBody(info),
    onReady: onHelp,
    buttons: [{ label: t('ok'), value: true, kind: 'main' }],
  });
  header.querySelector('[data-act="settings"]').addEventListener('click', () => {
    audio.play('uiClick');
    openSettings();
  });
  header.querySelector('[data-act="help"]').addEventListener('click', () => {
    audio.play('uiClick');
    showHelp();
  });

  const measure = () => {
    const w = Math.round(stage.clientWidth);
    const h = Math.round(stage.clientHeight);
    stage.style.setProperty('--stage-w', `${w}px`);
    stage.style.setProperty('--stage-h', `${h}px`);
    stage.dispatchEvent(new CustomEvent('stagesize', { detail: { w, h } }));
  };
  startPage();
  if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(stage);
  window.addEventListener('layoutchange', measure);
  measure();

  return {
    stage,
    controls: table.querySelector('.controls'),
    bar,
    showHelp,
    measure,

    say(text, tone = '') {
      say.className = `say ${tone ? `is-${tone}` : ''}`;
      say.textContent = text;
    },

    async allow(bet) {
      const { balance } = wallet;
      if (balance < MIN_BET || (bet > balance && wallet.canRefill())) {
        if (wallet.canRefill()) await offerFreeChips();
        else showToast(t('wallet.finish'));
        return false;
      }
      if (bet > balance) {
        audio.play('nope');
        showToast(t('wallet.short'));
        return false;
      }
      if (bet === balance) {
        return Boolean(await openDialog({
          title: t('bet.allTitle'),
          body: `<p>${t('bet.all', { n: chips(balance) })}</p>`,
          buttons: [
            { label: t('cancel'), value: false, kind: 'main' },
            { label: t('bet.allYes'), value: true },
          ],
        }));
      }
      return true;
    },

    /** Keyboard shortcuts, ignored while a dialog is open or a button has focus. */
    onKey(handlers) {
      window.addEventListener('keydown', (e) => {
        if (isDialogOpen() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button, a, input')) return;
        const run = handlers[e.key === ' ' ? 'Space' : e.key.toLowerCase()];
        if (!run) return;
        e.preventDefault();
        run();
      });
    },
  };
}

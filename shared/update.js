/**
 * TAMBAYAN CASINO — Offline support and updates
 *
 * Every page registers the service worker and checks for a new version on load, when
 * the app comes back to the front, and every 30 minutes. A new version waits: the menu
 * offers an Update button, games are never interrupted, and closing the app applies it.
 */
import { t } from './i18n.js';

const SW_URL = new URL('../sw.js', import.meta.url);
const SCOPE_URL = new URL('../', import.meta.url);
let accepted = false;

function showNotice(worker) {
  if (document.querySelector('.update-note')) return;
  const note = document.createElement('div');
  note.className = 'update-note';
  note.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.textContent = t('update.ready');
  const now = document.createElement('button');
  now.type = 'button';
  now.className = 'btn btn-main';
  now.textContent = t('update.now');
  now.addEventListener('click', () => {
    accepted = true;
    worker.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => window.location.reload(), 3000);
  });
  const later = document.createElement('button');
  later.type = 'button';
  later.className = 'btn';
  later.textContent = t('update.later');
  later.addEventListener('click', () => note.remove());
  note.append(text, now, later);
  document.body.append(note);
}

export function initUpdates({ showPrompt = false } = {}) {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  sw.addEventListener('controllerchange', () => {
    if (accepted) window.location.reload();
  });
  const start = async () => {
    try {
      const reg = await sw.register(SW_URL.href, { scope: SCOPE_URL.href });
      const check = () => {
        if (showPrompt && reg.waiting && sw.controller) showNotice(reg.waiting);
      };
      check();
      reg.addEventListener('updatefound', () => {
        reg.installing?.addEventListener('statechange', check);
      });
      const look = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') look();
      });
      setInterval(look, 30 * 60 * 1000);
    } catch {
      // Still works online without it
    }
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

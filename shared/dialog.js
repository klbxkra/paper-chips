/**
 * TAMBAYAN CASINO — Dialogs
 *
 * openDialog() resolves with the chosen button's value, or null if it was closed.
 * `body` is HTML from our own text files or an element; never pass player input.
 */
import { t } from './i18n.js';
import { audio } from './audio.js';

let openCount = 0;
let nextId = 1;

export const isDialogOpen = () => openCount > 0;

/**
 * @param {{ title: string, body?: string|Node, buttons?: {label: string, value: any, kind?: 'main'|'danger'}[],
 *           onReady?: (root: HTMLElement) => void }} options
 */
export function openDialog({ title, body = '', buttons = [], onReady }) {
  return new Promise((resolve) => {
    const id = `dialog-${nextId++}`;
    const before = document.activeElement;
    const back = document.createElement('div');
    back.className = 'dialog-back';
    back.innerHTML = `
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="${id}">
        <header><h2 id="${id}"></h2><button type="button" class="dialog-x"><span aria-hidden="true">✕</span></button></header>
        <div class="dialog-body"></div>
        <footer></footer>
      </div>`;
    const box = back.firstElementChild;
    const x = back.querySelector('.dialog-x');
    back.querySelector('h2').textContent = title;
    x.setAttribute('aria-label', t('close'));
    const bodyEl = back.querySelector('.dialog-body');
    if (typeof body === 'string') bodyEl.innerHTML = body;
    else bodyEl.append(body);

    const close = (value) => {
      if (!back.isConnected) return;
      document.removeEventListener('keydown', onKey, true);
      back.remove();
      openCount -= 1;
      audio.play('uiClick');
      if (before && before.isConnected) before.focus({ preventScroll: true });
      resolve(value);
    };
    const footer = back.querySelector('footer');
    for (const b of buttons) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `btn ${b.kind ? `btn-${b.kind}` : ''}`;
      el.textContent = b.label;
      el.addEventListener('click', () => close(b.value));
      footer.append(el);
    }
    if (!buttons.length) footer.remove();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(null);
      } else if (e.key === 'Tab') {
        const stops = [...box.querySelectorAll('button, input, a[href]')].filter((n) => !n.disabled && n.offsetParent);
        const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
        if (document.activeElement === edge || !box.contains(document.activeElement)) {
          e.preventDefault();
          (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
        }
      }
    };
    x.addEventListener('click', () => close(null));
    back.addEventListener('click', (e) => {
      if (e.target === back) close(null);
    });
    document.addEventListener('keydown', onKey, true);
    document.body.append(back);
    openCount += 1;
    onReady?.(box);
    (footer.querySelector('.btn-main') || x).focus({ preventScroll: true });
  });
}

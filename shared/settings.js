/** TAMBAYAN CASINO — Settings dialog, opened from the menu and every game. */
import { audio, canVibrate } from './audio.js';
import { openDialog } from './dialog.js';
import { LANGS, getLang, setLang, t } from './i18n.js';
import { storage } from './storage.js';

const row = (label, control, hint = '') => `
  <div class="set-row"><div><span class="set-label">${label}</span>${hint ? `<span class="set-hint">${hint}</span>` : ''}</div>${control}</div>`;
const toggle = (name, label) =>
  `<label class="switch"><input type="checkbox" data-set="${name}" aria-label="${label}"><span aria-hidden="true"></span></label>`;
const choice = (name, label, options) => `
  <div class="choice" role="group" aria-label="${label}">${options
    .map(([value, text]) => `<button type="button" data-choice="${name}" data-value="${value}">${text}</button>`)
    .join('')}</div>`;

export function openSettings() {
  const body = `
    ${row(t('set.language'), choice('lang', t('set.language'), LANGS.map((l) => [l.id, l.label])))}
    ${row(t('set.text'), choice('textSize', t('set.text'), [['normal', 'A'], ['large', 'A+'], ['larger', 'A++']]))}
    ${row(t('set.sound'), toggle('sound', t('set.sound')))}
    ${row(t('set.volume'), `<input type="range" min="0" max="100" step="5" data-set="volume" aria-label="${t('set.volume')}">`)}
    ${canVibrate() ? row(t('set.vibrate'), toggle('vibrate', t('set.vibrate'))) : ''}
    ${row(t('set.four'), toggle('fourColor', t('set.four')), t('set.fourHint'))}
    ${row(t('set.motion'), toggle('reduceMotion', t('set.motion')), t('set.motionHint'))}`;

  return openDialog({
    title: t('settings'),
    body,
    buttons: [{ label: t('ok'), value: true, kind: 'main' }],
    onReady(root) {
      const render = () => {
        const s = { ...storage.getSettings(), lang: getLang() };
        for (const el of root.querySelectorAll('[data-set]')) {
          const name = el.dataset.set;
          if (name === 'volume') el.value = String(Math.round(s.volume * 100));
          else el.checked = name === 'sound' ? !s.muted : s[name];
        }
        for (const el of root.querySelectorAll('[data-choice]')) {
          el.setAttribute('aria-pressed', String(s[el.dataset.choice] === el.dataset.value));
        }
      };
      root.addEventListener('change', (e) => {
        const name = e.target.dataset.set;
        if (!name) return;
        if (name === 'volume') audio.setVolume(Number(e.target.value) / 100);
        else if (name === 'sound') audio.setMuted(!e.target.checked);
        else storage.setSettings({ [name]: e.target.checked });
        audio.play('toggle');
        render();
      });
      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-choice]');
        if (!btn) return;
        audio.play('toggle');
        if (btn.dataset.choice === 'lang') setLang(btn.dataset.value);
        else {
          storage.setSettings({ [btn.dataset.choice]: btn.dataset.value });
          window.dispatchEvent(new Event('resize')); // text size changes the layout
        }
        render();
      });
      render();
    },
  });
}

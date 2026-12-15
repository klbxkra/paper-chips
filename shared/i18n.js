/**
 * TAMBAYAN CASINO — English / Tagalog
 *
 * Text lives in shared/strings.js and each game's strings.js as { en: {…}, tl: {…} }.
 * t(key, { n: 5 }) fills {n}. In HTML, a data-t attribute sets an element's text.
 */
import { storage } from './storage.js';
import { STRINGS } from './strings.js';

const dict = { en: { ...STRINGS.en }, tl: { ...STRINGS.tl } };

export const LANGS = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'tl', label: 'Tagalog' },
]);

export function addStrings(strings) {
  Object.assign(dict.en, strings.en);
  Object.assign(dict.tl, strings.tl);
}

export function getLang() {
  const saved = storage.getSettings().lang;
  if (saved) return saved;
  const device = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  return /^(fil|tl)\b/i.test(device) ? 'tl' : 'en';
}

/** Switch language. Games save as they go, so a reload is the simplest safe refresh. */
export function setLang(lang) {
  if (lang === getLang() && storage.getSettings().lang) return;
  storage.setSettings({ lang });
  window.location.reload();
}

export function t(key, values = {}) {
  const text = dict[getLang()][key] ?? dict.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (m, name) => (name in values ? String(values[name]) : m));
}

export function applyText(root = document) {
  document.documentElement.lang = getLang() === 'tl' ? 'fil' : 'en';
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
}

/** 12,345 in full, or 12.3M once it gets too long for the screen. */
export function chips(n) {
  if (n >= 1e12) return `${(Math.floor(n / 1e11) / 10).toLocaleString('en-US')}T`;
  if (n >= 1e9) return `${(Math.floor(n / 1e8) / 10).toLocaleString('en-US')}B`;
  if (n >= 1e7) return `${(Math.floor(n / 1e5) / 10).toLocaleString('en-US')}M`;
  return n.toLocaleString('en-US');
}

/**
 * PAPER CHIPS — Saved data and settings
 *
 * Everything is kept in this browser's localStorage under `tambayan:`. If storage is
 * unavailable (private browsing), values last until the page closes.
 */

// The app's first name. Never change it: saved chips and stats would disappear.
export const PREFIX = 'tambayan:';
const memory = new Map();

function local() {
  try {
    return typeof window !== 'undefined' ? window.localStorage || null : null;
  } catch {
    return null;
  }
}

const DEFAULT_SETTINGS = Object.freeze({
  lang: null, // null = follow the phone until the player picks one
  muted: false,
  volume: 0.8,
  vibrate: false,
  textSize: 'large',
  fourColor: false,
  reduceMotion: false,
});

export const TEXT_SIZES = Object.freeze(['normal', 'large', 'larger']);

export function normalizeSettings(raw) {
  const s = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  const volume = Number(s.volume);
  return {
    lang: s.lang === 'en' || s.lang === 'tl' ? s.lang : null,
    muted: Boolean(s.muted),
    volume: Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : DEFAULT_SETTINGS.volume,
    vibrate: Boolean(s.vibrate),
    textSize: TEXT_SIZES.includes(s.textSize) ? s.textSize : DEFAULT_SETTINGS.textSize,
    fourColor: Boolean(s.fourColor),
    reduceMotion: Boolean(s.reduceMotion),
  };
}

function announce(type, detail) {
  if (typeof window !== 'undefined' && typeof CustomEvent === 'function' && window.dispatchEvent) {
    window.dispatchEvent(new CustomEvent(type, { detail }));
  }
}

export const storage = {
  get(key, fallback = null) {
    let raw = null;
    try {
      raw = local()?.getItem(PREFIX + key) ?? null;
    } catch {
      raw = null;
    }
    if (raw === null) raw = memory.get(key) ?? null;
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    const text = JSON.stringify(value);
    memory.set(key, text);
    try {
      local()?.setItem(PREFIX + key, text);
    } catch {
      // Storage full or blocked: the in-memory copy still works for this visit
    }
    return value;
  },

  remove(key) {
    memory.delete(key);
    try {
      local()?.removeItem(PREFIX + key);
    } catch {
      // Nothing to remove
    }
  },

  getSettings() {
    return normalizeSettings(this.get('settings'));
  },

  setSettings(patch = {}) {
    const next = normalizeSettings({ ...this.getSettings(), ...patch });
    this.set('settings', next);
    this.applySettings();
    announce('tambayan:settings', next);
    return next;
  },

  /** Mirror display settings onto <html> so plain CSS can react to them. */
  applySettings() {
    const s = this.getSettings();
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.dataset.textSize = s.textSize;
      root.toggleAttribute('data-four-color', s.fourColor);
      root.toggleAttribute('data-reduce-motion', s.reduceMotion);
    }
    return s;
  },
};

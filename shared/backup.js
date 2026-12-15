/**
 * TAMBAYAN CASINO — Back up and restore
 *
 * A backup is a small JSON file with everything saved under `tambayan:`. On iPhone,
 * Safari and the home-screen app keep separate records, so this also moves them across.
 */
import { PREFIX, storage } from './storage.js';

const APP_ID = 'tambayan-casino';
const VERSION = 1;
const KEYS = /^(wallet|settings|hand:[a-z0-9-]{1,40}|bet:[a-z0-9-]{1,40})$/;

export function collectBackup() {
  const data = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key?.startsWith(PREFIX)) continue;
    const name = key.slice(PREFIX.length);
    if (KEYS.test(name)) data[name] = storage.get(name);
  }
  return { app: APP_ID, version: VERSION, exportedAt: new Date().toISOString(), data };
}

/** Share sheet on phones that have one, otherwise a download. Returns false if cancelled. */
export async function saveBackupFile() {
  const backup = collectBackup();
  const name = `tambayan-backup-${backup.exportedAt.slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ files: [file] });
      return true;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return false;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

/** Returns the saved values, or null if the text isn't one of our backups. */
export function parseBackup(text) {
  try {
    const parsed = JSON.parse(text);
    if (parsed?.app !== APP_ID || parsed.version > VERSION || typeof parsed.data?.wallet !== 'object') return null;
    if (!Number.isFinite(parsed.data.wallet?.balance)) return null;
    return Object.fromEntries(Object.entries(parsed.data).filter(([k]) => KEYS.test(k)));
  } catch {
    return null;
  }
}

export function applyBackup(data) {
  for (const [key, value] of Object.entries(data)) storage.set(key, value);
  // A hand that was in progress here must not be paid out of the restored balance
  for (let i = window.localStorage.length - 1; i >= 0; i--) {
    const name = window.localStorage.key(i)?.slice(PREFIX.length) || '';
    if (name.startsWith('hand:') && !(name in data)) storage.remove(name);
  }
}

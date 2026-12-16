/** Checks on the whole site: no outside addresses, offline list complete, both languages in step. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { parseBackup } from '../shared/backup.js';
import { GAMES, nameKey } from '../shared/games.js';
import { STRINGS } from '../shared/strings.js';
import { normalizeSettings } from '../shared/storage.js';
import { ROOT, siteFiles } from '../tools/site-files.mjs';

const files = siteFiles();
const textFiles = files.filter((f) => /\.(html|js|css|svg|webmanifest)$/.test(f));
const read = (f) => readFileSync(ROOT + f, 'utf8');

// A protocol starts at a word boundary. The CSS property grid-template-rows ends in "ws".
const outside = /\b(https?|wss?|ftp|mailto|tel|sms|intent|market|itms-apps):\S*|["'(]\/\/[\w.-]+/i;

test('outside address check distinguishes protocols from CSS properties', () => {
  for (const value of ['https://example.org', 'url(//example.org)', '"ws://host"', 'wss://host', 'mailto:user']) {
    assert.match(value, outside);
  }
  assert.doesNotMatch('grid-template-rows: 1fr;', outside);
});

test('nothing points to another website', () => {
  for (const f of textFiles) {
    const text = read(f).replaceAll('xmlns="http://www.w3.org/2000/svg"', '');
    const found = text.match(outside);
    assert.equal(found, null, `${f}: ${found?.[0]}`);
  }
});

test('nothing can phone home or run text as code', () => {
  for (const f of textFiles.filter((x) => x.endsWith('.js') && x !== 'sw.js')) {
    assert.doesNotMatch(read(f), /\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|window\.open|\beval\(|new Function|PaymentRequest/, f);
  }
});

test('every page has the content security policy', () => {
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    const csp = read(f).match(/Content-Security-Policy" content="([^"]+)"/)?.[1] || '';
    assert.match(csp, /default-src 'none'/, f);
    assert.match(csp, /connect-src 'self'/, f);
    assert.doesNotMatch(csp, /unsafe|\*|http/, f);
    assert.doesNotMatch(read(f), /<script(?![^>]*src=)|\sstyle=|\son\w+=/, f);
  }
});

test('every page opts out of forced dark mode, which would change the Color Game colours', () => {
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    assert.match(read(f), /<meta name="color-scheme" content="dark">/, f);
    assert.match(read(f), /<meta name="darkreader-lock">/, f);
  }
});

test('draws come from the secure generator only', () => {
  for (const f of textFiles.filter((x) => x.endsWith('.js'))) {
    if (f === 'shared/audio.js') continue; // noise for sound effects
    assert.doesNotMatch(read(f), /Math\.random/, f);
    if (f !== 'shared/rng.js') assert.doesNotMatch(read(f), /seededRandom/, f);
  }
});

test('rules never look at the balance', () => {
  for (const { id } of GAMES) assert.doesNotMatch(read(`games/${id}/engine.js`), /wallet|storage/);
});

test('the offline list matches the files', () => {
  const list = [...read('sw.js').match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]);
  assert.deepEqual(list.filter(Boolean).sort(), files.filter((f) => f !== 'sw.js').sort(), 'run: node tools/update-sw.mjs');
});

test('the service worker only deletes its own caches', () => {
  assert.match(read('sw.js'), /key\.startsWith\(CACHE_PREFIX\) && key !== CACHE_NAME/);
});

test('game art and imported styles are available offline', () => {
  const offline = new Set(files.map(f => pathToFileURL(ROOT + f).href));
  for (const f of textFiles.filter(f => f.endsWith('.css'))) {
    const base = pathToFileURL(ROOT + f);
    for (const [, ref] of read(f).matchAll(/(?:url\(|@import\s+)['"]?(\.{1,2}\/[^'")\s]+)/g)) {
      assert.ok(offline.has(new URL(ref, base).href), `${f} → ${ref}`);
    }
  }
  // Relative URLs inside shared CSS variables resolve at the *use* site.
  // The two material variables are relative to shared/, not to games/<id>/.
  for (const css of files.filter(f => f.startsWith('games/') && f.endsWith('.css'))) {
    assert.doesNotMatch(read(css), /var\(--(leather|walnut)\)/, css);
  }
});

test('every import and linked file exists', () => {
  for (const f of textFiles) {
    for (const [, path] of read(f).matchAll(/(?:from |import |src=|href=)["'](\.[^"'$]*)["']/g)) {
      const url = new URL(path, pathToFileURL(ROOT + f));
      assert.ok(existsSync(url), `${f} → ${path}`);
    }
  }
});

test('English and Tagalog have the same entries and placeholders', async () => {
  const sets = [['shared', STRINGS]];
  for (const { id } of GAMES) sets.push([id, (await import(`../games/${id}/strings.js`)).STRINGS]);
  const marks = (s) => [...s.matchAll(/\{\w+\}|<\/?\w+|data-\w+/g)].map((m) => m[0]).filter((m) => !/^<\/?b$/.test(m)).sort();
  for (const [name, s] of sets) {
    assert.deepEqual(Object.keys(s.tl).sort(), Object.keys(s.en).sort(), name);
    for (const key of Object.keys(s.en)) {
      assert.ok(s.tl[key].trim(), `${name} ${key}`);
      assert.deepEqual(marks(s.tl[key]), marks(s.en[key]), `${name} ${key}`);
    }
  }
  for (const { id } of GAMES) for (const key of [nameKey(id), `about.${id}`]) assert.ok(STRINGS.en[key], key);
});

test('every text key used in the code exists', async () => {
  const keys = new Set(['game.help', ...Object.keys(STRINGS.en)]);
  for (const { id } of GAMES) for (const k of Object.keys((await import(`../games/${id}/strings.js`)).STRINGS.en)) keys.add(k);
  for (const f of textFiles) {
    for (const [, key] of read(f).matchAll(/(?:\bt\(|data-t=)["']([\w.-]+)["']/g)) assert.ok(keys.has(key), `${f}: ${key}`);
  }
});

test('backups from elsewhere are refused', () => {
  assert.equal(parseBackup('nope'), null);
  assert.equal(parseBackup('{"app":"classic-5-in-1","version":1,"data":{}}'), null);
  const ok = parseBackup('{"app":"tambayan-casino","version":1,"data":{"wallet":{"balance":5},"evil":1}}');
  assert.deepEqual(ok, { wallet: { balance: 5 } });
});

test('settings are cleaned up on load', () => {
  assert.equal(normalizeSettings({ volume: 9 }).volume, 1);
  assert.equal(normalizeSettings({ textSize: 'huge' }).textSize, 'large');
  assert.equal(normalizeSettings({ lang: 'xx' }).lang, null);
});

/**
 * Refreshes the FILES list in sw.js from what is on disk and bumps CACHE_NAME:
 *   node tools/update-sw.mjs           list files and bump the version
 *   node tools/update-sw.mjs --list    list files only
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { siteFiles } from './site-files.mjs';

const path = new URL('../sw.js', import.meta.url);
let sw = readFileSync(path, 'utf8');
const list = siteFiles().filter((f) => f !== 'sw.js').map((f) => `  './${f}',`).join('\n');
sw = sw.replace(/const FILES = \[[\s\S]*?\n\];/, `const FILES = [\n  './',\n${list}\n];`);
if (!process.argv.includes('--list')) sw = sw.replace(/(CACHE_PREFIX\}v)(\d+)/, (m, a, n) => a + (Number(n) + 1));
writeFileSync(path, sw);
console.log(sw.match(/CACHE_PREFIX\}v\d+/)[0].replace('CACHE_PREFIX}', ''), `${list.split('\n').length} files`);

/** Every file that makes up the website, relative to the project root. */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));

export function siteFiles() {
  const inDir = (dir) => readdirSync(ROOT + dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => `${e.parentPath}/${e.name}`.replaceAll('\\', '/').slice(ROOT.length));
  return ['index.html', 'stats.html', 'manifest.webmanifest', 'sw.js', ...inDir('shared'), ...inDir('games'), ...inDir('icons')].sort();
}

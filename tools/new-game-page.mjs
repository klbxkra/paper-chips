/**
 * Writes games/<id>/index.html for every game in shared/games.js. All game pages are the
 * same small frame, so regenerate them here instead of editing them one by one:
 *   node tools/new-game-page.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { GAMES, nameKey } from '../shared/games.js';
import { STRINGS } from '../shared/strings.js';

const page = (title) => `<!DOCTYPE html>
<html lang="en" data-text-size="large">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#14234a">
  <meta name="color-scheme" content="dark">
  <meta name="darkreader-lock">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Tambayan">
  <title>${title} | Tambayan Casino</title>
  <link rel="icon" href="../../icons/icon-192.png">
  <link rel="apple-touch-icon" href="../../icons/apple-touch-icon-180.png">
  <link rel="manifest" href="../../manifest.webmanifest">
  <link rel="stylesheet" href="../../shared/casino.css">
  <link rel="stylesheet" href="./style.css">
  <script type="module" src="./app.js"></script>
</head>
<body></body>
</html>
`;

for (const { id } of GAMES) {
  const dir = new URL(`../games/${id}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), page(STRINGS.en[nameKey(id)]));
  console.log(`games/${id}/index.html`);
}

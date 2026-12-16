/** PAPER CHIPS — Stats screen */
import { applyBackup, parseBackup, saveBackupFile } from './backup.js';
import { openDialog } from './dialog.js';
import { GAMES, nameKey } from './games.js';
import { chips, t } from './i18n.js';
import { startPage } from './shell.js';
import { storage } from './storage.js';
import { showToast } from './toast.js';
import { START_CHIPS, wallet } from './wallet.js';

startPage();
document.title = `${t('stats.title')} | ${t('app.name')}`;
const $ = (id) => document.getElementById(id);

function render() {
  const w = wallet.snapshot();
  const kept = wallet.moneyKept();
  $('kept').textContent = `₱${chips(kept)}`;
  $('kept-why').textContent = t(kept ? 'stats.keptWhy' : 'stats.keptZero');
  const rounds = Object.values(w.games).reduce((n, g) => n + g.rounds, 0);
  $('totals').innerHTML = [['stats.chips', w.balance], ['stats.refills', w.refills], ['stats.rounds', rounds]]
    .map(([key, n]) => `<div><dt>${t(key)}</dt><dd>${chips(n)}</dd></div>`).join('');
  $('by-game').innerHTML = GAMES.map(({ id, returnPct, basis, bestPlay }) => {
    const expected = basis ? `stats.${basis}` : bestPlay ? 'stats.best' : 'stats.expected';
    const g = w.games[id];
    const rows = g?.rounds
      ? [['stats.rounds', chips(g.rounds)], ['stats.biggest', chips(g.biggest)],
        ['stats.back', `${((g.returned / g.wagered) * 100).toFixed(1)}%`], [expected, `${returnPct}%`]]
        .map(([key, v]) => `<div><dt>${t(key)}</dt><dd>${v}</dd></div>`).join('')
      : `<div><dt>${t('stats.none')}</dt></div>`;
    return `<section class="game-card"><h3>${t(nameKey(id))}</h3><dl>${rows}</dl></section>`;
  }).join('');
}

$('backup').addEventListener('click', async () => {
  if (await saveBackupFile()) showToast(t('stats.backedUp'));
});

$('restore').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const file = $('file').files[0];
  $('file').value = '';
  if (!file) return;
  const data = parseBackup(await file.text());
  if (!data) {
    showToast(t('stats.badFile'));
    return;
  }
  const yes = await openDialog({
    title: t('stats.restore'),
    body: `<p>${t('stats.restoreAsk')}</p>`,
    buttons: [{ label: t('cancel'), value: false }, { label: t('stats.restoreYes'), value: true, kind: 'main' }],
  });
  if (!yes) return;
  applyBackup(data);
  window.location.reload();
});

$('reset').addEventListener('click', async () => {
  const yes = await openDialog({
    title: t('stats.reset'),
    body: `<p>${t('stats.resetAsk', { n: chips(START_CHIPS) })}</p>`,
    buttons: [{ label: t('cancel'), value: false, kind: 'main' }, { label: t('stats.resetYes'), value: true, kind: 'danger' }],
  });
  if (!yes) return;
  for (const { id } of GAMES) {
    storage.remove(`hand:${id}`);
    storage.remove(`bet:${id}`);
  }
  storage.remove('bet:baccarat-road');
  wallet.reset();
  showToast(t('stats.resetDone'));
  render();
});

window.addEventListener('pageshow', render);
render();

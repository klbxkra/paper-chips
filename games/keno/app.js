import { audio } from '../../shared/audio.js';
import { t } from '../../shared/i18n.js';
import { startRound } from '../../shared/round.js';
import { motion, wait } from '../../shared/shell.js';
import { draw, play, PRIZES, prize } from './engine.js';
import { STRINGS } from './strings.js';

function prizes(count) {
  return PRIZES[count].map((pay, i, row) => `<span>${count - row.length + 1 + i} → <b>${pay / 10}×</b></span>`).join(' ');
}
const game = startRound('keno', STRINGS, 'round.draw', root => {
  root.querySelector('.keno-pay').innerHTML = PRIZES.map((row, i) =>
    i ? `<p><b>${t('keno.picks', { n: i })}</b><br>${prizes(i)}</p>` : '').join('');
});
const picks = new Set();
game.stage.innerHTML = `<div class="keno-top"></div><div class="numbers"></div>
  <div class="options"><button class="btn">${t('bet.clear')}</button>
  <button class="btn">${t('keno.quick')}</button></div>`;
const [top, grid, options] = game.stage.children;
const [clear, quick] = options.children;
const cells = [];
function render() {
  top.textContent = picks.size ? t('keno.picks', { n: picks.size }) : t('keno.ready');
  for (const [i, b] of cells.entries()) {
    b.className = '';
    b.setAttribute('aria-pressed', String(picks.has(i + 1)));
  }
  clear.disabled = !picks.size;
  game.say(picks.size ? t('keno.pay', {
    h: picks.size - PRIZES[picks.size].length + 1,
    n: prize(picks.size, picks.size) / 10,
  }) : t('keno.hint'));
}
for (let n = 1; n <= 80; n++) {
  const b = document.createElement('button');
  b.textContent = n;
  b.addEventListener('click', () => {
    if (game.locked) return;
    if (picks.has(n)) picks.delete(n);
    else if (picks.size < 10) picks.add(n);
    else { game.say(t('keno.limit')); return; }
    audio.play('chip');
    render();
  });
  grid.append(b);
  cells.push(b);
}
clear.onclick = () => {
  if (game.locked) return;
  picks.clear();
  audio.play('chipsBack');
  render();
};
quick.onclick = () => {
  if (game.locked) return;
  const numbers = draw(picks.size || 5);
  picks.clear();
  for (const n of numbers) picks.add(n);
  audio.play('chip');
  render();
};
render();
game.play(async bet => {
  const { balls, hits, payout } = play([...picks], bet);
  await game.settle(payout, async () => {
    render();
    game.say(t('round.wait'));
    const fast = motion(500) < 500;
    for (const [i, n] of balls.entries()) {
      cells[n - 1].className = 'called';
      top.textContent = `${i + 1} / 20   •   ${n}`;
      if (!fast) {
        if (i % 4 === 0) audio.play('cardFlip');
        await wait(95);
      }
    }
    top.textContent = t('keno.hits', { h: hits, n: picks.size });
  });
}, () => {
  if (!picks.size) game.say(t('keno.ready'));
  return !!picks.size;
});

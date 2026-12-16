import { audio } from '../../shared/audio.js';
import { t } from '../../shared/i18n.js';
import { startRound } from '../../shared/round.js';
import { motion, wait } from '../../shared/shell.js';
import { color, GROUPS, multiple, spin, WHEEL } from './engine.js';
import { STRINGS } from './strings.js';

const game = startRound('roulette', STRINGS, 'round.spin');
const name = value => /^[a-z]+$/.test(value) ? t(`rou.${value}`) : String(value);
game.stage.innerHTML = `
  <div class="track"><div class="wheel"><div class="disc"></div><strong>✦</strong></div></div>
  <div class="tabs"><button>${t('rou.groups')}</button><button>${t('rou.numbers')}</button></div>
  <div class="layout"></div>`;
const [track, tabs, layout] = game.stage.children;
const disc = track.querySelector('.disc');
const result = track.querySelector('strong');
for (const [i, n] of WHEEL.entries()) {
  const label = document.createElement('b');
  label.textContent = n;
  label.style.transform = `rotate(${i * 360 / 37}deg)`;
  disc.append(label);
}

let bet = null;
function select(value) {
  if (game.locked) return;
  bet = value;
  for (const b of layout.children) b.setAttribute('aria-pressed', String(b.value === String(bet)));
  game.say(bet === null ? t('round.pick') : `${t('bet')} · ${name(bet)}`);
}
function board(numbers) {
  if (game.locked) return;
  tabs.firstElementChild.setAttribute('aria-pressed', String(!numbers));
  tabs.lastElementChild.setAttribute('aria-pressed', String(numbers));
  layout.classList.toggle('numbers', numbers);
  layout.replaceChildren();
  for (const value of numbers ? Array.from({ length: 37 }, (_, i) => i) : GROUPS) {
    const b = document.createElement('button');
    b.textContent = name(value);
    b.value = value;
    b.className = numbers ? color(value) : value;
    b.addEventListener('click', () => {
      audio.play('chip');
      select(value === bet ? null : value);
    });
    layout.append(b);
  }
  select(null);
}
tabs.firstElementChild.onclick = () => board(false);
tabs.lastElementChild.onclick = () => board(true);
board(false);

let angle = 0;
game.play(async stake => {
  const n = spin();
  await game.settle(stake * multiple(bet, n), async () => {
    game.say(t('round.spinning'));
    audio.play('chip');
    result.textContent = '✦';
    const stop = -WHEEL.indexOf(n) * 360 / 37;
    angle = (Math.ceil(angle / 360) + 4) * 360 + stop;
    disc.style.transitionDuration = `${motion(1700)}ms`;
    disc.style.transform = `rotate(${angle}deg)`;
    await wait(1700);
    result.textContent = n;
    result.className = color(n);
    audio.play('cardFlip');
    for (const b of layout.children) b.classList.toggle('landed', b.value === String(n));
  }, `${n} ${name(color(n))}`);
}, () => {
  if (bet === null) game.say(t('round.none'));
  return bet !== null;
});

import { wheelEl } from '../../shared/wheel.js';
import { audio } from '../../shared/audio.js';
import { t } from '../../shared/i18n.js';
import { startRound } from '../../shared/round.js';
import { motion, wait } from '../../shared/shell.js';
import { color, GROUPS, multiple, spin, WHEEL } from './engine.js';
import { STRINGS } from './strings.js';

const game = startRound('roulette', STRINGS, 'round.spin');
const name = value => /^[a-z]+$/.test(value) ? t(`rou.${value}`) : String(value);
game.stage.innerHTML = `
  <div class="track"><strong></strong></div>
  <div class="tabs"><button>${t('rou.groups')}</button><button>${t('rou.numbers')}</button></div>
  <div class="layout"></div>`;
const [track, tabs, layout] = game.stage.children;
const wheel = wheelEl();
track.prepend(wheel);
const disc = wheel.querySelector('.disc');
const hub = wheel.querySelector('.hub');
const orbit = wheel.querySelector('.orbit');
const ball = orbit.firstElementChild;
const result = track.querySelector('strong');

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
    result.textContent = '';
    layout.querySelector('.landed')?.classList.remove('landed');
    const stop = -WHEEL.indexOf(n) * 360 / WHEEL.length;
    const duration = motion(2550);
    if (duration > 120) {
      // The rotor coasts clockwise. The ball runs the other way, drops
      // inward and moves with its pocket for the final few degrees.
      const coast = { duration, easing: 'cubic-bezier(.16,.49,.29,1)' };
      const rotation = [angle, 1440 + stop].map(a => ({ transform: `rotate(${a}deg)` }));
      for (const el of [disc, hub]) el.animate(rotation, coast);
      orbit.animate([
        { transform: 'rotate(0deg)', easing: 'cubic-bezier(.3,.52,.54,1)' },
        { transform: 'rotate(-1446deg)', offset: .84 },
        { transform: 'rotate(-1440deg)' },
      ], { duration });
      ball.animate([
        { top: '6.7%' }, { top: '6.7%', offset: .65 }, { top: '20.6%', offset: .76 },
        { top: '15.8%', offset: .8 }, { top: '19.4%', offset: .84 }, { top: '19.4%' },
      ], { duration });
      audio.play('chip');
    }
    angle = stop;
    for (const el of [disc, hub]) el.style.transform = `rotate(${angle}deg)`;
    ball.style.top = '19.4%';
    await wait(duration);
    result.textContent = n;
    result.className = color(n);
    audio.play('cardFlip');
    for (const b of layout.children) b.classList.toggle('landed', b.value === String(n));
  }, `${n} ${name(color(n))}`);
}, () => {
  if (bet === null) game.say(t('round.none'));
  return bet !== null;
});

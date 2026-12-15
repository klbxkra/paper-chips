/** COLOR GAME — screen */
import { audio } from '../../shared/audio.js';
import { chipEl, createChipRail } from '../../shared/bets.js';
import { chips, t } from '../../shared/i18n.js';
import { motion, startGame, wait } from '../../shared/shell.js';
import { storage } from '../../shared/storage.js';
import { wallet } from '../../shared/wallet.js';
import { COLORS, roll, settle } from './engine.js';
import { STRINGS } from './strings.js';

const ID = 'color-game';
const TIMES = [1000, 1350, 1700];
const game = startGame({ id: ID, strings: STRINGS });
wallet.refundOpen(ID);

audio.register({
  diceRoll({ noise }) {
    for (let i = 0; i < 9; i++) {
      noise({ start: i * 0.1 + (i % 3) * 0.02, duration: 0.045, gain: 0.13 - i * 0.008, filterType: 'bandpass', freq: 700 + (i % 4) * 180, q: 1.6 });
    }
  },
  dieLand({ noise, tone }) {
    noise({ duration: 0.06, gain: 0.18, filterType: 'lowpass', freq: 800, q: 0.8 });
    tone({ type: 'triangle', freq: 260, endFreq: 170, duration: 0.07, gain: 0.12 });
  },
});

// Each colour also has a shape, so it can be told apart without colour
const SHAPES = {
  red: '<path d="M12 21C4 15 2 11 2 7.5A5 5 0 0 1 12 6a5 5 0 0 1 10 1.5C22 11 20 15 12 21Z"/>',
  blue: '<circle cx="12" cy="12" r="10"/>',
  yellow: '<path d="M12 1l3.2 7.2 7.8.8-5.8 5.2 1.7 7.7L12 17.9l-6.9 4 1.7-7.7L1 9l7.8-.8z"/>',
  green: '<path d="M12 2 23 21H1z"/>',
  white: '<path d="M12 1 23 12 12 23 1 12z"/>',
  pink: '<rect x="2.5" y="2.5" width="19" height="19" rx="2"/>',
};
const DARK_SHAPE = ['yellow', 'white', 'pink'];
const shape = (c) => `<svg viewBox="0 0 24 24" fill="${DARK_SHAPE.includes(c) ? '#1c1a2b' : '#fff'}" aria-hidden="true">${SHAPES[c]}</svg>`;

const dieHtml = `<div class="die"><div class="cube">${COLORS.map((c) => `<div class="face c-${c}">${shape(c)}</div>`).join('')}</div></div>`;
game.stage.innerHTML = `
  <div class="dice" role="img">${dieHtml.repeat(3)}</div>
  <div class="mat">${COLORS.map((c) => `
    <button type="button" class="spot c-${c}" data-color="${c}">
      <span class="spot-name">${shape(c)}${t(`cg.${c}`)}</span><span class="spot-bet"></span>
    </button>`).join('')}
  </div>`;
const diceEl = game.stage.querySelector('.dice');
const dieEls = [...game.stage.querySelectorAll('.die')];
const mat = game.stage.querySelector('.mat');
const spots = Object.fromEntries([...mat.children].map((el) => [el.dataset.color, el]));

/* ---------- Bets ---------- */
let bets = {};
let busy = false;
const total = () => Object.values(bets).reduce((a, b) => a + b, 0);

const rail = createChipRail({ select: true });
const row = document.createElement('div');
row.className = 'controls-row';
row.innerHTML = `
  <button type="button" class="btn btn-clear">${t('bet.clear')}</button>
  <button type="button" class="btn btn-main btn-play">${t('cg.roll')}</button>`;
const [clearBtn, rollBtn] = row.children;
game.controls.append(rail.el, row);

function clearResult() {
  mat.classList.remove('is-done');
  for (const el of [...dieEls, ...Object.values(spots)]) el.classList.remove('is-hit', 'is-out');
  mat.querySelectorAll('.spot-times').forEach((el) => el.remove());
}

function renderBets() {
  for (const c of COLORS) {
    const holder = spots[c].querySelector('.spot-bet');
    holder.innerHTML = '';
    if (bets[c]) holder.append(chipEl(bets[c]));
    spots[c].setAttribute('aria-label', `${t(`cg.${c}`)}${bets[c] ? `, ${t('bet')} ${chips(bets[c])}` : ''}`);
  }
  clearBtn.disabled = busy || total() === 0;
  rollBtn.disabled = busy;
}

const sayTotal = () => game.say(total() ? t('cg.total', { n: chips(total()) }) : t('cg.ready'));

mat.addEventListener('click', async (e) => {
  const color = e.target.closest('.spot')?.dataset.color;
  if (!color || busy) return;
  clearResult();
  if (total() + rail.value > wallet.balance) {
    await game.allow(total() + rail.value); // explains, or offers free chips
    sayTotal();
    return;
  }
  bets[color] = (bets[color] || 0) + rail.value;
  audio.play('chip');
  renderBets();
  sayTotal();
});

clearBtn.addEventListener('click', () => {
  bets = {};
  audio.play('chipsBack');
  clearResult();
  renderBets();
  sayTotal();
});

/* ---------- Dice ---------- */
// Turn (x, y) that brings each face of the cube to the front, in COLORS order
const TURNS = [[0, 0], [0, 180], [0, -90], [0, 90], [-90, 0], [90, 0]];
const angles = [[0, 0], [0, 0], [0, 0]];

function turnDie(i, color, ms) {
  const [x, y] = TURNS[COLORS.indexOf(color)];
  const onward = (now, target, spins) => (Math.ceil(now / 360) + spins) * 360 + target;
  angles[i] = ms ? [onward(angles[i][0], x, 2), onward(angles[i][1], y, 1 + i)] : [x, y];
  const cube = dieEls[i].firstElementChild;
  cube.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.2, 0.7, 0.25, 1)` : 'none';
  cube.style.transform = `translateZ(calc(var(--die) / -2)) rotateX(${angles[i][0]}deg) rotateY(${angles[i][1]}deg)`;
}

const describeDice = (dice) => diceEl.setAttribute('aria-label', dice.map((d) => t(`cg.${d}`)).join(', '));

async function play() {
  if (busy) return;
  const staked = total();
  if (!staked) {
    if (await game.allow(0)) {
      audio.play('nope');
      game.say(t('cg.need'));
    }
    return;
  }
  busy = true;
  renderBets();
  if (!(await game.allow(staked))) {
    busy = false;
    renderBets();
    return;
  }
  // Final here; the dice only show it
  wallet.bet(ID, staked);
  game.bar.hold(wallet.balance);
  const dice = roll();
  const result = settle(bets, dice);
  wallet.settle(ID, result.payout);
  storage.set(`bet:${ID}`, bets);

  clearResult();
  rail.setDisabled(true);
  game.say(t('cg.rolling'));
  audio.play('diceRoll');
  const times = TIMES.map(motion);
  dice.forEach((color, i) => turnDie(i, color, times[i]));
  let shown = 0;
  for (const ms of times) {
    await new Promise((resolve) => setTimeout(resolve, ms - shown));
    shown = ms;
    audio.play('dieLand');
  }
  describeDice(dice);
  await wait(150);

  mat.classList.add('is-done');
  for (const c of COLORS) {
    if (!result.matches[c]) continue;
    const times = document.createElement('span');
    times.className = 'spot-times';
    times.textContent = `×${result.matches[c]}`;
    spots[c].classList.add('is-out');
    spots[c].classList.toggle('is-hit', Boolean(bets[c]));
    spots[c].append(times);
  }
  dieEls.forEach((el, i) => el.classList.toggle('is-hit', Boolean(bets[dice[i]])));

  game.bar.release();
  const n = chips(result.payout);
  if (result.payout > staked) {
    game.say(t('cg.win', { n }), 'win');
    audio.play('win');
  } else if (result.payout === staked) game.say(t('cg.even', { n }));
  else if (result.payout > 0) game.say(t('cg.part', { n, m: chips(staked) }));
  else game.say(t('cg.none'));

  busy = false;
  if (total() > wallet.balance) bets = {};
  rail.setDisabled(false);
  renderBets();
}

rollBtn.addEventListener('click', play);
game.onKey({ Space: play, enter: play });
window.addEventListener('tambayan:wallet', () => {
  if (!busy) rail.render();
});

// Bring back the last bets if they still fit the balance
const saved = storage.get(`bet:${ID}`);
if (saved && typeof saved === 'object') {
  for (const c of COLORS) if (Number.isInteger(saved[c]) && saved[c] > 0) bets[c] = saved[c];
  if (total() > wallet.balance) bets = {};
}
const first = ['red', 'yellow', 'blue'];
first.forEach((c, i) => turnDie(i, c, 0));
describeDice(first);
renderBets();
sayTotal();
